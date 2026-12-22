# Návrh: AI konkurence (počítačem řízené dopravní firmy)

Stav: **návrh k schválení, nic není implementováno.** Vše níže je odvozeno z kódu (soubory `state.js`, `economy.js`, `finance.js`, `trucks.js`, `buildings.js`, `passengers.js`, `gameLoop.js`, `saves.js`, `config.js`, `ROADMAP.md`). Odhady kroků jsou odhady, ne měření.

## 0. Co hra dnes umí (a co z toho plyne)

- **Jeden hráč, jedna peněženka.** `state.money`, `state.loan`, `state.fin` jsou globální. Příjmy se přičítají přímo v `trucks.js` (`state.money += gain; book(...)` na řádcích kolem 355, 370, 440), výdaje jdou přes `spend()` v `buildings.js`, měsíční náklady přes `chargeRunningCosts()` v `economy.js`.
- **Nic nemá vlastníka.** Vozidla (`state.trucks`), zastávky (`state.stations`), depa (`state.depots`) a silnice (`state.road[y][x]`: 1 = hráčova, 2 = silnice města, 0 = nic) nemají pole „owner“. Údržba se platí jen za hráčovy silnice (`roadTiles()` počítá hodnotu 1).
- **Simulace nezná obrazovku** a stavět se dá stejnými funkcemi, které volá hráč: `commitLine`, `confirmGhost`/`startGhost` (zastávky, depa), `buyVehicle`/`buyBus`/`buyTrain`, nastavení `k.orders` a `dispatchTruck`. AI je tedy může volat bez UI.
- **Cestující jsou na zastávce, ne u firmy.** `dailyPassengers()` v `passengers.js` přidává lidi do `st.pax[cílové_město]` podle domů v dosahu zastávky. Kdo je odveze, je jedno. To je přirozený bod pro konkurenci: dvě firmy na jedné zastávce si cestující rozeberou.
- **Čas:** den = `DAY_TICKS` (2) ekonomické kroky, měsíc = 30 dní, `gameLoop.js` volá `econTick()` a `simStep()`. Měsíční hák (`state.day % 30 === 0`) je dobré místo pro rozhodování AI.

## 1. Varianty

### A (doporučená): „virtuální konkurent“ – AI nestaví fyzicky
- **Co hráč uvidí:** v panelu Finance a v novinkách firmy „Východočeská doprava s.r.o.“ se jménem, tržbami, počtem „linek“ a hodnotou firmy. Na mapě **žádná cizí vozidla**. Konkurence se projeví tím, že **na zastávkách, kde AI „působí“ (mezi městy, která spojuje), ubývá část cestujících** (hráč vidí v panelu zastávky „konkurence odveze ~30 %“) a že AI firma roste a lze s ní obchodovat (prodej podílu, odkup, převzetí).
- **Jak to funguje:** AI má „linky“ jako záznam `{ townA, townB, vozidel, obrat/měsíc }`. Jednou za měsíc se spočítá obrat zjednodušeným vzorcem (obyvatelé měst, vzdálenost, ceny z `config.js`, ztráta kvůli hráčovým linkám) a odečtou se náklady. Žádné cesty vozidel, žádné srážky.
- **Rizika:** méně „živé“ (nic nejezdí); hráč může mít pocit, že konkurent „podvádí“, proto musí být vzorec stejný jako u hráče (stejné ceny, stejný příjem na cestujícího) a viditelný v přehledu. Chyba vzorce = nespravedlivě silná/slabá AI (řeší se měřením, viz 5).
- **Výkon:** zanedbatelný (pár výpočtů za měsíc).
- **Odhad:** ~5–6 malých PR (viz 6). Struktura stavu se rozšíří jen o `state.rivals` a podíly firmy, vlastnictví polí ani vozidel se nemění.

