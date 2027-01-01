# Bohemian Transport

Dopravní strategie inspirovaná hrou OpenTTD. Běží přímo v prohlížeči a je určená hlavně pro hraní na telefonu (Android) na šířku.
Celá hra je napsaná v čistém HTML, CSS a JavaScriptu. Nepoužívá žádné knihovny ani obrázky: vše se kreslí kódem na `<canvas>`.

**V jaké fázi hra je:** raný prototyp. Hraje se se dřevem a prkny, třemi druhy vozidel (nákladní auto na dřevo, nákladní auto na prkna a autobus) a jednou dvojicí podniků (lesní těžba a pila). Prkna se vozí do měst a pomáhají jim růst, mezi městy jezdí autobusy s cestujícími.
Podrobně v [ROADMAP.md](ROADMAP.md): co je hotové, co je rozpracované, známé chyby a plány.

## O co ve hře jde

- Začínáš v roce 1918 (vznik Československa) s 25 000 Kč na náhodně vytvořené mapě (tráva, les, voda).
- **Hraje se ve 3D světě** (`lab/svet.html`). Hlavní menu je v kořeni (`index.html`): **Pokračovat** otevře naposledy hranou hru, **Nová hra** a **Uložené hry** vedou také do 3D. **Záložní 2D mapa** je stejná hra nakreslená ploše pro slabé telefony a prohlížeče bez WebGL 2; nové věci do ní nepřibývají. Podrobně `NAVRH-hlavni-3d.md`.
- **Nová hra** nabídne **Příběh** (úkoly a velké stavby od roku 1918, vždy na Československu 2048 × 1024; další období se odemkne po dohrání předchozího, `played()` v `gamelist.js`) a **Volnou hru**. V té vybereš mapu: Česko (1024 × 1024), Slovensko (1024 × 512) nebo Československo (2048 × 1024) s opravdovým terénem, řekami, městy, průmyslem a pevnou velikostí, nebo náhodnou. U náhodné zvolíš **velikost mapy** (256, 512 nebo 1024 polí na stranu, `MENU_SIZES`; ostatní velikosti v `MAP_SIZES` zůstávají kvůli starším hrám a testům), **krajinu**, **vodu** (Skoro žádná / Středně / Hodně / Ostrovy; `WATER_COUNTS` v `config.js`) a **počet měst** (Žádná / Málo / Středně / Hodně) a **průmysl** (Málo / Středně / Hodně, tj. na mapě 128 × 128 asi 14 / 28 / 56 podniků; `INDUSTRY_COUNTS` v `config.js`) a **konkurenci** (Vypnutá / Klidná / Tvrdá), pak stiskneš **▶ Začít**. Na větší mapě je víc lesních těžeb, pil a měst (na každých 64 × 64 polí 1 / 2 / 4 města).
- **Domy** mají víc detailů: komíny, dveře s rámem a schůdkem, okna s rámy a okenicemi, květiny, ploty, keře, markýzy obchodů, balkony, nárožní kameny, římsy a střešní nástavby činžáků, hodiny a hřbitůvek u kostela. **Nový styl:** tašky na střechách s hřebenáčem a okapem, zapuštěná okna s parapetem a sloupkem, komíny s hlavicí. **Kostel** má portál a okna s půlkruhovými oblouky, žaluzie a oblouk ve zvonici, římsu pod věží a schodišťovou věžičku (válec s kuželovou střechou). **Činžák** má nárožní pilastry, sokl, okna posledního patra s oblouky, okapovou rouru a na střeše vodní nádrž a odvětrání (válce). Dům na svahu stojí na **kamenné opěrné zdi** přes celé pole: spodek zdi sleduje terén po hranách pole (navazuje na sousední svah), nahoře je rovná štěrková plocha. Detaily se při oddálení nekreslí.
- **Města** mají skutečná česká jména a různou velikost: od vesnice s pár domky po velké město s činžovními domy a kostelem. Nad městem je jméno a počet obyvatel. Silnice měst můžeš používat (napojit na ně svou silnici, jezdit po nich), neplatíš za ně údržbu a výmoly na nich nevznikají. **Ulici města** jde zbourat za 120 Kč a −30 hodnocení za pole (`townwork.js`, čísla `RATING.street*`): buldozerem po jednom poli nebo rovným tahem začatým na ulici, nejvýš 12 polí za 3 měsíce a jen s hodnocením aspoň −200. Ulici, která spojovala dvě jiné, město po dvou letech obnoví, pokud je místo volné. **Města rostou** (viz níže).
- **Náměstí a návsi (`squares.js`, jen nové mapy):** města a městyse mají uprostřed náměstí (pole `B.PLAZA`, čtvercové nebo podélné podle velikosti) s okružní ulicí, radnicí, kostelem a souvislou řadou domů, vesnice často náves (podélnou nebo čtvercovou) s kapličkou a rybníčkem nebo studnou a křížem. Zjistí se z `town.sq`. Náměstí nejde zastavět ani zbourat, ulice kolem ano jako každá jiná. Nároží, výšku domů a pozdější stavby (hasičárna, sokolovna) hlídají `mayRise`, `newType` a `civic`.
- **Praha (`praha.js`):** na každé nové mapě s městy právě jedna, vždy město číslo 1. Má Týnský chrám, Staroměstskou radnici s orlojem, Pražský hrad na kopci, Prašnou bránu, Národní divadlo, Petřínskou rozhlednu, vysílač (staví se od 1985, dřív je tam park) a přes vodu Karlův most, když je kudy. Na co není místo, to se vynechá. Volba Města „Žádná“ Prahu ani hrady nestaví.
- **Suchdol nad Lužnicí (`suchdol.js`, tvary `lab/world3d/suchdol3d.js`):** na každé nové mapě s městy právě jednou, hned po Praze a navíc k počtu měst. Půdorys je zjednodušený podle skutečné mapy: křižovatka u kostela sv. Mikuláše, hlavní ulice odtud ke škole, souběžná ulice s domky, řada dvorců, náměstí s radnicí a kinem, silnice k mostu na Tušť s kaplí. Když terén nedovolí, plán se otočí nebo zrcadlí; bez vhodné vody most chybí, na mapě 64 je plán menší a podniky v cestě se přestěhují. Volný pruh pro trať a místo 2 × 2 pro sídlo firmy (`town.free`, ukládá se s městem) město `FREE_YEARS` let nezastaví. Podle roku se mění škola (1923), hotel (1933–2018, pak samoobsluha), kino a sklárna. Odhady (kino 1960, sklárna do `GLASS_END`, rozměry) jsou v kódu označené, tvar a barvy kostela má na jednom místě konstanta `KOSTEL`.
- **Stavby měst (`cities.js`, tvary `lab/world3d/cities3d.js`):** město daného jména dostane na nové mapě svou stavbu: Liberec Ještěd (od 1973, dřív vyhlídka), Ostrava Dolní Vítkovice, Kutná Hora sv. Barboru, Brno Petrov, Olomouc sloup, Plzeň bránu Prazdroje, České Budějovice Černou věž, Hradec Králové Bílou věž, Pardubice Zelenou bránu, Jičín Valdickou bránu, Zlín správní budovu Baťa, Karlovy Vary Mlýnskou kolonádu, Cheb Špalíček, Štramberk Trúbu, Opava Hlásku, Lednice zámek s minaretem, Žďár nad Sázavou Zelenou horu, Mikulov, Děčín, Kroměříž a Litomyšl zámek, Třebíč baziliku, Karviná šikmý kostel, Domažlice šikmou věž, Mariánské Lázně kolonádu, Luhačovice Jurkovičův dům, Most přesunutý kostel (od 1975), Klatovy Černou věž, Tábor Kotnov, Poděbrady a Třeboň zámek; České Budějovice mají Černou věž, modrou radnici a Samsonovu kašnu. Nesedí-li terén, stavba se vynechá. Velká města dostávají velká jména, vesnice jména vesnic (`namer`). Nová stavba = řádek v `CITIES` a `SIGHTS` a tvar v `cities3d.js`.
- **Hrady a turisté (`castles.js`, seznam a texty `sights.js`):** 2 až 4 na mapu, sedm druhů (Karlštejn, Trosky, Bezděz, Křivoklát, Kost, Hluboká a zámek Krumlov u města), většina osamoceně na kopci. Osobní zastávka u hradu má jako „město“ záporné číslo hradu. Turisté (`base` × sezóna × doba) čekají v městech, odkud k hradu něco jezdí, po 3 dnech se vracejí a platí běžné jízdné. Panel ukáže počet návštěvníků. Měřeno: autobus na 40 polí z města se 480 obyvateli v dosahu se u velkého hradu splatí zhruba za rok, na 20 polí za dva; krátká linka k malému hradu nebo z malého města se zaplatí jen pomalu.
- **Slovenské hrady (jen mapa Československa):** Spišský, Oravský, Bojnický zámek, Děvín a Bratislavský hrad (do 1967 vyhořelý). Záznam v `CASTLES` má `sk: true`, poloha je `SLOVAK_CASTLES` v `slovensko.js`, umístění `atReal` v `castles.js` (nejvýš 13 polí od skutečného místa, smí těsně k městu), tvary `lab/world3d/castlessk3d.js`. Podklady a co je neověřené: `NAVRH-slovenske-stavby.md`. Test: `tools/smoke-slovensko.js` (se složkou jako parametrem vyfotí slovenské hrady vedle českých; v Testovacím světě na ně není místo).
- **Hráze přehrad (`hraze.js`, `lab/world3d/dam3d.js`):** po načtení terénu skutečné mapy najde `raiseDams()` u každé přehrady ze `SITES` rovné místo napříč tokem, zvedne všechnu vodu proti proudu a s ní krajinu (`floorAt()` = místní hladina, nahrazuje „řeka je v nule“). Skok terénu smí být jen na polích hráze. `state.walls` = seznam hrází, `damStage()` = peřeje, 4 kroky stavby, hotovo. Rybník těsně u zvednuté řeky se zvedne s ní. Po hotové hrázi položí `layCrown()` ulici na základu o úroveň výš, než je nádrž (`crownAt()` v `zones.js`): jezdí se jen podél, zbourat nejde. Řeka, která přitéká z okraje mapy, se zvednout nedá (Hrušov).
- **Slovensko (`skdata.js`, 1024 × 512) a Česko (`cesko2data.js`, 1024 × 1024):** druhy `sk` a `cesko2`, ve hře `state.real` = `sk` a `cesko`. Vyrobí je `python3 tools/mapa.py složka náhled.png sk` (nebo `cesko2`), každou asi za minutu a půl. Pole má 438 a 410 metrů. Slovensko má sever podél delší strany jako Československo, Česko v rohu mapy. Co na kterou mapu patří, říkají `onCzechia()` a `onSlovakia()` v `cesko.js`, sousedy `neighbour()` v `power.js`. Hlídá je `tools/smoke-mapask.js`. Staré Česko 512 × 512 (`ceskodata.js`) zůstává pro starší hry.
- **Československo (`csr2data.js`, 2048 × 1024):** v menu druh `csr2`, ve hře je `state.real = 'csr'` a data se poznají podle velikosti mapy. Vyrobí ho `python3 tools/mapa.py složka náhled.png csr2` (asi 2 minuty). Naměřeno na počítači: vznik 16–18 s, 303 MB dat hry, uložená hra 0,45 milionu znaků.
- **Řeky níž než krajina (`raiseLand()` v `generation.js`):** voda zůstává na hladině 0, na konci generování se vše v její výšce zvedne na 1. Pole u vody jsou svažitý břeh, stavby na nich drží `fnd = 2` (nábřeží), mosty měst mají `base` 1. `planBridge()` posune konce mostu na rovinu za břehem (`bankOut`), přístav a kopání srovná `planBank()` a `planDig()` v `terraform.js`.
- **Jednosměrky (`oneway.js`, `lab/world3d/oneway3d.js`):** směr drží mřížka `state.way` (0 = oběma, 1–4 = východ, jih, západ, sever), do protisměru nepustí `mayGo()` v `bfs`. Celá vozovka má dva pruhy, `overtake.js` proto nehlídá protijedoucí. Dvě vedle sebe spojí `twins()` ve čtyřproudovou silnici. Hráč sám smí v protisměru řídit.
- **Zastávka u cesty (`lab/world3d/apron.js`):** chodník s obrubníkem a rozšířený vjezd, mezi poli téže plochy nic. V rohu křižovatky má pole jediný vjezd (`sideway()` u `roadJoined` ve `world.js`, platí pro auta i kreslení): ze silnice po ose x. Oba vjezdy zůstanou, když je u rohu jednosměrka nebo silnice nenavazuje. Hlídá `tools/smoke-roh.js`.
- **Chodníky (`sidewalk.js`, `lab/world3d/pavement.js`):** má je ulice, kolem které je v okolí 5 × 5 polí aspoň 9 staveb města. Nic se neukládá, `pavedAt()` je i v otisku bloku (`sign()`).
- **Volně řízené auto v provozu (`freeahead.js`):** auto na trase měří mezeru k volnému autu po dráze svého pruhu (`laneAhead()`), i v oblouku, ne rovně před čumák.
- **Potvrzení (jen 3D svět):** bourání se potvrzuje vždy, silnice a koleje od `LONG` polí (`confirm()` v `lab/world3d/build.js`, panel `askYes()` ve `spans.js`, co zmizí `razeInfo()` v `buildings.js`).
- **Rozestupy měst:** na náhodných mapách od 256 polí hledá `findSite()` v `towns.js` místo aspoň `SPREAD` průměrné vzdálenosti od ostatních měst (když není, postupně méně). Na skutečné mapě volba „Dál od sebe“ (`apart`) nechá kolem měst `APART` polí (`cesko.js`).
- **Hrady jen na skutečné mapě (`hrady.js`, tvary `lab/world3d/hrady3d.js`):** Konopiště, Zvíkov, Orlík, Český Šternberk, Kunětická hora, Pernštejn, Bouzov a Helfštýn. Mají zeměpisnou polohu `geo`, umístí se po původních hradech na nejbližší vhodné místo a náhodné mapy je vynechávají (`kinds` v `castles.js`), takže se nezměnily. Tvary a barvy jsou z obecné znalosti siluet, s fotkou zatím **neporovnané**. Test: `tools/smoke-hrady.js`.
- **Sněžka a lanovka (`hory.js`, `lab/world3d/lanovka3d.js`):** poslední krok nové velké mapy (Česko 1024, Československo) zvedne okolí vrcholů z `PEAKS` nad strop výšek v datech. Všechno postavené, voda a pruh kolem nich zůstane, kde je, takže se města ani řeky nehnou. Nad `TREES_TO` neroste les, od `ROCK_FROM` je kámen, nad `FIELDS_TO` nejsou pole (`config.js`). Pec pod Sněžkou je středisko v `hrady.js` (`resort` = nejmenší mapa), turisté do ní jezdí jako na hrad od roku 1949; stojí asi o 10 polí jižněji než doopravdy, ať se vejde svah. Lanovka je jen vzhled a neukládá se, jezdí podle roku. `vyhled3d.js` je obecné rozhlížení z místa nebo ze sedačky.
- **Rozhledny (`hory.js`, tvary `lab/world3d/rozhledny3d.js`, výhled `rozhled3d.js`):** Kleť, Libín, Praděd (1912 až 1959 kamenná věž, od 1980 vysílač), Děčínský Sněžník, Štěpánka, Diana a Kraví hora. Nová = řádek v `PEAKS`, `SIGHTS`, tvar v `ROZHLEDNY3D`, ochoz v `DECK` a klíč ve `VIEWS` (`sightinfo.js`). Názvy v dálce (nejvýš 8) vybírá `vyhled3d.js`, zakryté kopcem vynechá. Podoba věží je zjednodušená, u Kraví hory neověřená.
- **Nápověda nástrojů (`lab/world3d/tips3.js`):** po výběru nástroje jedna věta do 60 znaků s cenou (tabulka `SHORT`), celý popis (`help` v `build.js`) až po ⓘ.
- **Výuka (`lab/world3d/vyuka3d.js`):** osm kroků k prvnímu výdělku, nabídne se v první nové hře a potom je v ☰. Vybere nejsnazší dvojici měst (`easyPair`), krok se pozná ze stavu hry, správnému tlačítku přidá třídu `vyon` (bliká). Nic neukládá. Nový krok = řádek ve `STEPS` (věta, kdy je hotový, co má blikat, co ukázat na mapě).
- **Silničáři v zimě (`lab/world3d/sypace3d.js`):** nejvýš 5 sypačů na silnicích do 38 polí od kamery, když leží sníh. Jen vzhled: simulace o nich neví a neukládají se. Před vozidly uhýbají ke krajnici, za stojícím počkají, na přejezdu čekají na závory. Nejezdí v nízké kvalitě, s vypnutým počasím a z velké výšky. Podoba podle doby (do 1949, do 1989, potom) je odhad.
- **Lednicko-valtický areál (`areal.js`, tvary `lab/world3d/areal3d.js`):** poslední krok nové velké skutečné mapy vloží na volnou rovinu tři rybníky a čtyři drobné stavby (minaret, Janohrad, Rendez-vous, kolonáda na Reistně), nic jiného nepohne. Zámek Valtice je v `hrady.js` (`min` = nejmenší mapa). `solo: true` u zámku Lednice znamená, že minaret stojí zvlášť; ve starších hrách zůstává součástí zámku. Velikost rybníků je odhad.
- **Památky (`sights.js`):** `state.sights`, pole `B.SIGHT`. Nejdou zbourat. Nová stavba = řádek v `SIGHTS` a tvar v `lab/world3d/sights3d.js` (hrady `castles3d.js` a `hrady3d.js`), 2D mapa ukáže jen jednoduchý kvádr. Letadla nad vysokými věžemi ve 3D plynule nastoupají (`towerLift`). Test: `tools/smoke-cesko.js`.
- **Růst měst:** město roste samo, jen pomalu. Zrychlí ho tři skupiny (`GROWTH_GROUPS` v `config.js`) a z každé stačí jedna věc: 🚌 **Doprava** (cestující nebo pošta), 🍞 **Zásobování** (jídlo, voda, pivo, víno nebo výrobky) a 🧱 **Stavby** (prkna nebo cihly). ⚡ Elektřina je malý bonus. Nic není povinné; panel města ukáže u každé skupiny, co se právě vozí a čím jde růst zrychlit.
  - **Tempo je podle OpenTTD (rychlost „Normal“):** bez obsluhy přibude krok růstu asi za 1200 dní, s autobusy za 60–120 dní, s jednou věcí z každé skupiny za 28–45 dní (28 je nejrychlejší tempo; větší dodávky ho trochu zrychlí, další druhy nejsou potřeba). Za každých 50 domů se čas ještě zkrátí (na polovinu, třetinu…). Novým domem je asi 60 % kroků, ostatní jsou přestavby a ulice.
  - Krok růstu buď postaví **nový dům** u ulice města nebo u hráčovy silnice v poloměru města (u středu spíš větší), nebo **přestaví** menší dům na větší (chalupa → domek → patrový dům → činžák). **Činžáky (nejvyšší typ domu) potřebují skupinu Stavby:** nový činžák ani přestavba na něj nevznikne, dokud město v poslední době nedostává prkna **nebo** cihly. Domy do patrového domu rostou i bez nich, už postavené činžáky zůstanou stát. Hranice je `BRICK_HOUSE` v `config.js`, pravidlo v `growth.js` (`growTown`).
  - Město nekácí les a nestaví na vodě, mostech ani u podniků. Když přeroste do větší kategorie, hra to ohlásí. Od velikosti „město“ dostane kostel.
  - **Sídliště** (`src/estates.js`): od roku 1957 se paneláky staví jen v 1 až 3 čtvrtích na kraji města (`t.est`), jinde zůstanou činžáky a rodinné domy. Pět druhů (nízký, dlouhý, věžák, stupňovitý, s obchody), nejvýš dva stejné vedle sebe, každé čtvrté pole je trávník, hřiště, klepadla, parkoviště nebo garáže. Obyvatele druhů určuje `KINDS`. Ve starších hrách paneláky zůstanou, jen dostanou nové tvary. Tvary: `lab/world3d/panels3d.js`.
  - **Nádražní budova** (`src/nadrazi.js`, tvary `lab/world3d/nadrazi3d.js`): hra najde volnou rovnou trávu podél nádraží a budovu tam jen nakreslí. Neukládá se, nic nestojí a stavbě nepřekáží; město na jejím místě dům nepostaví. Podoba je podle roku stavby (`st.built`): do 1925 ve starém rakouském stylu (čtvrtina cihlová), do 1948 funkcionalistická, pak betonová, od 1991 opravená. Zastávka do 2 polí má domek nebo čekárnu, 3 pole budovu, 6 polí nebo 3 koleje budovu s křídly. Skladiště stojí do roku 1969 a vodárna do 1974.
  - **Poloměr města roste s ním:** když skoro není kam stavět, město prodlouží konec některé ulice o 2–4 pole od středu, nebo z rovného úseku ulice odbočí **novou boční ulicí** (3–5 polí, od sousedních ulic odstup aspoň 3 pole, takže vznikají bloky domů). Poloměr se zvětší (nejvýš na 16). Při přerostení do větší kategorie se poloměr zvětší hned. Ulice se nespojí s jiným městem a nejdou do vody.
  - **Co se počítá:** tabulka `NEEDS` v `config.js` (skupina `group`, množství pro jeden stupeň `step`). Zboží se vozí na nákladní zastávku nebo nádraží u města, voda do vodojemu.
  - Panel domu ukazuje potřeby města (✅ / ❌) a odhad do dalšího kroku.
