# Návrh: elektrifikace železnice (trolej, stožáry, napájení, elektrické lokomotivy)

Stav: **návrh k odsouhlasení, nic se zatím neimplementuje.** Vše je odvozeno z kódu hry (žádný web). Navazuje na ROADMAP, bod „2. Rozvod elektřiny“ (varianta A) a na poznámku v hlavičce vlaků („elektrifikace tratí zatím chybí“).

## 0. Co dnes je (zjištěno v kódu)

- **Elektrické lokomotivy už existují** v `src/eras.js`: `loco_6` ČSD 150 (od 1978), `loco_9` ČSD 363 „eso“ (od 1984, v popisu dvousystémová), `loco_10` řada 380 (od 2009, třísystémová). Mají `drive: 'electric'`, ale jezdí po **obyčejných kolejích**; v panelu depa je jen poznámka „Elektrifikace tratí zatím není“ (`interface.js` ř. 130). Kreslí je `trainart.js` (větev `electric`, s pantografem).
- **Elektrárna** (`production.js` ř. 95–98): spaluje uhlí a jen sčítá `p.mwh += k * MWH_PER_COAL`. Číslo nikdo nečte (jen panel budovy v `buildings.js` ř. 591: „proud se zatím nerozvádí“).
- **Koleje**: `state.rail[y][x]` (0 nic, 1 kolej, 2 jen šikmá kolej), šikmé spoje v `state.dg`, mosty `state.bridge` (>3 = železniční), tunely `state.tunnel` (>2 = železniční), nádraží a depa jsou budovy (`B.RSTOP`, `B.RDEPOT`). Průjezdnost pro vlak řeší `isRailPassable` (`world.js` ř. 134).
- **Hledání cesty**: `bfs(sx, sy, isGoal, rail, avoid)` v `pathfinding.js`; pro vlak se volá z `trucks.js` (ř. 579 cesta do depa, ř. 604–605 cesta na nádraží) a z `traffic.js` (ř. 102 couvání při protisměru). Žádné z těchto volání dnes nezná druh lokomotivy.
- **Vzor pro nový nástroj na kolejích**: `commitLine(mode, a, b)` / `planLine` v `buildings.js` (tažení čáry, zelená/červená pole, cena, hláška), `LINE_TOOLS` v `controls.js`, menu `rails` v `interface.js` ř. 35. Vzor pro prvek stavěný na kolej: `planSignal` / `toggleSignal` v `traffic.js`.
- **Kreslení**: `railLayer(x, y)` je v mezipaměti podkladu (chunk), podpis chunku je `chunkSig()` (`renderer.js` ř. 1337). Prvky nad zemí (semafory, `drawSignal`) se kreslí v druhém průchodu zezadu dopředu spolu s vozidly (ř. 1525). Semafor stojí na straně koleje (`+0.06` / `+0.42` od okraje pole), stožár proto dáme na protější stranu.
- **Měsíční provoz**: `economy.js` `chargeRunningCosts()` strhává provoz aut a údržbu silnic (`roadMonthCost`) – sem se přidá údržba troleje.
- **Ukládání**: `saves.js` `VERSION = 38`, mřížky se ukládají zkráceně (`GRIDS`, `pack`/`unpack`), starší verze se převádějí přes `UPGRADE[verze]`.

## 1. Varianty

### A) „Trolej na kolejích“ (DOPORUČENO)

**Co hráč uvidí:** v menu Železnice nové tlačítko **⚡ Elektrizace** (tažení čáry po kolejích jako u Kolejí; zelená pole = postaví se, červená = ne). Nad kolejí se objeví stožáry po 3 polích a trolejový drát. Cena se ukáže při tažení („12 polí za 1 440 Kč“). Elektrická lokomotiva jede **jen po elektrifikovaných polích**; pokud trasa neprojde, vlak nevyjede a panel řekne proč („Trasa Pila → Důl není elektrifikovaná, chybí 7 polí“). Parní a motorové vlaky jezdí i pod troleji beze změny. Žádná napájecí soustava, žádné napětí – drát buď je, nebo není.

**Proč doporučuji:** jediná nová mřížka, dobře odpovídá schválenému návrhu v ROADMAPu, dá se dodat v 3–4 malých PR a hned se dá hrát i testovat grafika. Nezpůsobí uváznutí ekonomiky (žádná energetická bilance).