### B: AI staví skutečné linky
- **Co hráč uvidí:** vozidla jiných barev na silnicích, cizí zastávky a depa s jiným prapůrkem, hlášky „Firma X postavila spojení Tábor – Písek“. Přímá konkurence o tytéž zastávky, podniky a nakládku.
- **Rizika:**
  - **Vlastnictví se dotkne skoro všeho** (`owner` u polí, zastávek, depa, vozidel; peníze, účty, údržba, příjem v `trucks.js`, prodej, bourání, `chunkSig()` v rendereru, `saves.js`). Základ je společný s multiplayerem (ROADMAP).
  - **Sdílená infrastruktura:** může AI jezdit po hráčových silnicích? Doporučení: ano po silnicích města a po všech silnicích (jako v OpenTTD), kolejím ne (viz C).
  - **Srážky vozidel různých majitelů:** auta se dnes nesrážejí, jen čekají (`blockedAhead`), vlaky se srážejí (`traffic.js`). AI auta by čekala na hráčova a naopak; riziko uváznutí a „zácpy způsobené AI“. Pro AI by se nejdřív povolila jen auta/autobusy.
  - **Výkon:** hledání cest (`pathfinding.js`) a `stepTruck` pro každé vozidlo každý krok; AI s 20–60 vozidly zdvojnásobí zátěž na slabém telefonu.
  - AI nesmí bourat ani blokovat hráčovy stavby (kontrola v `canPlace`).
- **Odhad:** ~10–14 PR, největší zásah z celého seznamu.

### C: plná AI s vlastními kolejemi a cenovou válkou
- Navíc k B: AI staví koleje, nádraží, vlaky a semafory, mění ceny jízdného, snižuje je, aby přetáhla cestující, a může hráčovu linku „vytlačit“.
- **Rizika:** semafory a bloky v `traffic.js` jsou globální (jeden seznam `state.signals`); cizí vlaky na hráčových kolejích by si dělaly vrak a pokuty navzájem; ceny jízdného dnes ve hře nejsou (cena je fixní podle `config.js`), takže cenová válka vyžaduje nový systém. Velmi vysoký výpočetní nárok (plánování tras vlaků).
- **Odhad:** 20+ PR. Nedoporučuji, dokud A a B nejsou hotové a změřené.

**Doporučení:** začít **A**, ve stejném datovém modelu připravit „rival.owner“ tak, aby šlo později přejít na B (AI firma se pak jen začne „materializovat“ do skutečných vozidel). A dává hotové věci, které hráč chce nejdřív (prodej podílu 10/20/80 %, odkup, přehled konkurentů), bez zásahu do simulace vozidel.

## 2. Datový model

### Varianta A (minimum)
Nový záznam v `state.js`:

```
state.rivals = [ {
  id, name, color,            // "Jihočeská doprava", barva (pro přehled)
  difficulty: 'easy'|'mid'|'hard',
  money, loan, bankrupt,      // vlastní peníze (hráčova zůstává state.money)
  lines: [ { a: townId, b: townId, kind: 'bus'|'truck'|..., vehicles, income, since } ],
  value,                      // hodnota firmy (viz 4)
  stake: { player: 0 },       // podíl hráče v AI firmě (0..1)
  history: []                 // posledních 12 měsíců pro Finance
} ]
state.playerStake = { rivalId: podíl_AI_ve_firmě_hráče }   // kolik % hráčovy firmy vlastní AI
```
- Pole `owner` u map nezavádět. Stávající `state.money`, `fin`, `trucks` zůstávají **beze změny**, hra je dál „jeden hráč“.
- `saves.js`: přidat `'rivals'`, `'playerStake'` do `FIELDS`, zvýšit `VERSION` (dnes 38 → 39) a do `UPGRADE` přidat migraci `38: d => { d.rivals = []; d.playerStake = {}; }`. Staré uložené hry tedy nezávisí na AI.
- `resetGame()` v `state.js` musí `rivals` a `playerStake` nulovat.

### Varianta B (rozšíření)
- `owner` jako **malé číslo**: `0` = hráč, `1..n` = index/ID AI firmy. Přidat:
  - `k.owner`, `st.owner`, `depot.owner` (objekty, zpětně: chybějící = 0, tedy migrace jen nastaví 0),
  - `state.own[y][x]` mřížka majitele silnic/kolejí (nová mřížka v `GRIDS` v `saves.js`, packuje se dobře, protože je skoro samé 0),
  - `state.rivals[i].money`, `fin` (účetní kniha) – **každá firma má svůj `fin`**.