- **Cestující:** domy do **3 polí** od osobní zastávky posílají na zastávku lidi, kteří chtějí do **jiného města** (víc do velkých a blízkých). Měsíčně přijde asi 1 cestující na každých 8 obyvatel (od 0.121 polovina toho co dřív, `PAX_PER_POP` = 16 na ekonomický krok) v dosahu, na zastávce jich čeká nejvýš 100. Při stavbě osobní zastávky ukáže náhled modrou plochou dosah a v hlášce počet obyvatel. Panel zastávky ukazuje, kolik lidí čeká a kam chtějí. Odvezou je **autobusy** (viz Autobus níže). Po jednom městě jezdí městské linky (viz Městská doprava).
- Krajina: **Rovina** (mírné vlny, nejvýš 2 výšky), **Mírné kopce** (nejvýš 4 výšky) nebo **Hory** (nejvýš 8). Voda je vždy dole v údolí a zabírá asi 10 % mapy (`WATER_LEVEL` v `config.js`).
- **Na kopcích (základy jako v OpenTTD):** silnice a koleje po svahu ve směru stoupání jedou po svahu. **Napříč rovným svahem** (vodorovně po svahu), a také zastávky, nádraží a depa na rovném svahu se pole srovná na plošinu ve výšce nejvyššího rohu, kolem je opěrná zeď a stavba stojí příplatek **30 Kč za každý zvednutý roh** (cena je v náhledu). Základ jde i na rohu (jeden zvednutý roh) a na šikmém svahu, pokud se rohy pole liší nejvýš o 2 výšky (dřív se taková pole při tažení tiše přeskočila a v koleji vznikla mezera). Nástupiště nádraží leží na jedné plošině (základ nejvýš o 2 výšky). Město samo staví stále jen na rovině a mírném svahu. Konec mostu musí být na rovině nebo na svahu ve směru mostu. **Přes šikmý svah** (`roadslope.js`) si silnice i kolej spočítá výšky celé čáry předem: z plošiny na plošinu vede plynulá rampa s opěrnou zdí nebo náspem a na hotovou silnici i kolej se napojí ve stejné výšce, případně srovná i pár sousedních polí. Když plynule nejde ani tak, stavba se odmítne. Stejně staví města, soupeři a zátěžový svět; staré schody se srovnají při nahrání hry (`healAll`). Do kopce jede auto pomaleji (70 % rychlosti).
- Na mapě stojí **lesní těžba** (kácí okolní les a hromadí dřevo) a **pila** (dřevo zpracuje na prkna).
- Dvojice **uhelný důl** (3×3) a **elektrárna** (4×4): důl těží uhlí z **vyčerpatelného ložiska**, uhlí se veze autem (⚫ Uhlí) nebo vlakem (vagón na uhlí) do elektrárny, která ho spaluje (panel ukazuje vyrobené MWh; proud se zatím nerozvádí).
- Dvojice **lom** (3×3) a **cihelna** (4×4): lom těží **nevyčerpatelně** kámen (sklad nejvýš 300 ks, plný lom netěží), kámen se veze autem nebo vlakem (🪨 Kámen) do cihelny, ta z něj vypaluje **cihly** (1 : 1, sklad nejvýš 300 ks) a ty se vezou (🧱 Cihly) do **města**, kterému zrychlí růst (potřeba „Cihly“ vedle prken). Sazby: kámen 29 Kč, cihly 42 Kč za kus × koeficient vzdálenosti. Bez nakládací zastávky lom netěží. Lom i cihelna se dají vylepšit na 3 úrovně jako ostatní podniky. Auta na kámen a cihly i vagóny (🪨, 🧱) koupíš v depu. Ve hře je lom jako skalní stěna v terasách s jeřábem, cihelna jako cihlová hala s komínem a sušárnou.
- **Voda: studny a vodojem.** Po mapě jsou rozmístěné **studny** (2×2, nevyčerpatelné, sklad 300 ks, bez nakládací zastávky nic netečou; nejdřív poblíž vody). Ve městě postavíš nástrojem **🚰 Vodojem** (Infrastruktura → Vodojem, 1500 Kč, 1×1, na rovnou volnou trávu ve městě, jeden na město) vodojem se skladem 200 ks. Vodu (💧) ze studny vozí auta nebo vlaky také na chmelnici (nepovinné zalévání), nebo na zastávku nebo nádraží do 3 polí od vodojemu, město z vodojemu denně odebírá podle počtu obyvatel (≈ 1 ks na 120 obyvatel za den); dokud odebírá, má splněnou skupinu Zásobování. Plný vodojem další vodu nepřijme a nezaplatí (zbytek zůstane na autě). Sazba vody je 34 Kč za kus × koeficient vzdálenosti. Vodojem jde zbourat buldozerem. Ve hře je studna kamenný kruh se stříškou, korytem a čerpací boudou, vodojem ocelová nádrž na nohách (šedá, když je prázdná). Auta (💧) a cisternové vagóny koupíš v depu.
- Dvojice **farma** (3×3) a **mlýn** (4×4): farma **nevyčerpatelně** pěstuje obilí (sklad nejvýš 300 ks, bez nakládací zastávky nic neroste), obilí (🌾) se veze autem nebo vlakem do mlýna nebo do pivovaru, mlýn ho mele na **jídlo** (1 : 1, sklad nejvýš 300 ks) a jídlo (🍞) se veze do **města**, kterému zrychlí růst (skupina Zásobování). Sazby: obilí 29 Kč, jídlo 42 Kč za kus × koeficient vzdálenosti (stejně jako kámen a cihly). Farma i mlýn se dají vylepšit na 3 úrovně. Auta a vagóny na obilí a jídlo koupíš v depu. Ve hře je farma stodola se silem, polem a kopkou slámy, mlýn věžová větrná zatáčka s točícími se křídly a sýpkou s pytli.
- Trojice **železný důl** (3×3), **huť** (4×4) a **továrna** (4×4): důl nevyčerpatelně těží rudu (🟤, sklad 300 ks, bez nakládací zastávky nic netěží), huť taví **rudu s uhlím** na ocel (1 ruda + 1 uhlí = 1 ocel, oba vstupy musí dorazit; uhlí vozíš z uhelného dolu, vstup je omezený na 300 ks), ocel (🔩) se veze do továrny, ta z ní vyrábí **výrobky** (📦), které se vozí do **měst** a zrychlují růst (skupina Zásobování). Sazby: ruda 30 Kč, ocel 38 Kč, výrobky 42 Kč za kus × koeficient vzdálenosti. Všechny tři se dají vylepšit na 3 úrovně, auta a vagóny koupíš v depu. Od roku 1992 (`IRON_END`, konec dolu Měděnec) na nové mapě důl není a rudu nabízí hraniční nádraží, odkud ji vozí jen vlak; stojící doly těží dál.
- **Chmelnice (3×3), pivovar (4×4) a vinohrad (3×3), `brewery.js`, kresba `breweryart.js`:** chmelnice pěstuje chmel (🌿) i bez vody; s vodou ze studny (nádrž 100 ks) dá o polovinu víc. Pivovar vaří z chmele a obilí pivo (🍺, 1 + 1 = 1) do měst. Vinohrad se sklepem dává víno (🍷) rovnou do města a bývá na jihu mapy, nejraději ve svahu. Chmel a réva se kreslí podle ročního období, v zimě jsou holé. Rozmístění: celkový počet podniků na mapě je stejný jako dřív, řetězce se o něj dělí (`industries.js`); na nejmenší mapě je od každého řetězce jeden, tedy 15 podniků místo 12–14.
- **Pískovna (3×3), `sandpit.js`, 3D `lab/world3d/sandpit3d.js`:** těží písek (🏖️) do cihelny. Písek je nepovinný: nahradí kámen kus za kus a s obojím pracuje cihelna o polovinu rychleji. Jáma roste podle vytěženého množství (písčitá plocha → tůň → jezírko → jezero s pláží) a nikdy nepřesáhne koupené pozemky. Od jezírka těží plovoucí bagr. Ložisko má 12 000 ks; před koncem přijde zpráva a po vytěžení klesne těžba na čtvrtinu. V panelu jde dokoupit až 4 sousední pozemky 3×3 (každý +20 000 ks a +50 % základní těžby, cena 15 000 Kč a každý další o polovinu víc); v mapě jsou očíslované, zelené koupit jdou, u červených panel píše důvod. Na nových mapách vznikají samy, nejraději v rovině u lesa a vody a jedna u Suchdola nad Lužnicí. Starší uložené hry (před verzí uložení 56) pískovnu nemají.
- **Široká nádraží (2–8 kolejí):** nástroj Nádraží se táhne obdélníkem (kratší strana = koleje `st.tracks`, delší = délka `st.len`, `MAX_TRACKS` = 8). Platí stejné podmínky jako u úzkého nádraží (rovná kolej nebo volná tráva), na obou koncích se položí rozjezd (`ladderTiles`: sloupec koleje přes všechny koleje, platí se jako kolej). Vlak jede na volnou kolej: `trackBusy`/`trackOf` v `trucks.js` (zamluvení `k.resv`, čekání „čeká na volnou kolej nádraží“). Koleje nádraží se spojují jen po své ose; v blocích semaforů (`traffic.js`) jsou samostatné. Z jednoho depa vyjíždějí vlaky postupně (`depotBlocked`).
- **Uhýbání vlaků (`traffic.js`):** výhybnu (vedlejší kolej s dvěma spojkami u jednokolejné trati) si hráč postaví z kolejí sám. Když se dva vlaky potkají u semaforů, ten, který má výhybnu za sebou, couvne do ní (vagóny jsou při couvání před lokomotivou) a počká, až druhý projede. Uhýbá se jen tehdy, když se vlaky blokují navzájem, a jen na volnou kolej; vlak, který nikdo nepotřebuje obejít, zůstane stát.
- **Hodnocení zastávek (`stoprating.js`, čísla `STOP_RATING`):** `st.rt[náklad] = { t, sp, w, ship, r }`, 0–100 %. Body: čas od poslední nakládky (50), zaplnění (−10 až 20), rychlost vůči nabídce roku (15), stav a stáří (15); hodnocení se k nim blíží o 0,4 bodu za krok. Nad 50 % násobí výrobu (`bonus`) v `workOut` a příchod lidí, pod 50 % čekající ubývají (`lost`). Podnik se řídí nejlepší zastávkou u sebe. Vzor je OpenTTD, rozhodnutí v `NAVRH-hodnoceni.md`. Pozor: `rating.js` je něco jiného, hodnocení firmy městem.
- **Překládky:** příkaz trasy má druh (`o.act`): obvyklý, `drop` = vykládka „Složit do skladu“ (náklad se vyloží do skladu zastávky `st.cs[zboží] = [dávka]`, neplatí se), `pick` = nakládka „Ze skladu“. Dávka si pamatuje původní zdroj a úseky (`legs`); při konečném vyložení se zaplatí z celé vzdálenosti od zdroje a výdělek se rozdělí mezi vozidla podle úseků (`shareEarn` v `trucks.js`). Sklad má strop `CS_MAX` = 400 kusů na zboží. Jen zboží (cestující a pošta překládku nemají). Cestující a pošta čekají jen do měst, která zastávka obsluhuje (`servedTowns` v `passengers.js`).
- **Trasy jako v OpenTTD (0.224, `orders.js`, `ordersui.js`, návrh `NAVRH-trasy.md`):** každé vozidlo má seznam příkazů `k.orders` (nejvýš `MAX_ORDERS` = 20) a `k.oi` = kam jede; objíždí je dokola.
  - **Příkaz** je zastávka `{ id, full, act, nl, nu }` nebo servis `{ dep: 'need' | 'always' }`. `full` = čekat na plno, `act: 'pick' / 'drop'` = ze skladu / do skladu, `nl` = nenakládat, `nu` = nevykládat. Nové údaje jsou nepovinné, proto se `VERSION` nemění a staré hry se načtou.
  - **Jet sem teď (`skipTo`):** zahodí starou cestu a vozidlo jede k jinému příkazu, náklad mu zůstane (`k.hop`). Auto a autobus se otočí hned na rovné volné silnici, na mostě, v tunelu, ve svahu a v zastávce až na nejbližším vhodném poli (`turnSpot`). Vlak dojede na začátek dalšího pole a cestu si najde podle semaforů, loď a letadlo míří rovnou. V panelu vozidla stačí jedno klepnutí na zastávku.
  - **Servis v trase:** vozidlo zajede do svého depa, když jeho stav klesne pod `ORDER_SERVICE` (80 %), nebo pokaždé. Servis sám od sebe pod `SERVICE_AT` platí dál.
  - **Společná trasa:** vozidla se stejným číslem `k.sh` mají shodný seznam (každé svou kopii), úpravu přes `edit()` dostanou všechna a každé si drží svůj cíl. Zkopírovaná trasa číslo nemá.
  - Nákladní auto na zastávce u zdroje nakládá, u příjemce vykládá, jinde jede dál; autobus a vlak plní cestující a poštu směrem k další zastávce. Platba za zboží se počítá od zastávky nakládky (`k.src`, u vagónů `w.src`).
- **Trolej a elektrické vlaky (`wire.js`, od `WIRE_YEAR` = rok první elektrické lokomotivy v nabídce, teď 1978):** nástroj Železnice → ⚡ Trolej. Tah od koleje ke koleji najde cestu po trati a natáhne trolej na všechna její pole (i mosty, tunely, celá nádraží a oblouky k jejich kolejím); stejný tah po hotové troleji ji odstraní. Ukládá se jen mřížka `state.wire`, stožáry a dráty se dopočítají při kreslení (`drawWire`). Elektrická lokomotiva hledá cestu jen po polích s trolejí (`bfs(…, elec)`, `isWired`; depo se počítá vždy). Bez troleje čeká, po zbourání troleje nad sebou dojede pomalu do depa. Test `tools/smoke-wire.js`.
- **Napájení troleje (`power.js`, kreslení `powerart.js`):** Infrastruktura → Měnírna (1×1, hned vedle koleje s trolejí), pak Infrastruktura → Vedení a tah od elektrárny k měnírně (nebo od měnírny k měnírně). Elektrárna dává 2 MW bez uhlí a 18 MW s uhlím na úrovni 1, jedoucí lokomotiva bere asi 3,6–4,8 MW. Málo proudu = vlaky na 50 % rychlosti, bez elektrárny čekají v nádraží nebo v depu. Ukládá se mřížka `state.pline`, seznam `state.subs` a pravidlo `state.powerRule` (starší hry s trolejí ho mají vypnuté). Sítě se počítají jen po změně staveb. Testy `tools/smoke-power.js` a `tools/smoke-power-old.js` (stará hra, zámek roku 1950, dvě elektrárny).
- **Dovoz (`import.js`, kreslení `importart.js`):** hraniční nádraží 3×3 na okraji mapy postaví hra sama, jakmile je na mapě odběratel jaderného paliva, nebo od roku 1992 huť (železná ruda, `oreAbroad`). Nic hráčova nebourá; když není místo, zkusí to další měsíc. Palivo vozí jen vlak ve zvláštním vagónu (4 ks). Čísla dovozu jsou odhad kvůli vyváženosti. Ukládá se `inds.border` a `inds.fuelstore` (VERSION 45).
- **Kolejové oblouky (`curves.js`):** nástroj Koleje při tahu za roh položí rovně – šikmo (nejvýš 5 polí, podle místa) – rovně. Roh pozná `dragCorner()` v `buildings.js` ze stopy prstu; přímý a šikmý tah funguje jako dřív. Zlomy 45° se jen kreslí jako oblouk s přechodnicemi: kolej se začne stáčet pozvolna, pak jede po kružnici a zase se narovná (`T_MAX` = nejvýš 3 pole od zlomu, poloměr až 5,7 pole). Nad 1,5 pole (`T_NEAR`) sahá štěrk na sousední pole, to musí být volná tráva ve stejné výšce, jinak vyjde oblouk menší. Platí i pro hotové tratě ze starších her. Simulace jede po středech polí a nic se neukládá. Pod semaforem, na přejezdu, v nádraží a na rovném svahu bez náspu kolej zůstává uprostřed pole. Na náspu se oblouk kreslí a výška se bere podle osy trati (`mid`).
- **Prodej proudu (`power.js`):** Infrastruktura → Hraniční rozvodna (od roku 1962), klepni blízko okraje mapy a spoj ji vedením s elektrárnou. Prodá se jen přebytek nad odběrem vlaků, nejvýš 20 MW na rozvodnu, vyplácí se měsíčně. Ukládá se `state.exports` (VERSION 44). Test `tools/smoke-export.js`.
- **Letiště a letadla (`air.js`, `airtraffic.js`, `airart.js`):** malé letiště (4×4, travnatá dráha, 2 stání) stačí pro všechna malá letadla (Il-14, An-2, L-410, Cessna Caravan…). Velké (Silnice → Velké letiště, 8×5, 30 000 Kč, od roku 1937, zpevněná dráha, 5 stání, měsíční údržba) potřebují Il-18 a proudová letadla na obou koncích trasy; letadla ze starších her mají výjimku (`k.smallOk`). Na dráze je vždy jen jedno letadlo, ostatní čekají nebo krouží. Test `tools/smoke-air.js`.
- **Klonování vozidel (0.225, `clone.js`):** `⧉ Klonovat` v okně depa a v panelu vozidla koupí do stejného depa další stejné vozidlo a dá mu zkopírovanou, nebo společnou trasu. Kupuje se běžnými funkcemi z `trucks.js`; když se model neprodává, nejbližší novější téhož druhu (`cloneModel`). Tlačítka kreslí `cloneRow` v `depotui.js`.
- **Lodě a přístavy (`ships.js`, `shipart.js`):** Lodě → Přístav (2×2 na břehu, 3 500 Kč) je společná zastávka i loděnice; druhý musí stát na stejné vodě. Loď pluje jen po vodě a pod mosty, příkazy a výdělek má jako auto nebo autobus. Zastávky aut a nádraží do 3 polí mají s přístavem společný sklad. Podrobnosti níže v „Lodě a přístavy“. Test `tools/smoke-ships.js`.
- **Závory (`crossing.js`):** pole se silnicí i kolejí je přejezd. Závory se řídí jen polohou vlaků (poloha závor se neukládá), auta před nimi čekají. Zničené závory jsou v `state.badGates` (ukládá se): auto tam zastaví, rozhlédne se a vlak pustí; klepnutím na přejezd se opraví (`COST.gateRepair`). Test `tools/smoke-crossing.js`.
- **Semafory a srážky vlaků:** Železnice → 🚦 Semafor otevře **výběr ze 6 typů s popisem** (co dělá, kdy svítí červeně, kam patří, příklad), „Stavět“ popis sbalí a pak se klepe na kolej (150 Kč), rovnou, šikmou i v oblouku, jen ne na výhybku, křížení, přejezd, most, tunel a nádraží. Klepnutí na hotový semafor ho změní na vybraný typ; když už tím typem je, mění směr dokola jako v OpenTTD (oba → po šipce → proti → oba, cestové se jen otáčejí). Klepnutí buldozerem vezme nejdřív semafor, teprve další i kolej.
  - **Ve 3D světě** (Železnice → Semafor) navíc **tah po trati** postaví řadu semaforů po zvoleném rozestupu (4 až 16 polí, výchozí 8, `settings.sigGap`), všechny ve směru tahu; vynechá výhybky, přejezdy, mosty, tunely a nádraží. Výhybky dostanou semafor těsně před sebou a za nimi zůstanou 4 pole volná. Rozbor a rozhodnutí: `NAVRH-semafory.md`.
  - **Blokový:** za ním smí být jen jeden vlak. **Vjezdový:** navíc červená, když svítí červeně všechny výjezdové za ním. **Výjezdový:** jako blokový, ale hlásí se vjezdovému. **Kombinovaný:** obojí, pro řetěz výhybek. **Cestový:** vlak si zamluví jen svou cestu, takže úsekem může jet víc vlaků naráz; zezadu se projíždí. **Cestový jednosměrný:** totéž, ale v protisměru zavřený.
  - Světlo je červené po celou dobu, kdy je úsek obsazený, i jen posledním vagónem. Cestové svítí červeně a na zelenou přepnou jen pro vlak se zamluvenou cestou. Jednosměrným semaforům se vlaky vyhýbají už při hledání cesty. Je-li za vraty depa úsek se semaforem, vlak čeká v depu, dokud není volný.
  - Bez semaforu se vlaky, které se dotknou, srazí: oba se zničí i s nákladem, pokuta 3000 Kč, vrak hoří 30 dní. Dlouho uvázlý vlak se u semaforu vrátí do depa.
  - Kód: typy a texty `signals.js`, bloky, zamlouvání cest (`k.rsv`) a srážky `traffic.js`, konce koleje pod semaforem `signalLinks` tamtéž, místo a směr návěstidla `sigpose.js` (společné pro 2D i 3D), řada tahem `siglay.js`, sloupek `signalPost` v `icons.js`, kreslení `drawSignal`/`drawWreck` v `renderer.js`, ve 3D model a světla `lab/world3d/sigmodel.js`, lišta a náhled `lab/world3d/signals3d.js`. Ukládá se `state.signals = [{ x, y, type, dir }]` a poloha vagónů (`tail`), VERSION 41; starší semafory se načtou jako blokové. Test `tools/smoke-signaltypes.js`, ukázka v Testovacím světě (okruh x 3–39, y 46–54).
- **Kolony aut:** auto nebo autobus čeká za vozidlem před sebou (těsně za nárazníkem, ve stejném pruhu); ve stavu vozidla je „🚦 stojí v koloně“. Vlaky se zatím nezdržují.
- **Pohled z kabiny:** klepni na jedoucí vlak (nově i auto nebo autobus) a v panelu zvol **👁 Z kabiny**. Rozhlédnout se lze doleva a doprava (tažení prstem, tlačítka ◀ ▶ nebo šipky; pohled se sám vrací dopředu). Hra pokračuje, ukáže se pohled strojvedoucího dopředu po trati (pseudo-3D na Canvasu: terén podle výškové mapy, koleje se pražci a kolejnicemi, silnice, domy, stromy, podniky a zastávky, mlha a kopce na obzoru; uvnitř rám kabiny, přístroje a hlášení rychlosti a další zastávky). Kamera plynule zatáčí podle trati. Zavře se tlačítkem ✕ Zavřít nebo klávesou Esc. Kamera je vyhlazená, kolem trati stojí sloupy, keře a kameny.
- **Volná jízda (`roamStep` v `trucks.js`):** vozidlo s méně než dvěma různými zastávkami (`hasRoute`) si vybírá náhodné cíle na dosažitelné síti; vlak nejraději nádraží. Nezastaví na přejezdu, mostě ani v tunelu.
- **Řízení z kabiny (`drive.js`, ovládání `driveui.js`, zničení `wreck.js`):** v pohledu z kabiny zvol **🎮 Řídit** (auta, autobusy a vlaky: plyn a brzda, vozidlo drží trasu a zastávky) nebo **🕹 Úplná kontrola** (auta a autobusy: i zatáčení, smí mimo trasu a silnici). Klávesy W/S/A/D nebo šipky.
  - Tlačítka jen nastaví požadavek ve `k.drive`, jízda se počítá v krocích hry (`driveStep` volá `stepTruck`). Zrychlení a brzdění dává `forces()` v `motion.js`. Při úplné kontrole je `k.x, k.y` skutečná poloha auta (`offRoad(k)`), jinak střed silnice.
  - **↩ Vrátit na trasu**, zavření kabiny, načtení hry i odvolání do depa předají auto řidiči: `k.back` ho dovede terénem na nejbližší silnici s cestou k cíli (`wayBack`). Když cesta není, jde odtáhnout za `COST.service`.
  - Nárazy snižují `k.cond` (do 20 % rychlosti nic, plná rychlost 38 %), pod 5 % je auto nepojízdné (`k.dead`). Ve vodě se potopí (`k.sink`), na kolejích ho zničí vlak. Vozidlo ze hry odstraňuje jen `destroyVehicle()` ve `wreck.js`.
  - **Přilnavost** (jen v úplné kontrole): `tyreGrip()` ve `weather.js` (déšť, sníh) krát váha nákladu (`HEAVY`). Příď se na kluzkém stáčí rychleji, než se ohýbá dráha. Ruční brzda (`k.drive.hand`, čísla `HAND`) utrhne záď: přidá stáčení `k.drive.yr` podle natočení kol; rozdíl je smyk `k.drive.sl`, který se srovná, až pneumatiky chytí. Na suchu a bez nákladu je jízda stejná jako dřív.
  - **Pérování** je jen kresba: `Lean` ve `wheels3d.js` spočítá náklon auta, které řídí hráč, a shader (atribut `lean`) nakloní karoserii nad stojícími koly. Kouř od pneumatik a prach kreslí `moving.js`, otáčky a řazení počítá `engine()` v `ambience.js`. Test: `tools/smoke-jizda.js`.
  - Návrh, proč to tak je a co dál: `NAVRH-rizeni.md`. Test: `tools/smoke-drive.js`.
- **Příběh, kapitola 2 (`story2.js`, `valka.js`):** `state.firm.story.ch = 2`, z menu `?nova&pribeh&kapitola=2` (rok začátku 1938), jinak naváže `goOn()` na dokončenou první, pokud ještě není rok 1945. Úkol s `fresh: true` počítá jen to, co přibylo od zadání (`story.base`). `saleStop()` zastaví prodej aut a autobusů, ptá se na něj `trucks.js`, `clone.js`, `swap.js` a `depotui.js`. `fuelForce()` zpomalí auta na přídělu, `gasDepot()` a `gasGet()` berou dřevo u zastávky vedle depa (`nearType`, `sinkRoom` a `deliver` v `trucks.js`; proto je `CARGO.wood.to` pole) a přestavěné vozidlo má `k.gas`. `blackout()` čte `night.js`, kotel přidává `roadparts.js`. Test `tools/smoke-drevo.js`. Zavřený most řídí `zavrel.js`: stav `story.shut`, cestu přes něj nenajde `bfs()` (`shutCells()` ve `valka.js`), závory kreslí `lab/world3d/shut3d.js`, test `tools/smoke-most.js`. Úkol může mít `act()` = tlačítko navíc a `until` = termín (oprava po válce; den se zapíše do `story.due`). Konec kapitoly 2 je v `story.end2`. Poškozené domy: `raids.js` (stav `story.raids`, `hurt(x, y)` = 0, 1 poškozený, 2 v lešení; je součástí `houseSig()`), `ruins3d.js` staví poškozenou podobu z běžných domů tím, že nahradí střechu krovem. Test `tools/smoke-nalety.js`. Zprávy s datem jsou v `valka.js` (`NEWS`), každý údaj musí mít zdroj v `NAVRH-kapitola2.md`. Test `tools/smoke-valka.js`.
- **Příběh (`story.js`, `sites.js`, okna `lab/world3d/story3.js`, jen 3D):** kapitola První republika, 28. 10. 1918 až 28. 10. 1938, 24 úkolů. Zakládá se v Nové hře (`?nova&pribeh`, `startStory()`), stav je v `state.firm.story`. Úkol v seznamu `TASKS` má `have()` (postup), `place()` (místo), `pay` (odměna v cenách roku 1930), `from` (rok), `can()` (jde na mapě splnit) a `after` (historie). Vidět jsou tři běžné úkoly a k nim rozestavěné stavby. `storyDaily()` běží jednou za herní den.
- **Dotace (`subsidy.js`, jen Příběh):** `LINES` = skutečné tratě jako pořadí měst. `subRide()` volá `trucks.js` při každé výplatě za cestující, uzná úseky a vrátí násobek jízdného; `subsDaily()` řídí malou nabídku. Stav je v `state.firm.subs`. Zdroje: `NAVRH-drahy.md`. Test: `tools/smoke-dotace.js`.
- **Měna (`currency.js`):** `czk()` vrací značku podle data (K, Kč, K, Kčs, Kč), do textů piš `120 + ' ' + czk()`, ne „Kč“ napevno. Částky se nepřepočítávají. Test: `tools/smoke-mena.js`.
- **Velké stavby (`sites.js`, `lab/world3d/site3d.js`):** materiál se připisuje při každé dodávce do města (`noteTown` v `growth.js`), podoba staveniště závisí na `sitePhase()`. Termín je skutečné datum dokončení; po něm stavba stojí i bez hráče, jen bez odměny. U přehrady dodaný materiál spustí napouštění (`damNow` v `dams.js`). Nová stavba = řádek v `SITES`, památka v `sights.js`, tvar v `cities3d.js` a úkol `build(...)`. Test: `tools/smoke-pribeh.js`. Celý návrh: `NAVRH-pribeh.md`.
- **Garáž (`garage.js`, data `cars.js`, panel `garageui.js`, modely `lab/models/cars3d.js`, jen 3D svět):** osobní auta v `state.firm.garage.own`. Do světa přijde nejvýš jedno (`k.fun`, číslo −1) a jen po dobu jízdy nebo chůze; do uložené hry, účtů ani seznamu vozidel se nedává. `sendHome()` ho vrátí, `callCar()` postaví vedle hráče, `startCar()` u sídla. Lak od hráče je v `garage.paint` (`paintCar()`). Stopy po smyku kreslí `lab/world3d/skids3d.js` (jen vzhled, neukládají se). Nové auto: řádek v `cars.js`, model v `cars3d.js` a barva v `livery.js`. Test: `tools/smoke-garaz.js`.
- **Loďka a plavání (`lodka.js`, jen 3D svět):** `flow()` říká, kam se po hladině smí (stejná výška vody, mimo hráz a zdymadlo). `foot()` ve `walk.js` podle toho pouští panáčka do vody, `state.walk.swim` = plave. Loďky jsou `BOATS` v `cars.js`, chovají se jako auto z garáže s `k.boat`, krok jízdy je `boatStep()`. Model a vesla kreslí `cabcars.js` (`dinghyModel`, `oarModel`) a `raft()` ve `vehicles.js`, plavce a sedícího hráče `walk3d.js`. Mola u hrází počítá `piersOf()` v `hraze.js` (neukládají se), `pierAt()` říká, kde se po nich chodí, kreslí je `dam3d.js`. Kdo prochází auta na silnici, ať `k.boat` vynechá (loďka může být pod mostem). Test: `tools/smoke-lodicka.js`.
- **Okna a dveře ve 3D (`facade.js`, `shapes.js`):** okna jsou nakreslená v textuře stěny a v noci svítí jen to, co je modřejší než zeď (`nightkind.js`). Co leží přes sklo (záclona, zboží ve výloze), proto musí být namodralé. Dveře (`door()`) a široké brány (`rect()` zepředu) samy zazdí okna, přes která vedou (`seal()`); pilíře patří mezi okna. Test: `tools/smoke-okna.js`.
- **Chůze a přesedání (`walk.js`, jen 3D svět, ovládání `lab/world3d/walkui.js`, pohyb postavy `walk3d.js`, její model `figure.js`, stejný i pro parašutistu; vzhled vybírá hráč v sídle: data `src/hero.js`, panel `src/heroui.js`, živý náhled `lab/world3d/heroview.js`, ukládá se do nastavení `settings.hero`, ne do hry):** z řízeného a stojícího auta tlačítko **Vystoupit** (E), pak páka nebo WASD a **Nastoupit** do jiného vlastního silničního vozidla. `state.walk` se neukládá. Zdi a voda používají `barrier()` z `drive.js`, stromy a svah pěšky nevadí.
  - **Co s vystoupeným autem:** když `canPark()` řekne, že celé stojí mimo silnici a koleje, dostane `k.back.park` a čeká (uloží se s vozidlem). Jinak ho `handOver()` hned předá řidiči. Řízené dopravě tedy nikdy nic nestojí v cestě.
  - **Mávnutí** je obyčejné převzetí `takeOver()` s nohou na brzdě. Když hráč odejde, řidič jede dál. Test: `tools/smoke-chuze.js`.
- **Zakázky (`jobs.js`, okno a tlačítko `jobui.js`, cesta ve 3D `lab/world3d/jobs3d.js`):** tlačítko **📦 Zakázky** v kabině nákladního auta, ve 2D i ve 3D. Ve 3D i z mapy (0.232): 📊 → Zprávy, panel auta a tlačítko **📦 Do auta** (`jobHooks` v `jobui.js`, `#jobB` v `jobs3d.js`). Nabídka `road: false` = od auta k podniku nevede silnice. Rozjetá zakázka je `k.job` (nepovinné pole vozidla, `VERSION` se neměnila) a smí být jen jedna.
  - **Zboží nevzniká dvakrát:** podnik ho odkládá ze skladu a hned po denní výrobě (`jobsDaily()`), dřív než ho naberou jiná auta. Odběratel nebo město ho dostane jako od běžného auta. Zrušení i propadnutí ho vrátí.
  - **Vyvážení:** odměna je `BONUS` (1,5) × `RATE` × `FREIGHT_DIST`, tedy o polovinu víc, než by za stejnou cestu dostalo běžné auto. To ale zatím nevydělává na své trase, řídí se jen při rychlosti ×1 a víc, než podniky vyrobí, se odvézt nedá. Nabídka se zavřením okna nemění.
  - **Náklad zakázky** je mimo `k.load`: `haul()` v `trucks.js` říká, co auto opravdu veze (kresba, váha, spotřeba), a `capOf()` je zatím 0, takže řidič firmy nic nepřiloží ani nevyloží. Testy: `tools/smoke-zakazky.js`, `tools/smoke-zakmapa.js`.