**Rizika:** (1) elektrická lokomotiva, které zmizí trolej pod nohama (bourání), musí něco udělat; (2) tuning ceny, ať se elektrifikace vyplatí až kolem 1975–1980; (3) pořadí kreslení vysokých stožárů (viz 4). **Odhad:** 4 PR (viz 6).

### B) A + podstanice a napojení na elektrárnu

**Co hráč uvidí:** k trolejím musí postavit **podstanici** (malá budova 1×1 u koleje) a **propojit ji s elektrárnou** vedením na stožárech (nástroj z bodu 2 ROADMAPu, „Rozvod elektřiny“ – ten je potřeba sdílet s úlohou rozvodu elektřiny do měst, aby neexistovaly dvě sítě). Souvislý elektrifikovaný úsek bez podstanice nebo bez přívodu je **bez proudu**: lokomotiva stojí („bez proudu“). Elektrárna dodává ve vlastním poměru MWh; vlaky spotřebovávají (např. MWh za ujeté pole podle `power` lokomotivy), při nedostatku jedou pomalu. Poptávka po uhlí pro elektrárnu roste.

**Rizika:** zásah do ekonomiky uhlí (dnes elektrárna spaluje uhlí vždy a MWh jen roste; spalovat jen podle poptávky změní výnosy uhelných linek a regresní testy `coal1`, nutné přeměřit); složitější UI (hráč musí pochopit síť); začátečník se může zadrhnout na „proč nejede“ → potřebné silné hlášky a zvýraznění úseku bez proudu. **Odhad:** +3–4 PR po A (podstanice + síť + bilance + UI).

### C) B + dvě napájecí soustavy (3 kV ss / 25 kV stř.)

**Co hráč uvidí:** drát má barvu/označení soustavy; **ČSD 150** (jen ss) nezajede do úseku se střídavou, **363** a **380** (vícesystémové) ano. Mezi soustavami je „dělicí pole“ (neutrální úsek), kde se přepíná. Hráč řeší, kudy vede která soustava; historicky ladí s 363/380.

**Rizika:** výrazná složitost pro začátečníka, hodně hlášek a chybových stavů, navíc se hlídá souvislost soustav v síti. Přínos pro hratelnost malý. **Odhad:** +3 PR po B. Doporučuji jen jako pozdější doplněk, datový model s tím počítá už v A (hodnota `wire` je číslo, ne boolean).

## 2. Datový model

**Nová mřížka `state.wire[y][x]`** (jako `state.rail`): `0` = bez troleje, `1` = trolej (A, B), v C `1` = 3 kV ss, `2` = 25 kV stř. Trolej smí být jen na poli, kde je průjezdná kolej (`isRailPassable`) – včetně polí nádraží, depa, železničního mostu a tunelu (viz pravidla). Platí invariant: **`wire > 0` ⇒ pole je železniční**. Při bourání koleje, mostu, tunelu, nádraží a depa se `wire` vynuluje (doplnit do `doDemolish`, větve `rail`, `tunnel`, `bridge`, `b`).

**Stožáry se neukládají.** Poloha stožárů se odvodí při kreslení z mřížky `wire` (stožár na každém 3. poli rovného úseku podle `x` resp. `y`, a vždy na koncích, v zatáčkách, odbočkách a u vjezdů). Výhody: nic se nemusí synchronizovat, bourání je triviální, menší uložení. Nevýhoda: nelze mít vlastní rozestup; to hráče nezajímá.

**Nový modul `src/wire.js`** (aby `buildings.js` nenabýval): `isWired(x, y)`, `wireOk(x, y)`, `planWire(tiles)` / `commitWire(a, b)` (stejný tvar jako `planLine`/`commitLine`), `wireMonthCost()`, `routeWired(k)` (hlášky o trase), v B navíc `isPowered(x, y)`. Simulace ho smí importovat, kreslení jen čte `state.wire`.