- **Peníze:** zavést `walletOf(owner)` a `bookFor(owner, cat, amount)`; stávající `state.money` zůstane peněženkou vlastníka 0. Místa se změnou: `spend()` v `buildings.js` (+ parametr majitele), tři místa příjmu v `trucks.js`, `chargeRunningCosts()`, `sellTruck`, `buyVehicle`. Neměnit chování pro hráče (výchozí owner = 0).
- `chunkSig()` v `renderer.js`: přidat vlastníka pole, pokud se kreslí barva (jen pokud se mění kresba podkladu).
- Migrace: `38: d => { d.own = prázdná mřížka; trucks/stations/depots.owner = 0; d.rivals = []; }`.

## 3. Chování AI po krocích

Rozhoduje se **jednou za měsíc** (`state.day % 30 === 0`, nový háček v `econTick()` volá `rivalsMonthly()`); AI tedy nezatěžuje každý krok.

1. **Výběr dvojice měst/podniků.** Z `state.towns` (pop, x, y) spočítá váhu `pop_a * pop_b / dist²` (stejně jako `destinations()` v `passengers.js`) a odečte spojení, která už obsluhuje hráč (zastávky v obou městech s autobusem) nebo jiná AI. Pro nákladní dopravu: dvojice `CARGO[c].from` → `to` z `config.js` (např. pila → město), s ohledem na zásoby v `production.js`.
2. **Stavba spojení (B):** `commitLine('road', …)` mezi městy, jen pokud už není silnice; dvě zastávky `startGhost('busStop', …)` + `confirmGhost()` a depo u silnice. Platí **stejné ceny** (fair play), AI nesmí bourat cizí stavby. (A: jen se zapíše `lines.push(...)` a odečte se cena podle stejného vzorce.)
3. **Nákup vozidel:** model přes `roadModel(kind)` (podle roku, jako hráč), 1–2 vozidla na začátek; další přikoupit, když linka vydělává a zastávky mají hodně čekajících (`waitingTotal`).
4. **Příkazy:** `k.orders = [{id: A}, {id: B}]`, `dispatchTruck(k)` (stejné jako hráč).
5. **Údržba:** servis a obnova starých vozidel (`checkTruckAges`, `sendToService`), oprava výmolů na vlastních silnicích. U A: jen měsíční náklad `provoz + údržba` podle `running()`.
6. **Bankrot:** když `money < 0` po `BANKRUPT_MONTHS` měsíců, AI firma zkrachuje: vozidla se prodají (u B zmizí z mapy), v novinkách „Firma X zkrachovala“, po čase může vzniknout nová firma s jiným jménem.
7. **Obtížnosti:**
   | | Lehká | Střední | Těžká |
   |---|---|---|---|
   | Pauza mezi akcemi | 3 měsíce | 2 | 1 |
   | Chyby (špatná dvojice, zbytečné vozidlo) | často | občas | zřídka |
   | Max. linek | 3 | 6 | 12 |
   | Startovní peníze | stejné jako hráč | 1× | 1,5× |
   
   Všechny hodnoty přijdou do `config.js` jako `AI = { easy: {...}, mid: {...}, hard: {...} }`, ať se dají ladit měřením.
8. **Jména a barvy:** seznam českých jmen v `config.js` („Východočeská doprava“, „Šumavské autobusy“, „Moravské spoje“, …) a 4–6 barev, které nejsou ve hře u hráčových vozidel; barva je v A jen v přehledu, v B na vozidlech a zastávkách (`renderer.js`).

## 4. Interakce hráče s AI

