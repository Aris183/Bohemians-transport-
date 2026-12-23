# Návrh: lodě a přístavy – varianta A je HOTOVÁ

**Stav:** varianta A je v kódu (`src/ships.js`, `src/shipart.js`, háčky v `trucks.js` a `buildings.js`), s doporučenými odpověďmi z části 8. Popis současného chování je v README („Lodě a přístavy“). Text níže je původní návrh a zůstává kvůli důvodům a variantám B a C.

Co je jinak než v návrhu:
- Přístav má **2×2 pole** místo 3×2 (snáz se vejde na břeh) a loď stojí na vodním poli vedle něj, ne uvnitř budovy.
- Osobní loď je hotová hned, protože přístav je stejná společná stanice jako nádraží.
- Navíc je **překládka** mezi auty/vlaky a loděmi přes společný sklad do 3 polí.
- Mapa má řeku vždy, hlášku o chybějící vodě generátor nepotřebuje.
- Zvuk lodí a pohled z kabiny nejsou.

Podle pravidel projektu je to velká změna, proto nejdřív varianty a doporučení. Vzorem je schválený a implementovaný návrh letadel (`NAVRH-letadla.md`, kód v `src/air.js` a `trucks.js`). V ROADMAPU jsou lodě v sekci „Další dopravní prostředky“, bod 3.

Všechno níže je odvozené z kódu hry (nic z webu). Co je zjištěné z kódu, je označené, co je můj odhad, je řečeno.

## 0. Co už v kódu je (a co z toho plyne)

- Mapa má vodu `T.WATER` (`config.js`), hladina je výška 0, kolem vody se terén v `generation.js` srovná na 0. Vody je asi 10 % mapy (`WATER_LEVEL = 0.22`) a může být rozbitá na malé louže. **Riziko č. 1:** na náhodné mapě nemusí být dva břehy spojené vodou.
- Silniční vozidla se hledají přes `bfs()` v `pathfinding.js` s funkcí `isPassable` z `world.js`. Voda se tam bere jako neprůjezdná, mosty jako průjezdné.
- Letadla jsou ve skutečnosti `type: 'bus'` s příznakem `air: true`, vlastní `stepPlane()` v `trucks.js` a plán letu v `air.js`. Využívají `busAtStop()` (nakládka, výdělek, příkazy), `resolveOrders`, `curStop`, `nextStop`. Letiště je budova 4×4 v `STATION_TYPES` (`airport`) a zároveň osobní zastávka v `state.stations` s příznakem `air`.
- Modely jsou čistá data v `eras.js` (`kind: 'plane'`, `speed`, `cap`, `cost`, `run`, `info`). Nabídka podle roku: `newestIn(rok, kind)`.
- Testovací svět (`testworld.js`) má řeku široké 2 pole (x 60–61) přes celou výšku mapy a **dva mosty přes ni** (silnice y = 14, trať y = 40). To je pro lodě důležité, viz kapitola 3.

## 1. Co loď ve hře znamená

Nové vozidlo (`kind: 'ship'`), které pluje **jen po vodních polích** a staví se i nakládá v **přístavu na břehu**. Na rozdíl od letadla nemůže po přímce, musí hledat cestu po vodě (BFS po `T.WATER`), což je to samé jako u auta, jen s jinou průjezdností. Výhoda lodi: levná doprava velkého množství těžkého nákladu (uhlí, dřevo, kámen) na dlouhé vzdálenosti, ale jen tam, kde je voda.

## 2. Tři varianty rozsahu