**Ukládání (`saves.js`):**
- `VERSION` 38 → **39** (před implementací ověřit aktuální číslo; jiné větve mohou verzi mezitím zvýšit – bere se „nejbližší volné“).
- Přidat `'wire'` do `FIELDS` a `GRIDS` (ukládá se zkráceně, prázdná mřížka je skoro nic).
- Převod: `38: d => { d.wire = '0*' + d.size * d.size; }` (vzor `UPGRADE[29]` pro `dg`). Staré hry dostanou prázdnou mřížku, trolej se jim zadarmo nepřidá; elektrická lokomotiva v takové hře po načtení řídí se novými pravidly (nouzově dosouká, viz 3b) a hráč dostane hlášku (otázka 6).
- B navíc: `state.substations` seznam `{ x, y }` (nebo budova `B.SUBST = 23` v mřížce `bld`) → další zvýšení `VERSION` v samostatném PR. C: nic nového (jen hodnoty `wire` 1/2).
- `state.js`: přidat `wire: []` mezi mřížky; `generation.js` / `testworld.js` / `world.js` (vytvoření mapy při nové hře a při změně velikosti) naplnit nulami stejně jako `rail`.

**`chunkSig()`:** do součtu přidat člen s `state.wire[y][x]`, např. `+ 6700417 * state.wire[y][x]`. Poznámka: pokud se stožáry i drát kreslí v druhém průchodu (doporučeno, viz 4), podklad na `wire` **nezávisí** a do podpisu se nemusí přidávat; přidat ho je potřeba jen pokud se část (např. stín nebo okrasný podklad stožáru) kreslí do mezipaměti. Doporučení: dát ho tam kvůli bezpečí (cena je zanedbatelná, jen přeskládání podkladu při tažení), a pokud se ukáže zbytečný, vyndat.

## 3. Pravidla

**a) Hledání cesty.** `bfs` dostane nový nepovinný parametr `elec` (nebo funkci průchodu). Je-li `elec` pravda, pole projde jen když `state.wire[y][x] > 0` (v C navíc soustava lokomotivy ∈ soustava pole). V `trucks.js` se pro vlak předává `isTrain(k) && locoOf(k).drive === 'electric'` na všech třech místech (ř. 579, 604, 605) a v `traffic.js` ř. 102 (couvání). Neelektrická vozidla se nemění. Prohledávání zůstává stejně rychlé.

**b) Co když cesta neexistuje nebo drát zmizí.**
- Koupě: elektrická lokomotiva se **koupí vždy** (depo musí být elektrifikované, jinak nevyjede – panel depa to řekne předem, nahradí dnešní poznámku).
- Plánování trasy: pokud `bfs` s `elec` nenajde cestu, ale bez `elec` ano, nastaví se `k.noWire = true` a vlak **zůstane stát** na nádraží/v depu (`k.wait = 20`, jako dnes `noRoute`). Stavový řádek v `truckStatus` zní „Čeká: trasa není elektrifikovaná (chybí troleje u zastávky X)“ (funkce `routeWired(k)` podobná `busRouteProblem`). Vlak tedy **nikdy nevjede do neelektrifikovaného úseku** – to je čistší než pomalá jízda a nevytváří uváznutí.
- Bourání troleje pod jedoucím vlakem: `doDemolish` už maže `k.path` jedoucích vozidel; po přepočtu cesty se vlak, který stojí na poli bez drátu, **dosouká rychlostí 30 % k nejbližšímu elektrifikovanému poli nebo depu** (jednorázové hledání bez `elec`), pak teprve platí běžné pravidlo. Tak nikdy neuvázne uprostřed trati. Hráč dostane hlášku („Elektrická lokomotiva zůstala bez troleje a dojíždí do depa“).
- Vlak, který by se tím dostal do protisměru na jednokolejce, řeší dnešní semafory a `tryYield`.

**c) Cena a údržba.** `COST.wire` v `config.js` (v `scaled`, tedy s inflací) – návrh **90 Kč za pole** (kolej je 60; trolej se stožáry je dražší než samotná kolej, ale řádově víc než lokomotiva se to neplatí). Mosty a tunely ×1 (jedno pole = jedna cena), svah/les nic navíc. Měsíční údržba `wireMonthCost() = ceil(wireTiles / 10 × running().wire)` – podle vzoru `roadMonthCost`, návrh **~0,4 Kč za pole měsíčně**. Přibude do `chargeRunningCosts` a účetní knihy (`book('infra', …)` nebo nová kategorie `wire`). Bourání: `DEMOLISH_COST.wire = -10` (výkup mědi, stejný princip jako koleje, `rail: -20`). **Konkrétní čísla se přeměří** podle zvyklostí v ROADMAPu (360 dní, trať 15 / 30 / 50 polí): cíl, aby elektrická lokomotiva s troleji vyšla na ročním zisku zhruba +10–20 % proti motorové té doby, ale **až od ~1975**.