1. **Konkurence o cestující (A):** v `dailyPassengers()` při přidávání cestujících na zastávku: pokud AI „působí“ ve stejném městě, vynásobit příchod koeficientem `1 - podíl_AI` (např. 0.7). Koeficient se zobrazí v panelu zastávky. **(B):** nic navíc, protože cestující si skutečně rozeberou vozidla na společné zastávce; zastávka má mít vlastníka, cizí vozidla smí nakládat jen na „veřejné“ zastávce (nebo se zavede pravidlo, že AI staví vlastní zastávky vedle).
2. **Hodnota firmy:** `value = peníze − půjčka + součet sellPrice(vozidel) + 12 × průměr měsíčního zisku`. Funkce `companyValue(owner)` v nové `rivals.js`, pro hráče počítá z `state.trucks`.
3. **Prodej podílu (z ROADMAPu „Záchrana firmy“):** v panelu bankrotu/Finance volba „Prodat 10 / 20 / 80 % firmy konkurentovi“. Cena = `procento × value`. Peníze jdou hráči, `state.playerStake[rivalId] += procento`. Pak se **každý měsíc část čistého zisku hráče** (`podíl × max(0, zisk)`) odečte jako dividenda (`book('dividend', -…)`) a připíše AI. Nad 50 % ztrácí hráč kontrolu (80 % = AI přebírá firmu: hra končí, nebo hráč dál hraje jako „menšinový“; **k rozhodnutí**).
4. **Odkup zpět:** tlačítko „Odkoupit 10 %“, cena = `procento × aktuální value × 1,2` (příplatek, aby se to nevyplatilo hned obracet).
5. **Nabídky převzetí:** když hráč nebo AI má nízkou hodnotu, AI jednou za čas nabídne koupi (hláška s tlačítky Přijmout/Odmítnout; odmítnutí = klid 6 měsíců). Naopak hráč může AI nabídnout odkup její firmy, pokud jí zkrachování hrozí a hráč má peníze.
6. **Přehled konkurentů ve Finance:** nová záložka „Konkurence“ ve `Finance` panelu (`interface.js`): jméno, barva, hodnota, měsíční zisk, počet linek, podíl hráče v nich a jejich podíl v hráči. Data čte z `state.rivals`, nepíše do nich.
7. **Zprávy:** přes `state.notice` (jako dnes u bankrotu), např. „Firma X otevřela linku Tábor–Písek.“

## 5. Zapojení do kódu, testování, vyvážení

**Soubory:**
- **Nový `src/rivals.js`** (bez znalosti obrazovky): `createRival()`, `rivalsMonthly()`, `companyValue()`, `sellStake()`, `buyBackStake()`, `rivalPaxShare(townId)`.
- `config.js`: `AI` (obtížnosti, jména, barvy, koeficienty).
- `state.js`: `rivals`, `playerStake` + `resetGame()`.
- `gameLoop.js`: v `econTick()` vedle `chargeRunningCosts()` volat `rivalsMonthly()`.
- `passengers.js`: koeficient konkurence v `dailyPassengers()`.
- `economy.js`/`finance.js`: kategorie `dividend`, `stake` v `FIN_EXPENSE`/`FIN_INCOME`; `checkBankruptcy()` nabídne „prodat podíl“ před výprodejem.
- `interface.js`: záložka Konkurence a dialogy podílů; `menu.js`: volba počtu AI a obtížnosti při nové hře (výchozí **0 AI**, aby se nic nezměnilo existujícím hrám).
- `saves.js`: `VERSION` 38 → 39, `FIELDS` + migrace (viz 2).
- `testworld.js`: v Testovacím světě přidat jednu AI firmu s 2 liniemi (viditelná v přehledu) a u B i její zastávku a autobus.
- `changelog.js`, `README.md`, `ROADMAP.md`: po každém PR podle pravidel.

**Testy:**
- `tools/smoke-ai.js` (podle `smoke-passengers.js`): spustí testovací svět, zapne AI, odsimuluje 20+ let herního času (`L.update()` ve smyčce, `speedIndex`/`acc`), kontroluje: žádná výjimka (`pageerror`), žádné `NaN`/`Infinity` v `money`, `value`, `lines[].income`, `fin`; AI nikdy nemá víc než povolený počet linek; po prodeji a odkupu podílu platí `playerStake` v 0..1 a součet peněz sedí; uložení → načtení dá stejné `rivals`.
- Test migrace: uložená hra verze 38 se načte bez chyby a `rivals = []`.
- Dlouhé simulace pro 3 obtížnosti × 3 seedy mimo prohlížeč v Node (modul `rivals.js` nesmí importovat nic, co sahá na `window`/`document`; jinak se testuje přes Playwright jako ostatní smoke testy).
- Povinný `node tools/smoke-testworld.js` po každém PR.