| | A – Přístav jako zastávka + plavba po vodě (doporučuju) | B – A + vodní cesty | C – Plná námořní doprava |
|---|---|---|---|
| Přístav | jedna budova na břehu (molo, sklad, dok), je zároveň zastávka i „depo“ | + více mol, různé velikosti | + doky, jeřáby, kapacita přístavu, fronta lodí |
| Loď | nákladní a osobní, cesta BFS po existující vodě, příkazy jako u aut | + hráč stavebně prokopává **kanály** (pole trávy → voda), zdymadla | + moře, počasí, bouře, přeplněné přístavy, kontejnery |
| Co se změní | nový `ships.js`, druh vozidla, kresba, nástroj Přístav, generování vody (záruka spojení) | + nástroj Kanál, nové pravidlo pro terén (stavba mění `T.WATER`, přepočet mezipaměti podkladu) | + nový typ mapy (moře), mnoho nového |
| Riziko | střední: voda na mapě nemusí vést nikam; mosty | vyšší: měnění terénu zasahuje do renderu (`chunkSig`), mostů, tunelů, uložených her | vysoké |
| Odhad | 4–5 malých PR | + 2–3 PR | 10+ PR, nedoporučuju zatím |

**Doporučení: A.** Využije se skoro všechno z autobusů a letadel a nic se nesahá do terénu. B je přirozené pokračování, jakmile A poběží.

## 3. Přístav

- **Velikost:** 3×2 pole (3 podél břehu, 2 do země) – můj návrh, ať je menší než letiště a vejde se do města. Mělo by to jít po dvou fázích: první verze jedna velikost.
- **Kde smí stát:** všechna pole přístavu na rovné trávě (jako u letiště, `freeArea`) **a** aspoň jedno pole hned sousedí s `T.WATER` (molo). Přístav míří k vodě; stejně jako depa má `face` (směr vrat), tady směr mola. Kontrola se přidá do `canPlace()` v `buildings.js` jako větev `mode === 'port'` vedle `airport`.
- **Vodní vstup:** pole vody přímo před molem je „přístavní bod“. Z něj BFS po vodě startuje a v něm lodě přistávají. Přístav nemá žádné silniční ani kolejové vstupy; **napojení na silnici**: nákladní zastávka nebo nádraží blízko přístavu (stejný dosah jako u zastávek, `isNear`, `catchment`), takže se kamion vyloží do přístavu a loď dál. Lze použít stejné pravidlo „blízkost“ jako u nákladních zastávek (do 3 polí) – a stejný model přepravy `dropToStock` / `pickFromStock`, který už řeší předávání mezi vozidly přes sklad stanice.
- **Přístav = stanice:** vznikne záznam v `state.stations` s příznakem `port: true` (podobně `air: true`), druh `pax` i zboží (viz otázka 3). Loděnice (dok, „depo“ lodí) je součástí přístavu jako hangár u letiště: nákup lodi klepnutím na přístav (`buyShip(d)` jako `buyPlane(d)`).
- **Napojení na město a průmysl:** přístav u města bere cestující a poštu z domů v dosahu (`catchment`, jako osobní zastávka). U podniků: uhlí, dřevo, kámen se nakládají jako u nákladní zastávky (`SOURCE`), vykládají v přístavu u elektrárny, pily, cihelny (`SINK`). Nová pravidla produkce nejsou potřeba, jen přístav musí v `canPlace` projít kontrolou „blízko zdroje/spotřeby“ jako nákladní zastávka.

## 4. Loď