- **Řízení letadla a vrtulníku (`fly.js`, jen 3D svět, ovládání `lab/world3d/flyui.js`):** páka vlevo (zatáčení, ▲ stoupat, ▼ klesat), plyn vpravo, klávesy šipky nebo A/D a W/S. Požadavek je v `k.drive` (`fly: true`, `mode`: `wait` řídí ještě pilot, `roll` rozjezd, `air` let, `lost` bez pilota); krok letu volá `stepPlane` a `stepHeli` před vlastním krokem.
  - Převzít jde kdykoli: ve vzduchu hned, na zemi až na začátku dráhy (dráha je po tu dobu obsazená, po minutě stání odletí pilot sám). **👤 Předat pilotovi** (`flyOver`) vrátí letadlo do běžného letu `cruise`, na dráze dokončí rozjezd.
  - Model odpouští: s puštěnou pákou drží směr i výšku, z přetažení (pod polovinou cestovní rychlosti) se samo dostane, nejvýš je `CEIL` polí, za okrajem mapy se otočí. Blízko dráhy ho s puštěnou pákou a ubraným plynem vede pomoc s přistáním. Po dosednutí ho převezme stejná cesta jako každé přistání (`takeStand`, fáze `land`), takže náklad se zaplatí v `busAtStop` jako obvykle.
- **Parašutista (`jump.js`, kreslení `lab/world3d/skydive.js`):** `state.jump`, neukládá se. Od výšky `JUMP_MIN`; volný pád, padák (nejpozději se otevře sám), terč na volné louce, až 100 bodů, rekord v nastavení (`jumpBest`). Letadlo převezme pilot, jen po druhém potvrzení spadne bez pilota.
- **Pád letadla (`crash.js`):** jedno pole, velké letadlo až 3×3. Boří stejnou funkcí jako buldozer (`crashRaze` a `raze` v `buildings.js`), nejdřív zničí vozidla (`destroyVehicle`). Vydrží podniky, elektrárny, sídlo, letiště, přístav, tunel, kostel a most nebo nádraží, na jehož jiném poli právě někdo je. Vozidla ze zbořeného depa dostanou nejbližší depo, kam vede cesta, jinak se depo hned zaplatí a postaví znovu. Ohořelé místo je v `state.wrecks` (`air: 1`) 60 dní. Letadlo řízené hrou nikdy nehavaruje; bezpečný režim je `settings.crashDamage = false`. Test: `tools/smoke-fly.js`.
- **Zvuky z nahrávek** (Nastavení → Zvuk → Skutečné nahrávky): malé soubory v `audio/sfx/`, jen CC0 nebo volné dílo (seznam v `audio/ZDROJE.md`, poslech v `lab/zvuky.html`). Stahují se až po prvním klepnutí a jen ty, které jsou potřeba; když soubor chybí, zazní jednoduchý zvuk popsaný níže. Slyšet je okolí středu obrazovky (nejvýš 5 smyček a 6 krátkých zvuků naráz), při pauze a na pozadí je ticho.
- **Zvuk** (Nastavení → Zvuk, Hlasitost 0–100 %, výchozí zapnuto 60 %): klepnutí na tlačítko, stavba, cinknutí při výdělku, chybové bzučení („Nemáš dost peněz“), píšťala vlaku při příjezdu na nádraží, šum parního vlaku (výdechy podle rychlosti), hukot motorového a elektrického vlaku a tichý motor aut. Hlasitost závisí na vzdálenosti od středu obrazovky a na přiblížení, v pohledu z kabiny je vlak slyšet naplno. Prohlížeč pustí zvuk až po prvním klepnutí.
- Postavíš **zastávku** u lesní těžby (nakládka) a u pily (vykládka), spojíš je **silnicí** (přes vodu **mostem**), postavíš **depo** a koupíš **nákladní auto**.
- Auto vozí dřevo a za každý kus dodaný do pily dostaneš základ 27 Kč × koeficient vzdálenosti (viz Ekonomika a inflace).
- Když dojdou peníze, můžeš si půjčit v bance. Úrok je 2 % měsíčně (měsíc trvá při ×1 minutu). Při bankrotu hra nabídne půjčku v bance a když je vyčerpaná, nouzový výprodej vozidel (70 % ceny), pokud firmu zachrání.
- **Provoz stojí peníze** (jednou za měsíc): každé auto má pevný měsíční poplatek a platí se i za každé ujeté pole; silnice a mosty mají údržbu. Výši nákladů (nízké / střední / vysoké) zvolíš v **Nastavení**.
- Auto má **životnost 15 let**. Starší auto je dosloužilé a hra na to upozorní.
- Auto má **stav 0–100 %**. Časem se pomalu opotřebuje a ubere mu i **výmol** na silnici (3 %). Čím je stav horší, tím častěji se auto **porouchá** a pár dní stojí. Pod 50 % samo zajede do svého depa do **servisu** (20 Kč) a pak pokračuje v trase.
- **Volba poruch a výmolů** (Žádné / Méně / Normální, výchozí Méně) je v nové hře i v Nastavení (`settings.breakdowns`, `settings.holes`, čísla `BREAKDOWNS` a `HOLES`). **Automatické opravy** (`upkeep.js`) se zapínají v okně firmy (🙂): paušál 150 Kč měsíčně + cena opravy, opravují výmoly a zničené závory.
- **Prodej starých modelů končí** rokem `to` v `eras.js`; další dva roky (`SELLOUT`) jsou označené „doprodej“. Stavba bez použitelného vozidla (letiště, heliport, trolej, měnírna) je do jeho roku zašedlá s letopočtem.
- **Výmoly** vznikají podle provozu: malá šance při každém průjezdu auta polem. Klepni na výmol a stiskni **Opravit** (100 Kč), nebo **Opravit všechny**. Ulice měst si město opravuje samo.
- **Jaderné elektrárny** staví hra sama: Dukovany (stavba 1975, proud 1985–1987, 80 MW) a Temelín (stavba 1987, proud 2000–2003, 120 MW). Na mapě Československa přibudou stejným způsobem Jaslovské Bohunice (stavba 1972, proud 1978–1985, 80 MW) a Mochovce (stavba 1983, proud od 1998, 60 MW); v `PLANT_SITES` mají `real: 'csr'`. Hráčovy stavby se nebourají. Palivo vozí vlak z hraničního nádraží (24 ks za rok), bez něj reaktor bezpečně stojí. Výkony a spotřeba jsou herní odhad.
- **Proud pro podniky a města** (od začátku hry): vedení se dotáhne od elektrárny k podniku nebo ke kterémukoli domu města. Do roku 1950 (`STEAM_END`) mají podniky parní stroje: bez proudu jedou naplno, s proudem na 110 % (`POWER.early`, po roce 1950 bonus vyprchá). Potom podnik bez proudu během 10 let zpomalí na 70 % (`POWER.bare`), nikdy se nezastaví; s proudem jede naplno. Město platí 1 MWh stejně jako sousedé (`RATE.power`), chce 1 MW na 100 obyvatel a rychleji roste (potřeba Elektřina). Pořadí: vlaky → podniky (`POWER_USE`) → města → prodej sousedům.
- **Vítr, slunce a úložiště (`renew.js`, kreslení `renewart.js`, čísla `RENEW`):** větrník 1×1 (od 1993, nejvýš 3 MW × 80–130 % podle výšky terénu, rozestup 2 pole), solární pole 3×3 (od 1998, 5 MW), úložiště 1×1 (od 2017, 60 MWh, 6 MW, při nabíjení se ztratí 10 %). Počasí se počítá z čísla mapy a dne, neukládá se. Co stojí do 3 polí od sebe, propojí se samo. Pořadí: vlaky → podniky → města → nabíjení → prodej; co elektrárny nestačí, přidá úložiště. Při prodeji sousedům se větrník zaplatí asi za 26 let, solární pole asi za 30 (ceny 15 000 a 25 000 Kč, úložiště 20 000 Kč, vše v cenách roku 1930). Stavějí se tedy hlavně kvůli vlastním podnikům, městům a vlakům.
- **Elektrobusy a elektrická auta (`ebus.js`, čísla `EV` v `config.js`, modely s `electric` v `eras.js`):** SOR EBN 10,5 (2010), Škoda Perun (2013), Škoda E’City 12 (2021) a Tesla Semi (2023, i jako poštovní auto). V okně Nová vozidla mají vlastní záložku **⚡ Elektřina**, naftové modely se prodávají dál (`newestIn` elektrické vynechává). Vozidlo má baterii `k.bat` (0 až 1), která ubývá ujetými poli (plné +40 %, do kopce dvojnásob). Se slabou baterií zajede samo do svého depa (`k.service` + `k.chg`), tam se nabije (`k.recharge`) a vyjede dál. **Depo musí být spojené vedením s elektrárnou**, pak u něj stojí nabíjecí sloupek. Bez proudu vozidlo jezdí dál a s prázdnou baterií jede na 30 % rychlosti, nikdy neuvázne. Pořadí odběru: vlaky → podniky → města → nabíjení → úložiště → prodej. Provoz stojí 80 % měsíčně a 40 % za pole proti naftě, rozjezd trvá 60 % času.
  - *Naměřeno (2025, plné vozidlo, bez inflace, trasy 30 / 60 / 95 polí):* elektrobus se zaplatí za 0,83 / 0,89 / 0,96 roku (naftový 0,56 / 0,60 / 0,65), elektrické auto za 1,02 / 1,04 / 1,20 (naftové 0,71 / 0,79 / 0,77). Ročně vydělá elektrobus asi o 1 100 Kč víc a elektrické auto o 1 500 až 3 700 Kč víc než naftové, vyšší cena se tedy vrátí zhruba za 5 let, resp. 2 až 4 roky.
- **Roční období a počasí (`weather.js`, vzhled `seasons.js` a `weatherart.js`, čísla `SNOW`):** sníh leží zhruba od prosince do února, prší nebo sněží asi čtvrtinu dnů, a to jen když je zataženo (proto při dešti dávají solární elektrárny méně). Auta a autobusy jedou na uježděném sněhu o 5 % pomaleji, v čerstvém až o 32 %; vlaky a letadla sníh nezpomalí a cestujícím se zdržení nepočítá. Naměřený dopad na roční zisk aut a autobusů je průměrně asi 1–4 %. Počasí se počítá z čísla mapy a dne, neukládá se. Znak počasí je u data, zpomalení v panelu vozidla.
- Do mínusu se dostaneš jen úrokem a provozními náklady. Pak nejde nic stavět ani kupovat a hra varuje. Když jsi v mínusu **3 měsíce po sobě**, přijde **bankrot** a hra končí (Nová hra / Nahrát hru).
- **Období a modely vozidel (`src/eras.js`, rozpracované):** čistá data bez závislostí: `ERAS` (devět období od 1918, 1939, 1945, 1948, 1969, 1989, 1993, 2004 a 2020 s názvem a krátkým popisem; jen text, nemění pravidla), `VEHICLES` (id, jméno, druh, od/do, rychlost, nosnost, cena: Soda N1–N3, Karoza K1–B3 a lokomotivy 1–6) a `BUILDINGS` (zatím jen data). Dotazy `vehiclesIn / newestIn / buildingsIn / canBuild / introducedIn (rok)`. Rok = `START_YEAR` + `state.day`. V depu se nabízí nejnovější model, vozidlo si ho pamatuje (`k.model`, uložení VERSION 36). Obrázek se k záznamu připojí polem `art`, bez něj se kreslí dnešní tvary. Jména jsou vymyšlená. Kontrola: `tools/smoke-eras.js`.

## Jak hru spustit

### Na internetu (GitHub Pages)
Hra se zveřejňuje z větve `main`:
**https://aris183.github.io/Bohemians-transport-/**

Po nahrání změn do `main` trvá zhruba minutu, než se nová verze objeví. Když se stránka nezmění, obnov ji, případně vymaž mezipaměť prohlížeče.

### Na počítači (lokálně)
Hra používá JavaScriptové moduly (`type="module"`). Ty prohlížeč z obyčejného souboru (`file://`) nespustí, proto je potřeba jednoduchý server:

```bash
# v kořenové složce projektu (tam, kde je index.html)
python3 -m http.server
```

Pak v prohlížeči otevři `http://localhost:8000`. Na počítači funguje i myš: tahem posouváš mapu, kolečkem ji přibližuješ.

## Ovládání na telefonu

Hra počítá s telefonem otočeným **na šířku**. Na výšku se ukáže výzva k otočení a tlačítko „Hrát i na výšku“.

**Okna se dají posouvat:** každý panel (budova, vozidlo, Nová vozidla, přehled vozidel, banka, most, zastávky) má nahoře úchyt ⠿⠿⠿. Přetažením za něj okno posuneš kamkoli, dvojklepnutím na úchyt ho vrátíš na původní místo. Poloha se pamatuje, dokud stránku nenačteš znovu. Stránka se kvůli menu nepřibližuje (štípnutí a dvojklepnutí na tlačítkách je vypnuté) a neposouvá se, takže se tlačítka nemají jak posunout doleva; přibližuješ jen mapu dvěma prsty.

### Prsty
| Pohyb | Co udělá |
|---|---|
| **Jeden prst – tah** (bez zvoleného nástroje) | posun mapy |
| **Jeden prst – klepnutí** na pole | popis pole (tráva, les a kolik zbývá dřeva, voda, silnice…) |
| **Klepnutí na budovu** | panel s údaji o budově (sklad, výroba, auta v depu; u domu počet obyvatel a město) |
| **Klepnutí na výmol** | panel s opravou výmolu |
| **Klepnutí na auto** | panel auta (řádek zastávek: klepnutím tam jede hned; 📋 Trasa, poslat na cestu nebo do depa, prodat) |
| **Dva prsty** | posun a přiblížení mapy. Funguje vždy, i se zvoleným nástrojem. |

### Spodní stavová lišta (jako v OpenTTD)
- Tenký pruh úplně dole: vlevo peníze, uprostřed datum, vpravo rychlost a menu.
- **Peníze ▾:** klepnutím otevřeš banku (půjčit nebo splatit 10 000 Kč, limit 100 000 Kč; částky rostou s cenami). Banka ukazuje i provozní náklady za tento a minulý měsíc. Záporné peníze jsou červeně.
- **Datum:** rok má 12 měsíců po 30 dnech. Při ×1 trvá den 4 s, měsíc 2 min a rok 24 min (Nastavení → Pravidla → Tempo času: pomalé = 36 min) (`DAY_TICKS` v `config.js`; výroba a jízda za vteřinu se tím nemění, kalendář je pomalejší).
- **▶ ×1:** rychlost času. Klepáním přepínáš ×1 → ×2 → ×4 → pauza.
- **❓:** nápověda k celé hře, otevře se u kapitoly podle zapnuté nabídky; hra při čtení stojí.
- **☰:** pauza a menu (Pokračovat, Uložit hru, Nahrát hru, Nastavení, Nápověda, Hlavní menu). Zakázky, archiv novin a zprávy jsou v 📊 Přehled → 📰 Zprávy.
- **Nastavení** (`src/settingsui.js`, `settings.css`) je jedno okno pro hlavní menu, 2D mapu i 3D svět: skupiny Obraz, Zvuk, Hra, Pravidla, O hře (v Testovacím světě i Zkoušení). Nová volba = jeden řádek ve funkci `groups()`. Volby pohledu 3D světa čte hlavní menu z úložiště (`storedView()`). Test `smoke-nastaveni.js`, pomocník testů `tools/nast.js`.

### Nástroje (ikony vpravo)
Hlavní lišta je **úzký sloupec sedmi ikon** bez popisků (na výšku řada dole). Kromě níže popsaných jsou tu **🚢 Lodě** (přístav), **✈️ Letadla** (malé a velké letiště) a **⚡ Infrastruktura** (trolej, měnírna, vedení, vodojem) (Buldozer je v Krajině): **🛣️ Silnice** (vše k silnicím: silnice, most, tunel, zastávky, depo), **🚆 Železnice** (vše ke kolejím: koleje, žel. tunel, nádraží, žel. depo), **⛰️ Krajina** (terén a 🚜 buldozer), **📊 Přehled**. Silnice, Železnice a Krajina otevřou podnabídku (jako v OpenTTD). Seznam nástrojů:

**Stavební lišta:** po klepnutí na Silnice, Železnice nebo Krajina vyjede vlevo od pravého sloupce řada **ikon bez popisků** (aktivní nástroj je orámovaný; název je v záhlaví nad ikonami a v bublině při najetí myší). Klepnutím na stejné tlačítko se lišta zavře. Zastávky jsou v liště jen dvě (🚚 nákladní, 🚌 osobní); po klepnutí vyjede panel s **obrázky variant** (průjezdná na silnici / u cesty vedle silnice), přepínačem **zvýraznění dosahu** a popisem, co zastávka přijímá a poskytuje. Podobné nástroje se liší znakem v rohu: ↔ průjezdná zastávka, ⌂ zastávka u cesty, 🚆 železniční varianta.

| Nástroj | Cena | Jak se používá |
|---|---|---|
| 🛣️ **Silnice** | 40 Kč/pole | **Táhni jedním prstem.** Vytyčí se rovná čára: zelená pole se postaví, červená ne. Silnice se postaví, když prst pustíš. Staví se na volnou trávu a **na les**: stromy se pokácejí za příplatek **15 Kč za pole** (jako u buldozeru), náhled ukazuje celkovou cenu i s kácením a hláška počet vykácených polí. Pokácený les už nenaroste. |
| 🚆 **Železnice** | 60 Kč/pole koleje | Podnabídka: **Koleje**, **Žel. depo** (1 200 Kč), jedno společné **Nádraží** (200 Kč za pole, délku určíš tažením po koleji, aspoň 2 pole). Koleje: stejně jako silnice: táhni rovnou čáru, postaví se po puštění prstu. Staví se na trávu a les (les +60 Kč), na svah jen po jeho směru. **Železniční přejezd:** koleje smí protnout rovnou silnici kolmo (táhni aspoň 2 pole), stejně i silnice kolej; ne na křižovatce ani na svahu. Po kolejích zatím nic nejezdí (přijdou depo a vlak). Údržba kolejí se počítá jako u silnic. Buldozer je boří za 30 Kč. |
| 🌉 **Most** | podle typu | **Táhni od trávy přes vodu na trávu.** Oba konce musí být na trávě (nebo silnici) a mezi nimi jen voda. Po puštění prstu vyskočí **výběr mostu** s cenou (v ceně jsou i kusy silnice na obou koncích). |
| 🚚🚌 **Nákl. / Osob. zastávka** | 240 Kč | 1×1 na rovné silnici (viz níže). |
| 🏠 **Depo** | 800 Kč | 1×1 na rovné trávě; klepnutí, náhled, šipky, Potvrdit. Napoj ho silnicí (stačí, aby vedla vedle něj). |
| ◀ **Zpět** | – | Návrat do hlavní lišty. |
| 🚜 **Buldozer** | 20–320 Kč | Klepnutím zboříš zastávku nebo depo, s dobrým hodnocením i dům města. Tahem bouráš silnice, mosty a les (pokácení 60 Kč). Lesní těžbu ani pilu zbourat nejde. |

**Krajina** (podnabídka ⛰️ Krajina), 60 Kč za každý změněný roh terénu:
| Nástroj | Jak se používá |
|---|---|
| ⬆️ **Zvednout** | **Klepni na pole blízko rohu**, který chceš zvednout o 1. Roh se označí žlutou tečkou. Okolní rohy se samy dorovnají (svah je nejvýš 1 výška na pole) a platí se i za ně. |
| ⬇️ **Snížit** | Stejně jako Zvednout, jen roh sníží o 1 (nejníž na výšku 0). Pole u vody stažené na hladinu se samo zalije; stejně tak Srovnat s tahem začatým ve vodě. |
| ▬ **Srovnat** | **Táhni jedním prstem:** vytyčíš obdélník, který se srovná na výšku pole, kde jsi začal (jeho nejnižšího rohu). Při tahu se ukazuje počet rohů a cena. |
| 🪨 **Zasypat vodu** | **Táhni jedním prstem:** obdélník přes vodu se zasype (800 Kč za pole v cenách 1930) a vznikne rovná tráva, na které jde stavět. Pod mostem to nejde. |
| 🌊 **Rozšířit vodu** | **Táhni jedním prstem:** obdélník od břehu do země se vykope a zalije (600 Kč za pole v cenách 1930). Pole musí navazovat na vodu a ležet na rovině ve výšce hladiny. |
| ⛵ **Kanál** (jen 3D svět) | **Táhni rovně** po rovině v jakékoli výšce (600 Kč za pole v cenách 1930). S řekou ve stejné výšce se spojí sám. Přístavy, lodě i mosty u něj fungují jako u řeky. |
| 🚪 **Zdymadlo** (jen 3D svět) | Táhni kanál **přes svah o jednu výšku** a hra zdymadlo nabídne i s cenou (8 000 Kč v cenách 1930, malá měsíční údržba). Lodě jím proplouvají po jedné, ostatní čekají. Mezi dvěma svahy musí být aspoň 2 rovná pole. |

Terén nejde měnit pod budovou, silnicí, mostem ani u vody (ani na rozích, které s nimi sousedí). Nejvyšší výška je 10.

**Zastávky** (podnabídka Silnice; všechny jsou 1×1, dva druhy):
| Tlačítko | Cena | Kde stojí |
|---|---|---|
| 🚚 **Nákl. průjezdná** | 240 Kč | 1 pole na **rovné silnici** (ne na křižovatce ani v zatáčce), nejdál 3 pole od lesní těžby nebo pily. Auto jí projede ve svém pruhu a zastaví na ní. Z boku se na ni vjet nedá. |
| 🚌 **Osob. průjezdná** | 240 Kč | 1 pole na rovné silnici, kdekoli. |
| 🚚🚌 **Nákl. / Osob. u cesty** | 200 Kč | 1×1 na rovné **trávě vedle silnice**: auto do ní z cesty zajede a otočí se (jako v depu). Pravidla vzdálenosti jsou stejná jako u průjezdných. **Rozšíření:** na pole se vejdou 2 vozidla vedle sebe; další zastávka stejného druhu těsně vedle se přidá k první. **Velká zastávka:** ve 3D tah obdélníkem přes silnici i trávu (nejvýš 16 polí, 8 na délku), tah přes hotové zastávky je spojí i se zbožím, lidmi a trasami. **Kolik se vejde** na jedno pole: 300 cestujících, 200 ks pošty, 1 000 ks od každého zboží v překládce; každé další pole přidá stejně, u nádraží každá dvě pole (`roomFactor` ve `world.js`). |

Nákladní zastávka u lesní těžby je **nakládka** (modrá střecha), u pily **vykládka** (oranžová); ta samá zastávka u pily slouží i jako nakládka prken. Nákladní zastávku lze postavit i do 3 polí od domů města: tam se **vykládají prkna** pro město. Osobní zastávky (zelená střecha) sbírají cestující z domů do 3 polí; nad zastávkou je počet čekajících. Po klepnutí se ukáže náhled, šipkami ho doladíš a stiskneš **Potvrdit**. Zbouráním průjezdné zastávky silnice pod ní zůstane.

**Opětovné klepnutí na zvolený nástroj ho vypne** (zvýraznění zmizí a stavba skončí).

**Druhy mostů** (nastavení v `config.js` → `BRIDGES`):
| Most | Cena za pole | Nejdelší | Poznámka |
|---|---|---|---|
| 🪵 Dřevěný | 200 Kč | 4 pole | auta po něm jedou poloviční rychlostí |
| 🔩 Ocelový | 480 Kč | 8 polí | |
| 🌉 Lanový | 1 000 Kč | bez omezení | |

**Mosty nad plavební cestou (`lift.js`):** od 5 polí délky (`HIGH_LEN`), nebo aspoň dvě hladiny nad vodou, je most **vysoký** a lodě proplují pod jeho prostředními poli. Kratší nízký most na vodě s přístavem je **zvedací**: loď se ohlásí, spadnou závory, most se vyprázdní, zvedne se, loď propluje a most se zavře. Auta i vlaky zatím čekají. Při hustém provozu lodí se most po čase zavře a pustí vozidla, takže se nikdo nezablokuje. Zvedací stroj stojí 1 200 Kč (`COST.lift`) jen při stavbě; starší mosty se změní samy a zdarma. Druh ani stav mostu se neukládá, počítá se z mapy. Ve 2D se mostovka před lodí jen posune nahoru.

Auta a autobusy jsou kresleny stejným stylem jako vlaky (reálné proporce z kvádrů a válců, `drawCar` v `trainart.js`). Silnice má dva pruhy, auta jezdí vpravo. Na most se najíždí plynule po rampě. Auto smí na most jen ve směru mostu (ne z boku).

### Panely
Vlevo nahoře je vždy otevřený jen jeden panel (budova, auto, banka, nebo výběr mostu). Otevření jednoho ostatní zavře.

### Minimapa
Tlačítko **🗺** v dolní liště zapne mapku celého světa s legendou barev (města, podniky, zastávky, depa, silnice, koleje). Klepnutím nebo tažením po mapce se přesune pohled; bílý obdélník je to, co zrovna vidíš.

### Koleje
Zatáčky kolejí se kreslí jako **oblouk** uvnitř pole (čtvrtkruh) a vlaky po něm jedou; na svahu, u přejezdu a u mostu zůstávají pravoúhlé.

**Souběžné koleje:** tratě vedené těsně vedle sebe se samy nespojí. Nová kolej se spojí jen podél tahu, dál tam, kde tah na hotové koleji začne nebo skončí (výhybka, propojení napříč, i zdarma mezi dvěma hotovými kolejemi), kde ji přejde (křížení), a čelně s koncem trati, s nádražím, mostem nebo tunelem v téže ose a s vraty depa. Klepnutí na jedno pole spojí jen konce tratí. **Ve svahu** se dvě koleje těsně vedle sebe propojí šikmým tahem z jedné na druhou. Tratě ze starších her zůstaly propojené; oddělíš je tak, že jednu zbouráš a položíš znovu.

**Souběžné silnice** mají stejná pravidla: silnice vedená těsně vedle jiné (i podél městské ulice) se s ní samo nespojí. Křižovatka vznikne, když tah na hotové silnici nebo ulici začne, skončí, nebo ji přejde; dvě hotové silnice vedle sebe propojí tah z jedné na druhou zdarma. Depo se napojí vraty a zastávka u cesty na všechny přilehlé silnice jako dosud. Když tah skončí jedno pole před cizí silnicí nebo kolejí a nespojí se, řekne to náhled i hláška („Silnice se nespojí: dotáhni až na druhou“; ne u oblouků a šikmých kolejí). Ulice, které staví samo město, a silnice ze starších her jsou propojené se vším kolem.

**Šikmé koleje (45°):** nástrojem **Koleje** táhni prstem **šikmo** (zhruba 27°–63° od os) a položí se šikmá kolej; táhneš-li rovně, položí se rovná jako dřív. Šikmé koleje jdou na **trávu a les, i přes svah, hřbet a do kopce**, ne přes silnice, budovy a mosty. Kde to terén nedovolí, nasype se **násep** (30 Kč za roh a výšku, nejvýš 2 výšky nad zemí), na jedno pole smí kolej stoupat nejvýš o 1 výšku a v kuse nejvýš o 2 výšky, pak musí přijít aspoň jedno rovné pole (i u rovných kolejí; tratě ze starších her zůstávají). Náhled ukáže násep, stoupání, cenu a důvod, když je to moc prudké. Totéž platí pro oblouky a pro rovný tah, který na šikmou kolej ve svahu navazuje. Vlak do kopce zpomalí stejně jako na rovné trati. **Tah k hotové koleji** nemusí být přesně rovný ani šikmý: `railPath()` poskládá rovné a šikmé kusy tak, aby trať skončila přesně pod prstem, a když to nejde, náhled řekne konkrétní důvod (výhybka ve svahu, různá výška, málo místa). Spoj se napojí na rovnou kolej, když čáru začneš nebo skončíš na rovné koleji (krajní pole čáry zůstane rovné a navazuje na sousedy). Vlak jede po šikmé koleji pod 45° a **vozidla se kreslí otočená** (boční pohled při jízdě doleva/doprava na obrazovce, čelní při jízdě nahoru/dolů). Šikmé koleje se bourají buldozerem jako ostatní; nádraží a depa se šikmo stavět nedají.