**Vyvážení (měřit, ne hádat):** simulací v Testovacím světě i na vygenerované mapě změřit (a) měsíční zisk AI na linku vs. hráčův autobus na stejné dvojici měst (cíl: AI ≈ 70 % / 100 % / 130 % hráče podle obtížnosti), (b) kolik cestujících AI hráči „vezme“ (cíl max. ~30 %), (c) dobu do prvního bankrotu AI na lehké (cíl: skoro nikdy), (d) velikost AI po 30 letech. Čísla se zapíší do `ROADMAP.md`, jak je zvykem u měření.

## 6. Kroky po malých PR

Doporučené pořadí pro variantu A (každý PR zvlášť, s testem, changelogem a README/ROADMAP):
1. **Datový základ:** `state.rivals`, `playerStake`, `VERSION` 39 + migrace, `resetGame()`. Žádné chování, jen struktura. (Test: načtení staré hry.)
2. **Hodnota firmy a Finance „Konkurence“** (zatím prázdný seznam; `companyValue` pro hráče).
3. **Virtuální AI firma:** `rivals.js`, měsíční rozhodování, jedna obtížnost, linky a obrat, hlášky. + `smoke-ai.js`.
4. **Konkurence o cestující** v `dailyPassengers()` + údaj v panelu zastávky. (Změřit vliv.)
5. **Prodej podílu 10/20/80 %, dividendy, odkup a nabídky převzetí** (napojit na bankrot).
6. **Obtížnosti, jména a barvy, volba v menu, Testovací svět, vyvážení.**
7. (Později, jen po schválení B) **vlastnictví:** `owner` u vozidel/zastávek/depa → peněženky → AI staví silnice a zastávky → AI vozidla → srážky/čekání mezi majiteli.

### Otázky k rozhodnutí (max 6)
1. Která varianta: **A (virtuální)**, B (staví skutečně), C (plná)? Doporučuji A, potom případně B.
2. Má být AI ve hře ve výchozím stavu vypnutá (doporučuji **ano**, volba v menu nové hry)?
3. Co se stane při prodeji 80 % firmy: konec hry, nebo hráč pokračuje jako menšinový vlastník (a dostává jen zbylých 20 % zisků)?
4. Smí AI (ve variantě B) jezdit po hráčových silnicích a zastávkách, nebo si staví vše vlastní?
5. Mají být AI firmy jen proti sobě a hráči, nebo smí hráč i AI **nakupovat podíly v AI** (obchod mezi firmami)?
6. Dopravní prostředky AI: jen autobusy a nákladní auta (doporučeno pro začátek), nebo i vlaky, lodě a letadla, až budou?

## Shrnutí
- Doporučuji variantu A: virtuální AI firma bez fyzických vozidel, soutěží o cestující a lze s ní obchodovat (podíl 10/20/80 %, odkup).
- Hra dnes nezná vlastníka; B vyžaduje `owner` u polí, zastávek, depa, vozidel a oddělené peněženky (zásah do `spend()`, příjmů v `trucks.js`, `economy.js`, `saves.js`).
- A potřebuje jen `state.rivals`, `playerStake`, `VERSION` 38 → 39 a migraci; stávající jednohráčová hra se nemění.
- AI rozhoduje jednou za měsíc, má 3 obtížnosti v `config.js`, stejné ceny jako hráč, nulové zatížení výkonu.
- Testy: `tools/smoke-ai.js` (dlouhé simulace bez NaN, uložení/načtení, migrace), Testovací svět s jednou AI firmou.
- 6 malých PR pro A; 6 otevřených otázek výše. Nic z toho nebylo spuštěno, vše je odvozeno z čtení kódu.