**d) Výhody elektrické lokomotivy.** Žádný zvláštní bonus – už teď má vyšší `power` a rychlost v `eras.js` (např. 150: výkon 12, 363: 14, 380: 16 proti motorové 10) a o něco nižší `run`. Elektrické na rovině jedou rychleji a do kopce lépe táhnou vagóny (`upF` závisí na `power`). Stačí tedy ladit čísla v `eras.js`, ne přidávat výjimky do `stepTruck`. Nepovinně: pod troleji bez nákladu žádné emise/kouř (kouř je jen u parních).

**e) Mosty a tunely.** Platí pravidlo „drát je na každém poli, přes které lokomotiva jede“, bez výjimky: nástroj Elektrizace smí táhnout přes železniční most (`bridge > 3`) i tunel (`tunnel > 2`); bez toho by drát na trati zůstal přerušený. V tunelu se drát nekreslí (je skrytý), je vidět jen u portálu; na mostě se kreslí ve výšce mostu. Bourání mostu/tunelu drát na těch polích maže (viz invariant).

**f) Nádraží a depa.** Doporučuji: **musí být elektrifikovaná**, aby do nich elektrická lokomotiva vjela (jinak nelze v zastávce nakládat – ta by zůstala jen pro neelektrické vlaky). Nástroj je smí elektrifikovat stejným tažením (nádraží i depo jsou průjezdná pole). Pomoc pro začátečníka: při tažení **přes nádraží se elektrifikují všechna jeho pole** (i vícekolejné), a elektrifikace **pole před vraty depa** přidá i pole depa (jedna cena). Alternativa (otázka 4): pole nádraží a depa se počítají za elektrifikovaná automaticky, když je elektrifikován vjezd.

**g) Bourání.** Buldozer na elektrifikovaném poli koleje: boří kolej včetně troleje (jako dnes, drát bez koleje nesmí zůstat). Samotný drát odstraní **režim „odebrat“ v nástroji Elektrizace** (přepínač nebo klepnutí na pole s trolejí v režimu mazání) – bez bourání koleje. Cena viz c).

**h) Napájení (B).** Souvislý elektrifikovaný celek (sousedství po polích a šikmých spojích jako u `bfs`) je napájen, pokud obsahuje aspoň jednu **podstanici** a ta je **vedením připojená k elektrárně** s nenulovou zásobou. `isPowered(x, y)` se počítá jednou za den (nebo při změně stavby) do cache `poweredSet`; `bfs` s `elec` pak vyžaduje `isPowered`. Spotřeba: denně `Σ power × ujeto × k` z `p.mwh`; při nedostatku (zásoba 0) rychlost ×0,5 a hláška „nedostatek proudu“. Změna v `production.js`: elektrárna spaluje uhlí jen podle poptávky (nebo nadále tak, že přebytek MWh propadá) – rozhodnout (otázka 3). Výpadek elektrárny = nikdo se nehýbe, což musí být v hlášce jasně vidět (červená značka u podstanice).

**i) Soustavy (C).** Lokomotiva má pole `volt: [1]` / `[1, 2]` v `eras.js` (150: `[1]`, 363 a 380: `[1, 2]`). Pole troleje má hodnotu soustavy; `bfs` pustí jen shodnou soustavu. Dělicí pole: pole `wire = 3` „neutrální“ (jen setrvačnost, lokomotiva projede vždy; hráč nic nestaví navíc, nástroj je dává při změně soustavy podél trati automaticky).

## 4. Kreslení

Rozměry a barvy upravit vizuálně, nástin podle stávajícího `drawSignal` (pomocník `box(bx, by, šířka, hloubka, z, výška, barva…)`, `onGround`, `P`, `GZ`):