### Zastávky a nádraží
Při stavbě zastávky vidíš **dosah** (modrá plocha u osobních, oranžová u nákladních) a žlutě orámované podniky, které obslouží; hláška má tabulku, co zastávka přijímá, a cenu. **Nádraží** táhneš po rovné koleji **nebo po volné trávě** – kolej se tam položí sama.

### Depo a auta
Depo má jedna **vrata**: vjíždí se jen jimi. Při stavbě je tlačítko **↻ Otočit** (vrata samy míří k nejbližší silnici nebo koleji); postavené depo otočíš v jeho panelu (**↻ Otočit vrata**), pokud jsou všechna vozidla uvnitř.
1. Postav nákladní zastávku u lesní těžby (**nakládka**), druhou u pily (**vykládka**) a **depo**. Všechno spoj silnicí.
2. Klepni na **depo**: otevře se **okno depa** (jako v OpenTTD) se seznamem vozidel, která v něm právě stojí. Každé má tlačítko **Vyslat**; klepnutím na řádek vozidlo vybereš a dole se objeví **Trasa**, **Prodat** a **Klonovat**. Vedle je **Nové vozidlo**. **Nové vozidlo** otevře vedle druhé okno **Nová vozidla** se seznamem druhů (nákladní auta na dřevo, uhlí, kámen, cihly, prkna, poštovní auto, autobus), podrobnostmi (cena, rychlost, kapacita, provoz) a tlačítkem **Postavit**. Nákladní auto na dřevo stojí 4 000 Kč a uveze 20 ks. Koupené vozidlo se objeví jako nový řádek v depu.
3. U auta stiskni **Nastavit**. V panelu auta šipkami ◀ ▶ vybereš, **odkud** (nakládka) a **kam** (vykládka) jezdí.
4. **🟢 Poslat na cestu:** auto vyjede a samo jezdí tam a zpět.
5. **🔴 Do depa:** auto se vrátí (v depu se zároveň opraví). V depu ho můžeš **prodat**: dokud nevyjelo na trať, vrátí se **celá cena** (když sis spletl sestavu); od prvního výjezdu cena plynule klesá s časem až na 20 % po 15 letech.
6. **🔧 Do servisu:** auto zajede do depa, opraví se na 100 % a pokračuje v trase.

**Panel auta** ukazuje rychlost (km/h), náklad, stav v procentech (barevný proužek), počet poruch, stáří a životnost, ujetou vzdálenost, provozní náklady (měsíční poplatek, cena za pole a kolik auto stálo tento měsíc), výdělek a provoz celkem.

### Prkna do měst
1. Postav **zastávku u pily** (nákladní, do 3 polí od pily), **zastávku u města** (nákladní, do 3 polí od domů) a **depo**. Všechno spoj silnicí.
2. V depu kup **Nákladní auto na prkna** (4 000 Kč, veze 20 ks). V panelu auta šipkami vyber **Odkud** (zastávka u pily) a **Kam** (zastávka u města, vedle ní je jméno města).
3. Auto naloží prkna, která pila vyrobila z dřeva (jedno za den; dřevo do pily musíš dovézt nákladním autem na dřevo), a vyloží je ve městě. Dostaneš základ 38 Kč za kus × koeficient vzdálenosti a město se díky nim rychleji rozroste. Světlý náklad na korbě jsou prkna.

### Heliport a vrtulníky
- Nástroj **🚁 Heliport** (2×2, 2 500 Kč, od roku 1958) v menu Letadla, na rovné volné trávě, i uprostřed města. Je to zastávka i hangár, má 2 plochy; vrtulníky se kupují klepnutím na něj.
- Modely (`eras.js`, `kind: 'heli'`): HC-2 Heli Baby, Mi-1, Mi-2, Mi-8, EC 135. V nabídce jsou všechny, které se v daném roce prodávají, vždy ve verzi pro cestující a pro poštu.
- Létají jen mezi heliporty. Vzlet a přistání svisle, plynulý rozjezd, nad obsazeným heliportem krouží. Kdo na ploše dlouho nakládá a blokuje čekající, odletí dřív.
- Jízdné 3× autobus, pošta 2,1× poštovní auto (`HELI` v `config.js`). Plný vrtulník se zaplatí asi za 1,5–2,9 roku (změřeno na trasách 15, 30 a 60 polí).
- Pohled z kabiny vrtulník nemá. Test: `tools/smoke-heli.js`.

### Letiště a letadla
- Nástroje **✈️ Letiště** (4×4) a **Velké letiště** (8×5, od roku 1937) v menu Letadla, na rovné volné trávě. Letiště je zároveň osobní zastávka a hangár. Klepnutím na něj se kupují letadla (od roku 1923). Rozdíl mezi oběma je popsaný výše u „Letiště a letadla“.
- Letadlo je „autobus s křídly“: stejné příkazy, cestující a pošta, ale létá po přímce jen mezi letišti (`air.js`: plán letu rolování → dráha → stoupání → let → klesání → přistání). Jízdné má vlastní násobky `AIR.fareBase` (nástup) a `AIR.fareTile` (pole), neopotřebuje se a nerozbíjí. Modely (`kind: 'plane'` v `eras.js`, 18 typů 1923–dnes, neověřené mají `verified: false`) se nabízejí všechny právě prodávané (`planesIn` v `airtraffic.js`): na malém letišti malé, na velkém malé i velké; kapacita a rychlost jsou zmenšené (rychlost ≈ 0,22·√(km/h ÷ 130), kapacita ≈ 3,5·√míst).
- **Hospodaření (`airecon.js`, čísla `AIR` v `config.js`):** každé letiště platí měsíční údržbu (malé 800, velké 4200, heliport 200 „polí silnice“; poměry vycházejí z OpenTTD), platí na ni Provozní náklady a inflace a ve Financích má řádek Údržba letišť. Lidé chodí na malé letiště ze 4 polí, na velké z 8 (`AIR.reach`). Letiště si pamatuje 12 měsíců výsledků (`st.bk`), panel ukáže výdělek proti údržbě a důvod ztráty, náhled stavby varuje, ale nebrání. Starší hra to oznámí jednou zprávou.
- Vyvážení měří `node tools/measure-economy.js 8765 air`, meze hlídá `tools/smoke-airbalance.js`.
- Testy: `tools/smoke-air.js`, `tools/smoke-airbalance.js`.

### 3D svět, hlavní svět hry (`lab/svet.html`)
- Otevírá ho hlavní menu (`src/menu.js`) adresou `svet.html?nova&…`, `?test=rok`, `?hra=pozice` nebo `?prenos` (hra předaná přes `sessionStorage`). Bez údajů se vrátí do menu; `?hned` spustí Testovací svět (pro testy). Kořen s `?2d` je záložní 2D mapa.
- **Uložené hry** (`src/gamelist.js`): 3D a 2D mají vlastní pozice, seznam je společný. Hra z 2D se otevře jako kopie ve volné 3D pozici, do 2D pozic se nikdy nezapisuje. Obsazená 3D pozice se přepíše jen po potvrzení. Při odchodu ze 3D se hra uloží do pozice „Naposledy hraná“ (`odchod`).
- **Nabídka ☰** je v `menu3.js`: uložit a nahrát (i soubor), nastavení, co je nového, přechod na 2D, hlavní menu, první kroky. Když je i nízká kvalita asi 20 s pod 16 snímky za sekundu, jednou nabídne 2D (`stuck` v `autoq.js`).
- **Ovládání:** jeden prst posouvá, dva prsty přibližují a otáčejí, oba prsty nahoru nebo dolů naklánějí. Myš: tažení, kolečko, pravé tlačítko otáčí. Klávesy WASD nebo šipky, Q/E otočení, R/F náklon, +/− přiblížení, Home výchozí pohled (stejný úhel jako 2D mapa). Klepnutí na vozidlo nebo stavbu ukáže údaje, vozidlo jde sledovat.
- **Stavění** (ikony vlevo: Prohlížet, skupiny Silnice, Železnice, Lety a lodě, Krajina a Energie, Bourat; nahoře ☰, datum a počasí, pauza, rychlost, peníze = Finance, 🚚 Vozidla, 🙂 Firma, 📊 Konkurence a zprávy): jeden prst táhne trať nebo obdélník bourání, náhled leží na terénu (zelená jde, červená ne) a cena s počtem polí je u prstu. Dva prsty posouvají, přibližují a otáčejí kameru a rozdělaný tah zruší; u okraje obrazovky se kamera při tahu posouvá sama. Myš: levé tlačítko staví, pravé otáčí, prostřední posouvá, kolečko přibližuje, Esc zruší tah a podruhé nástroj. Semafory ve 3D zatím nejsou. V Testovacím světě se provoz nakoupí sám (`demo.js`).
- **Aktivní volba** (`active.css`) vypadá všude ve 3D stejně: žlutá výplň, tmavý text, obrys a ✓. Jen otevřená skupina je šedozelená s ▸.
- **Mřížka terénu** (`gridview.js`): při každém nástroji ji kreslí přímo materiál krajiny (uniformy `uGrid`, `uGridC`; `Buf.tag` odliší zem od střech), nepřidává tedy volání ani trojúhelníky. Svahy jsou dole tmavší a nahoře světlejší, žlutá čára je vrstevnice v půlce výšky. Zvednout, Snížit a Srovnat píšou k rohům u prstu číslo výšky. Volba v ☰: při stavění / vždy / nikdy.
- **Průhlednost ve 3D** (`see3d.js`, `seekind.js`): 🏠 nahoře nebo klávesa X, tentýž panel a uložená volba (`settings.see`) jako ve 2D (`src/seethrough.js`). Každý vrchol krajiny nese v průhlednosti barvy svůj druh (`b.kind`, čísla v `KIND` v `seekind.js`, kde je i shader), nová stavba ho musí před kreslením nastavit a po něm vrátit na 0. Přepnutí jen vymění materiál, bloky se nepřestavují; vypnutá průhlednost používá původní shader. Průhledná plocha kryje jeden ze čtyř vzorků vyhlazování (*alpha to coverage*), takže se nic neřadí a neproblikává. Klepnutí skrz stavbu řeší `height()` v `ui.js`. V pohledu zezadu se stejným materiálem vyřízne dům nebo les mezi kamerou a vozidlem (`cutFrame`).
- **Silniční oblouky** (`src/roadbend.js`, jen 3D): zatáčka mimo město se kreslí jako čtvrtkruh o poloměru až 2,5 pole. Simulace jede dál po středech polí, nic se neukládá. Dvě blízké zatáčky si místo mezi sebou dělí napůl (`room`), na prostředním poli se pak mohou potkat dva oblouky (`bendsAt`). Kdo potřebuje vědět, kde vozovka opravdu je, ptá se `onBend`, `bendOver` a `onBendRoad`. `bendSig` je v otisku podkladu i stromů.
- **Bubliny s částkami** (`pops.js`, při jízdě ve vozidle i uvnitř pohledů, test `smoke-prijem.js`): čtou `state.pops` jako 2D mapa, ale mají vlastní čas (2,4 s bez ohledu na rychlost hry). Platby do 1,6 pole a 0,7 s se sečtou, najednou je jich nejvýš 14, nepřekrývají se a neleží pod tlačítky. Vypínač `settings.pops` je v Nastavení. Obojí hlídá `tools/smoke-look3d.js`.
- **Popisky a tlačítka** (`screen.js`): jména měst, podniků a čísla zastávek se pod ovládacími prvky nekreslí. Nový prvek přidej do `WHAT`.
- **Domy ve svahu:** `floorLevel()` v `land.js` dá domu bez základu podlahu v nejvyšším rohu (jen vzhled, `foundLevel` se nemění), stěny kreslí `ground.js` jako u základů staveb a schody k silnici `plinth.js`.
- **Dráha aut** (`cartrack.js`): oblouk se jede podle pole, odkud auto opravdu přijelo, výjezd ze zastávky zpět se stáčí doleva podle ujeté vzdálenosti. Vše hlídá `tools/smoke-feedback3d.js`.
- **Mosty ve 3D:** tah silnice nebo kolejí země–voda–země ukáže celou trasu (most oranžově ve výšce mostovky, u prstu cena s nejlevnějším typem) a po puštění otevře výběr typu s rychlostí a cenou celé trasy. Teprve klepnutí na typ postaví trať i mosty najednou, ✕ nepostaví nic. Jeden typ platí pro všechny vodní úseky tahu. Když trasa nejde celá (konec ve vodě, oblouk nebo šikmo přes vodu, překážka, peníze), ukáže se důvod a nestaví se nic. Samostatný nástroj Most umí i údolí. Zvedací most má věže, protizávaží, závory a světla (`lifts3d.js`), vysoký most plynulý nájezd do výšky 7 m.
- **Tunely ve 3D:** klepnutí na svah nebo tah; trasa pod kopcem prosvítá modře, při zákazu červeně s důvodem vlevo.
- **Krajina a Energie ve 3D:** Zvednout a Snížit mění roh nejblíž prstu (ukazatel a nový tvar jsou vidět předem), Srovnat, Zasypat vodu a Vysadit les se táhnou jako obdélník. Trolej a vedení tahem, měnírna, rozvodna, elektrárny a úložiště přes náhled s ✓. Nástroje, které ještě nejsou vynalezené, jsou zašedlé.
- **Letiště, heliporty, přístavy a vodojem ve 3D:** skupina *Lety, lodě* (vodojem je v Energii). Náhled je průhledná stavba na zelené nebo červené ploše s dosahem, cenou a důvodem zákazu; letiště má střed pod prstem a kamera ho posune celé do záběru. U přístavu je modře místo lodi a ⟳ ho otočí k jiné vodě, když je na výběr. Nákup, trasa, zprávy a bourání jsou společné s 2D. Trasa lodi vede po vodě, letadla přímo. Sledované vozidlo je uprostřed volného místa vedle panelu, ne pod ním.
- **Noviny a nápověda ve 3D:** stejné obrazovky jako ve hře (`newspaper.js`, `help.js`), stahují se až při otevření (`press.js`). Upozornění na noviny je vpravo pod horní lištou.
- **Provoz ve 3D:** zastávky a depa se staví přes náhled (šipky podle kamery, ⟳, ✓ s cenou, ✕; dosah na terénu, vlevo co se nakládá a vykládá nebo důvod odmítnutí), nádraží tahem i s více kolejemi. Klepnutí na depo, vozidlo, stavbu nebo výmol otevře **stejné panely jako na 2D mapě**. Trasa vybraného vozidla je na terénu s čísly zastávek a zastávku trasy jde vybrat klepnutím. Zprávy ze simulace jsou dole a v ☰ → 📜 Zprávy.
- **Přehledová mapa a filtr podniků** (🗺️ nahoře): klepnutí přesune kameru, bílý obrys je její výřez, dva prsty nebo ＋ － přibližují. Záložka *Podniky* zapíná a vypíná druhy, které na mapě jsou, záložka *Zboží* ukáže nakládku (oranžové kolečko), vykládku (modrý čtverec) a čáru k nejbližšímu cíli se vzdáleností v polích. Klepnutí na podnik vypíše, co odkud a kam vozit. Stejný filtr řídí popisky podniků ve 3D (zdálky ikona, zblízka jméno, sklad a zastávka v dosahu). Volba je v nastavení zobrazení (`bohemian-transport-svet-view`, klíč `map`), ne v uložené hře. Kdo co vyrábí se čte jen z `CARGO` a `INDUSTRY_TYPES`; nový podnik potřebuje jen ikonu v `ICON` (`mapdata.js`) a barvu v `COL` (`src/minimap.js`).
- **Zvuk a hudba ve 3D:** stejný `src/sound.js` a `src/music.js` i nastavení jako ve 2D, ovládání je v ☰ → Nastavení → Zvuk. Posluchače nastaví `sound3d.js` přes `setEar()`: místo uprostřed obrazu, hlasitost podle vzdálenosti kamery (naplno do 90 m, ticho od 1 500 m, na malé mapě dřív), strana podle polohy vůči pohledu. Sledované vozidlo zní naplno a okolí je ztlumené. Zní jen to, co má ve hře nahrávku nebo jednoduchý zvuk; letadla, přejezd, podniky, voda, les a město čekají na nahrávky stejně jako ve 2D.
- **Rychlost dopravy:** auto při každém kroku hledá, za kým stojí. Aby neprocházelo všechna vozidla na mapě, rozdělí je `carGrid()` v `trucks.js` na začátku `simStep` do čtverců 8 × 8 polí a `carsNear()` vrátí jen ta ze sousedních. Pořadí je stejné jako v `state.trucks`, výsledek je proto totožný. Mimo `simStep` se prochází vše jako dřív.
- **Noc ve 3D** (`night.js`, `nightkind.js`): tlačítko 🌙, volba `settings.night`, jen vzhled. Po výpočtu počasí ztlumí slunce a přebarví oblohu, mlhu a vodu. Okna rozsvítí shader v `tex.js`, který pozná sklo ve vzoru průčelí podle barvy; která svítí, určí náhoda podle okna a místa domu. Světla ulic a vozidel jsou svítivé plošky (nejvýš 900) v jednom volání, ne skutečná světla.
- **Počasí ve 3D** (`weather3d.js`): sílu deště a sněžení bere z `weatherShown()` jako 2D mapa, oblačnost z `clearSky()`. Kapky a vločky jsou jedno volání (500 / 1 300 / 2 200 kusů podle kvality) a hýbe jimi shader. Zatažená obloha tlumí slunce, mlha zkrátí dohled. Vypíná se volbou *Počasí na obrazovce*.
- **Proud ve 3D** (`powerview.js`): s otevřenou nabídkou Energie svítí trolej a vedení barvou podle proudu (stejná pravidla jako `powerart.js`), nástroj Vedení vyznačí i zdroje a odběratele. Je to zvláštní vrstva, krajina se kvůli ní nepřestavuje.
- **Jízda s vozidlem** (`ride.js`, `ride.css`): panel vozidla → **👁 Z kabiny a řízení**. Pohledy Kabina, Zezadu a Volná; tahem se rozhlížíš. Pedály, tlačítka i pravidla řízení a nehod jsou tytéž jako ve 2D (`src/driveui.js`, `src/drive.js`). Přístroje ukazují rychlost, povolenou rychlost (`watch` v `src/motion.js`), nejbližší návěst (`nextSignal` v `src/traffic.js`), u letadel výšku. ✕ nebo Zpět v telefonu vrátí kameru, kde byla. Kamera se zapojuje přes `rig.auto`; polohu vozidla bere z `fleet.pose` ve stejném okamžiku, ve kterém se vozidlo kreslí, jinak by se obraz cukal. Tunely mají skutečný vnitřek (`bore` ve `ways.js`) a je jimi vidět skrz.
- **Jedny panely pro 2D i 3D:** `initUI(page)` v `src/interface.js` dostane od stránky, jak místo najít, ukázat a jet s vozidlem (`find`, `show`, `ride`), 3D svět přidá `cab`, `say`, `build` a `pickStop`. Panely tak neznají kameru ani kreslení. Nový panel nebo tlačítko se ve 3D objeví samo; prvky, které k tomu potřebují, jsou v `lab/svet.html`.
- **Jak to funguje:** stejná simulace nad stejným stavem, kreslí Three.js. Mapa je rozdělená na bloky 16 × 16 polí a po změně se přestaví jen dotčené. Nová stavba nebo údaj na mapě potřebuje tvar v `objects.js` nebo `ways.js` a položku v otisku bloku (`sign()` v `chunks.js`). Podrobnosti, měření a další etapy: `NAVRH-3d-krajina.md`.
- Pravidla a ceny jsou ve hře jen jednou (`planLine` a `commitLine` v `src/buildings.js`), tvar tahu počítá `src/linetool.js` společně pro 2D mapu i 3D svět. Další nástroj tažený po polích = řádek v `TOOLS` v `build.js`.
- Uložení: ☰ → pozice 1 až 3 a každý Nový rok pozice Automaticky (ne v Testovacím světě). Klíče začínají `bohemian-transport-svet-save-`, na běžné hry nesáhnou.
- Soubory v `lab/world3d/`: `hittest.js` (které vozidlo je pod prstem), `blinkers.js` (blinkry), `main.js` (scéna, smyčka, kvalita), `ui.js` a `svet.css` (rozhraní), `menu3.js` (nabídka ☰, ukládání, nastavení), `build.js` (stavění tahem a lišta nástrojů), `press.js` (noviny a nápověda), `spans.js` (mosty: trasa přes vodu, výběr typu, náhled mostu a tunelu), `corner.js` (zvednutí a snížení rohu), `place.js` (náhled zastávek, dep a staveb energie), `mapa.js` a `mapa.css` (přehledová mapa s filtrem), `mapdata.js` (co na mapě stojí a co kam vozit), `labels.js` (popisky podniků), `stoplabels.js` (názvy zastávek), `ops.js` (panely, trasa, zprávy), `tiles.js` (barevná pole na terénu), `camera.js`, `chunks.js` (bloky), `land.js` (výšky), `ground.js` (terén), `ways.js` (cesty, mosty, tunely, vedení), `objects.js` (stavby), `trees.js`, `roadcars.js`, `roadparts.js` a `roadworker.js` (podrobná auta a autobusy z `lab/models` zblízka, z dálky jednoduché), `autoq.js` (automatická kvalita), `vehicles.js`, `aircraft.js` (letadla a vrtulníky z rozměrů v `src/airart.js` a `src/heliart.js`), `moving.js` (závory, návěstidla, vrtule, kouř), `lifts3d.js` (zvedací mosty), `boats3d.js` (díly lodí a brázda), `season.js` (roční období), `sky.js` (obloha, slunce, voda), `weather3d.js` (déšť, sníh, mlha), `sound3d.js` (odkud se poslouchá), `powerview.js` (barva proudu), `tex.js` a `buf.js` (vzory a stavba sítí), `model.js` (převod modelů z kabiny), `demo.js`.
- **Domy a památky ve 3D:** `houses3d.js` má tvar pro každou z 36 podob z `src/houseart.js` (řadové domy na náměstích `rowHouse`), `shapes.js` stavebnici tvarů, `facade.js` kreslené vrstvy fasád do pole textur, `sights3d.js`, `castles3d.js` a `castlessk3d.js` památky. Každý tvar se složí jednou a do bloků se jen kopíruje.
- **Pouliční lampy** (`lamps3d.js`): čtyři tvary podle doby (`LAMPS`), podél rovných ulic měst (`state.road` = 2) na každém druhém poli, v obci pod 80 obyvatel na každém čtvrtém, strany se střídají. Místa se počítají z mapy (`lampAt`), nic se neukládá; seznam patří k bloku krajiny a obnoví se s ním. Kreslí se jen kolem kamery, dvě volání: sloupy a hlavice. V noci `lampGlow(0–1)` rozsvítí hlavice a `chunkLights()` dá `night.js` světla jednoho bloku; `lampSpots()` vrátí totéž pro celou mapu: `[x, y, z, výška žárovky nad y, barva]` (y = zem + 0,25 m; celá mapa, nevolat každý snímek). Lucerny na náměstích jsou součást památek a do seznamu nepatří. Test: `tools/smoke-lampy.js`.
- **Kvalita** (Nastavení → Obraz → Kvalita): *automaticky* začne na střední; když je půlka snímků pomalejší než 24 za sekundu asi 5 sekund v kuse, ubere stupeň, po 30 sekundách rezervy ho vrátí (nejvýš jednou, aby nekmitala). Ruční volba (nízká, střední, vysoká) se už sama nemění. Pravidla jsou v `autoq.js`, čísla stupňů v `QUALITY` v `main.js`.
- **Počet snímků** (`Pace` v `autoq.js`): na displejích nad 105 Hz se kreslí zhruba 60 snímků za sekundu, v zastavené hře s kamerou v klidu a s volbou **Úspora baterie** 30. Kontrola: `tools/smoke-tempo.js`.
- **Česká krajina ve 3D** (`src/countryside.js`): úzká políčka po celé mapě, v letech 1950 až 1960 se po čtvercích 8 × 8 polí mění ve velké lány, od roku 1995 kvete řepka. K tomu pastviny s dobytkem, remízky, aleje podél rovných silnic mimo město, boží muka, posedy a seníky. **Jen ozdoba:** počítá se z polohy a roku, nic se neukládá, staví se přes ni bez ceny a na zastavěném poli a hned u domů zmizí (`landAt()`). Pole u farem počítá dál `fields.js` a mají přednost.
- **Barvy plodin** (`crops.js`): vrchol pole nese jen číslo plodiny (alfa barvy), barvu a vzor bere shader z tabulky podle dne v roce. Změna měsíce proto nepřestavuje žádný blok. Ohrady a drobnosti (`rural.js`) jsou součást bloku, dobytek, panáky a balíky (`farmlife.js`) instance jen kolem kamery, na nízké kvalitě se nekreslí.
- **Stromy** (`trees.js` tvary, `treespots.js` místa, `grove.js` kreslení): osm druhů, tři stupně (podrobný do `hero`, střední do `mid` metrů, dál jeden tvar na jehličnany a jeden na listnáče). Blízké stromy se skládají do společných instancí podle druhu, jen při změně záběru. Nový druh = řádek v `SPECIES`, `STRETCH`, `TONE` a `SHAPE`.
- **Točící se kola** (`wheels3d.js`): vrchol kola nese střed a poloměr (`whl`), instance ujetou dráhu (`roll`), otáčí shader bez volání navíc. Kola se poznají sama: díl `wheel()` z `cab3d.js` a skupina `kolo` z `lab/models/road.js`. Dlouhá tenká tyč přes hnací kola se změní v pohyblivou spojnici a ojnici.
- **Podrobná auta** staví vedlejší vlákno (`roadworker.js`, `roadparts.js`), kreslí se jen do `car` metrů od kamery (60 / 130 / 200 m podle kvality) a dál je nahradí jednoduchý tvar přebarvený podle podrobného. `roadparts.js` nesmí používat stránku (`document`) ani stav hry. Vozidla mimo záběr se vynechají. Stíny vozidel a stromů se počítají z jednoduchých tvarů (`thinShadow` v `buf.js`).
- Testy: `tools/smoke-main3d.js` (hlavní menu, uložené hry, kopie z 2D, plné úložiště, bez WebGL 2), `tools/smoke-world3d.js`, `tools/smoke-build3d.js` (stavění), `tools/smoke-ops3d.js` (první linka autem a vlakem), `tools/smoke-map3d.js` (mapa a filtr), `tools/smoke-ambient3d.js` (zvuk, hudba, počasí, barva proudu). Bez WebGL 2 se ukáže vysvětlení a cesta zpět.

