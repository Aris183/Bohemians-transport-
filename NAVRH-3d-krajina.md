# 3D krajina: první etapa

Celá mapa jako skutečný 3D svět s volnou kamerou. Samostatná stránka `lab/svet.html`, běžná hra z ní nic nenačítá. Jde se v ní dívat, řídit čas, stavět silnice, koleje, mosty, tunely, zastávky, nádraží, depa, letiště, přístavy a elektřinu, upravovat terén, kupovat vozidla a řídit provoz. Z nástrojů 2D hry chybí semafory.

## Architektura
- **Stejná hra, jiné kreslení.** `lab/world3d/main.js` volá stejnou simulaci (`src/gameLoop.js`, jeden krok za 50 ms) nad stejným stavem (`src/state.js`). `src/main.js` ani `renderer.js` se nenačítají.
- **Měřítko:** 1 pole = 12 m, 1 stupeň výšky = 4,9 m. Osa X = x mapy, Z = y mapy, Y nahoru (`land.js`).
- **Bloky 16 × 16 polí** (`chunks.js`). Jeden blok = jedna síť (terén, cesty, stavby, vedení) a dvě sady stromů jako instance. Všechno sdílí jeden materiál a jeden „sešit“ vzorů (texture array), takže blok stačí nakreslit jedním voláním.
- **Podrobnosti v jedné síti:** trojúhelníky bloku jsou seřazené na dálku / základ / zblízka a podle vzdálenosti se kreslí jen část pole. Přepnutí nic nestojí. Les zdálky je zelený koberec, blíž jednotlivé stromy. Na mapě 256 se čtyři vzdálené bloky spojí do jednoho.
- **Přestavba po změně:** otisk bloku hlídá všechno, na čem vzhled závisí. Kontroluje se průběžně (do 2,5 ms na krok) a staví se jen změněné bloky (do 7 ms na snímek).
- **Vozidla** (`vehicles.js`): po každém kroku simulace se uloží poloha, sklon a směr každého vozu, mezi kroky se dopočítává. Oblouky, svahy, mosty a tunely mají stejnou geometrii jako koleje a silnice.
- **Modely** domů, podniků, stromů a vozidel jsou převedené popisy z pohledu z kabiny (`src/cab*.js`), ne druhá sada. Změna popisu se projeví i tady.
- **Letadla a vrtulníky** (`aircraft.js`) se staví z rozměrů, podle kterých je kreslí 2D mapa. Nový typ v `PLANES` nebo `HELIS` se tu objeví sám. Listy rotoru jsou instance, roztočený rotor a vrtule průsvitný kotouč.
- **Roční období** (`season.js`) jen mění čísla v materiálu, bloky se nepřestavují.
- **Klepnutí:** `Rig.pick()` vede paprsek do terénu a vrací pole, přesné místo v poli, výšku a jestli narazil do stavby.

## Stavění (`build.js`)
- `Rig.tool` dostane jeden prst (levé tlačítko), dva prsty zůstávají kameře. Tah → `dragPlan()` (`src/linetool.js`, společné s 2D mapou) → náhled; puštění → `commitLine()`. Pravidla, ceny ani hlášky ve 3D žádné vlastní nejsou.
- **Náhled** je jedna síť polí ležící na trojúhelnících terénu, podruhé slabě nakreslená i přes domy a les. Mřížka 15 × 15 polí okolo prstu. Bez zapnutého nástroje se nekreslí nic.
- **Bourání jednoho pole** zvýrazní celou stavbu, most nebo tunel (`inspectDemolish`), protože by zmizely celé.
- **Vidět hned:** `World3.rebuildNow()` po položení postaví změněné bloky ve stejném kroku (nejvýš 30 ms, zbytek má přednost v dalších snímcích). Naměřeno na mapě 256 v počítači s procesorem zpomaleným 4×: 20–50 ms včetně společné kontroly mapy. Na telefonu se neměřilo.
- **Nový nástroj** = řádek v `TOOLS`. Nástroje s potvrzením mají `place: true` (`place.js`), rohové `corner: true`.