- **Stožár:** štíhlý kvádr (~0,05 pole, výška zhruba 1,3× semafor), šedá ocel s tmavší stranou, malý betonový patník. Stojí **na straně koleje vzdálenější od diváka** (menší `x + y`), tedy vždy „za“ vlakem – tím odpadá většina problémů s pořadím. Semafor je na protější straně.
- **Konzola:** vodorovný nosník od stožáru nad kolej (úzký kvádr), na něm dvě krátké závěsky/izolátory (dva malé body). U vícekolejí a nádraží: příčný **příhradový nosník** přes všechny koleje se stožáry na obou koncích (jednoduše dlouhý tenký kvádr přes `tracks` polí).
- **Trolejový drát:** čára ve výšce zhruba 1,2× střechy lokomotivy (nad pantografem), vedená ze středu pole do středu sousedního pole podle stejné logiky ramen jako `railArmsAt` (ř. ~209), tedy sleduje zatáčky, odbočky i šikmé spoje. Tenká tmavá čára (0,8–1 px) + o něco světlejší nosné lano 0,5 px výš; ve vzdálených LOD stačí jen jedna čára. Na svahu drát sleduje výšku podle `GZ`.
- **Pořadí kreslení:** celý drát a stožáry patří do **druhého průchodu** (společně se semafory ř. 1525): drát se kreslí **po vozidlech a budovách stejného pole** (je nad vlakem), stožár **před** vozidly pole (je za vlakem). Dlouhý vlak přesahující do sousedních polí: stožár stojí za kolejí, takže se s ním nepřekrývá; drát je nad střechou vlaku, takže může překrýt jen vozidlo v poli před ním, a to je správné. Zadní sloupky nádraží se dnes kreslí před všemi vozidly (ř. 1521); stožár na polích nádraží se s tím musí nechat sladit (kreslit hned za ně).
- **Výkon:** v prvním kroku se kreslí každý snímek jen pro viditelná pole s `wire > 0` (u trasy 50 polí ≈ 17 stožárů + 50 čar, zanedbatelné). Pokud by dlouhé trati při velkém zoomu klesly FPS, přesunout **jen drát** (ne stožáry) do mezipaměti chunku (a tam přidat `wire` do `chunkSig()`), protože čára nad kolejí není ve výšce, kterou by přejíždělo vozidlo mimo chunk. Při nízkém zoomu (`lod`) kreslit jen čáru bez stožárů.
- **Pohled z kabiny (`cabview.js`):** druhá fáze. Kabina kreslí vlastní pohled po rovinách z mapy (ř. 36–41, vlastní průchod); pro trolej přidat řadu stožárů (billboardy po 3 polích) a tmavé čáry nad kolejí, které mizí v dálce, a v panelu lampičku „Proud“. První PR kabinu **nemění**.
- **Náhled při tažení:** zelená/červená pole jako u kolejí (`state.line`); ikona nástroje ⚡ v `interface.js` (`TOOLS`, `HINTS`).

## 5. Testování