### Lodě a přístavy
- **Přístav** (menu Lodě): 2×2 pole rovné trávy u hladiny, přímo u vody s aspoň 12 spojenými poli. Klepnutí na břeh nebo do vody najde nejbližší vhodné místo, ↻ změní stranu k vodě. V `state.stations` je to stanice `kind: 'rail'` s příznakem `port` (`face` = strana k vodě, `dock` = pole, kde loď stojí), takže výroba, cestující i pošta fungují jako u nádraží. V `state.depots` je zároveň loděnice.
- **Loď** je `type: 'truck'` nebo `'bus'` s příznakem `ship`. Zboží nakládá a vykládá u podniků do 3 polí. Kde podnik není, nastaví hra příkaz „složit do skladu“ / „naložit ze skladu“ sama (`o.via`), protože přístav sdílí sklad se zastávkami a nádražími do 3 polí (`portLinks`).
- **Plavba:** A* osmi směry po vodě (`waterPath`), pod mosty jen kolmo a tam, kde se loď vejde nebo kde se most zvedne (`lift.js`), u břehu je pole dražší. Loď se drží vpravo, takže se v úzké řece minou dvě. U mola stojí nejvýš 2, další čekají nejdéle `SHIP.patience` kroků a pak proplují, aby se nic nezablokovalo natrvalo. Lodě se neporouchají, jen jim obrůstá trup (`hullPace`, nejvýš `SHIP.foul` pomaleji), a pohled z kabiny nemají.
- **Bez trasy** loď odpluje od mola a zakotví u břehu (`anchorSpot`). **Údržba** přístavu je `SHIP.upkeep` (stejné jednotky jako letiště, `portUpkeep` v `airecon.js`) a účtuje se mezi infrastrukturu. Lodě nejdou řídit z kabiny.
- **Řeka:** nová mapa má řeku přes celou délku (kromě volby Voda „Skoro žádná“) (od 192 polí i přítok napříč) s rovnou nivou pro přístavy (`rivers()` v `generation.js`). Staré uložené mapy se nemění, tam záleží na jezerech.
- **Modely** (`kind: 'ship'` a `'shipPax'` v `eras.js`) mají v poli `look` podobu ze `shipart.js` (2D) a `boat3d.js` (3D). Ve 3D se tlačná souprava ohýbá v kloubech a drží ji lana, parníky před mostem sklápějí komín, kolesa se točí a za lodí zůstává brázda (`lab/world3d/boats3d.js`). Ekonomiku lodí změří `node tools/measure-economy.js 8765 3`.
- **Bójky (`bojky.js`, 3D `lab/world3d/buoys3d.js`):** Lety, lodě → Bójka, klepnutí na vodu. `state.buoys = [{ id, x, y, size }]`. V trase je to příkaz `{ dep: 'bojka', b: id }`: co přeskakuje příkazy, které nejsou zastávka (`dep`), přeskočí i ji. `seaRoute` spojí cestu přes bójky až k přístavu do jednoho celku, takže loď u bójky nebrzdí; `passBuoys` posune příkaz, jakmile je blíž než 0,8 pole. Bójku vybereš klepnutím při výběru zastávek trasy. Zbouraná nebo zasypaná zmizí ze všech tras.
- **Loděnice (`lodenice.js`, tvar `lodenice3d.js`):** Lety, lodě → Loděnice, 2×2 na břehu s dokem na vodě (`B.YARD`, místo hledá `portSpot`). Je to depo `{ port, yard, face, dock, id, name }` bez stanice, `shipHome` najde domov lodi v přístavu i v loděnici. Nákup, servis (sám pod `SERVICE_AT`, nebo příkazem) a výměna (`swap.js`) fungují v nejbližší loděnici na stejné vodě (`yardFor`). Přístavy prodávají lodě dál. Uložení VERSION 58.
- Testy: `tools/smoke-ships.js`, `tools/smoke-bojky.js` (s cestou ke snímku zkouší 3D svět).

### Test 3D (`lab/`)
- Z úvodní nabídky 3D krajiny (**🚂 3D modely na dnešní mapě**) vede cesta na samostatnou stránku `lab/index.html`, která načte stejnou hru (`../src/main.js`), hned otevře Testovací svět a vozidla, domy a les kreslí z 3D modelů. Má vlastní uložené hry (`window.BT_LAB`, klíč v `saves.js`), takže hru v kořeni neovlivňuje.
- **Jak to funguje:** `lab/car3d.js` vykreslí model knihovnou Three.js do skrytého plátna přesně pod úhlem mapy (izometrie 2 : 1, 30°) a hra ten obrázek vloží na jeho místo v pořadí zezadu dopředu. Hotové obrázky se ukládají do mezipaměti podle směru, sklonu, natočení kol a přiblížení. Háčky jsou v `view3d` (`src/renderer.js`): `train` a `car` (vlaky), `heading` a `road` (auta a autobusy), `house`, `forest`, `portal`, `gauge`. Bez WebGL se kreslí 2D.
- **3D modely lokomotiv** mají od 0.119 všechny stroje ve hře (`lab/models/csd*.js`; společné díly parních strojů 475.1 a 556.0 jsou v `skoda.js`, elektrických v `elektro.js`). Tvary 556.0 a 150 jsou zatím odhad bez porovnání s fotkou.
- **Nový 3D model lokomotivy:** soubor do `lab/models/`, řádek do `LOCO_MODELS` v `car3d.js` a skutečná délka do `LEN` v `lab/lab.js`. Lokomotiva se pak sama objeví v depu.
- Modely: `csd423.js`, `csd534.js`, `csd720.js` (společné díly v `common.js`, předlohy a odhady v `NAVRH-fotky-modelu.md`), `csd310.js` (ČSD 310.0 podle výkresu a fotografie stroje 310.076; fotografie v projektu nejsou), `wagons.js` (vagóny, zatím obecné), `scenery.js` (domy a stromy, zatím obecné).
- **3D auta a autobusy:** `lab/models/road.js` je společná stavebnice (kola, blatníky, kapota, kabina, skříň autobusu, valník, cisterna, poštovní skříň a náklad), `trucks3d.js` a `buses3d.js` mají pro každý typ jen rozměry, tvary a barvy. Klíčem je `id` z `src/eras.js`; vozidlo, které tam model nemá, se samo kreslí ve 2D. Nový model = jeden záznam v `TRUCKS` nebo `BUSES`. Rozměry se píšou jako vzdálenost „a“ od předního konce vozu v metrech. Model má nejvýš 6 000 trojúhelníků (hlídá test).
  - Náklad se ukazuje po třetinách. Podvozek s kabinou se staví jednou, nástavba podle zboží zvlášť. V jednom snímku se připravuje nových obrázků jen asi za 8 ms; do té doby je vidět minulý obrázek nebo 2D kresba.
  - Auto s modelem v zatáčce plynule natáčí (`roadHeading` v `lab/car3d.js`) a sklápí se podle svahu a mostu. Je to jen kresba, simulace dál zná čtyři směry.
  - Podle fotek jsou Tatra 27, Tatra 138 a Karosa ŠM 11; nápravy a dveře autobusů 706 RO, 706 RTO, ŠM 11, B 731, B 931 a Citaro podle rozměrů ze zdroje. Ostatní tvary a barvy jsou odhad (`NAVRH-overeni-udaju.md`, `NAVRH-fotky-modelu.md`). Nárazník před vozem staví `t.bumper` i s konzolami k rámu, šikmý spodní okraj okna dělá `drop` u `t.decal` (`road.js`).
  - Obrázky závisí i na stupni sněhu (`look.level`). Ořez v portálu, jízda mimo silnici a potápění řeší `truck()` v `renderer.js` stejně pro 2D i 3D.
  - **Elektrická auta a elektrobusy** (SOR EBN 10,5, Škoda Perun, Škoda E’City 12, Tesla Semi) jsou v `lab/models/electric3d.js`, `trucks3d.js` a `buses3d.js` si je jen připojí. Tesla Semi je tahač, náklad proto veze krátký návěs (herní odhad, celek 12,1 m jako autobus). Zjednodušenou podobu pro pohled z kabiny a pro 3D mapu z dálky mají v `src/evlook.js` (délka, barvy, schránky na střeše) a kreslí ji `cabcars.js`.
  - Test: `tools/smoke-car3d.js`.
- **Podniky ve 3D:** `lab/models/industry.js` staví modely ze stejných popisů v metrech jako 2D kresba (`src/factoryart.js`), takže změna popisu se projeví v obou. Háček `view3d.plant`, mezipaměť v `lab/plant3d.js`. Kouř, těžní kola a křídla mlýna jsou dál 2D přes model.
- **Dopravní stavby ve 3D:** `lab/models/transport.js` (depa, nádraží, zastávky, letiště, měnírna, rozvodna) kreslí `lab/build3d.js` přes háček `view3d.building` v `renderer.js`. Hraniční nádraží je zatím kreslené.
- 3D používá knihovnu Three.js (MIT, `lab/vendor/three.min.js`), jediná externí knihovna a jen v této složce. Test: `tools/smoke-lab.js`.

### Dobové noviny
- 1. ledna vyjde titulní strana s událostmi roku (`newsdata.js`, vytváří ho `tools/build-newsdata.js` z `NAVRH-noviny-data.md`), obrázkem kresleným v kódu (`newsart.js`) a novými stroji v prodeji. Zobrazení a archiv jsou v `newspaper.js`, volba v Nastavení → Noviny. Test: `tools/smoke-news.js`.

### Autobus
1. Postav dvě **osobní zastávky** (domy do 3 polí), v různých městech nebo na dvou koncích jednoho města (viz Městská doprava níže), a **depo**. Všechno spoj silnicí.
2. V panelu depa stiskni tlačítko **Autobus** (4 500 Kč, 30 míst). Jezdí stejně rychle jako nákladní auto a má stejné opotřebení, poruchy, servis, životnost i provozní náklady. V depu ho prodáš za 125 Kč.
3. V panelu autobusu otevři **📋 Trasa** a vyber zastávky (u zastávky je vidět její město). Když je trasa špatně (stejná zastávka, dvě zastávky moc blízko v jednom městě, zastávka bez domů), panel to napíše.
4. Autobus jezdí tam a zpět. Na zastávce nastoupí jen lidé, kteří chtějí do města **druhé** zastávky (bez přestupů). Když není plný, počká nejvýš 2 dny na další.
5. **Jízdné** za člověka = (3 Kč + 0,41 Kč × vzdálenost zastávek v polích) × rychlost. Když cesta od nástupu trvá nejvýš 2 dny + 1 den na každé pole vzdálenosti, platí se plná cena; pomalejší cesta (poruchy, objížďky, kopce) dostane poměrně méně, nejméně 30 %. Částka vyskočí nad autobusem (žlutě, když nebyla plná).
6. Panel autobusu ukazuje obsazenost (cestujících n/30), kolik lidí převezl a poslední jízdu (lidí, dní, Kč, % ceny).

### Městská doprava a malé autobusy
- **Jízdy po městě (`mhd.js`, čísla `CITY`):** autobus vozí lidi i mezi zastávkami jednoho města. Zastávky musí být aspoň 4 pole od sebe a jejich dosah se smí překrývat nejvýš z poloviny, jinak lidé dojdou pěšky. O domy v dosahu víc zastávek se zastávky dělí, přidáním další hned vedle lidé nepřibudou.
- Lidé do města čekají zvlášť (`st.city = { číslo zastávky: počet }`, nejvýš 50), nezabírají místo lidem do jiných měst. V autobuse jsou skupiny `k.city` s cílem a místem nástupu. Nastoupí jen ten, k jehož zastávce autobus dojede, než opustí město; nepřestupuje se. Když trasu změníš, vystoupí a čekají dál.
- **Jízdné** je 1,6 Kč + 0,55 Kč za pole. Ve Financích má vlastní řádek 🚏 Městská doprava. Změřená návratnost linky se 2 až 3 zastávkami je asi 0,8 až 2,4 roku.
- **Malé autobusy** (🚐 v depu, `kind: 'minibus'` v `eras.js`): míň míst, nižší cena, provoz 55 % měsíčně a 50 % za pole. V malém městě se vyplatí víc než velký, na plné lince vydělá víc velký. Podrobné modely jsou v `lab/models/minibus3d.js`, podoba z dálky v `evlook.js` (`MINI_LOOK`).
- **Názvy zastávek (`stopname.js`, panel `stopui.js`):** osobní zastávka dostane jméno podle města a místa, v panelu ji ✏️ přejmenuješ. Ve 3D má označník podle doby v barvě firmy (`stopsign.js`) a nad sebou název (`lab/world3d/stoplabels.js`, do 430 m od kamery, vypínač v ☰ → Nastavení).
- Zkouška: `tools/smoke-mhd.js`.

Když vozidlo nemá cestu, panel napíše **proč** (chybí 2 pole silnice, různá výška, zavřený most) a **📍 Ukázat** přenese pohled na místo, kde se síť přerušila, a označí ho červeným kruhem (`routegap.js`, `lab/world3d/gapmark.js`). Novému autu navrhne hra jen zastávky, ke kterým se z depa dá po silnici dojet; trasu, kterou upravil hráč, už nikdy nedoplňuje (`firstroute.js`). Auta jezdí po silnicích, mostech, zastávkách a depech.

### Ukládání a nastavení
- **Hodnocení městem (`rating.js`, čísla `RATING`):** −1000 až 1000, uložené u města (`t.rate`). Zlepšuje ho každá plněná potřeba města za měsíc a stromy v okolí, zhoršuje kácení a bourání domů. Od 200 (Dobré) smí hráč dům vykoupit a zbourat (cena podle druhu domu); kostel a poslední tři domy ne. Tlačítka po klepnutí na dům (`townui.js`, u každého cena a účinek): reklama (malá, střední, velká: +40 / 70 / 100 % lidí a pošty na zastávkách do 5 / 10 / 20 polí od středu na 3 / 4 / 6 měsíců, konkurenci vrátí 30 / 60 / 100 % přebraných zákazníků), dotace na domy (6 kroků růstu za 3 měsíce, +60), vysadit stromy (jen do 250), podplatit (+200, 12 % že praskne, jednou za půl roku) vyvlastnit (1,5× cena, hodnocení klesne 2,5× víc). Test: `tools/smoke-savefile.js`.
- **Průhlednost (`seethrough.js`, 🏠 na dolní liště nebo klávesa X):** panel jako v OpenTTD. Horní řada zprůhlední druh věcí (popisky, stromy, domy, podniky, nádraží a depa, mosty, vedení), spodní řada „skrýt“ je úplně schová. Je to jen vzhled, uložené hry se to netýká.
- **Automatické ukládání:** každý Nový rok do zvláštní pozice „Automaticky“ (v Nahrát hru nahoře), vypíná se v Nastavení. Testovací svět ani zátěžová zkouška se neukládají.
- **Uložit hru / Nahrát hru:** 3 pozice v úložišti prohlížeče (localStorage). Uložená hra zůstává jen v tom prohlížeči a na tom zařízení. V seznamu pozic je vidět i velikost mapy; hra se nahraje ve své velikosti.
- **Nastavení:** nápověda zapnuto/vypnuto, velká tlačítka, kvalita grafiky (nízká / střední / vysoká), celá obrazovka, **nezhasínat displej**, **ukazatel FPS**, **inflace cen** (vypnutá / nízká / střední / vysoká), **provozní náklady** (ceny pro začátek hry; nízké: auto 15 Kč/měsíc, silnice zdarma; střední: auto 30 Kč/měsíc + 1 Kč za pole, silnice 2 Kč za 10 polí; vysoké: auto 75 Kč + 3 Kč za pole, silnice 5 Kč za 10 polí). Nastavení je v hlavním menu i v menu pauzy.
- **Roční období** a **Počasí na obrazovce** (výchozí zapnuto) jsou jen vzhled; simulace běží stejně i po vypnutí. V Testovacím světě jsou v Nastavení tlačítka 🧪 Skočit na další období, déšť nebo sněžení (datum se posune dopředu).
- **Ukazatel FPS:** v horní liště ukazuje, kolik snímků za vteřinu se kreslí a kolik ms trvá jeden snímek. Hodí se ke kontrole plynulosti na telefonu. Když hra běží, kreslí se nejvýš 20 snímků za vteřinu (to stačí na animace). Při posouvání mapy prstem až tolik, kolik zvládne obrazovka.

## Soubory projektu

```
index.html     stránka hry: plátno, lišta, panely, tlačítka; spouští src/main.js
main.css       vzhled rozhraní (lišta, panely, tlačítka, menu, rozložení na šířku)
README.md      tento popis
ROADMAP.md     stav hry: hotovo, rozpracováno a známé chyby, plány
CLAUDE.md      pokyny pro Claude Code (jak se mnou pracovat)
src/           veškerý kód hry (jedna plochá složka)
```

### Co dělá který soubor v `src/`
- `air.js` – letiště a letadla: geometrie letiště (`airGeom`) a dráhy letu (`takeoffPath`, `landPath`, `flyPath`); pohyb letadla je v `trucks.js` (`stepPlane`).

**Základ**
| Soubor | K čemu slouží |
|---|---|
| `config.js` | **Všechna čísla na jednom místě:** velikost mapy, ceny, rychlost a kapacita aut, půjčky, výroba, rozmístění podniků. |
| `state.js` | Celý stav hry v jednom objektu `state` (mapa, budovy, auta, peníze, datum, ovládání). Funkce `resetGame()` vrací hru na začátek. |
| `main.js` | Spuštění hry: propojí menu, simulaci, grafiku a ovládání. Obsahuje hlavní smyčku (každých 50 ms simulace, rozhraní a kreslení). |

**Simulace** (neví nic o obrazovce)
| Soubor | K čemu slouží |
|---|---|
| `gameLoop.js` | Herní čas: 1 den = 1 vteřina při ×1, přepínání rychlosti, denní výroba, měsíční úrok, kroky aut. |
| `production.js` | Denní výroba: lesní těžba kácí nejbližší les, pila mění dřevo na prkna, vykácený les po 90 dnech doroste. |
| `trucks.js` | Vozidla (nákladní auta na dřevo a na prkna i autobusy, oba v `state.trucks`, autobus má `type: 'bus'`): nákup, prodej, trasa odkud/kam, vyslání a návrat do depa, nakládka, vykládka a výdělek, cestující v autobusu a jízdné (`busAtStop`), jízda. |
| `economy.js` | Půjčka, splátka, měsíční úrok, provozní náklady aut a silnic a hlídání bankrotu. |
| `difficulty.js` | Obtížnost nové hry: počáteční peníze, úrok, kdy přijde bankrot. |
| `outlook.js` | Výhled financí: příští vyúčtování, kdy dojdou peníze, ztrátová vozidla a přeplněné linky, varování. |
| `rivals.js` | Konkurenční firmy: měsíční hospodaření, linky, ubírání cestujících, hodnota firem a obchod s podíly. |
| `rivalbuild.js` | Stavění soupeřů na mapě: plán cesty (`planRoad`), sídlo, zastávky, depo, silnice a mosty po dnech, zánik firmy (`dropFirm`). |
| `rivalcargo.js` | Nákladní linky soupeřů: kam se vyplatí vozit, místo pro zastávku u podniku, výsledek linky. |
| `rivalrail.js` | Vlaky soupeřů: výběr vlaku, hledání trasy, stavba trati po dnech, zrušení linky. |
| `rivalbus.js` | Autobusy, nákladní auta a vlaky soupeřů na mapě: nákup, vypravení, zaseklé vozy, skutečný výsledek linky za měsíc. |
| `sabotaz.js` | Nálož na věci soupeře: co je na dosah, riziko, odpočet, výbuch a následky. |
| `owner.js` | Komu co patří: majitelé silnic a kolejí, stavění na účet soupeře (`asFirm`). |
| `rivalinfo.js` | Popis soupeřovy stavby po klepnutí. |
| `pathfinding.js` | Hledání nejkratší cesty po silnicích (prohledávání do šířky). Na most se nesmí vjet z boku. |
| `world.js` | Pomocné funkce mapy: je pole v mapě, je místo volné, zápis a smazání budovy, po čem se dá jezdit, vzdálenosti. |
| `generation.js` | Vytvoření náhodné mapy (šum → voda, les, tráva, řeka přes mapu) podle semínka (`seed`) a generátor náhodných čísel. |
| `industries.js` | Rozmístění dvojic podniků na nové mapě: lesní těžba (3×3) + pila (4×4), lom (3×3) + cihelna (4×4), uhelný důl (3×3) + elektrárna (4×4), farma + mlýn, železo, chmelnice + pivovar, vinohrad a studny. |
| `passengers.js` | Cestující: dosah osobní zastávky (`catchment`), denní příchod cestujících podle cílových měst (`dailyPassengers`), text čekajících pro panel. |
| `brewery.js`, `breweryart.js` | Chmelnice, pivovar a vinohrad: výroba, zalévání, texty panelů; kresba podle období. |
| `sandpit.js`, `sandpitart.js` | Pískovna: těžba, stupně jámy, pozemky a důvody odmítnutí, zprávy, panel, rozmístění na mapě; zjednodušená 2D kresba. |
| `../lab/world3d/sandpit3d.js` | Pískovna ve 3D: povrch jámy s vodou, stroje na břehu, pláž, borovice v rozích a plovoucí bagr. |
| `growth.js` | Růst měst: obsluha (`noteTown`), rychlost růstu (`growthInterval`), denní postup a krok růstu (`dailyGrowth`, `growTown`), prodlužování ulic a poloměr města (`extendStreet`), texty pro panel (`growthLines`). |
| `towns.js` | Města: seznam jmen, výběr místa, ulice (silnice města = hodnota 2 v `state.road`), domy (`state.house` = číslo města × 8 + typ domu), obyvatelé (`housePop`). |
| `terraform.js` | Nástroj **Krajina**: zvednutí a snížení rohu terénu, srovnání obdélníku, dorovnání okolních rohů a cena (`planTerra`, `raiseCorner`, `planLevel`, `commitLevel`). |
| `buildings.js` | Stavění a bourání: zastávky a depa s náhledem, silnice a buldozer v rovné čáře, plánování a stavba mostu (`planBridge`, `buildBridge`), ceny, texty do panelů budov. |

**Grafika** (jen čte stav a kreslí)
| Soubor | K čemu slouží |
|---|---|
| `renderer.js` | Kreslení celé mapy: terén, voda, stromy, silnice, mosty, budovy, auta, náhledy, popisky, úrovně kvality. Kvůli rychlosti kreslí nepohyblivé věci jednou do **mezipaměti** (viz níže). |
| `camera.js` | Kamera: posun, přiblížení, přepočet bodu na obrazovce na pole mapy. |
| `iso.js` | Přepočet pole na izometrický bod. Zatím ho nic nepoužívá (viz ROADMAP). |