## Mosty, tunely, terén a energie (`spans.js`, `corner.js`)
- **Trasa přes vodu:** `spanOf()` rozdělí rovný tah na souš a vodní úseky. Každý úsek posoudí `planBridge`, jako by les na trase už byl vykácený, takže cena i zákazy jsou přesně z hry. `buildSpan()` trasu i peníze ověří znovu a pak zavolá `commitLine` a `buildBridge` pro každý úsek. Vše, nebo nic.
- **Náhled** mostu používá stejný výpočet výšky jako hotový most (`deckProfile` v `land.js`), tunel rovnou podlahu mezi vjezdy. Obojí je druhý objekt `Tiles`, který prosvítá i pod terénem. Pole `at` v `Tiles` = vlastní výška, používá ho i náhled nového terénu.
- **Po úpravě terénu** se hned přestaví i sousední bloky (otisk stromů zná všechny rohy pole, otisk vedení výšku stožárů) a na kraji mapy i okolí za hranicí (`World3.edge()`).
- **Automatický tunel z tahu silnice: návrh, neuděláno.** Hra na svazích staví základy, takže tah přes kopec skoro vždy projde a tunel nemá kdy zaskočit: ze 2 436 přerušených tahů na pěti hornatých mapách by ho hra dovolila v 0 případech. Spolehlivá varianta: když tah vede přes kopec, nabídnout po puštění „Po povrchu / Tunelem“ s oběma cenami. Přidá ale jedno klepnutí při každé cestě přes kopec, proto až po schválení.
- **Barva proudu** (`powerview.js`): dráty zapíší do seznamu úseček stejné funkce `wire()` a `power()`, které kreslí blok krajiny, a vrstva nad krajinou je obarví podle `level` a `lineLevel`. Vidět je jen s otevřenou Energií, přepočítá se nejvýš dvakrát za sekundu.

## Zvuk a počasí (`sound3d.js`, `weather3d.js`)
- **Zvuk** rozhoduje jen `src/sound.js`; 3D svět mu přes `setEar()` řekne místo, hlasitost, stranu a sledované vozidlo. Nový zvuk nebo nahrávka ve hře se tak ve 3D ozve sama.
- **Kapky a vločky** leží v krychli před kamerou, která roste se vzdáleností kamery, takže hustota na obrazovce je pořád stejná. Procesor za snímek nastaví jen pár čísel.
- **Mlha** při dešti a sněžení zkrátí dohled až na polovinu a bloky za ní se nekreslí.
- **Měření** (počítač bez grafické karty, běžely i jiné testy; na telefonu se neměřilo): celý snímek za sucha před → po 56 a 53 → 53 a 60 ms (nízká), 73 a 75 → 77 a 75 ms (střední), tedy v rozptylu měření; práce programu 1,1–1,9 ms beze změny. Samotné vykreslení se sněžením proti vypnutému: 49 / 41 ms (nízká), 58 / 56 ms (střední).

## Provoz (`place.js`, `ops.js`)

- **Náhled stavby** je `state.ghost` z `src/buildings.js` se stejnými funkcemi jako ve 2D; `place.js` ho jen kreslí a přidává velká tlačítka. Šipky se řadí podle toho, kam pole na obrazovce opravdu leží.
- **Panely** jsou z `src/interface.js` a `src/depotui.js`. Logika ani texty se nekopírují: `initUI(page)` dostane od stránky několik funkcí. Prvky 2D lišty, které panely čekají, jsou v `svet.html` skryté v `#ui`. Vzhled je z `main.css` ve vlastní vrstvě (`@layer`), takže pravidla ze `svet.css` mají přednost.
- **Trasa** (`src/route.js`) se přepočítá, jen když se změní výběr, příkazy nebo síť. Úsek, kudy se projet nedá, je červený a přerušovaný.
- **Klepnutí** ruší náhradní klik prohlížeče (`touchend` v `camera.js`), jinak by stisklo i tlačítko panelu, který se pod prstem právě otevřel.

## Letiště, přístavy a vodojem
- **Náhled celé stavby:** `ghostSite()` v `objects.js` postaví letiště, heliport nebo přístav stejnou funkcí `station()` jako hotový blok krajiny, jen do vlastní sítě. Druhá sada tvarů není. Přístav přidá pole lodi (`dock`) a ⟳ jen tam, kde má `canPlace` víc stran.
- **Kamera a panel:** `Rig.off` posune střed obrazu do volného místa vedle otevřeného panelu (`setViewOffset`), takže sedí i klepnutí a popisky. Zapíná se jen při sledování vozidla.
- **Letadlo v hangáru** se nekreslí, ale má polohu, aby na něj kamera nejela do rohu mapy. **Ponor lodi** se při překládce mění plynule, ne skokem.
- **Trasa lodi** používá `waterPath` z `src/ships.js`.
- **Noviny a nápověda** (`press.js`) se importují až při prvním otevření nebo na Nový rok.

## Naměřené hodnoty
Mapa hornatá, hodně měst a podniků, záběr 844 × 390. Volání a trojúhelníky včetně stínů. Měřeno v počítači se softwarovým kreslením; **na skutečném telefonu se neměřilo**.

| Mapa | Kvalita | Zblízka (140 m) | Výchozí (420 m) | Celá mapa |
|---|---|---|---|---|
| 64 | střední | 31 volání, 133 tis. | 61 volání, 123 tis. | 39 volání, 73 tis. |
| 128 | nízká | 42 volání, 119 tis. | 47 volání, 79 tis. | 67 volání, 119 tis. |
| 128 | střední | 77 volání, 215 tis. | 99 volání, 211 tis. | 67 volání, 119 tis. |
| 128 | vysoká | 79 volání, 309 tis. | 138 volání, 402 tis. | 91 volání, 164 tis. |
| 256 | střední | 96 volání, 254 tis. | 110 volání, 349 tis. | 77 volání, 439 tis. |