- **Pohyb:** pole po poli po vodě. Cesta = `bfs(sx, sy, isGoal)` s novou průjezdností `isWaterPassable(x, y)` (`state.map[y][x] === T.WATER`). K tomu se hodí rozšířit `bfs` o třetí režim (`'water'`) vedle `rail`; pozor, `bfs` má teď `rail` jako boolean, tak bude nejčistší předat průjezdnost a osu jako parametr (malá úprava, jinak se rozbije jedna z věcí). Šikmé tahy po vodě zatím ne, jen 4 směry, jinak se loď řezá o rohy břehu.
- **Rychlost a kapacita** (můj odhad, ladí se simulací): pomalejší než auto, větší než nákladní auto. Např. první parník `speed ≈ 0,05` pole za krok, `cap ≈ 60` kusů nebo míst, `cost` ≈ 3× nákladní auto. Pozdější modely rychlejší a větší.
- **Ekonomika:** stejný vzorec jako u aut (`RATE`, `busAtStop`), nový násobek `SHIP.fare` a `SHIP.runCost` (obdoba `AIR` v `config.js`). Provoz levnější na tunu, jízdné lehce vyšší za osobu kvůli „výletní“ plavbě. Nemělo by to platit za vzdálenost vzdušnou čarou, ale za skutečně ujetou, nebo za vzdušnou jako u aut dnes (zjistit v `busAtStop`/`unload`, ať se počítá stejně).
- **Příkazy:** stejné jako u vozidel (`orders`, `resolveOrders`, `curStop`, `nextStop`), jen s filtrem zastávek `port` (stejný trik jako `filter(s => !!s.air === isPlane(k))` u letadel v `trucks.js`).
- **Porucha:** lodě se zatím nerozbíjejí (jako letadla, `dailyTrucks`).
- **Mosty a lodě (důležité rozhodnutí):** řeka v Testovacím světě má dva mosty přes celou šířku. Když lodě mosty nepropustí, nikam neproplují. Doporučuju **v A mosty lodím povolit** (pole vody s mostem je pro loď průjezdné; kolize ani výška se neřeší). Pozdější vylepšení: nízký most blokuje velké lodě.
- **Kresba (`renderer.js`, jen čte stav):** trup z kvádrů (jako vozidla), nástavba (komín u parníku, kabina u motorové lodi), na hladině lehké vlnění (2–3 pruhy se sinusovým posunem podle `state.tick`), **kýlová vlna** za lodí: bílý klín za zádí, který se zmenšuje s rychlostí. Loď se kreslí při výšce hladiny 0 (+ malé houpání). Voda se animuje už dnes (`animWater`), kresba lodí se musí zapojit do stejného cyklu překreslení.
- **Model:** `{ id: 'ship_…', kind: 'ship', from, to, speed, cap, cost, run, info }` v `eras.js`. Skutečné historické modely (parníky na Vltavě a Labi apod.) by měl dodat samostatný agent s ověřením (nic nevymýšlím); do té doby „zástupný“ jako autobus K1.

## 5. Zapojení do stávajícího kódu

| Soubor | Co |
|---|---|
| `config.js` | `STATION_TYPES.port` (size, name), `COST.port`, `DEMOLISH_COST.port`, objekt `SHIP = { fare, runCost, … }`, kód budovy `B.PORT` |
| `eras.js` | modely `kind: 'ship'` (čistá data), případně text éry |
| nový `ships.js` | čisté funkce: `portGeom`, `isWaterPassable`, `waterPath` (nad `bfs`) |
| `pathfinding.js` | parametr průjezdnosti, ať `bfs` umí vodu |
| `trucks.js` | `isShip(k)`, `buyShip(d)`, `stepShip(k)` (krok po cestě, jinak `busAtStop`), úpravy `stationsOf` / `vehName` / `truckStatus` |
| `buildings.js` | větev `port` v `canPlace`, `ghost`, `confirmGhost`; zastávka do `state.stations` |
| `world.js` | `isWaterPassable` (nebo v `ships.js`) |
| `renderer.js` | kresba přístavu (molo, sklad), lodě (`drawShip`), vlnění a kýlová vlna; **pokud se kresba podkladu mění**, přidat do `chunkSig()` |
| `interface.js`, `depotui.js` | tlačítko Přístav v nabídce, panel lodi, nákup v přístavu |
| `generation.js` | po vygenerování terénu zkontrolovat, že existují aspoň dva břehy spojené vodou; jinak vykopat krátkou řeku (1–2 pole široká) mezi dvěma městy nebo hlásit „na mapě není voda pro lodě“ |
| `saves.js` | změna struktury stavu (nový typ budovy, vozidla, stanice) = **`VERSION` +1** a případně `UPGRADE` pro staré uložení |
| `testworld.js` | přístav na obou březích řeky (u Alfova a Betova), nebo u řeky vedle měst, plus nákladní loď |
| `changelog.js`, `README.md`, `ROADMAP.md` | záznamy při každém PR |