**Ovládání a rozhraní**
| Soubor | K čemu slouží |
|---|---|
| `lab/models/livery.js` | Která barva modelu auta a autobusu je lak: nahradí ji barva firmy (`firmPaint` v `hq.js`, `state.firm.paint`). |
| `zip.js` | Zhuštění velké uložené hry (LZW, od 300 tisíc znaků), aby se do prohlížeče vešla i mapa 1024 × 1024. Malé hry zůstávají obyčejný text. |
| `../tools/measure-doprava.js` | Měření dopravy na skutečné mapě: čas kroku hry s 0 až 300 vozidly, s volbou „profil“ i nejdražší funkce. |
| `../tools/measure-start.js` | Měření: zkušební hráči (opatrný, chtivý, s půjčkou, autobusy, vlak) na všech obtížnostech; vypíše zisk, nejnižší stav peněz a krach. |
| `../tools/smoke-noc.js` | Zkouška noci: tlačítko, tma, svítící okna, ulice a vozidla, kužel světel míří dopředu ve všech směrech, návrat na stejný den, hra se nemění. |
| `../tools/smoke-obtiznost.js` | Zkouška obtížnosti: peníze, úrok a bankrot každé úrovně, volba v Nové hře, uložení, starší hra zůstává Těžká. |
| `../tools/smoke-finance.js` | Zkouška výhledu financí: odhad příštího měsíce proti skutečně strženým penězům, zisk vozidel za měsíc, varování, panel ve 3D. |
| `../tools/smoke-prehrady.js` | Zkouška přehrad na skutečné mapě: ohlášení, zákaz stavby, napouštění, ostrůvky, uložení, starší hra, hranice ve 3D a na mapě. |
| `../tools/smoke-rozsireni.js` | Zkouška rozšíření nádraží: délka, další koleje, rozjezdy, dosah, trolej, provoz přes přestavbu, co nejde, tah ve 3D. |
| `../lab/world3d/canals3d.js` | Hladina kanálů ve 3D: vlastní kousky vody ve výšce kanálu (řeky kryje jedna velká plocha v `sky.js`). |
| `locks.js` | Zdymadla: poloha (pole vody se `stock` 2 na svahu a rovné pole z obou stran), vrata, hladina v komoře, pořadí lodí. Stav vrat se neukládá, po načtení se spočítá z polohy lodí. |
| `../lab/world3d/locks3d.js` | Zdymadla ve 3D: kamenná komora a pohyblivá vrata. Hladinu v komoře kreslí `canals3d.js`. |
| `../tools/smoke-zdymadla.js` | Zkouška zdymadel: stavba a rady, cena, údržba, hustý provoz osmi lodí, uložení a otočení v komoře, kresba, tah prstem. |
| `../tools/smoke-kanaly.js` | Zkouška kanálů: kde jdou vykopat, cena, přístavy a loď na náhorní rovině, zvedací a vysoký most, zasypání, uložení, tah prstem. |
| `../tools/smoke-stena.js` | Zkouška opěrné stěny u silnice, nádraží a domu: zasypat, odkopat, co nejde, a totéž klepnutím ve 3D. |
| `../tools/volno.js` | Pomůcka zkoušek: uvolní v Testovacím světě louku pod kanálem pro vlastní trať zkoušky. |
| `../tools/smoke-obdelnik.js` | Zkouška obdélníkových map na šířku i na výšku: vznik, stavba v zadním rohu, uložení, 2D, 3D, přehledová mapa. V kódu je `N` šířka, `NY` výška (`config.js`), pole má číslo `y * N + x`; počty měst a podniků se řídí `mapSide()`. |
| `../tools/smoke-chodniky.js` | Rostoucí město staví ulice, chodníky přibývají jen v husté zástavbě, leží nad terénem a mimo asfalt. |
| `../tools/smoke-jednosmerka.js` | Jednosměrky: směr v hledání cesty, tah a klepnutí ve 3D, předjíždění, uložení a starší hra, spojení dvou vozovek. |
| `../tools/smoke-breh.js` | Voda níž než krajina na pěti mapách, nábřeží, mosty z roviny na rovinu, přístav a kopání ve břehu. |
| `../tools/smoke-velkecsr.js` | Československo 2048 × 1024: vznik, města na místech, krok hry, uložení, menu a 3D svět. |
| `../tools/smoke-hraze.js` | Hráze přehrad: místa, hladiny, zákaz stavby, fáze stavby, most, přístav a kopání u zvednuté řeky, uložení, 3D model. |
| `../tools/smoke-protijedouci.js` | Provoz a hráč s úplnou kontrolou v zatáčce (velký oblouk i ostrý roh), stopy po smyku na zastávce a mostě. |
| `../tools/smoke-potvrzeni.js` | Potvrzení bourání (vždy) a silnic a kolejí od 10 polí: cena, zrušení, krátký tah bez ptaní. |
| `../tools/smoke-rozestupy.js` | Rozestupy měst na velkých náhodných mapách a volba „Dál od sebe“ na skutečné mapě. |
| `../tools/smoke-velka.js` | Zkouška map 512 a 1024: vznik, jména měst, rychlost kroku, uložení a načtení. |
| `cesko.js`, `ceskodata.js`, `csrdata.js`, `slovensko.js` | Skutečná mapa Česka a Československa (`REAL_MAPS`): terén a řeky z výškových dat (vyrábí `../tools/mapa.py`), přehrady podle roku, města na svých místech (`places.js`, slovenská v `slovensko.js`, poloha a počet obyvatel GeoNames CC BY 4.0), průmysl podle krajů. Data se stáhnou, až když si mapu hráč vybere. |
| `../tools/smoke-hrady.js` | Zkouška hradů na skutečné mapě: místa, náhodné mapy beze změny, 3D tvary, uložení. |
| `../tools/smoke-lampy.js` | Zkouška pouličních lamp: místa, doby, přepočet po zbourání ulice, rozsvícení. |
| `../tools/smoke-csr.js` | Zkouška Československa: řeky, přehrady, česká a slovenská města, průmysl, sousedé, uložení, nabídka, 3D. |
| `../tools/smoke-slovensko.js` | Zkouška slovenských hradů a elektráren: místa, texty, roky bloků, uložení, české a náhodné mapy beze změny, 3D tvary. |
| `../tools/smoke-popisky.js` | Krátká nápověda všech nástrojů, celý popis po ⓘ. |
| `../tools/smoke-vyuka.js` | Výuka: celý průchod od uvítání k prvnímu výdělku, blikající tlačítka, zavření, spuštění z ☰. |
| `../tools/smoke-sypace.js` | Zimní sypače: jen ve sněhu, drží se silnice, jedou plynule, nemění hru. |
| `../tools/smoke-areal.js` | Lednicko-valtický areál: rybníky, stavby, zámek Valtice, minaret zvlášť, uložení. |
| `../tools/smoke-rozhledny.js` | Rozhledny: místa na mapě, doby, výhled, názvy v dálce, zavření. |
| `../tools/smoke-snezka.js` | Sněžka (výška, plynulé svahy, místo na zastávku, uložení) a lanovka (roky, průsek, jízda, zavření). |
| `../tools/smoke-realne.js` | Zkouška skutečného Česka: řeky, přehrady, města, průmysl, elektrárny, uložení, nabídka. |
| `firmplace.js` | Na kterých náměstích smí stát sídlo firmy. |
| `hq.js`, `hqart.js`, `hqui.js` | Firma hráče a sídlo: název, logo, barva, růst budovy (`HQ`); kresba znaků a pěti stupňů ve třech slozích; panel. |
| `rivalui.js` | Záložka Přehled → Konkurence: žebříček hodnoty, linky, tlačítka podílů a zprávy. |
| `drag.js` | Posouvání oken za úchyt ⠿ (pointer události, poloha v paměti, dvojklepnutí = zpět) a zákaz posouvání stránky. |
| `controls.js` | Dotykové ovládání: jeden prst, dva prsty, tah čáry (a obdélníku u Srovnat), výběr rohu u Zvednout/Snížit, klepnutí na pole nebo auto, kolečko myši. |
| `linetool.js` | Co vznikne z tahu nástrojem (čára, obdélník, oblouk kolejí): společné pro 2D mapu i 3D svět. |
| `route.js` | Úseky trasy vozidla po polích pro zvýraznění ve 3D světě. |
| `bankrupt.js` | Volby při bankrotu (půjčka, prodej, konec): společné pro 2D hru i 3D svět. |
| `intro.js` | Uvítací obrazovka na šířku (obrázek `intro.webp`, skládá ho `tools/uvod.js`, vzhled `intro.css`; na výšku drženém telefonu je pootočená). Hrát zapne celou obrazovku a otočí displej, kde to nejde, poprosí o otočení. Test `tools/smoke-intro.js`. |
| `phone.js` | Chování na telefonu: ruší nabídky prohlížeče nad textem, obnovuje celou obrazovku při dotyku, drží rozsvícený displej (Screen Wake Lock), nabízí přidání na plochu (`manifest.webmanifest`, `icon.svg` v kořeni; bez service workeru). |
| `keepscroll.js` | Posun panelů a seznamů přežije překreslení (`keep`); dokud je na panelu prst nebo seznam dojíždí, samovolné překreslení počká (`touching`, `whenFree`). Nový panel, který se sám obnovuje, kresli přes `keep`. |
| `thumbs.js` | Obrázky vozidel v depu. Kreslí je vedlejší vlákno `lab/thumbworker.js` z 3D modelů (`lab/thumb3d.js`, softwarově bez WebGL); hotové zůstanou v paměti. |
| `orders.js` | Trasy: úpravy seznamu příkazů, „Jet sem teď“ (`skipTo`), nakládka a vykládka, servis v depu, společná a zkopírovaná trasa, varování `routeProblem`. Nezná obrazovku. |
| `ordersui.js` | Okno Trasa a příkazy (seznam s ▶, tlačítka pro vybraný řádek, výběr nakládky, vykládky a vozidla ke sdílení). |
| `clone.js` | Klonování vozidla i s trasou: model, cena, důvod zákazu a nákup. Nezná obrazovku. |
| `notrip.js` | Prázdná trasa: vozidlo čeká, po 6 dnech jde do depa a s novou trasou se samo rozjede. |
| `names2.js` | Jména podle nejbližšího města: `industryName(o)` pro podnik, `stopNameFor(st, town)` pro zastávku, `renameOld()` přejmenuje „Zastávka N“ v uložené hře. |
| `fleetlist.js`, `vehyear.js`, `moneyui.js`, `director.js`, `src/lista.css` | Seznam vozidel, zisk po letech, okno Finance, portrét ředitele a jejich vzhled. |
| `../lab/world3d/topbar.js`, `weatherwin.js` | Horní lišta 3D světa; okno Počasí s výběrem období. |
| `wins.js`, `stopcard.js`, `src/okna.css` | Úsporná okna: ⓘ s podrobnostmi (`infoOpen`), barevné proužky hodnocení, karta „co čeká, přijímá, nabízí“. |
| `land.js` | Koupené pozemky (`state.land`, Set čísel polí): město ani konkurence na nich nestaví. |
| `depotui.js` | Okno depa (jen vozidla, která v něm stojí; vyslání, prodej) a okno Nová vozidla (seznam druhů, podrobnosti, Postavit) podle OpenTTD; platí pro silniční i železniční depo. |
| `interface.js` | Horní lišta, tlačítka nástrojů a podnabídka Cesty (`MENUS`), panel náhledu stavby, panel budovy a depa, panel auta, banka, výběr mostu, nápovědy. Panely vlevo nahoře otevírá `openPanel()`. |
| `savefile.js` | Uložená hra jako soubor `.txt`: stažení, sdílení, výběr k nahrání. Cizí soubor se značkou `<` nebo `\` se odmítne (`loadText` v `saves.js`), protože hra jména vypisuje jako HTML. |
| `../tools/oldlocos.js` | Pomůcka testů: lokomotivy zůstanou v prodeji bez ohledu na rok. |
| `../tools/smoke-upkeep.js` | Kontrola poruch, výmolů, automatických oprav, prodeje starých modelů, elektřiny od roku 1918, zamčených staveb, bourání ulic, reklamy a dotace, i ve staré uložené hře. |
| `../tools/smoke-savefile.js` | Kontrola uložení do souboru mezi dvěma prohlížeči, odmítnutí podvrženého souboru a tlačítek města. |
| `rating.js` | Hodnocení firmy městem a vykoupení domů. |
| `stoprating.js` | Hodnocení zastávek: jak dobře se odváží náklad, vliv na výrobu, příchod lidí a ztráty. |
| `turnaround.js` | Kde se auto otočí (jako v TTD ne v zastávce), blikání a dávání přednosti při otáčení na místě. |
| `stopheir.js` | Nová zastávka poblíž nedávno zbourané převezme její jméno a místo v trasách. |
| `townwork.js`, `townui.js` | Firma a město: bourání a obnova ulic, reklamní kampaně, dotace na domy; panel města s cenou a účinkem každé volby. |
| `upkeep.js` | Opotřebení podle volby, výmoly podle provozu a automatické opravy. |
| `seethrough.js` | Panel Průhlednost; kreslení se ptá funkce `seeOf()`. |
| `gamelist.js` | Uložené hry 3D světa i 2D mapy v jednom seznamu, kopie do 3D, předání hry mezi stránkami. |
| `menuvideo.js`, `menu.webm` | Dvacetisekundová smyčka na pozadí hlavního menu. Při úspoře dat, baterie nebo vypnutých animacích zůstane obrázek `menu.webp`. |
| `menu.js` | Hlavní menu (3D svět i záložní 2D mapa), pauza na 2D mapě, uložení a nahrání (3 pozice), Nastavení, obrazovka bankrotu. |
| `testworld.js` | Testovací svět pro vývoj (`lab/svet.html?hned` nebo `?test=rok`; v Nové hře ho ukazuje `TEST_MENU` v `menu.js`, před vydáním se vypne): mapa 96×96 se řekou a mosty, třemi městy, dvěma tratěmi, řetězcem podniků, tunely a svahy; všechno hned postavené. Rok začátku přepíná „📅 Rok pro test“ (`TEST_YEARS` v `menu.js`). |
| `../tools/smoke-klon.js` | Klonování všech druhů vozidel, kopie a společná trasa, málo peněz, vyřazený model, tlačítka dotykem na 844 × 390. |
| `../tools/smoke-trasy.js` | Trasy: „Jet sem teď“ u všech druhů vozidel i s nákladem a na mostě, nakládka a vykládka, servis v trase, úpravy, společná trasa, uložení a okno dotykem na 844 × 390. |
| `../tools/smoke-transfer.js` | Kontrola překládky: vlak A složí uhlí do skladu, vlak B ho odveze. |
| `../tools/smoke-passengers.js` | Kontrola čekajících: lidé nečekají do měst bez spoje. |
| `../tools/smoke-signals.js` | Kontrola semaforů a srážek: bez semaforů se vlaky srazí, se semafory počkají. |
| `../tools/smoke-signals3d.js` | Semafory ve 3D světě: cyklus klepnutí, tah s rozestupem rovně i obloukem, směr a strana koleje, světlo podle stavu, provoz na dvojkolejce, výhybně a křížení. |
| `../tools/smoke-signaltypes.js` | Kontrola všech 6 typů semaforů, uzamčení úseku (depo, bourání, trolej, uložení a načtení) a 60 000 kroků provozu na okruhu. |
| `../tools/smoke-notice.js` | Kontrola zpráv: varování, dosloužilá vozidla a nové modely ze stejného dne se ukážou všechny. Zprávu ze simulace posílej přes `notify()` ve `state.js`. |
| `../tools/smoke-slopediag.js` | Kontrola šikmých kolejí a oblouků ve svahu: všechny směry a tvary terénu, návaznost výšek, cena, zákazy, bourání, uložení a jízda vlaku tam i zpět. |
| `../tools/smoke-svahy2.js` | Šikmé svahy bez schodů, tunel pod silnicí, kolejí a domem, důvod chybějící cesty, výjezd z depa (3D). |
| `../tools/smoke-curve.js` | Kontrola oblouků: skutečný tah dotykem, cena, překážky, jízda vlaku a návaznost kolejnic. |
| `../tools/smoke-import.js` | Kontrola dovozu: hraniční nádraží, celá jízda s palivem, rok provozu, uložení a starší hra. |
| `../tools/smoke-fill.js` | Kontrola zasypání vody: tah prstem, cena, zákaz pod mostem, stavba na nové půdě, uložení. |
| `../tools/smoke-nakladka.js` | Prkna z pily hned u města, vycouvání po náraze, rozšíření vody. |
| `../tools/smoke-stani.js` | Dvě auta naráz v zastávce, rozšíření a bourání po polích, čekající auta neblokují ostatní. |
| `../tools/smoke-velkazast.js` | Velká zastávka: obdélník do hloubky, spojení hotových, provoz uvnitř, tah prstem ve 3D. |
| `../tools/smoke-rozliti.js` | Samovolné rozlití vody: Snížit u břehu, Srovnat z vody a ze země, zničená silnice a koleje, tah ve 3D. |
| `../tools/smoke-hodnoceni.js` | Hodnocení zastávek: častý odvoz, opuštěná zastávka, úbytek lidí, panely. |
| `../tools/smoke-kadel.js` | Podněty testera: čekající auto uvolní zastávku, dědění jména zastávky, výjezd z garáže na silnici. |
| `../tools/smoke-stiny.js` | Stíny ve 3D: kolem každého druhu objektu porovná spočtený stín se skutečným obrazem (díry, falešné stíny). |
| `../tools/smoke-otaceni.js` | Otáčení aut mimo zastávku, objezd bloku, blinkry, ohled na projíždějícího hráče. |
| `../tools/smoke-ulice.js` | Konce slepých ulic zůstávají volné v nových mapách i po růstu měst. |
| `../tools/smoke-klepani.js` | Klepání na vozidla ve 3D: podíl zásahů po celé ploše, jedoucí auto, chvějící se prst, tah mapy. |
| `../tools/smoke-controls.js` | Kontrola ovládání: zbouraná a znovu postavená zastávka v trase, výkup kolejí v mínusu, zpráva nezakrývá panel, trasa a délka hotového vlaku, nechtěný oblouk. |
| `../tools/smoke-build3d.js` | Stavění ve 3D světě: tahy dotykem i myší, stejný výsledek jako ve 2D, zákazy, bourání, kamera dvěma prsty, zrušení tahu, uložení. |
| `../tools/smoke-map3d.js` | Přehledová mapa 3D světa dotykem: filtr druhů a zboží, přesun kamery na podnik, popisky, zapamatování volby, mapa 256. |
| `../tools/smoke-krajina3d.js` | Krajina 3D světa: políčka a lány podle roku, mizí po stavbě, dobytek, stupně detailu stromů, otáčení kol, nic se neukládá, meze výkonu. |
| `../tools/smoke-land3d.js` | Mosty, tunely, krajina a energie ve 3D světě: dotykem, nabídky na 800 × 350, stejný stav a cena jako ve 2D, zákazy, vlak přes most a tunel a na červené, uložení. |
| `../tools/smoke-airsea3d.js` | Letiště, heliporty, přístavy, vodojem, noviny a nápověda ve 3D světě: dotykem na 844 × 390 a 800 × 350, let a plavba s výdělkem, plynulost pohybu, stejný stav a cena jako ve 2D, zákazy, bourání, uložení. |
| `../tools/smoke-cab3d.js` | Kabina a řízení ve 3D světě dotykem na 844 × 390 a 800 × 350: auto, vlak, letadlo, loď, tunel, most, plyn a brzda, červená, přepnutí pohledů, návrat kamery, čas snímku. |
| `../tools/smoke-panacek.js` | Postava: stejný model při chůzi i na padáku, pózy, všechny volby vzhledu, uložení a panel v sídle na třech obrazovkách. |
| `../tools/smoke-oblouky.js` | Velké silniční oblouky: tvar podle místa, plynulá jízda oběma směry, vlastní řízení, stromy a pole mimo vozovku. |
| `../tools/smoke-prijem.js` | Skutečná vykládka: příjem je vidět zezadu, z volné kamery i z kabiny. |
| `../tools/smoke-look3d.js` | Průhlednost staveb a bubliny s částkami ve 3D dotykem: všechny druhy, klepnutí za dům, zapamatování, výřez zezadu, částka = skutečný příjem, zahlcení, vypnutí. |
| `../tools/smoke-feedback3d.js` | Připomínky z telefonu: dráha autobusu na všech tvarech křižovatek, domy ve svahu, aktivní nástroj, popisky mimo tlačítka, mřížka terénu. |
| `../tools/smoke-ops3d.js` | Provoz ve 3D světě: dotykem postavená linka s autem a s vlakem vydělává, stejný stav a cena jako ve 2D, trasa, zprávy, banka, bankrot, uložení. |
| `../tools/smoke-fly.js` | Létání: vzlet, let a přistání řízené testem, předání pilotovi, vrtulník, výskok, pád na každý druh pole a soudržnost stavu po uložení, ovládání dotykem ve 3D na 800 × 350. |
| `../tools/smoke-airbalance.js` | Kontrola vyvážení letišť: meze zisku, malé letadlo v každém roce, údržba, varování, zpráva ve staré hře. |
| `../tools/smoke-nuclear.js` | Kontrola jaderných elektráren: umístění na náhodných mapách, časová osa 1974–2003, palivo, uložení, kresba. |
| `../tools/smoke-growth.js` | Kontrola tempa růstu měst: meze počtu domů po 10 letech bez obsluhy a s obsluhou, tři skupiny, panel města. |
| `../tools/smoke-brewery.js` | Kontrola chmelnice, zalévání, pivovaru a vinohradu, dovozu rudy, rozmístění, načtení starší hry a jízd v Testovacím světě. |
| `../tools/smoke-piskovna.js` | Kontrola pískovny: těžba, stupně, zprávy, pozemky, cihelna, starší hra, rozmístění, auto v Testovacím světě a 3D (koupě klepnutím, voda, bagr). |
| `../tools/smoke-consume.js` | Kontrola spotřeby proudu: rychlost podniků podle roku, pořadí odběratelů, platba a růst města, stavba tahem, uložení. |
| `../tools/smoke-renew.js` | Kontrola větru, slunce a úložiště: počasí, stavba, propojení, nabíjení a vybíjení, vlaky, prodej, uložení. |
| `../tools/smoke-ebus.js` | Kontrola elektrobusů a elektrických aut: nabídka, vybíjení, nabíjení, depo bez proudu, pořadí odběrů, provoz, uložení, okna a vzhled. |
| `../tools/smoke-sound.js` | Kontrola zvuku: nic se nestahuje před klepnutím, nahrávky a smyčky hrají, chybějící soubor nahradí jednoduchý zvuk, ticho při vypnutí a pauze, zdroje a licence, přehrávač hudby, `lab/zvuky.html`. |
| `../tools/smoke-seasons.js` | Kontrola období a počasí: stejné počasí pro stejnou mapu, sníh jen v zimě, postupné překreslení, stejná simulace se vzhledem i bez něj, kabina. |
| `../tools/smoke-roam.js` | Kontrola volné jízdy bez příkazů: auto, autobus, vlak bez vagónů, letadlo, řízení, návrat, uložení. |
| `../tools/smoke-overlap.js` | Kontrola pořadí domů: rychlé kreslení se porovná s úplným překreslením; průhledné domy, zpráva o výmolu, ochrana zbouraného místa. |
| `../tools/smoke-nadrazi.js` | Nádražní budovy: kde stojí, jak vypadají v jednotlivých obdobích, co udělají, když se jejich místo zastaví, klepnutí. |
| `../tools/smoke-menu.js` | Hlavní menu na třech velikostech displeje, Příběh a jeho období, mapy Volné hry, zkušební nabídka. Pozadí `menu.webp` je vlastní snímek z hry (viz `pozadi-menu.js`). |
| `../tools/pozadi-menu.js` | Postaví na mapě Česka rozrostlou Prahu s nádražím, letištěm a autobusy a vyfotí ji pro pozadí hlavního menu (`menu.webp`). |
| `../tools/smycka-menu.js` | Natočí po snímcích smyčku pro pozadí hlavního menu. Převod na `src/menu.webm` (poslední vteřina se prolne do první): `ffmpeg -framerate 24 -i smycka/%04d.jpg -filter_complex "[0]split[a][b];[a]trim=start_frame=24,setpts=PTS-STARTPTS[m];[b]trim=end_frame=24,setpts=PTS-STARTPTS[h];[m][h]xfade=transition=fade:duration=1:offset=19,format=yuv420p[v]" -map "[v]" -c:v libvpx -b:v 1300k -crf 20 -cpu-used 4 menu.webm`. |
| `../tools/smoke-newgame.js` | Kontrola nabídky Nová hra: okno s volbami, všechny druhy podniků na každé mapě, automatické ukládání. |
| `../tools/smoke-shop.js` | Kontrola obchodu: v každém roce se okno Nové vozidlo otevře, i když není co koupit; koupené letadlo je v hangáru. |
| `../tools/smoke-testworld.js` | Kontrolní běh v Playwrightu: postaví testovací svět, zkontroluje hlášky staveb, koupí vlak a autobus, nechá je jet 300 dní a hlásí chyby v konzoli. Spouští se po každé větší změně. |
| `portalart.js` | Portály tunelů na mapě: oblouk, travnatý hrbol, svahy u vjezdu, ořez vozidel ve vjezdu; `../tools/smoke-tunnel.js` je kontroluje po pixelech. 3D model `../lab/models/portal.js`, háček `../lab/portal3d.js`. |
| `cabtunnel.js` | Vnitřek tunelu v pohledu z kabiny (stěny, klenba, trubky, světla); `../tools/smoke-cab.js` udělá snímky tunelu a mostů. |
| `wire.js` | Trolej: náhled, stavba, odstranění. |
| `crossing.js` | Závory na železničních přejezdech. |
| `drive.js`, `driveui.js` | Ruční řízení z kabiny: jízda a návrat na trasu; tlačítka a klávesy. |
| `story.js` | Příběh: úkoly starého výpravčího, odměny, konec kapitoly, navázání na další. |
| `raids.js` | Příběh, kapitola 2: domy poškozené nálety, jejich oprava a krátery (podoba: `lab/world3d/ruins3d.js`). |
| `zavrel.js` | Příběh, kapitola 2: poškozený a na čas zavřený most (výběr, objížďka, oprava). |
| `story2.js` | Úkoly kapitoly 2 (Válka a obnova). |
| `valka.js` | Pravidla kapitoly 2: kdy se neprodávají auta, příděl paliva a dřevoplyn, zatemnění, zprávy, kolik se kam dovezlo. |
| `subsidy.js` | Dotace na skutečné tratě a malé nabídky spojit dvě města. |
| `currency.js` | Značka měny podle data a zprávy o její změně. |
| `sites.js` | Velké stavby příběhu z dovezeného materiálu a jejich termíny. |
| `cars.js`, `garage.js`, `garageui.js` | Osobní auta pro zábavu: data, pravidla garáže a její panel v sídle. |
| `lodka.js` | Loďka z garáže a pravidla pohybu po hladině, i pro plavce. |
| `walk.js` | Chůze a plavání hráče, vystoupení, mávnutí na auto a přesednutí. |
| `hero.js`, `heroui.js` | Vzhled panáčka: volby a jejich uložení, panel v sídle firmy. |
| `roadbend.js` | Tvar velkých silničních oblouků ve 3D světě. |
| `jobs.js`, `jobui.js` | Zakázky pro auto řízené hráčem: pravidla; nabídka a rozjetá zakázka v kabině. |
| `fly.js`, `jump.js`, `crash.js` | Ruční řízení letadla a vrtulníku; parašutista; pád letadla a jeho škody. |
| `wreck.js` | Zničení vozidla (společné pro vodu a srážku s vlakem), zničené závory a jejich oprava. |
| `../tools/smoke-drive.js` | Kontrola ručního řízení: pedály, volná jízda, nárazy, voda, vlak, závory, návrat, uložení, 20 000 kroků náhodného řízení, dotyk a klávesy. |
| `../tools/smoke-jizda.js` | Lepší jízda: smyk podle počasí, smyk ruční brzdou (ťuknutí i podržení), váha nákladu, náklon karoserie, otáčky motoru, tlačítka na 844 × 390 a 640 × 360. |
| `../tools/smoke-lista.js` | Horní lišta na telefonu: tlačítka se nepřekrývají. |
| `../tools/smoke-pribeh.js` | Celá kapitola příběhu na obou mapách: založení, úkoly, stavby, termíny, uložení, závěr. |
| `../tools/smoke-garaz.js` | Garáž: nákup, barva, auto z odměny, stopy pneumatik, vyjetí od sídla, jízda, přivolání auta panáčkem, návrat do garáže, účty a uložení. |
| `../tools/smoke-chuze.js` | Vystoupení a chůze: zdi, voda, zaparkované auto, řidič, mávnutí, přesednutí, uložení, páka a klávesy na 844 × 390 a 640 × 360. |
| `../tools/smoke-zakazky.js` | Zakázky: nabídka, odložení zboží, naložení, vyložení, odměna, zpoždění, poškození, zrušení, uložení, klepání na 844 × 390 a 640 × 360. |
| `cabview.js` | Pohled z kabiny strojvedoucího (pseudo-3D: terén metodou voxel space, předměty jako plochy, rám kabiny); jen čte stav. |
| `bridgeart.js` | Jediný popis konstrukce mostů (zábradlí, příhradovina, pylony a lana), podle kterého kreslí pohled shora i kabina. |
| `nuclear.js` | Jaderné elektrárny Dukovany a Temelín, v Československu i Jaslovské Bohunice a Mochovce: roky, umístění, bloky, palivo a výkon. |
| `nuclearart.js` | Kresba jaderných elektráren a jejich staveniště. |
| `cab3d.js`, `cabcars.js`, `cabtown.js`, `cabplane.js`, `cabtrees.js` | Díly pohledu z kabiny: prostorové kreslení, vozidla, stavby, kabina letadla, stromy. |
| `power.js`, `powerart.js` | Napájení troleje: sítě, výkon a stavba vedení a měníren; jejich kreslení. |
| `renew.js`, `renewart.js` | Vítr, slunce a úložiště: počasí, výkon a pravidla stavby; jejich kreslení. |
| `evlook.js` | Délky, barvy a střešní schránky elektrických vozidel pro zjednodušené modely v kabině a na 3D mapě. |
| `ebus.js` | Elektrobusy a elektrická auta: baterie, cesta na nabití, nabíjení v depu a texty. Sloupek u depa kreslí `powerart.js` (`drawCharger`). |
| `weather.js` | Déšť, sníh a sjízdnost silnic (`roadGrip()`). Simulace, nic neukládá. Návrh stoupání vody je v `NAVRH-pocasi.md`. |
| `seasons.js` | Vzhled podle období: `look` (podoba listí, stupeň sněhu 0–3 a otisk `key` pro mezipaměti), barvy a pomůcka `snowOn` pro plochy otočené nahoru. Bloky podkladu se při změně `look.key` překreslují po jednom za snímek a prolnou se. |
| `weatherart.js` | Kapky a vločky přes obraz mapy i kabiny. |
| `treeart.js` | Vzhled stromů na mapě: druhy, barvy, stíny a jejich rozmístění na poli. |
| `overtake.js`, `swap.js` | Předjíždění a otáčení aut na konečné; výměna starých aut a autobusů za nové. |
| `stands.js` | Stání silničních zastávek: dvě vozidla na pole, rozšíření o další pole (`st.more`), spojování zastávek, výběr volného místa. |
| `sights.js`, `squares.js`, `praha.js`, `suchdol.js`, `cities.js`, `castles.js`, `hrady.js`, `sightinfo.js` | Památky a jejich umístění, náměstí, Praha, Suchdol nad Lužnicí, stavby a jména měst, hrady s turisty, texty panelů. |
| `houseart.js` | Podoby domů podle roku stavby (38 stylů, hotové obrázky v mezipaměti). Rok stavby je v mřížce `state.hyr` (rok − 1700), předlohy v `NAVRH-fotky-domu.md`. |
| `railslope.js` | Výškový průběh kolejí ve svahu: násep, stoupání, cena, zákaz prudkých míst (šikmé koleje, oblouky a rovné koleje, které na ně navazují). |
| `roadslope.js` | Výškový průběh silnic přes šikmý svah: rampy mezi plošinami, napojení bez schodu, srovnání starých schodů. |
| `routegap.js`, `firstroute.js` | Kde a proč je cesta vozidla přerušená; první trasa nového auta jen z dosažitelných zastávek. |
| `deep.js` | Tunel pod silnicí, kolejí a domem: co vede spodem a co nahoře. |
| `../lab/world3d/gates.js`, `gapmark.js` | Pozvolný výjezd vraty depa (co je uvnitř, se nekreslí); kruh u přerušené cesty. |
| `railpath.js` | Tah kolejí z rovných a šikmých kusů, který skončí přesně pod prstem (napojení na hotovou kolej). |
| `trainturn.js` | Otočení celé soupravy najednou na konečné, v depu, na slepé koleji a při návratu z půlky cesty. |
| `../tools/smoke-rails2.js` | Kontrola napojení ze šikmé koleje na všech tvarech terénu, otáčení soupravy ve 3D i v kabině, výhybny, velikosti a hladkosti oblouků a zákazu dlouhého stoupání. |
| `raillinks.js` | Které sousední koleje a silnice se po stavbě spojí a které ne (souběžné tratě a silnice), rada při nespojeném tahu. |
| `../tools/smoke-slopecross.js` | Kontrola spojky mezi dvěma kolejemi ve svahu: všechny směry svahu, kříž, zákazy, výška lože ve 3D, trolej, bourání, uložení a jízda vlaku tam i zpět. |
| `../tools/smoke-parallel.js` | Kontrola souběžných kolejí: nespojí se samy, propojení tahem, výhybky, nádraží, mosty, tunely, vlaky, starší hra. |
| `../tools/smoke-parallel-road.js` | Totéž pro silnice: křižovatky, zatáčky, zastávky, depa, mosty, tunely, přejezdy, město a jeho růst, auta, starší hra. |
| `curves.js` | Tvar velkých kolejových oblouků, společný pro kolejnice, vlaky a trolej. |
| `import.js`, `importart.js` | Dovoz: hraniční nádraží na okraji mapy, jaderné palivo a jeho odběratelé; kresba nádraží a skladu. |
| `factoryart.js` | Kresba podniků v metrech s mezipamětí obrázků; předlohy a co je ověřené v `NAVRH-fotky-podniku.md`. |
| `countryside.js` | Česká krajina pro 3D svět: políčka, lány, pastviny, remízky, aleje a boží muka. Jen vzhled, nic se neukládá. |
| `fields.js` | Pole a pastviny kolem farem. Jen vzhled: počítají se z polohy farmy a mapy, nic se neukládá. Druh pole je v `chunkSig()`; měsíční vzhled plodin má zvláštní podpis `crops`, který kousek mapy jen postupně překreslí. |
| `train3d.js` | 3D vlaky, auta a autobusy v běžné hře: po spuštění načte modely z `lab/` a zapojí je přes háček `view3d` v `renderer.js`. Vypínač je na 2D mapě v Nastavení → Hra → Vozidla (`settings.trains3d`). Vozidlo bez modelu nebo telefon bez 3D = původní kresba; simulace na tom nezávisí. Testy: `tools/smoke-train3d.js`, `tools/smoke-car3d.js`. |
| `help.js` | Nápověda (❓): kapitoly s texty; ceny, zboží, podniky, vozidla, semafory a období bere z dat hry. Nový nástroj nebo pravidlo dopiš do příslušné kapitoly. `tools/smoke-help.js` spadne, když v nápovědě chybí něco z nabídek nebo z dat. |
| `groundart.js` | Podklad: louka, půda, břehy, voda a textury. |
| `railart.js` | Koleje po vrstvách: štěrk, pražce, kolejnice. |
| `air.js` | Rozmístění letišť a dráhy letu. |
| `airtraffic.js` | Řízení provozu: dráha, stání, čekání a kroužení. |
| `airart.js` | Kresba letišť a letadel. |
| `heli.js` | Vrtulníky: plochy, let, čekání, nákup, kontrola trasy. |
| `heliart.js` | Kresba vrtulníků a heliportu. |
| `bojky.js` | Bójky: stavba, bourání, průjezd lodi, výběr v trase. |
| `lodenice.js`, `lodenice3d.js` | Loděnice (depo lodí): stavba, servis, obrůstání trupu; 3D tvar loděnice a bójky. |
| `ships.js` | Lodě a přístavy: souvislá voda, místo přístavu, cesta po vodě, pohyb lodi a sdílený sklad. |
| `shipart.js` | Kresba lodí, brázdy a přístavu, ikona lodi. |
| `ship3d.js` | Prostorový tvar přístavu pro 3D krajinu a pohled z kabiny. |
| `boat3d.js` | Prostorové modely lodí s nákladem a jejich pohyblivé díly (čluny, komín, kolesa). |
| `lift.js` | Mosty nad plavební cestou: vysoký, zvedací nebo nízký most, jeho otevírání a čekání lodí, aut a vlaků. |
| `../tools/smoke-lifts.js` | Zvedací a vysoké mosty: hustý provoz několik let bez průniku a uváznutí, prostorová kontrola lodí proti mostům, starší hra, cena. |
| `../tools/zvuk.py` | Výroba herních smyček z původních nahrávek (`audio/ZDROJE.md`) a tří vlastních zvuků. |
| `sound.js` | Zvuky: kdy co zazní, hlasitost, jednoduché zvuky z Web Audio jako náhrada. |
| `samples.js` | Nahrávky z `audio/sfx/`: seznam souborů, stahování až při potřebě, smyčky, omezení počtu. |
| `ambience.js` | Které smyčky jsou slyšet kolem středu obrazovky (vlak, auta, letadla, přejezd, podniky, les, voda, město). |
| `music.js` | Přehrávač hudby: skladby z pole `TRACKS` po jedné v náhodném pořadí. Výchozí stav je vypnuto; na zkoušku hrají skladby z Wikimedia Commons. |
| `credits.js` | O hře a zdroje: povinné uvedení zdrojů dat, zvuků a knihovny (Nastavení ve 3D i v hlavním menu). Cizí data nebo soubor zapiš i sem. Test `tools/smoke-zdroje.js`. |
| `stress.js` | Zátěžová zkouška (`lab/svet.html?zatez=500`): na Československu postaví stavitelem soupeřů silnice, tratě, letiště a přístavy na účet hráče a rozjede 100, 250 nebo 500 vozidel. Měření a okno s výsledkem jsou v `lab/world3d/zatez3.js`, adresa `svet.html?zatez=500`. Test `tools/smoke-zatez.js`. |
| `changelog.js` | Seznam změn s číslem verze a datem (Nastavení → Co je nového; verze i v hlavním menu). Při větší změně sem přidej záznam. |
| `settings.js` | Nastavení hráče, které se ukládá do prohlížeče zvlášť od uložených her. |
| `siglay.js` | Semafory tahem po trati: cesta tahu, rozestupy, náhled, stavba a odebrání (zatím pro 3D svět). |
| `sigpose.js` | Kde u koleje stojí návěstidlo a kterým směrem svítí (rovná, šikmá trať i oblouk), společné pro 2D a 3D. |
| `signals.js` | Typy semaforů: názvy, popisy pro hráče a pravidla, pro který směr semafor platí. |
| `saves.js` | Ukládání celé hry do localStorage. Obsahuje číslo `VERSION` uloženého formátu. Mapy (mřížky `[y][x]`) ukládá zkráceně: opakované hodnoty jako „hodnota*počet“ (`pack` / `unpack`), takže hra 256 × 256 zabere asi 140 000 znaků. |

Odkazy mezi soubory: `config.js` a `state.js` čtou všichni. Simulace (`gameLoop`, `production`, `trucks`, `economy`) nevolá kreslení ani rozhraní. `renderer.js` jen čte `state`.

## Kde se co upravuje

| Chci změnit… | Kde |
|---|---|
| **Velikosti mapy v nabídce** | `config.js` → `MAP_SIZES`, `DEFAULT_SIZE`. Aktuální velikost je `N`; mění se jen funkcí `setMapSize()` (Nová hra, nahrání hry), ostatní soubory `N` jen čtou. |
| **Kolik je vody a lesa** | `generation.js` → `generateWorld()`: řádek `w < 0.3 ? T.WATER : (f > 0.58 ? T.FOREST : T.GRASS)`. Větší číslo u `w` znamená víc vody, menší číslo u `f` víc lesa. |
| **Kopce (výška, strmost, rychlost do kopce)** | `config.js` → `TERRAINS` (nejvyšší výška pro Rovinu / Mírné kopce / Hory), `HSTEP` (kolik bodů obrazu je jedna výška), `UPHILL_SPEED`; tvar kopců v `generation.js` → `generateWorld()`; pomocné funkce (`tileCorners`, `isFlat`, `slopeAxis`, `groundAt`, `smoothHeights`, `flattenArea`) ve `world.js` |
| **Nástroj Krajina** | `config.js` → `COST.terra` (cena za roh), `TERRA_MAX` (nejvyšší výška); logika v `terraform.js`, výběr rohu v `camera.js` → `nearestCorner()` |
| **Města (počet, velikosti, domy, obyvatelé, jména)** | `config.js` → `TOWN_COUNTS`, `TOWN_SIZES` (poloměr, hustota, jak často), `HOUSE_NAMES`, `HOUSE_POP`; jména a rozmístění v `towns.js` (`TOWN_NAMES`, `findSite`, `buildTown`); kreslení domů `renderer.js` → `drawHouse()`, popisky `townLabels()` |
| **Cestující** | `config.js` → `PAX_PER_POP` (kolik obyvatel dá 1 cestujícího měsíčně), `PAX_WAIT_MAX` (kolik jich čeká), dosah `NEAR`; logika v `passengers.js` |
| **Kolik a jak daleko jsou podniky** | `config.js` → `IND_PAIRS`, `IND_MIN_DIST`, `IND_MAX_DIST`, `IND_SPACING`; logika rozmístění v `industries.js` |
| **Ceny staveb a bourání** | `config.js` → `COST`, `DEMOLISH_COST` (ceny pro začátek hry; skutečná cena = základ × `econ.factor`) |
| **Druhy zastávek a jejich ceny** | `config.js` → `STATION_TYPES`, `COST` (`stop`, `station`, `paxStop`, `paxStation`); kreslení `renderer.js` → `drawStation()`, `drawStop()`, `stationYard()` |
| **Druhy mostů (cena, délka, rychlost, bourání)** | `config.js` → `BRIDGES`; kreslení v `renderer.js` → `bridgeLayer()`, výška a nájezdy `DECK_H`, `RAMP` |
| **Provozní náklady a životnost aut** | `config.js` → `RUNNING` (nízké / střední / vysoké), `TRUCK_LIFE`, `TRUCK_KMH` (rychlost v panelu); výpočet v `economy.js` → `chargeRunningCosts()` |
| **Opotřebení, poruchy, servis a výmoly** | `config.js` → `BREAKDOWNS`, `OLD_FACTOR`, `BREAKDOWN_DAYS`, `SERVICE_AT`, `COST.service`, `HOLES`, `HOLE_DAMAGE`, `COST.holeRepair`, `COST.autoRepair`; logika v `trucks.js` → `dailyTrucks()`, `upkeep.js` → `roadPass()`, `dailyUpkeep()` a `buildings.js` → `repairHole()` |
| **Obtížnost (počáteční peníze, úrok, kdy přijde bankrot)** | `difficulty.js` → `LEVELS`; bankrot v `economy.js` → `checkBankruptcy()`. Konkurenční firmy mají dál `INTEREST` a `BANKRUPT_MONTHS` z `config.js`. |
| **Startovní peníze a rok** | `config.js` → `START_MONEY`, `START_YEAR` |
| **Inflace** | `config.js` → `INFLATION` (vypnutá / nízká 2 % / střední 3 % / vysoká 5 % ročně), `priceFactor()`, `econ.factor`, `priceOf()`; přepočet `economy.js` → `syncPrices()` (každý měsíc, při nové hře a načtení); volba v Nastavení (`settings.inflation`) |
| **Výdělek za dřevo** | `config.js` → `RATE.wood`, `RATE.plank` (základ pro rok 1930, s inflací rostou), `FREIGHT_DIST` (koeficient vzdálenosti) |
| **Sídlo firmy (hodnoty stupňů, cena stěhování, barvy)** | `hq.js` → `HQ`, `FIRM_COLORS` |
| **Konkurence (obtížnost, podíly, jména)** | `rivals.js` → `RIVAL_LEVELS`, `RIVAL_DEFAULT`, `STAKE`, `FIRM`, `SERVICE`, `RIVAL_NAMES` |
| **Půjčky a úrok** | `config.js` → `LOAN.step`, `LOAN.max`; úrok `difficulty.js`; výpočet v `economy.js` |
| **Les a výroba** | `config.js` → `FOREST_STOCK`, `REGROW_DAYS`, `REGROW_STOCK`, `INDUSTRY_LEVELS` (výroba, dosah lesa, dosah zastávky a cena každé úrovně továren), `PLANT_BATCH`; logika v `production.js`, tlačítka vylepšení a výsadby `upgradeIndustry`/`plantForest` v `buildings.js` |
| **Auta (kapacita, rychlost, cena, prodej)** | `config.js` → `TRUCK_CAP`, `TRUCK_SPEED`, `COST.truck`, `SELL_FLOOR` (cena nákupu se ukládá do `k.price`); chování v `trucks.js` |
| **Prkna (cena, auto na prkna)** | `config.js` → `RATE.plank`, `NEEDS` (potřeba `planks`), `TOWN_R_MAX`; chování v `trucks.js` → `loadAt()`, `unload()`, `orderList()` (auto má `cargo: 'planks'`) |
| **Růst měst a potřeby** | `config.js` → `NEEDS` (potřeby, váha `w`, `step`, `on`), `GROWTH_IDLE_DAYS`, `GROWTH_BASE_DAYS`, `GROWTH_MIN_DAYS`, `GROWTH_AMOUNT_W`, `GROWTH_AMOUNT_CAP`, `GROWTH_SIZE`, `GROWTH_DECAY`, `GROWTH_NEW_HOUSE`; test `tools/smoke-growth.js`; logika v `growth.js` |
| **Autobus a jízdné** | `config.js` → `COST.bus`, `BUS_CAP`, `BUS_DWELL` (čekání na zastávce), `RATE.paxBase`, `RATE.paxTile`, `PAX_MIN_FACTOR`, `PAX_ONTIME_SPEED`, `PAX_ONTIME_DAYS`; logika v `trucks.js` → `busAtStop()` |
| **Jak daleko smí stát zastávka od podniku** | `config.js` → `NEAR` |
| **Rychlosti času** | `config.js` → `SPEEDS`; popisky tlačítka v `interface.js` → `SPEED_LABELS` |
| **Velikost auta a pruh** | `renderer.js` → `truck()` (`L`, `W` = délka a šířka v polích; autobus je delší a má vlastní vzhled), `LANE` (posun do pravého pruhu); šířka silnice v `roadLayer()` |
| **Grafika terénu, budov a aut** | `renderer.js`: barvy nahoře (`GRASS`, `FOREST`, `DIRT`), `groundTile()` (terén), `roadLayer()` (silnice), `bridgeLayer()` (mosty), `drawLumber()`, `drawSawmill()`, `drawDepot()`, `drawStation()`, `truck()` |
| **Úrovně kvality grafiky** | `renderer.js` → `QUALITY` |
| **Mezipaměť kreslení (výkon, paměť)** | `renderer.js`, část „mezipaměť“: `RW`, `RH` (velikost obdélníku), `S_MAX` (od jakého přiblížení se kreslí přímo), `MAX_PIXELS` (kolik paměti smí zabrat), `REBUILD_MS` |
| **Vzhled tlačítek a panelů** | `main.css` |
| **Texty nápověd** | `interface.js` → `modeHelp()`, `menuHelp()`, `IDLE_TEXT` |

**Pozor:** některé texty mají čísla napsaná přímo, například „10 Kč za pole“ v `modeHelp()`, „veze 20 ks“ v `interface.js` nebo „nejdál 3 dlaždice“ v hlášce `canPlace` v `buildings.js`. Když změníš číslo v `config.js`, uprav i tyto texty (seznam je v ROADMAP.md).

## Jak funguje kreslení (mezipaměť)

Kreslit celou mapu tvar po tvaru každý snímek je na telefonu pomalé. Proto `renderer.js` kreslí ve vrstvách:

1. **Podklad a stromy z mezipaměti.** Mapa je rozdělená na obdélníky (256 × 128 bodů mapy). Každý se nakreslí jednou do skrytého plátna (terén, silnice, stromy a **domy měst**) a pak se jen kopíruje. Obdélník se překreslí sám, když se v něm změní terén, silnice, most, budova, dům nebo počet stromů. Pozná to podle „otisku“ (`chunkSig`). Po větší změně přiblížení se obdélníky překreslují postupně, aby se hra nezasekla.
2. **Vlnící se voda** se kreslí každý snímek, ale hromadně (pole se sdruží podle jasu). Voda těsně vedle lesa a pod mosty se nevlní, protože je v mezipaměti.
3. **Mosty** se kreslí každý snímek nad vlnící se vodou (je jich málo a jejich nosníky a lana by vlny jinak přebarvily).
4. **Stromy a domy před auty a budovami** se kreslí znovu přes ně (z malých hotových obrázků), aby je správně zakryly.
5. **Auta, budovy, náhledy a popisky** se kreslí každý snímek jako dřív.

**Kopce:** každý roh pole má výšku (`state.hgt`, mřížka (N+1) × (N+1)). Pole se kreslí jako čtyřúhelník s rohy zvednutými o `výška × HSTEP` a se stínováním podle sklonu, okraj mapy má „bok“ hlíny. Silnice, auta, stromy a budovy se kreslí ve výšce terénu (`GZ`, `PZ`, `onGround` v `renderer.js`). Výšky rohů jsou v otisku `chunkSig()`, takže úprava terénu obdélník překreslí. Klepnutí na kopci najde správné pole v `camera.js` → `screenToTile()` (zkouší všechny výšky a vybere pole, které je vepředu). Mosty jsou zatím jen nad vodou ve výšce 0.

Při velkém přiblížení (`S_MAX`) je vidět málo polí, takže se kreslí přímo postaru, bez mezipaměti.

**Aby se obraz necukal:** při posouvání se blok těsně za okrajem obrazovky připraví předem, jeden za snímek (`ahead`). Otisk se za běhu kontroluje u každého bloku v každém druhém snímku, při pauze vždy. Letadla, letiště, popisky a hledání stromů „před stavbou“ mimo obrazovku se přeskočí (`outside`).

**Měření rychlosti:** `node tools/measure-perf.js [velka|test] [zpomalení] [profil]` změří na zpomaleném procesoru snímky, krok simulace, hledání cest, změnu měsíce, uložení, start a paměť. `node tools/measure-perf.js shoda <složka>` uloží otisk stavu hry a snímky při zastaveném čase: spusť před úpravou a po ní a složky porovnej.

**Koleje a semafory:** když nová stavba mění koleje jinak než přes `spend` nebo `commitLine` v `buildings.js`, zavolej `railsTouched()` z `traffic.js`. Bez toho si úseky mezi semafory změny všimnou až do 16 průchodů smyčky (0,8 s).

**Stromy:** kopírují se z jednoho společného plátna (`treeart.js`), otisk `chunkSig()` obsahuje i vysázené stromky (`state.regrow`) a tunely. Před vozidlem, budovou a stožárem se znovu kreslí jen kus stromu, který je kryje (`treesInFront`).

**Důležité:** když přidáš do podkladu něco, co závisí na novém údaji ve `state` (např. koleje nebo nový druh terénu), přidej ho i do otisku v `chunkSig()`. Jinak se změna na mapě neukáže, dokud se obdélník nepřekreslí z jiného důvodu.

## Jak přidávat nové funkce

1. **Nejdřív popiš, co a proč** (a u větší změny si ji nech schválit, viz CLAUDE.md).
2. **Nová čísla** (ceny, rychlosti, velikosti) dej do `config.js`, ne přímo do kódu.
3. **Nová data hry** přidej do `state.js`. Když se mají ukládat, přidej je i do seznamu `FIELDS` v `saves.js` a **zvyš `VERSION`**. Staré uložené hry se pak slušně odmítnou místo toho, aby hru rozbily.
4. **Logiku** (co se děje každý den nebo krok) piš do souborů simulace (`gameLoop.js`, `production.js`, `trucks.js`, `economy.js`). Ty nesmějí sahat na obrazovku. Když chtějí překreslit, nastaví `state.redraw = true`, případně `state.hudDirty = true` pro horní lištu.
5. **Kreslení** patří jen do `renderer.js` (u věcí v podkladu nezapomeň na `chunkSig`, viz výše), **tlačítka a panely** do `interface.js` (+ `index.html`, `main.css`), **gesta** do `controls.js`.
6. **Nová budova:** kód v `config.js` (`B`, `SIZE`), záznam v `BUILDING_TYPES` v `buildings.js` (už má připravené `inputs` a `outputs` pro výrobní řetězce), kreslicí funkce v `renderer.js` → `drawBuilding()`.
7. **Ověř změnu:**
   - `node --check src/*.js` (kontrola syntaxe),
   - spusť hru (`python3 -m http.server`) a vyzkoušej ji, ideálně i na telefonu se zapnutým ukazatelem FPS.
8. **Aktualizuj README.md a ROADMAP.md.** Změny dávej do samostatné větve a přes pull request do `main`.


## Ekonomika a inflace (od verze 15 uložené hry)

- Hra je záměrně těžší: start **25 000 Kč**, auto 4 000 Kč, autobus 4 500 Kč, silnice 40 Kč/pole, depo 800 Kč. Ceny v `config.js` platí pro rok 1930.
- **Inflace** zvedá ceny každý měsíc (nízká 2 %, střední 3 %, vysoká 5 % ročně, nebo vypnuto – Nastavení). Zdražuje se vše: vozidla, stavby, bourání, mosty, provoz, servis, půjčka i **výdělky** (dřevo, prkna, jízdné). Počáteční peníze se nemění. Banka ukazuje „Ceny: +X % oproti roku 1930“.
- **Dřevo a prkna** se platí za kus × (0,2 + vzdálenost zastávek v polích / 30): krátká trasa vydělá málo, delší víc. Dřív platila každá trasa stejně a krátká vyšla neúměrně dobře.
- **Prodej vozidla:** nevyjeté vozidlo se vrací za celou cenu, od prvního výjezdu (`k.firstOut`) klesá hodnota plynule po dobu životnosti až na `SELL_FLOOR` (20 %). Funkce `valueShare`/`sellPrice` v `trucks.js`.
- **Nakládka:** nákladní vozidlo na nakládce počká na plný náklad (nejvýš 12 dní, `LOAD_WAIT_DAYS`) a pak odjede aspoň s tím, co má. Dřív odjíždělo s čímkoli a platilo zbytečné jízdy.
- **Tempo vozidel (`PACE` v `eras.js`, od 0.118 = 0,5):** jedno číslo zpomalí všechna vozidla na mapě; km/h, rok (24 minut při ×1) ani výroba se nemění. Úbytek jízd vyrovnává `FARE` v `config.js` (zboží × 1,9; lidé a pošta od 0.121 jen × 0,75, letadlům to vyrovnává `AIR.fare` × 4,25), dvojnásobná cena za ujeté pole, delší limit pro včasný příjezd a poloviční množství potřebné k růstu měst. Po změně `PACE` spusť `node tools/measure-economy.js` (tabulka zisku a návratnosti auta, autobusu a vlaků v letech 1930, 1960, 1990 a 2012; vedle musí běžet server) a uprav `FARE`.
  - *Malá města (0.121):* autobus mezi dvěma vesnicemi po 6 chalupách prodělá asi 760 Kč ročně (1930), mezi městečky po 10 domcích se zaplatí za 1,8 roku, mezi většími za 0,8. Ztrátová trasa má smysl kvůli růstu: při normálním růstu měst vydělá autobus mezi vesnicemi po 4 chalupách první rok −650 Kč, druhý +500, třetí +1 500, pátý +4 000 a od sedmého roku jezdí plný (5 700 Kč ročně, 1930).
  - *Naměřeno (1930, trasa 30 polí, bez inflace):* auto na uhlí se zaplatí za 0,98 roku (před 0.118 za 0,90), autobus za 0,79 (0,25; jízdné schválně snížené v 0.121), osobní vlak za 0,74 (0,22), nákladní vlak za 0,90 (0,84); počítáno už i s rozjezdy. Silné vlaky a víc aut na jednom dole vydělají až dvojnásobek, protože dřív čekaly na náklad.
- **Rozjezd a brzdění (`motion.js`, čísla `MOTION` v `config.js`, od 0.120):** rychlost se mění postupně. Doba rozjezdu závisí na nákladu, tažné síle, pohonu a nejvyšší rychlosti (prázdné auto asi 1,6 s, plné 3,4 s, vlaky podle zátěže 2–10 s i víc při ×1). Brzdí se před koncem trasy, červeným semaforem (`redAhead` v `traffic.js`), závorami a vozidlem vpředu. Kde vozidlo musí stát, dál rozhodují původní pravidla; `motion.js` jen včas přibrzdí a nikdy nejede pomaleji než popojíždění. Test: `tools/smoke-motion.js`.
- **Výdělky (základ pro rok 1930):** dřevo 27 Kč, prkna 38 Kč za kus, jízdné 3 Kč + 0,41 Kč za pole, pošta 4,50 Kč + 0,56 Kč za pole a kus (sníženo asi o třetinu: při plné nabídce vycházely lidé a pošta 5–10× výdělečněji než zboží).
- **Návratnost (starší měření z doby před 0.118, změřeno simulací 20 kroků za den, 1 rok, s reálnou výrobou 1 prkno za den):** auto na prkna na trase 25–40 polí vydělá čistě 2 600–3 200 Kč ročně (splatí se za 15–18 měsíců bez silnic a zastávek); autobus mezi malými městy ~1 300 Kč ročně (až 3,5 roku), mezi většími ~8 000 Kč ročně (7 měsíců). Vlak (výroba 1 ks/den): 2 vagóny ~21 měsíců, víc vagónů se nevyplatí, protože podnik víc neprodukuje; při větší výrobě (2–4 ks/den, později vylepšení továren) 10–15 měsíců.
- **Pozor, zlepšení měření:** první kalibrace (PR 17) simulovala auta dvakrát rychleji než ve hře a s neomezenou výrobou prken, proto vycházela příliš příznivě.

### Tunely
Nástroj **Tunel** (Cesty) a **Žel. tunel** (Železnice): táhni rovnou čáru od úpatí kopce přes kopec na druhou stranu. Cena 300 Kč (silniční) / 450 Kč (železniční) za pole v cenách 1930, délka bez omezení. Pravidla: vjezd a výjezd na trávě nebo v lese, na rovině nebo na svahu ve směru tunelu; pod kopcem žádná voda, most ani jiný tunel. **Silnici, kolej i dům tunel podjede** (`deep.js`, mřížka `state.deep`), jen musí stát aspoň o jednu hladinu výš než vjezd. Vozidlo si v `k.ug` pamatuje, která pole projíždí spodem, a s provozem nahoře se nesrazí. Zbourání stavby nahoře tunel nechá být a naopak. Nad hotovým tunelem nejde nově stavět ani upravovat terén. Buldozer zboří celý tunel najednou (100 / 150 Kč za pole). Vozidla uvnitř se nekreslí. Technicky: mřížka `state.tunnel` (1 = silniční po x, 2 = silniční po y, 3 = železniční po x, 4 = železniční po y; vjezdy mají navíc `road`/`rail` = 1), pravidla `planTunnel`/`tunnelRun` v `buildings.js`, portál `drawPortal` v `renderer.js`, uložení VERSION 19. **Stavba nikdy nemění terén** (vzor OpenTTD). Vjezd i výjezd leží na rovném svahu ve směru tunelu a ve stejné výšce; kde svah nesedí, stavba se odmítne s radou upravit terén nástrojem Krajina nebo zkusit jiný směr. Stačí i **klepnout na svah**: hra sama najde rovný směr skrz kopec a zvýrazní celou trasu až po výjezd (`tunnelRoute` v `buildings.js`). Když tah začne na rovině před kopcem, vjezd se posune na svah a před ním se položí silnice nebo kolej. Vjezdové pole ve svahu se kreslí a jezdí jako rovný zářez ve výšce paty (`isMouth`, `tileCorners`), `state.hgt` se nemění. Starší hry s dřív srovnaným terénem fungují dál.

**Portály (`portalart.js`):** kamenný oblouk zasazený do svahu, nad ním oblý travnatý hrbol a po stranách svah, který se sklání k cestě (tvar počítá `relief`, sdílí ho i 3D model). Sklon terénu na obrazovce nikdy nezakryje, co je za ním, takže **odvrácený výjezd je vidět zezadu**: hrbol, horní hrana oblouku a před ní cesta s vozidly; mezi stromy hrana jemně prosvítá a na prvním poli pod kopcem stromy nestojí. Vozidlo v rovině portálu se ořízne (`mouthOf`, `clipMouth`, výška koleje `floorZ`), takže se plynule noří a vynořuje. Portály jsou hotové obrázky v mezipaměti. Test 3D kreslí oblouk z modelu `lab/models/portal.js` (`buildPortal` vrací THREE.Group v metrech) přes háček `view3d.portal`.

**Z kabiny:** hrbol nad portálem i svahy podél cesty jsou součástí terénu (`hAt`), oblouk sedí ve svahu a výjezdem je vidět krajina, trať, mosty, stromy i stavby za kopcem – zevnitř i při pohledu skrz tunel zvenku (druhé vykreslení jen v obrysu výjezdu, `exitHole`). Předměty před portálem se kreslí až po tunelu. Test `tools/smoke-tunnel.js`.
 Tunel i most si na koncích sám postaví kousek silnice/koleje, takže je lze stavět samostatně a napojit později.

### Mosty přes souš a „plný náklad“
- **Most přes údolí:** nástroj Most jde táhnout i přes souš: oba konce musí stát na rovině ve stejné výšce, pod mostem jen prázdná tráva nebo voda a terén o 1 výšku níž než konce (u prvního a posledního pole stačí stejná výška). Cena i typy mostů jako u vody. Přes kopec je tunel. Mostovka mostu přes údolí je rovná (oba konce jsou ve výšce mostovky), rampa nahoru a dolů je jen u mostů přes vodu. **Most se boří celý na jedno klepnutí** buldozerem (cena za všechna pole, platí se jednou), nejde zbourat jen část.
- **Plný náklad (jako příkaz v TTD):** v panelu vozidla je u řádku **Odkud** (u autobusů, pošty a osobních vlaků i **Kam**) tlačítko **⏳ plný náklad**. Zapnuté: vozidlo na té zastávce čeká, dokud se nenaplní, a nejezdí poloprázdné. Vypnuté: po 12 dnech odjede s tím, co má.

### Pošta
- Každý dům u **osobní zastávky/nádraží** posílá kromě cestujících i poštu (1 ks měsíčně na 20 obyvatel, na zastávce čeká nejvýš 60 ks). Jako cestující si i pošta „vybírá“ cílové město.
- Poštu vozí **✉️ Pošta** (poštovní auto, 20 ks, koupíš v depu) nebo **poštovní vagón** (25 ks, ve vlaku). Jezdí mezi dvěma osobními zastávkami různých měst jako autobus, naloží jen poštu do města druhé zastávky a platí se podle vzdálenosti a rychlosti (4,50 Kč + 0,56 Kč/pole za kus, víc než cestující).
- Doručená pošta zrychluje růst města (potřeba „Pošta“). Panel osobní zastávky ukazuje „Pošta čeká“. Uložení VERSION 24.

### Uhelný důl a elektrárna
- Důl těží 2 / 3 / 5 ks uhlí za den (podle úrovně) ze zásoby v ložisku (na začátku 30 000 ks – při úrovni 1 vydrží přes 40 let, při úrovni 3 asi 17 let). Když je ložisko prázdné, důl stojí; tlačítko **⛏ Hloubit novou šachtu** v panelu dolu přidá 30 000 ks × úroveň dolu (400 000 Kč v cenách 1930, roste s inflací).
- Nákladní zastávka/nádraží do 3 polí od dolu = nakládka uhlí, u elektrárny = vykládka. Uhlí vyplácí 30 Kč za kus × koeficient vzdálenosti. Elektrárna spálí až 2 / 3 / 5 ks za den a přičte 8 MWh za kus.
- Technicky: `state.inds = { lumber, sawmill, coal, power }` (obecný seznam podniků, `INDUSTRY_TYPES` v `config.js`), tabulka zboží `CARGO` (odkud → kam, barva), nové zboží se přidává tam a do `WAGONS`. Ukládání VERSION 23 (starší uložené hry se zahodí).
- **Těžba začne až se zastávkou:** lesní těžba i uhelný důl nic netěží ani neskladují, dokud u nich nestojí nákladní zastávka nebo nádraží (v dosahu podniku). Panel to připomíná.
- Sklad dolu pojme nejvýš 300 ks (důl při plném skladu netěží a ložisko se neplýtvá). Nová šachta přidá 30 000 ks × úroveň dolu a stojí 400 000 Kč (v cenách 1930).
- Ceny už nejsou na tlačítkách (ušetří místo); cena je drobným písmem nad nimi.

### Vylepšování továren (lesní těžba, pila, důl, elektrárna)
Klepni na lesní těžbu nebo pilu: v panelu je tlačítko **Vylepšit na úroveň 2/3** a u těžby **Vysadit les**. Vylepšení je okamžité, bez měsíčních nákladů.

| Úroveň | Vyrábí (ks/den) | Dosah lesa | Zastávka smí stát do | Cena vylepšení (ceny 1930, roste s inflací) |
|---|---|---|---|---|
| 1 | 2 | 5 polí | 3 polí | – |
| 2 | 3 | 8 polí | 4 polí | 60 000 Kč |
| 3 | 5 | 11 polí | 5 polí | 180 000 Kč |

Cena je záměrně vysoká („třešnička na dortu“); vlak se vyplatí už na úrovni 1. **Vysadit les** vysází až 20 stromků (40 Kč za pole) na volné trávě nejblíž těžbě v jejím dosahu; dospějí za 90 dní (12 ks dřeva na pole). Vylepšená budova má vedle jména „Ú2“/„Ú3“ a přibude jí přístavek, komín nebo jeřáb. Úroveň je v `lv` u `state.lumbers` / `state.sawmills` (uložená hra VERSION 18, starší hry = úroveň 1). Tabulka je obecná, použije se i pro budoucí podniky.

## Vlaky (železniční depo, nádraží, lokomotiva a vagóny)

Postup: **Železnice**. Postav koleje (🚆), po rovné koleji **natáhni nádraží** (jediný druh pro zboží, cestující i poštu, 200 Kč za pole, aspoň 2 pole; **lokomotiva + vagóny se musí vejít na nástupiště**; vozidla mají skutečnou délku (1 pole = 12 m): parní lokomotiva s tendrem asi 1,8 pole, motorová a elektrická 1,4, vagón 1,6, takže nádraží o 10 polích pojme za parní lokomotivou 5 vagónů) a vedle koleje **železniční depo** (🏭 1 200 Kč, 2×2 na trávě). Depo napoj kolejí.
**Co se na nádraží děje, určuje okolí:** lesní těžba do 3 polí = nabírá se dřevo, pila = vykládá se dřevo a nabírají se prkna, důl = uhlí, elektrárna = vykládá se uhlí, město do 3 polí od domů = prkna se vykládají, cestující a pošta nastupují (cíl je město druhého nádraží v trase). Lesní těžba a důl těží, jakmile je u nich nádraží nebo nakládací zastávka.
1. Klepni na železniční depo: otevře se **okno depa** a po **Nové vozidlo** **Sestavovač vlaku**: nahoře sestava vlaku (lokomotiva a vagóny s ikonou a názvem nákladu; klepnutím na vagón ho odebereš), záložky **Lokomotivy** a **Vagóny**, tlačítko Postavit/Připojit a **⚡ Hotový vlak** (lokomotiva + vagóny zvoleného nákladu najednou). Starší popis níže (dvě skupiny v jednom seznamu) platí jen pro silniční depo. V něm jsou dvě skupiny: **Lokomotivy** (od roku 1930 tři parní: Malá 3 vagóny, Střední 5, Silná 8; od 1950 motorová Malá (6), od 1962 motorová Silná (10), od 1975 elektrická (12, zatím po obyčejných kolejích). **1. ledna roku, kdy se začne prodávat nový model, vyskočí tabulka „Nové lokomotivy“**) a **Vagóny** (🪵 dřevo, 📦 prkna, ⚫ uhlí, 🪨 kámen, 🧱 cihly, ✉️ pošta, 🧍 osobní). Vyber druh, přečti si podrobnosti a stiskni **Postavit**: **lokomotiva** se objeví v depu jako nový řádek-vlak, **vagón** se připojí na konec vybraného vlaku v depu (když žádný nevybereš, tak posledního koupeného). Každý vagón veze svůj náklad, takže jeden vlak vozí třeba dřevo + cestující + poštu. Vagón odebereš v okně depa tlačítkem **Vagón −** (prodá se za polovinu). Vlak bez vagónů nevyjede.
   - Trasu nového vlaku navrhne hra podle nákladu (`suggestRoute` v `trucks.js`): nakládka nejblíž depu a k ní nejbližší vykládka, obě dosažitelné po kolejích. Dokud ji hráč neupraví a vlak nevyjede, mění se podle vagónů.
   - Po zbourání zastávky se vozidlo bez dvou zastávek vrátí do depa (`stationGone`); stavba na stejném místě trasu obnoví (`stationBack`).
2. V panelu vlaku nastav **Odkud / Kam** (dvě nádraží) a u každého nádraží příkaz **⏳ plný náklad** (jako příkazy v TTD: vlak tam čeká, dokud se nenaplní všechny vagóny, které se tu dají naložit). Bez příkazu odjede, když je naloženo (nákladní vagóny aspoň něco a po 12 dnech, osobní a poštovní po krátkém čekání). Ve vlaku stojícím v depu jdou vagóny přidávat (➕) a odebírat (klepnutím na vagón v proužku, prodá se za polovinu).
3. **🟢 Poslat na cestu.** Vlak jezdí jen po kolejích (rychlost podle lokomotivy, do kopce zpomalí podle využití tažné síly), vagóny jedou za lokomotivou po její stopě. Na každém nádraží vlak vyloží, co tam platí, a naloží, co se tam dá. Platí se po vagónech: zboží podle trasy, cestující a pošta podle vzdálenosti a rychlosti.
4. Provoz: lokomotiva (2× auto × násobek lokomotivy) + 0,5× za každý vagón, za ujetá pole o 15 % víc za vagón. Prodej vlaku a vagónu se řídí stejným odpisem jako u aut.

**Vzhled vlaků:** ve skutečných poměrech (`trainart.js`, `drawCar`): díly se zadávají v metrech, kotel a kulatina jsou válce, kola jsou kotouče. Parní lokomotiva s tendrem (21 m), motorová (16,5 m), elektrická (17 m), osobní, poštovní a nákladní vůz (14 m, dříve 19 m). Délky a rozměry: `config.js` (`TILE_M`, `LOCO_M`, `WAGON_M`, `wagonsFit`).

**Vlaky (technicky):** `trucks.js` (`buyTrain(depo, lokomotiva, [vagóny])`, `addWagon`, `removeWagon`, `trainAtStop`, `railLoad`, `railUnload`; vlak má `wagons: [{ cargo, load, … }]`), `config.js` (`STATION_TYPES.railStation`, `COST.railStation`, `LOCOS`, `WAGONS`), `renderer.js` (`trainCar` kreslí každý vagón podle jeho nákladu), `interface.js` (`trainShop`, `consistStrip`). Uložená hra VERSION 26.

**Koleje (technicky):** mřížka `state.rail` (1 = kolej, stejná pole jako `road`; pole se silnicí i kolejí je přejezd). Stavba a pravidla v `buildings.js` (`railOk`, `crossOk`, `placeRail`), kreslení `renderer.js` → `railLayer()` (podklad, součást `chunkSig`), uložení `saves.js` (VERSION 16).

**Spojení kolejí (technicky):** přerušené spoje drží mřížka `state.cut` (bit 1 = není spojeno s východním sousedem, bit 2 = s jižním; 0 = spojeno, ukládá se). Jestli se dvě rovně sousedící pole spojují, říká jen `railJoined(x, y, dx, dy)` ve `world.js`: ptá se jí hledání cest, úseky semaforů, přejezdy, kreslení kolejí a troleje ve 2D, 3D i z kabiny. Nové místo, které potřebuje vědět, kam kolej vede, se má ptát taky jí. Spoje nastavuje `raillinks.js`: po každé stavbě kolejí `joinRails(čára, nová pole)`, po nádraží `joinStation`, při bourání `clearCuts`. Elektricky jsou troleje na sousedních polích spojené dál (souběžné tratě napájí jedna měnírna). **Silnice** používají tutéž mřížku (bity 4 a 8) a stejný kód: ptá se `roadJoined` ve `world.js` (hledání cest, řízení, osa zastávky, přejezdy, kreslení ve 2D, 3D i z kabiny), nastavuje `joinRoads`. Kdo píše silnici rovnou do `state.road` (města), spoje nepřeruší.

**Otáčení vlaku (`trainturn.js`):** míří-li nová trasa zpátky přes vlastní vagóny, souprava zůstane stát na stejných kolejích a lokomotiva je hned na jejím druhém konci (stopa `k.hist` se nahradí novým polem, podle toho poznají skok 3D svět i kabina). Doba stání ani platba za náklad se nemění. Když trasa odbočuje pod vlakem, lokomotiva stojí u výhybky. Do výhybny se couvá nejdřív po vlastní stopě a vagóny pak stojí po celé její délce.

**Koleje ve svahu (technicky):** návrh je v `NAVRH-sikme-svahy.md`. Tvar náspu nese `state.fnd` (hodnota od `SLOPED` = 4096 výš, menší je dosavadní rovný základ), takže se formát uložené hry nemění. Výšku jízdní plochy dává jen `world.js` (`rampLevel`, `onRamp`, `tileCorners`, `groundAt`), výškový průběh tahu počítá `railProfile()` v `railslope.js` (nejlevnější cesta přes povolené výšky) a staví ho `layProfile()` v `buildings.js`. Holý terén bez náspu vrací `landCorners`.

**Šikmé koleje (technicky):** mřížka `state.dg[y][x]` = maska spojů do čtyř diagonálních sousedů (`DG` ve `world.js`, bit i = `DG[i]`, ukládá se symetricky na obou polích). Pole jen se šikmou kolejí má `state.rail === 2` (s rovnými sousedy se nespojuje: `gridAxis`, `railArmsAt`, `bfs` ho přeskakují), pole s `rail === 1` a bity `dg` je křižovatka rovné a šikmé. `lineTiles(a, b, true)` vrací při šikmém tahu seznam s `diag`; stavba `planDiag`/`commitDiag`, bourání `clearDiag` (`buildings.js`). `bfs` přidává diagonální kroky (`dgLinks`). Vozidlo má `k.rot` (±45 při šikmém kroku); `renderer.js` kreslí otočené vozidlo přes `ROT` v `P()` a `trainart.js` bere směr kol a válců z `P` (`pv`).

**Nabídka staveb:** tlačítka mají velkou ikonu, název a malý popisek, bez cen (cena je v nápovědě po výběru nástroje a v náhledu stavby).

### Přehled: vozidla a finance
Tlačítko **📊 Přehled** v hlavní nabídce otevře panel se čtyřmi záložkami (Vozidla, Finance, Firma, Konkurence). **🚚 Vozidla**: seznam všech vozidel (filtr podle druhu, řazení podle čísla, zisku a stáří), u každého stav, stáří a zisk; **Najít** přesune mapu k vozidlu, **Nastavit** otevře jeho panel. Depo už vozidla nevypisuje, jen počty a hromadné příkazy. **💶 Finance** (jako v OpenTTD): příjmy podle druhu nákladu, výkup železa, výdaje (provoz vozidel, servis, údržba cest, úroky, nákup vozidel, stavby), sloupce tento měsíc / minulý / před 2 měsíci / celkem a hodnota firmy (peníze − dluh + vozidla + 30 % ceny staveb + zisk za tři roky + podíly). **🏢 Konkurence** viz níže. Účetní kniha je v `finance.js` (`state.fin`, volání `book()`), uložení VERSION 27.

### Sídlo firmy (`hq.js`, kresba `hqart.js`, panel `hqui.js`)
Jedna budova 2×2 (`B.HQ` = 53), staví se přes Přehled → Firma a sídlo nebo v nabídce Krajina, na trávě nebo na náměstí města (`firmplace.js`). Vzor je OpenTTD: první sídlo zdarma, přestěhování za 1 % hodnoty firmy, zbourat nejde, budova nikdy neklesne na nižší stupeň.
- **Růst:** OpenTTD má pět velikostí podle hodnocení firmy (170 / 350 / 520 / 720 z 1000). Tady rozhoduje hodnota firmy (`playerValue`, meze `HQ.value` se zdražují s inflací), jednou za měsíc nejvýš o stupeň (`hqMonthly`).
- **Vzhled:** `hqKey` spojí stupeň, sloh (do 1947, 1948–1989, od 1990 podle roku, kdy stupeň vyrostl), logo a barvu do jednoho čísla. Stejný klíč používá kresba na mapě (přes `factoryart.js`, tedy i sníh a stíny), kabina a 3D krajina (`hqModel` v `cabtown.js`).
- **Název** hlídá `nameError` (nejvýš 24 znaků, bez `< > \ "`, ne jméno konkurenta) a do stránky jde jen přes `esc()` nebo `textContent`. Barvy se liší od `RIVAL_COLORS`.
- Uložení: pole `firm` (VERSION 51); starší hry mají výchozí název a sídlo si postaví. Test `tools/smoke-hq.js`.

### Konkurence (`rivals.js`, panel `rivalui.js`)
Počítačové dopravní firmy. Stavby i autobusy mají skutečné na mapě (`NAVRH-souper-na-mape.md`). Zapínají se v Nové hře (vypnutá / klidná / tvrdá, předvolba je `RIVAL_DEFAULT`); vypnutá = `state.rivals` je `null` a nic se nepočítá.
- **Firma** má jméno, barvu, peníze, dluh, linky mezi městy (s konkrétními modely autobusů) a historii zisku. Jednou za měsíc (`rivalsMonthly`, volá `economy.js`) se každé lince spočítá výdělek stejným jízdným, provozem a cenami jako hráči (`linePlan`). Firma otevírá linky, přikupuje autobusy, půjčuje si, mívá krize (`FIRM`), ruší ztrátové linky a může zkrachovat. Čísla obtížnosti jsou v `RIVAL_LEVELS`.
- **Cestující:** hra měří, jaký díl lidí hráč mezi dvěma městy odvezl (`pairService`). Pod 85 % (u tvrdé pod 95 %) začne firma na své lince lidi ubírat, nejvýš 25 % (klidná) nebo 50 % (tvrdá); při dobré obsluze podíl klesá, až firma linku zruší. Pošta a zboží zatím konkurenci nemají.
- **Stavění (`rivalbuild.js`, denně `rivalsDaily`):** nová linka má `l.ready = false`, dokud nestojí zastávky, depo a cesta; do té doby nevydělává. Staví se stejnými funkcemi jako hráč uvnitř `asFirm(f, fn)`, která na tu chvíli vymění peněženku a zapíše vlastníka. Cesta hledá nejlevnější trasu, co nejvíc využije hotové silnice a umí mosty do 12 polí. Kde to nejde, linka se zruší.
- **Vlastník (`owner.js`):** zastávky a depa mají `co` (číslo firmy, hráč nic), silnice jsou v `state.rivals.own`. Kdo prochází zastávky nebo depa kvůli hráči (údržba, trasy, dotace), ať ty s `co` vynechá. Ke krachu patří `GONE`: silnice zůstanou bez majitele. Linky ze starších her (`l.ready` chybí) vydělávají dál a stavby si doplní zdarma. Test `tools/smoke-souper.js`.
- **Nákladní linky (`rivalcargo.js`):** jsou ve `f.lines` s `kind: 'truck'` a `cargo`, konce jsou texty (`'coal:12,34'` = podnik na poli, `'m:3'` = město). Kde u podniku nevede silnice, položí firma první dvě pole (`buildSpur`) a zbytek trasa; cenu silnice zjistí předem a na příliš drahou nejde. Nákladních linek nemá víc než autobusových, stejné zboží bere podruhé nerada. K podniku, odkud vozí hráč, nejde (`playerHere`). Prodělečnou linku zruší po 10 měsících.
- **Vlaky (`rivalrail.js`):** linka má `kind: 'train'` a `l.plan` (nádraží, depo, mosty a pole trati). Je to vždy samostatná jednokolejka s jediným vlakem, takže nepotřebuje semafory a nemá se kde ucpat. Trasu hledá `hunt` po jednom pokusu za den (8 směrů, zatáčka nejvýš o 45°); kde by byla moc prudká, zkusí to jinudy. Staví se po 5 polích (`layTrack` v `buildings.js`). Nádraží má ve `f.stops` klíč `stopKey` ('v' + konec), protože u téhož podniku může mít firma i zastávku aut. Majitel kolejí je v `state.rivals.rails` a `railJoined` ve `world.js` nespojí koleje dvou majitelů. Kdo prochází koleje nebo nádraží kvůli hráči, ať cizí vynechá (`foreignRails`, `railOwner`). Zrušená linka i s kolejemi zmizí (`razeLine`). Test `tools/smoke-vlaky.js`.
- **Autobusy (`rivalbus.js`):** jsou v `state.trucks` s `co` = číslo firmy a čísly od 1 000 000. Krok běží uvnitř `asFirm`, takže tržba jde firmě. Na zastávku soupeře přijde díl lidí `rivalPart` (podíl linky, krize, obtížnost). Měsíční výsledek linky je součet jízd (`lineMonth`), `linePlan` slouží už jen k rozhodování, kam linku otevřít. Kdo prochází vozidla kvůli hráči (náklady, seznamy, úkoly), ať použije `myTrucks()`. Depo linky hledá `lineDepot`. `state.rivals.paper` = jen odhad bez vozidel, pro dlouhé zkoušky.
- **Sabotáž (`sabotaz.js`):** `bombTarget` najde cíl u hráče pěšky, `plantBomb` nálož nastraží, `bombStep` běží v `simStep`. Čísla jsou v `SAB`, ceny `COST.charge` a `COST.caught`. Nálož (`state.bomb`) se neukládá, vypínač `state.rivals.off` a počet pokusů `state.rivals.heat` ano. Náhradu řeší firma sama: chybějící vozidlo v `busesDaily`, stavbu v `buildDay`. Tlačítko je ve `walkui.js`, záblesk v `moving.js`. Test `tools/smoke-sabotaz.js`.
- **Podíly (`STAKE`):** nákup po 10 % do 100 %, další krok vždy o 4 % základní ceny dražší, prodej za 85 % ceny; dividenda je díl z poloviny zisku. Nad 50 % firma nekonkuruje, při 100 % zanikne a hráč dostane hotovost, cenu autobusů a stavby na mapě. Vlastní firmu jde prodat jen v nouzi, nejvýš 40 %, odkup stojí aspoň 1,2násobek prodejní ceny (i s inflací). Podíl zaniklé firmy drží banka.
- **Náhoda** je vlastní (`state.rivals.rng`), stejný průběh hry dá stejný vývoj firem. **Příprava na skutečná vozidla:** číslo firmy je číslo vlastníka (hráč = 0), linka zná města a modely vozidel.
- Uložení: pole `rivals` (VERSION 50), starší hry pokračují bez konkurence. Test `tools/smoke-rival.js`.

### Bourání
Bourání je levnější než stavba. Bourání **kolejí platí hráči** (výkup železa, +20 Kč za pole v cenách 1930), je vidět v přehledu financí jako samostatný příjem. Most se boří celý najednou.

### Ovládání na počítači
Mapu posouváš **šipkami nebo WASD** (Shift = rychleji) a **najetím myší na okraj okna**. Kolečko myši přibližuje. Nad tlačítky a panely se okrajem neposouvá a při otevřeném menu posun nefunguje. Na dotykovém displeji zůstává posun prstem. Kód je na konci `initControls` v `controls.js`.

### Železniční mosty
Nástroj **Žel. most** (nabídka Železnice) se táhne jako silniční most (přes vodu i údolí), vybereš stejné tři typy (dřevěný, ocelový, lanový) za stejné ceny; na mostovce jsou štěrk, pražce a dvě kolejnice. Konce mostu dostanou kousek koleje (napojíš je později), konec nesmí stát na silnici a silniční most nesmí končit na kolejích. Po železničním mostě jedou jen vlaky, po silničním jen auta. Bourá se celý najednou. Technicky: v `state.bridge` je číslo 1–3 silniční a 4–6 železniční most téhož typu (`isRailBridge`, `bridgeType` v `config.js`), plán `planBridge(tiles, rail)` v `buildings.js`, kreslení v `bridgeLayer` v `renderer.js`.

### Krajina: buldozer a výsadba stromů
- **Buldozer** se táhne jako **obdélník**: zbourá všechno v označené ploše (silnice, koleje, les, mosty a tunely celé); budovy tahem ne (ty se bourají klepnutím). Pole, kde není co bourat, se přeskočí. Koleje se při bourání vykupují.
- **🪧 Koupit pozemek** (Krajina ve 3D, `land.js`): tah obdélníkem, 200 Kč za pole v cenách 1930. Na poli nestaví město (růst, ulice) ani konkurence, hráč ano; prázdné pole se prodá nástrojem Bourat za polovinu. Ve 3D cedulka ve firemní barvě. Ukládá se jako `data.land`, bez změny VERSION.
- **🌲 Vysadit stromy** (nabídka Krajina): táhni obdélník přes volnou trávu, na každém poli (40 Kč v cenách 1930) vyroste po 90 dnech les. Nesází se na vodu, silnice, koleje, mosty a budovy, ani tam, kde už stromy jsou. Využívá stejný mechanismus `state.regrow` jako sázení u lesní těžby (`commitPlant` v `buildings.js`).
- **Řidší lesy:** na poli je méně stromů (nízká kvalita 1, střední 2, vysoká 3, část polí o jeden strom méně), takže je mezi nimi vidět zem.
- **Vlaky:** zadní sloupky a střecha nádraží se kreslí za vlakem; vozidla v jednom poli se řadí podle polohy (dřív mohl vagón překrýt lokomotivu).

**Grafika vlaků (oprava):** kotel parní lokomotivy je hladký válec z pruhů (`cyl` v `trainart.js`), pojezdové lávky jsou jen po stranách; nákladní vagón je plošina s nízkými bočnicemi a čely, náklad (kulatina, uhlí, prkna) leží uvnitř, bočnice se kreslí před a za nákladem.

## Podklady pro příběhové mapy
- `src/places.js` (hra ho zatím nečte): 159 skutečných míst, zdroj poloh a počtu obyvatel GeoNames (CC BY 4.0). Přehled a návrh map je v `NAVRH-mista.md`, kontrola `node tools/check-places.js`.