- Stavba bloku průměrně 1–3 ms, nejhorší 30 ms (první blok, než se program zahřeje, na vytíženém stroji). Přestavba po změně jednoho pole: 1 blok, 1–1,5 ms, vidět je do 0,5–1,5 s.
- Práce programu na snímek (bez grafické karty) 2–6 ms, celá mapa 256 zhruba 11 ms.
- Cíl 150 volání je splněný všude. Cíl 300 tis. trojúhelníků je na mapě 256 překročený při pohledu na celou mapu a ve vysoké kvalitě (novější čísla níže).

### Měření plynulosti (před → po)
Stejný stroj bez grafické karty, zpomalený procesor 4×. **Platí jen poměr před/po, ne hodnoty pro telefon.** Tis. trojúhelníků (volání):

| Záběr | střední | vysoká |
|---|---|---|
| Testovací svět, 140 m | 126 (112) → 72 (79) | 221 (126) → 78 (82) |
| Testovací svět + 120 aut, 420 m | 489 (158) → 115 (117) | 1244 (182) → 120 (118) |
| Testovací svět + 120 aut, 60 m | 577 (87) → 131 (98) | 1206 (168) → 180 (96) |
| Mapa 256, 140 m | 277 (90) → 230 (90) | 334 (100) → 244 (100) |
| Mapa 256, 420 m | 288 (98) → 240 (98) | 484 (181) → 347 (181) |
| Mapa 256 celá | 458 (67) → 382 (67) | 458 (71) → 382 (67) |

- **Příčina záseků:** podrobný model auta (~4 500 trojúhelníků) se stavěl v hlavním vlákně, na zpomaleném procesoru 85–90 ms na každou podobu (typ × zboží × zatížení), a to v každém kroku, dokud nebyly všechny hotové. Navíc stačilo jedno blízké auto a podrobně se kreslila všechna téže podoby, i mimo záběr, a ještě jednou do stínů. Překlad shaderů to nebyl (během jízdy žádný nový nevznikl).
- **Automatická kvalita** dřív počítala průměr za sekundu, takže jeden lepší úsek počítadlo vynuloval, a po ručním přepnutí a novém otevření hry volbu zapomněla. Teď `autoq.js` (medián, 24/45 snímků, nejvýš dva pokusy na stupeň).

## Co chybí, aby 3D nahradilo 2D mapu
1. Semafory (připravují se zvlášť).
2. Ukazatele z mapy: zóny, chybějící proud, bubliny s výdělky, minimapa.
3. Noc, provoz osob na nástupištích a další novinky, které přibývají ve 2D.
4. Podrobnější modely zblízka (stroje z `lab/models`), dnes se používají jednodušší tvary z kabiny.

## Další etapy (návrh)
1. **Měření na telefonu** a doladění kvality. Bez něj nemá smysl přidávat.
2. **Stavění ve 3D:** krok 1 (silnice, koleje, bourání) a krok 2 (zastávky, nádraží, depa, nákup a řízení vozidel, zprávy) a krok 3 (mosty, tunely, terén, elektřina) a krok 4 (letiště, heliporty, přístavy, vodojem, noviny a nápověda) hotové. Dál semafory.
3. **Řízení auta a pilotování letadla:** simulace ručního řízení, nárazů, vody a závor už je ve hře (`src/drive.js`, `wreck.js`) a 3D krajina ji kreslí (auto mimo silnici, potápění, vyvrácené závory). **Hotovo:** pohled z kabiny, zezadu a volná kamera, pedály, úplná kontrola a přístroje (`ride.js`), společné s 2D (`driveui.js`). Zbývá pilotování letadla a kormidlování lodi, na to potřebuje simulace vlastní řízení (ve 2D taky není). Terén (`groundY`) i jízdní plocha (`rideY`) jsou připravené jako funkce bez alokací.
4. Rozhraní hry už je pro 2D i 3D společné (panely). Zbývá volba „2D / 3D“ v nastavení.

## Rizika
- **Výkon a zahřívání telefonu.** Pojistka: kvalita se sama sníží, když je pod 24 snímků za sekundu (`autoq.js`), a jde zvolit ručně.
- **Paměť** na mapě 256: podrobné sítě všech bloků zůstávají načtené. Kdyby to nestačilo, vzdálené bloky půjde zahazovat.
- **Dvojí údržba:** nová stavba ve 2D se ve 3D sama neobjeví, musí dostat tvar (`objects.js`) a řádek v otisku bloku (`chunks.js`).
- Mosty mají ve 3D nižší oblouk než na 2D mapě; ve skutečném měřítku by byly hrbaté.