**Co znovu použít z letadel:** celou stavbu „zastávka + hangár“ (`buyPlane` ↔ `buyShip`), filtr stanic podle druhu, příznak `air` ↔ `port`, kreslení nad ostatními vozidly, `busAtStop` včetně výdělku, `AIR` konstanty (`fare`, `runCost`).
**Co z vozidel:** `bfs`, příkazy, `dropToStock/pickFromStock`, lodě ve výčtech (`vehName`, `truckStatus`).

**Test:** nový `tools/smoke-ship.js` podle `smoke-air.js` (stavba přístavů, nákup lodi, plavba tam a zpět, výdělek, uložení a načtení). Plus běh `smoke-testworld.js`. Při změně kresby snímek obrazovky v Playwrightu (loď na řece, vlnění, kýlová vlna).

**Pozor na Testovací svět:** řeka je 2 pole široká a mosty přes ni jsou přímo před přístavy. Pokud by lodě mosty neprojely, nastavit přístavy tak, aby plavba neprocházela mostem (v řece jsou dva mosty a žádná velká plocha vody), nebo mosty povolit (viz výše). Řeka je dost úzká, aby se dvě lodě míjely jen po jedné; v A je to vlastně fronta (lodě se mohou prolínat, jako se u aut v A neřeší srážky mimo křižovatky; ověřit v kódu `blockedAhead`).

## 6. Kroky po malých PR

1. **Přístav** (`config.js`, `buildings.js`, kresba, nástroj, uložení `VERSION` +1, Testovací svět). Bez lodí jen budova a stanice.
2. **Plavba:** voda v BFS (`pathfinding.js`, `ships.js`), `stepShip`, jedna zástupná nákladní loď, kresba lodi a vln, `smoke-ship.js`.
3. **Ekonomika a příkazy:** nakládka dřeva, uhlí, kamene a cestujících, výdělek, panel lodi, karta ⓘ.
4. **Modely:** ověřené historické lodě v `eras.js` (samostatné kolo s ověřením zdrojů).
5. **Generování vody:** záruka spojených břehů, případně volba „řeky/jezera“ v Nové hře.
6. **Doladění:** vyvážení, zvuk, bouře/nehody nikoli (zatím), README / ROADMAP / changelog.

Každý krok: aktualizace README + ROADMAP, záznam v `changelog.js`, `smoke-testworld.js` + `smoke-ship.js`, snímek obrazovky.

## 7. Co by loď NEMĚLA dělat (v rámci A)
- Neplout po souši, nekopat kanály, žádné moře ani počasí.
- Nerozbíjet se, neřešit výšku mostů, neměnit růst měst.
- Nepotřebovat žádné obrázky (vše z kódu).

## 8. K rozhodnutí (max 6)
1. **Souhlasíš s variantou A** (doporučeno), nebo chceš B (kanály) / C?
2. **Co nejdřív:** nákladní loď (uhlí, dřevo, kámen), nebo osobní (cestující, pošta)? Doporučuju **nákladní** (je jednodušší a smysluplná i bez měst).
3. **Přístav:** jeden společný (zboží i lidé), nebo zvlášť nákladní a osobní jako zastávky u silnice? Doporučuju jeden společný.
4. **Mosty:** smějí lodě pod mosty (doporučuju ano, jinak je Testovací svět nepoužitelný), nebo jen pod vysokými?
5. **Voda na mapách:** má generátor zaručit spojenou vodu (např. řeku mezi dvěma městy, doporučuju), nebo má hra jen hlásit, že voda nestačí?
6. **Začátek lodí v roce:** od 1930 (start hry), nebo od první historické lodě (ověřím v samostatném kole)? Doporučuju od začátku hry se zástupným modelem a pak nahradit ověřeným.