- **`tools/smoke-wire.js`** (vzor `smoke-signals.js`, pouštět proti `python3 -m http.server 8765 &`, `NODE_PATH=$(npm root -g) node tools/smoke-wire.js`): (1) v Testovacím světě vlak s elektrickou lokomotivou na trati bez drátu → po koupi **stojí** a status obsahuje „elektrifikovaná“; (2) po elektrifikaci tratě (`commitWire`) **jede a vydělá**; (3) bourání drátu pod jedoucím vlakem → dosouká na elektrifikované pole/do depa, žádné uváznutí; (4) most a tunel mají drát, vlak přejede; (5) uložit/načíst – `wire` zůstane, `VERSION` 39 načte i uložení verze 38; (6) dieselový vlak jezdí pod troleji beze změny; v B (6) úsek bez podstanice stojí, po stavbě podstanice a vedení jede; spotřeba MWh roste.
- **Testovací svět (`src/testworld.js`):** přidat elektrifikovaný úsek (např. `commitWire` na druhé trati y 62 od farmy po mlýn včetně mostu) a **neelektrifikovanou odbočku** (zkouška „vlak stojí“); koupit tam elektrickou lokomotivu 363 (nastavit `startYear` aspoň 1984, jako to dělají stávající smoke testy). Do popisu hlavičky souboru přidat řádek. U B: podstanice + vedení k elektrárně.
- **Dlouhé simulace:** 360 dní na tratích 15 / 30 / 50 polí (jako v ROADMAPu) pro motorovou vs. elektrickou lokomotivu a přeměření tabulky zisků; 2–3 roky plné hry s bouráním a stavěním troleje a vlaky na dvou nádražích (hledat uváznutí, `noWire` navždy, výjimky v konzoli).
- **Grafika:** snímky v Playwrightu (`ukazka/` jako dosud) z ulic: rovná trať, zatáčka, šikmý spoj, nádraží s více kolejemi, most, portál tunelu, svah; zoom nejblíže i vzdálený; za vlakem a před vlakem.
- **Běžná kontrola:** `node --check src/*.js`; po každé implementaci `tools/smoke-testworld.js`.
- **Dokumentace:** záznam nahoře v `src/changelog.js` (nová verze + datum), `README.md` (nástroj, ovládání, nové soubory `wire.js`, `smoke-wire.js`, tabulka mřížek), `ROADMAP.md` (bod „2. Rozvod elektřiny“ přepsat na hotovo/rozpracováno, odstranit z „plánů“ poznámku o chybějící elektrifikaci a z `interface.js`/`depotui.js` poznámku „elektrifikace zatím není“). Při změně struktury stavu zvýšit `VERSION` v `saves.js`.

## 6. Kroky po malých PR a otázky

**Kroky (varianta A, každý PR samostatně, vždy smoke-testworld + changelog):**
1. **Data a nástroj (bez dopadu na vlaky):** `state.wire`, `wire.js`, `saves.js` (VERSION 39, převod), nástroj ⚡ Elektrizace v menu Železnice (tažení, cena, odebrání, bourání koleje maže drát), `COST.wire`. Drát se jen kreslí jednoduchou čarou a stožáry. Testovací svět dostane úsek. Žádná změna pravidel – hráč si může „zkoušet“ grafiku. (Zapadá i do požadavku testovat grafiku odděleně od hlavní hry: nástroj lze zatím zapnout jen v Testovacím světě.)
2. **Pravidla:** `bfs` s `elec`, status „trasa není elektrifikovaná“, nouzové dosouknutí, hlášky v panelu depa/vlaku, měsíční údržba, `smoke-wire.js`.
3. **Grafika dokončená:** konzoly, příhradové nosníky nad více kolejemi, most/tunel/svah, LOD, FPS měření.
4. **Ladění ekonomiky:** přeměřit zisky (360 dní), nastavit ceny a rok dostupnosti nástroje, ROADMAP/README.
5. *(nepovinně)* Pohled z kabiny.
6. *(později)* B: podstanice + vedení k elektrárně (sdílet síť s úlohou rozvodu elektřiny do měst), bilance MWh. C zvlášť.

**Otázky k rozhodnutí (max 6):**
1. Varianta **A, B, nebo C**? (Doporučuji A, B až po ní.)
2. Od kdy je nástroj Elektrizace dostupný? Hra startuje 1930, elektrická lokomotiva je až od 1978. Doporučuji nástroj od **roku 1950** (lze později přidat pro historické období), nebo hned od začátku, aby šla grafika zkoušet?
3. (B) Má elektrárna **spalovat uhlí jen podle odběru**, nebo dál pořád (přebytek MWh propadá)? První variantu ekonomicky posune uhlí.
4. **Nádraží a depa:** musí se elektrifikovat zvlášť (doporučeno, s pomocí „přes nádraží se elektrifikuje celé“), nebo se počítají za elektrifikovaná automaticky, když je elektrifikován vjezd?
5. Pokud drát zmizí pod vlakem: **dosouká se (30 % rychlosti) do depa/na drát** (doporučeno), nebo **stojí** natrvalo, dokud hráč drát nepostaví?
6. Má se drát stavět **i pod stávající elektrické vlaky ze starých uložených her zdarma** (převod VERSION 38 → 39 elektrifikuje všechny koleje), nebo ne? (Doporučuji ne; staré hry s elektrickými lokomotivami jsou vzácné, hráč dostane hlášku.)
