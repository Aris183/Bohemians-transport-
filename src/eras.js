// Období (éry), vozidla a budovy podle roku – jen DATA a čisté funkce. Nezná obrazovku, stav hry ani DOM (nic neimportuje).
// Ceny (cost) jsou v cenách roku 1930; skutečnou cenu z nich dělá priceOf() v config.js (inflace).
// Modely jsou skutečné (název, výrobce a roky výroby ověřené z cs.wikipedia.org; viz pole info), jen „Autobus K1“ je zástupný. Obrázky se připojují zvlášť přes `art` (viz artFor); dokud
// žádný není, hra kreslí dnešní tvary z kódu (renderer.js, trainart.js).

// Období: platí od svého roku do konce roku před dalším. Mění jen název a hlášku 1. ledna a záhlaví Přehledu, NE pravidla hry
// (ceny, výrobu ani inflaci). tone = krátká věta vlastními slovy. houses (vzhled budov), news (noviny) a art (obrázky) se doplní později.
export const ERAS = [
  { id: 'republika', name: 'První republika', from: 1918, tone: 'Čerstvě vzniklé Československo se rychle rozvíjí; dopravu tvoří hlavně železnice, silnice a první nákladní auta.' },
  { id: 'valka', name: 'Protektorát a válka', from: 1939, tone: 'Doba okupace a války; nové typy vozidel přicházejí jen zřídka.' },
  { id: 'obnova', name: 'Poválečná obnova', from: 1945, tone: 'Země se po válce obnovuje, opravují se dráhy a silnice a vyrábějí se nové typy vozidel.' },
  { id: 'socialismus', name: 'Budování socialismu', from: 1948, tone: 'Centrálně plánované hospodářství s důrazem na těžký průmysl a hromadnou dopravu.' },
  { id: 'normalizace', name: 'Normalizace', from: 1969, tone: 'Rostou panelová sídliště a osobní doprava.' },
  { id: 'prechod', name: 'Pád režimu a přechod', from: 1989, tone: 'Po listopadu 1989 přicházejí privatizace a zahraniční vozidla.' },
  { id: 'cr', name: 'Česká republika', from: 1993, tone: 'Od 1. ledna 1993 existuje samostatná Česká republika s vlastní měnou.' },
  { id: 'eu', name: 'Evropská unie', from: 2004, tone: 'Od května 2004 je Česko členem Evropské unie; přibývá přísnějších norem a modernějších vozidel.' },
  { id: 'dnes', name: 'Současnost a budoucnost', from: 2020, tone: 'Poslední doba; po roce 2025 jsou modely vozidel vymyšlené.' },
];

// Vozidla. from = rok příchodu do prodeje, to = poslední rok prodeje (null = bez konce; koupená vozidla jezdí dál).
// also: [[od, do], …] = další okna nabídky téhož modelu.
// Okno from–to je doba NABÍDKY v depu ve hře (ne přesně doba výroby; skutečná výroba je v info.made). Model vybírá hra podle nejnovějšího from.
// electric = { range (dojezd prázdného vozidla v polích), mwh (kapacita baterie), mw (příkon nabíječky) }: auto nebo autobus na baterie (ebus.js). Prodává se VEDLE naftového modelu, viz newestIn.
// info = { maker, country, made (roky výroby), units (vyrobeno kusů, null = neznámo), verified, source, text (vlastními slovy) } pro kartu ⓘ v depu.
// speed = polí za krok, cap = nosnost (kusů nebo míst), cost = cena. Pro každý druh (kind) má být v každém roce k dispozici aspoň jeden model.
// Lokomotivy: legacyId = číslo ve starých uloženích (k.loco), drive = pohon (vzhled), power = kolik vagónů utáhne, run = násobek provozních nákladů. Letadla: tile = násobek nákladů za uletěné pole (malá spotřebují míň).
// PACE = tempo všech vozidel na mapě (1 = jako do verze 0.117). Rychlosti v tabulce jsou v „polích za krok při PACE 1“, hned po načtení se jím vynásobí. Údaj v km/h, délka roku ani rychlost výroby se jím nemění.
// Když PACE změníš, spusť tools/measure-economy.js a uprav FARE v config.js, aby vozidla vydělávala podobně.
export const PACE = 0.5;
export const VEHICLES = [
  { id: 'praga_l', name: 'Praga L', kind: 'truck', from: 1918, to: 1929, speed: 0.065, cap: 18, cost: 3500, art: null,
    info: { maker: 'Praga (První českomoravská, Praha-Libeň)', country: 'Československo', made: '1912–1936', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Lehký až střední nákladní automobil, vyráběný v různých sériích. První stroje z let 1912–1916 měly na své rozměry poddimenzovaný motor z osobního vozu Praga Grand.' } },
  { id: 'tatra_43', name: 'Tatra 43', kind: 'truck', from: 1930, to: 1936, speed: 0.07, cap: 20, cost: 4000, art: null,
    info: { maker: 'Tatra (Kopřivnice)', country: 'Československo', made: '1929–1936', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Lehký nákladní automobil s nosností 1,5 tuny. Vznikl na podvozku osobního vozu Tatra 30 se zesílenou zadní nápravou; verze s větším motorem z Tatry 52 se jmenovala 43/52.' } },
  { id: 'tatra_27', name: 'Tatra 27', kind: 'truck', from: 1937, to: 1946, speed: 0.08, cap: 22, cost: 5000, art: null,
    info: { maker: 'Tatra (Kopřivnice)', country: 'Československo', made: '1930–1946', units: 7208, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Třítunový nákladní automobil se znakem náprav 4×2, jeden z nejúspěšnějších předválečných nákladních vozů Tatry. Vyráběl se v několika verzích, i se vznětovým motorem a s pohonem na dřevoplyn; hojně ho používala československá armáda i Wehrmacht.' } },
  { id: 'tatra_111', name: 'Tatra 111', kind: 'truck', from: 1947, to: 1958, speed: 0.09, cap: 25, cost: 6000, art: null,
    info: { maker: 'Tatra (Kopřivnice)', country: 'Československo', made: '1942–1962', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Jeden z nejslavnějších nákladních vozů Tatry. Vyvinut původně pro německou armádu, později jezdil u československé armády i u civilních řidičů, kteří si cenili spolehlivosti a jízdy v terénu.' } },
  { id: 'tatra_138', name: 'Tatra 138', kind: 'truck', from: 1959, to: 1971, speed: 0.1, cap: 28, cost: 7000, art: null,
    info: { maker: 'Tatra (Kopřivnice)', country: 'Československo', made: '1959–1971', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Těžký nákladní automobil s nosností 12 tun, nástupce Tatry 111. Vyráběl se třínápravový 6×6 i dvounápravový 4×4; o jeho vzniku se rozhodlo už v roce 1952.' } },
  { id: 'tatra_148', name: 'Tatra 148', kind: 'truck', from: 1972, to: 1982, speed: 0.11, cap: 30, cost: 8000, art: null,
    info: { maker: 'Tatra (Kopřivnice)', country: 'Československo', made: '1972–1982', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Nákladní automobil s podvozkem 6×6 nebo 4×4 a nosností 12 tun, nástupce Tatry 138. Ověřovací série vznikla už v roce 1969.' } },
  { id: 'tatra_815', name: 'Tatra 815', kind: 'truck', from: 1983, to: null, speed: 0.115, cap: 33, cost: 8500, art: null,
    info: { maker: 'Tatra (Kopřivnice)', country: 'Československo, později Česko', made: '1983–2025', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Těžký nákladní automobil pro silnici i těžký terén; nosnost až 35,5 tuny, provedení od 4×4 po 12×12. V první polovině 90. let ji vystřídala modernizovaná 815-2.' } },
  { id: 'tatra_24b', name: 'Tatra 24 (autobus)', kind: 'bus', from: 1930, to: 1939, speed: 0.07, cap: 30, cost: 4500, art: null,
    info: { maker: 'Tatra (Kopřivnice)', country: 'Československo', made: '1929–1939', units: 353, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Třínápravový těžký automobil 6×4 s nosností 6 tun, vyráběný jako valník, autobus, sklápěč a v dalších provedeních; vznikl z Tatry 23. Počet kusů (asi 353, podle jiných zdrojů přes 430) platí pro všechny varianty dohromady.' } },
  { id: 'bus_k1', name: 'Autobus K1 (zástupný)', kind: 'bus', from: 1918, to: 1929, speed: 0.07, cap: 30, cost: 4500, art: null,
    info: { maker: '–', country: '–', made: '–', units: null, verified: false, source: 'smyšlený model (náhrada, dokud nemáme ověřený)', text: 'Zástupný autobus pro dobu, o které zatím nemáme ověřené údaje.' } },
  { id: 'praga_ndo', name: 'Praga NDO', kind: 'bus', from: 1940, to: 1946, speed: 0.075, cap: 32, cost: 5000, art: null,
    info: { maker: 'Praga (podvozek), Sodomka / Karosa (karoserie)', country: 'Československo', made: '1938–1948 (hlavní dodávky 1947)', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Autobusový podvozek z konce 30. let, na kterém vznikaly městské autobusy i autokary. Prvních 14 vozů šlo v letech 1938–1939 do Brna. Po válce se stavěl ve velkých sériích (v roce 1947 100 vozů pro ministerstvo dopravy, 5 pro Bratislavu a dalších 50 pro Prahu), dokud ho nevystřídala Škoda 706 RO. Po vzniku Protektorátu se předválečné vozy musely přestavět na pravostranný provoz.' } },
  { id: 'skoda_706ro', name: 'Škoda 706 RO', kind: 'bus', from: 1947, to: 1957, speed: 0.08, cap: 34, cost: 5500, art: null,
    info: { maker: 'Karosa', country: 'Československo', made: '1947–1958', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Rekonstruovaný omnibus (RO). V roce 1958 ho nahradil model Škoda 706 RTO.' } },
  { id: 'skoda_706rto', name: 'Škoda 706 RTO', kind: 'bus', from: 1958, to: 1963, speed: 0.09, cap: 38, cost: 6500, art: null,
    info: { maker: 'Karosa', country: 'Československo', made: '1958–1972', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Rámový trambusový osobní autobus odvozený z nákladního vozu Škoda 706 RT. První prototyp vznikl už v roce 1956; vystřídaly ho autobusy Karosa řady Š.' } },
  { id: 'karosa_sm11', name: 'Karosa ŠM 11', kind: 'bus', from: 1964, to: 1980, speed: 0.1, cap: 40, cost: 7000, art: null,
    info: { maker: 'Karosa (Vysoké Mýto)', country: 'Československo', made: '1964–1981', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Městský autobus, nástupce městské verze Škody 706 RTO. Od předchůdce se lišil celou koncepcí: samonosnou karoserií panelové konstrukce.' } },
  { id: 'karosa_b731', name: 'Karosa B 731', kind: 'bus', from: 1981, to: 1996, speed: 0.105, cap: 44, cost: 8000, art: null,
    info: { maker: 'Karosa (Vysoké Mýto)', country: 'Československo, později Česko', made: '1981–1996', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Městský autobus, nástupce úspěšného ŠM 11. První prototypy vznikly už v roce 1974.' } },
  { id: 'karosa_b931', name: 'Karosa B 931', kind: 'bus', from: 1997, to: 2004, speed: 0.11, cap: 46, cost: 8800, art: null,
    info: { maker: 'Karosa (Vysoké Mýto)', country: 'Česko', made: '1995–2002', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Městský autobus, nástupce klasického typu B 731. Od roku 1999 se vyráběl v upravené variantě B 931E.' } },
  { id: 'citaro', name: 'Mercedes-Benz Citaro', kind: 'bus', from: 2005, to: null, speed: 0.115, cap: 50, cost: 9500, art: null,
    info: { maker: 'Mercedes-Benz (Daimler Buses)', country: 'Německo', made: 'od 1997', units: 60000, more: true, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Rodina městských a meziměstských autobusů, dříve s označením O 530. S více než 60 tisíci kusy patří k nejvyráběnějším autobusům. (Počet je „více než“.)' } },
  // Elektrické modely (electric): volba vedle naftových, viz newestIn. Dojezd v polích, baterie a příkon jsou herní čísla.
  { id: 'sor_ebn', name: 'SOR EBN 10,5', kind: 'bus', from: 2010, to: 2012, speed: 0.105, cap: 42, cost: 13000, art: null, electric: { range: 240, mwh: 8, mw: 1 },
    info: { maker: 'SOR Libchavy', country: 'Česko', made: '2010–2014', units: 12, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'První elektrobus z Libchav, odvozený od městského autobusu SOR BN 12. S cestujícími vyjel poprvé 2. srpna 2010 v Ostravě. Na jedno nabití ujel 110 až 180 km a plné nabití trvalo 8 hodin, rychlejší asi 4 hodiny.' } },
  { id: 'skoda_perun', name: 'Škoda Perun', kind: 'bus', from: 2013, to: 2020, speed: 0.11, cap: 46, cost: 14000, art: null, electric: { range: 300, mwh: 10, mw: 1.5 },
    info: { maker: 'Škoda Electric (Plzeň)', country: 'Česko', made: 'od 2013', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Nízkopodlažní elektrobus typu 26BB s karoserií polského Solarisu Urbino 12. Verze HE ujela na jedno nabití asi 150 km, verze HP se rychle dobíjela přes střechu. Jezdil například v Hradci Králové, Plzni, Třinci a Trutnově.' } },
  { id: 'skoda_ecity', name: 'Škoda E’City 12', kind: 'bus', from: 2021, to: null, speed: 0.115, cap: 50, cost: 15000, art: null, electric: { range: 400, mwh: 12, mw: 2 },
    info: { maker: 'Škoda Electric (Plzeň)', country: 'Česko', made: 'od 2021', units: 14, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Nízkopodlažní elektrobus typu 36BB s karoserií turecké firmy Temsa. Všech 14 kusů koupila Praha, s cestujícími tam první vyjel 17. ledna 2022. Zpočátku měl hodně poruch a na přelomu let 2023 a 2024 ho výrobce opravoval.' } },
  { id: 'tesla_semi', name: 'Tesla Semi', kind: 'truck', from: 2023, to: null, speed: 0.12, cap: 34, cost: 15000, art: null, electric: { range: 450, mwh: 18, mw: 3 },
    info: { maker: 'Tesla', country: 'USA', made: 'od 2022', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Elektrický tahač představený v listopadu 2017. První kus dostala firma PepsiCo v prosinci 2022, proto se ve hře prodává od roku 2023. Výrobce uvádí dojezd 483 až 805 km. V Česku se zatím běžně neprodává.' } },
  { id: 'plane_a10', name: 'Aero A-10', kind: 'plane', from: 1923, to: 1924, speed: 0.22, cap: 8, cost: 4000, run: 0.6, tile: 0.6, art: null,
    info: { maker: 'Aero (Praha)', country: 'Československo', made: 'první let 1922', units: 5, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'První skutečný dopravní letoun vyrobený v Československu, s uzavřenou kabinou pro čtyři cestující. Objednala ho firma, která zkrachovala dřív, než začala létat, a proto ho stát předal ČSA. V letech 1923–1924 létal na lince do Bratislavy; slabý motor mu však dlouho nedovolil uspět.' } },
  { id: 'plane_goliath', name: 'Farman F.60 Goliath', kind: 'plane', from: 1925, to: 1929, speed: 0.211, cap: 13, cost: 7100, run: 1, tile: 0.8, art: null,
    info: { maker: 'Farman', country: 'Francie', made: 'od 1919', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Francouzský dvoumotorový dvouplošník, původně navržený jako těžký bombardér a po válce přestavěný pro 12–14 cestujících. ČSA ho používaly v letech 1924–1931 (šest kusů) a díky velké kabině patřil k největším strojům na našich linkách.' } },
  { id: 'plane_f7', name: 'Avia F-VIIb-3m', kind: 'plane', from: 1930, to: 1936, speed: 0.248, cap: 14, cost: 8500, run: 1, tile: 0.8, art: null,
    info: { maker: 'Avia (licence firmy Fokker)', country: 'Československo', made: 'od 1920. let (první let typu 1924)', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Třímotorový hornoplošník, který Avia vyráběla na licenci. Byl páteřním strojem ČLS i ČSA kolem let 1930–1937 a vezl 8–12 cestujících. Tři motory zvyšovaly spolehlivost na delších mezinárodních tratích.' } },
  { id: 'plane_dc3', name: 'Douglas DC-3', kind: 'plane', from: 1937, to: 1948, speed: 0.319, cap: 16, cost: 15900, run: 1.8, art: null,
    info: { maker: 'Douglas', country: 'USA', made: '1936–1942 (civilní verze)', units: 607, more: true, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Rychlý a pohodlný celokovový dvoumotorový letoun pro 21 cestujících, cestovní rychlost kolem 270–330 km/h. ČLS dostala první stroje v letech 1937–1938; po válce je koupily ČSA a v Avii je přestavěly na civilní verzi. Celkem se vyrobilo přes 16 000 kusů včetně vojenských, civilních 607.' } },
  { id: 'plane_il12', name: 'Iljušin Il-12', kind: 'plane', from: 1949, to: 1956, speed: 0.345, cap: 18, cost: 21100, run: 2, art: null,
    info: { maker: 'Iljušin', country: 'SSSR', made: '1946–1949', units: 663, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'První poválečný sovětský dvoumotorový letoun s nosovým kolem pro 27 až 32 cestujících. ČSA ho měly od roku 1949 do roku 1960 (deset kusů) a překlenul dobu mezi Douglasy a typem Il-14.' } },
  { id: 'plane_il14', name: 'Iljušin Il-14 / Avia Av-14', kind: 'plane', from: 1957, to: 1977, speed: 0.345, cap: 20, cost: 24200, run: 2.2, art: null,
    info: { maker: 'Iljušin; Avia (licence)', country: 'SSSR / Československo', made: 'od 1953 (Avia od 1955)', units: 3600, more: true, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Nástupce Il-12 s větší spolehlivostí, který se v Letňanech vyráběl na licenci jako Avia Av-14. ČSA ho od června 1957 používaly na vnitrostátních a evropských tratích až do roku 1977; podle verze nabízel až 42 míst.' } },
  // Malá letadla pro malá letiště: prodávají se vedle velkých (planesIn v airtraffic.js). V každém roce od 1923 musí být v prodeji aspoň jedno (hlídá tools/smoke-airbalance.js).
  { id: 'plane_ae45', name: 'Aero Ae-45', kind: 'plane', from: 1948, to: 1961, speed: 0.305, cap: 7, cost: 3000, run: 0.5, tile: 0.5, art: null,
    info: { maker: 'Aero, Let Kunovice', country: 'Československo', made: '1947–1961 (i jako Ae-145)', units: 590, verified: false, source: 'odhad (článek se zatím nepodařilo stáhnout)', text: 'Elegantní dvoumotorový aerotaxi pro pilota a tři až čtyři cestující, první československé letadlo tohoto druhu po válce. Většina kusů šla na vývoz.' } },
  { id: 'plane_l200', name: 'Let L-200 Morava', kind: 'plane', from: 1957, to: 1966, speed: 0.329, cap: 8, cost: 4000, run: 0.5, tile: 0.5, art: null,
    info: { maker: 'Let Kunovice', country: 'Československo', made: '1957–1966', units: 367, verified: false, source: 'odhad (článek se zatím nepodařilo stáhnout)', text: 'Nástupce typu Ae-45: rychlý celokovový dvoumotorák pro pilota a čtyři cestující. Sloužil jako aerotaxi ČSA a vyvážel se do mnoha zemí.' } },
  { id: 'plane_an2', name: 'Antonov An-2', kind: 'plane', from: 1949, to: 2002, speed: 0.259, cap: 14, cost: 6000, run: 0.8, tile: 0.7, art: null,
    info: { maker: 'Antonov; PZL Mielec (licence)', country: 'SSSR / Polsko', made: '1947–2002', units: 18000, more: true, verified: false, source: 'odhad (článek se zatím nepodařilo stáhnout)', text: 'Velký jednomotorový dvouplošník pro dvanáct cestujících. Je pomalý, zato vzlétne z krátké louky. V Československu létal hlavně v zemědělství a u výsadkářů.' } },
  { id: 'plane_l410', name: 'Let L-410 Turbolet', kind: 'plane', from: 1971, to: 2017, speed: 0.353, cap: 16, cost: 16000, run: 1.6, tile: 0.9, art: null,
    info: { maker: 'Let Kunovice', country: 'Československo / Česko', made: 'od 1971', units: 1200, more: true, verified: true, source: 'cs.wikipedia.org (23. 12. 2026); rychlost a konec prodeje odhad', text: 'Dvoumotorový turbovrtulový letoun pro regionální dopravu, bere až 19 cestujících. Poprvé vzlétl 16. dubna 1969 a přistane i na krátkém neudržovaném poli. Vyrobilo se přes 1200 kusů, nejvíc jich odebral Sovětský svaz.' } },
  { id: 'plane_c208', name: 'Cessna 208 Caravan', kind: 'plane', from: 1985, to: null, speed: 0.356, cap: 12, cost: 8000, run: 0.8, tile: 0.6, art: null,
    info: { maker: 'Cessna (Textron)', country: 'USA', made: 'od 1984', units: null, verified: false, source: 'odhad (článek se zatím nepodařilo stáhnout)', text: 'Jednomotorový turbovrtulový hornoplošník asi pro devět cestujících. Obsluhuje malá letiště po celém světě, v Česku vozí hlavně parašutisty.' } },
  { id: 'plane_l410ng', name: 'Let L-410 NG', kind: 'plane', from: 2018, to: null, speed: 0.353, cap: 17, cost: 20000, run: 1.4, tile: 0.9, art: null,
    info: { maker: 'Aircraft Industries (Kunovice)', country: 'Česko', made: 'první let 2015', units: null, verified: true, source: 'cs.wikipedia.org (23. 12. 2026); rok zahájení prodeje odhad', text: 'Modernizovaný Turbolet pro 19 cestujících, který poprvé vzlétl 29. července 2015. Má výkonnější a tišší motory, novou konstrukci křídel, větší dolet a kokpit s obrazovkami. Létá rychlostí až 335 km/h.' } },
  { id: 'plane_il18', name: 'Iljušin Il-18', kind: 'plane', from: 1960, to: 1968, speed: 0.482, cap: 32, cost: 55000, run: 9, big: true, art: null,
    info: { maker: 'Iljušin', country: 'SSSR', made: '1957–1985', units: 678, more: true, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Čtyřmotorový turbovrtulový stroj, který ČSA od roku 1960 používaly na evropských, afrických i blízkovýchodních tratích. Dvanáct kusů létalo do roku 1990; v ČSA nabízel 84 míst.' } },
  { id: 'plane_il62', name: 'Iljušin Il-62', kind: 'plane', from: 1969, to: 1970, speed: 0.563, cap: 46, cost: 72000, run: 15, big: true, art: null,
    info: { maker: 'Iljušin', country: 'SSSR', made: '1963–1995', units: 292, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Čtyřmotorový proudový letoun pro dálkové lety, ČSA ho převzaly v roce 1969. Díky doletu až 10 000 km otevřel trasy do New Yorku, Montréalu i na Dálný východ; v ČSA měl 174 míst a létal až do začátku 90. let.' } },
  { id: 'plane_tu134', name: 'Tupolev Tu-134', kind: 'plane', from: 1971, to: 1990, speed: 0.546, cap: 30, cost: 59000, run: 9, big: true, art: null,
    info: { maker: 'Tupolev', country: 'SSSR', made: '1966–1989', units: 854, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Dvoumotorový proudový letoun s motory vzadu, pro 72 cestujících. ČSA ho měly od roku 1971 do roku 1997 a obsluhovaly s ním střední tratě v Evropě. Cestovní rychlost byla asi 750–900 km/h.' } },
  { id: 'plane_a310', name: 'Airbus A310-300', kind: 'plane', from: 1991, to: 1991, speed: 0.563, cap: 50, cost: 78000, run: 16, big: true, art: null,
    info: { maker: 'Airbus', country: 'Evropa (konsorcium)', made: '1983–1998', units: 255, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'První západoevropský letoun se širokým trupem u ČSA, přišel počátkem roku 1991. Měl 201–210 míst a dolet 6800 km, takže nahradil Il-62 na dálkových linkách. Čtyři kusy sloužily do roku 2010.' } },
  { id: 'plane_b737', name: 'Boeing 737-500', kind: 'plane', from: 1992, to: 2004, speed: 0.546, cap: 35, cost: 66000, run: 11, big: true, art: null,
    info: { maker: 'Boeing', country: 'USA', made: '1966–dosud (typ 737)', units: 11377, more: true, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Dvoumotorový proudový stroj západní výroby, který ČSA zařadily v roce 1992 (verze -500 měla 102–108 míst; -400 od roku 1995 162 míst). Vytlačil sovětské typy a tvořil páteř flotily přes dvacet let; poslední byly vyřazeny kolem roku 2015. Údaj o kusech je za celý typ 737.' } },
  { id: 'plane_a320', name: 'Airbus A320', kind: 'plane', from: 2005, to: null, speed: 0.556, cap: 47, cost: 80000, run: 16, big: true, art: null,
    info: { maker: 'Airbus', country: 'Evropa (konsorcium)', made: '1986–dosud', units: 12155, more: true, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Úzkotrupá rodina (A319, A320, A321), která od roku 2005 nahrazovala Boeingy 737. A320 měl 180 míst, A319 135 a A321 206. Rychlost kolem 870 km/h. Údaj o kusech je za celou rodinu (srpen 2025).' } },
  // Vrtulníky (kind 'heli', heli.js): létají jen mezi heliporty. Rychlost a místa podle stejných vzorců jako u letadel (0,22·√(km/h ÷ 130), 3,5·√míst).
  { id: 'heli_hc2', name: 'HC-2 Heli Baby', kind: 'heli', from: 1958, to: 1964, speed: 0.193, cap: 4, cost: 5000, run: 1, art: null,
    info: { maker: 'Moravan (Otrokovice)', country: 'Československo', made: '1958–1964 (i jako HC-102)', units: 35, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'První a jediný sériově vyráběný československý vrtulník, pro pilota a jednoho cestujícího. Postavilo se 15 kusů HC-2 a 20 kusů silnější verze HC-102. Cestovní rychlost měl 100 km/h a v roce 1959 překonal světový rychlostní rekord své kategorie. Ve hře vozí o trochu víc lidí než ve skutečnosti.' } },
  { id: 'heli_mi1', name: 'Mil Mi-1', kind: 'heli', from: 1959, to: 1965, speed: 0.228, cap: 5, cost: 8000, run: 1.2, art: null,
    info: { maker: 'Mil; WSK PZL Świdnik (licence)', country: 'SSSR / Polsko', made: '1950–1965', units: 2606, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'První sériový sovětský vrtulník, s pístovým motorem, pro pilota a dva cestující; létal rychlostí kolem 140 km/h. Do Československa přiletěly první kusy z Polska v roce 1959 a celkem jich bylo 152. Většina sloužila letectvu, další Svazarmu a podniku Slov-Air.' } },
  { id: 'heli_mi2', name: 'Mil Mi-2', kind: 'heli', from: 1966, to: 1998, speed: 0.259, cap: 10, cost: 20000, run: 4, art: null,
    info: { maker: 'WSK PZL Świdnik', country: 'Polsko (vývoj SSSR)', made: '1965–1998', units: 5497, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Lehký vrtulník se dvěma turbínami, vyvinutý v SSSR a vyráběný v polském Świdniku. Bral až osm cestujících a cestoval rychlostí 180 km/h. V Československu létal od roku 1972 u letecké policie, od roku 1981 v armádě a v roce 1987 s ním začala letecká záchranná služba.' } },
  { id: 'heli_mi8', name: 'Mil Mi-8', kind: 'heli', from: 1966, to: null, speed: 0.295, cap: 19, cost: 40000, run: 10, art: null,
    info: { maker: 'Mil (Kazaň, Ulan-Ude)', country: 'SSSR / Rusko', made: 'od 1965', units: null, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Dvoumotorový vrtulník s pětilistým rotorem, jeden z nejrozšířenějších na světě. Osobní verze Mi-8P bere až 28 cestujících, nejvyšší rychlost je 260 km/h. Silnější verze z roku 1976 se vyváží pod názvem Mi-17; česká armáda dostala od roku 2005 šestnáct modernizovaných Mi-171.' } },
  { id: 'heli_ec135', name: 'Eurocopter EC 135', kind: 'heli', from: 1996, to: null, speed: 0.305, cap: 9, cost: 18000, run: 4, art: null,
    info: { maker: 'Eurocopter (dnes Airbus Helicopters)', country: 'Německo / Francie', made: 'od 1995', units: null, verified: false, source: 'odhad (článek se nepodařilo stáhnout)', text: 'Lehký dvoumotorový vrtulník s vyrovnávacím rotorem ukrytým v ocasní ploše, proto je tišší. Používá se hlavně u letecké záchranné služby a policie, i v Česku. Údaje jsou odhad, ověření v pramenech ještě chybí.' } },
  { id: 'loco_8', legacyId: 8, drive: 'steam', power: 2, run: 0.8, name: 'ČSD 310.0', kind: 'loco', from: 1918, to: 1925, speed: 0.09, cap: 0, cost: 5000, art: null,
    info: { maker: 'různé továrny', country: 'Rakousko-Uhersko / Československo', made: '1878–1913', units: 228, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Typická parní lokomotiva bývalých československých drah: malá třívazná tendrová lokomotiva, u Rakouských státních drah řada 97. Počet 228 je jen rakouská řada, pro jiné místní dráhy se stavěl neurčitý počet dalších.' } },
  { id: 'loco_1', legacyId: 1, drive: 'steam', power: 3, run: 1, name: 'ČSD 423.0', kind: 'loco', from: 1921, to: null, speed: 0.1, cap: 0, cost: 6500, art: null,
    info: { maker: 'ČKD (První českomoravská)', country: 'Československo', made: '1921–1946', units: 231, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Tendrová parní lokomotiva pro místní dráhy. Stavěl ji hlavně ČKD v Praze a v menších počtech Adamovské strojírny a Škodovy závody.' } },
  { id: 'loco_2', legacyId: 2, drive: 'steam', power: 5, run: 1.4, name: 'ČSD 534.0', kind: 'loco', from: 1923, to: null, speed: 0.125, cap: 0, cost: 11500, art: null,
    info: { maker: 'Škoda (Plzeň)', country: 'Československo', made: '1923–1947', units: 377, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Pětispřežní dvojčitá nákladní parní lokomotiva s vlečným tendrem. Byla to první samostatná konstrukce Škodových závodů; nejvyšší rychlost 60 km/h.' } },
  { id: 'loco_7', legacyId: 7, drive: 'steam', power: 6, run: 1.6, name: 'ČSD 475.1 Šlechtična', kind: 'loco', from: 1947, to: null, speed: 0.14, cap: 0, cost: 14500, art: null,
    info: { maker: 'Škoda (Plzeň)', country: 'Československo', made: '1947–1950', units: 172, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Univerzální parní lokomotiva s elegantním vzhledem, podle kterého dostala přezdívku Šlechtična. Posledních 25 kusů se dodalo do Severní Koreje.' } },
  { id: 'loco_3', legacyId: 3, drive: 'steam', power: 8, run: 2, name: 'ČSD 556.0 „štokr“', kind: 'loco', from: 1951, to: null, speed: 0.15, cap: 0, cost: 19000, art: null,
    info: { maker: 'Škoda (Plzeň)', country: 'Československo', made: '1951–1958', units: 510, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Parní lokomotiva pro těžkou nákladní dopravu, přezdívaná štokr. Vyrábělo se jich 510.' } },
  { id: 'loco_4', legacyId: 4, drive: 'diesel', power: 6, run: 1.7, name: 'ČSD 720 (T 435.0)', kind: 'loco', from: 1958, to: null, speed: 0.18, cap: 0, cost: 24000, art: null,
    info: { maker: 'ČKD (Praha)', country: 'Československo', made: '1958–1962', units: 233, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Čtyřnápravová dieselová lokomotiva s elektrickým přenosem výkonu, vyráběná ve čtyřech sériích. Navázala na ni větší řada T 458.1 (721).' } },
  { id: 'loco_5', legacyId: 5, drive: 'diesel', power: 10, run: 2.4, name: 'ČSD 751 (T 478.1) Bardotka', kind: 'loco', from: 1964, to: null, speed: 0.21, cap: 0, cost: 38000, art: null,
    info: { maker: 'ČKD (Praha)', country: 'Československo', made: '1964–1971', units: 230, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Skříňová čtyřnápravová dieselelektrická lokomotiva, přezdívaná Zamračená nebo Bardotka. Patří k nejzdařilejším lokomotivám ČKD.' } },
  { id: 'loco_6', legacyId: 6, drive: 'electric', power: 12, run: 2.2, name: 'ČSD 150', kind: 'loco', from: 1978, to: null, speed: 0.26, cap: 0, cost: 55000, art: null,
    info: { maker: 'Škoda (Plzeň)', country: 'Československo', made: '1978', units: 27, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Elektrická lokomotiva (tovární typ 65E), vzniklá vypuštěním střídavé části z lokomotivy řady 350. Vyrobilo se jen 27 kusů; po rozdělení ČSD připadly Českým drahám.' } },
  { id: 'loco_9', legacyId: 9, drive: 'electric', power: 14, run: 2.4, name: 'ČSD 363 („eso“)', kind: 'loco', from: 1984, to: null, speed: 0.27, cap: 0, cost: 70000, art: null,
    info: { maker: 'Škoda (Plzeň)', country: 'Československo', made: '1980, 1984–1990', units: 181, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Dvousystémová elektrická lokomotiva, která jezdí pod stejnosměrným i střídavým napětím. Přezdívá se jí „eso“. Nejvyšší rychlost je 120 km/h.' } },
  { id: 'loco_10', legacyId: 10, drive: 'electric', power: 16, run: 2.6, name: 'Řada 380 (Škoda 109E)', kind: 'loco', from: 2009, to: null, speed: 0.33, cap: 0, cost: 120000, art: null,
    info: { maker: 'Škoda Transportation', country: 'Česko', made: '2008–2011', units: 20, verified: true, source: 'cs.wikipedia.org (22. 12. 2026)', text: 'Třísystémová elektrická lokomotiva Českých drah (tovární typ 109E1) s nejvyšší rychlostí 200 km/h; při zkouškách dosáhla 220 km/h. Vyrobeno 20 kusů.' } },
];

// Budovy (zatím jen data, města se jimi neřídí). from = od kdy existuje, buildFrom = od kdy se staví, legacyType = číslo typu domu v dnešní hře (HOUSE_NAMES), pop = obyvatel.
export const BUILDINGS = [
  { id: 'chalupa', name: 'Chalupa', from: 1918, buildFrom: 1918, legacyType: 1, pop: 4, art: null },
  { id: 'domek', name: 'Domek', from: 1918, buildFrom: 1918, legacyType: 2, pop: 10, art: null },
  { id: 'patrovy', name: 'Patrový dům', from: 1918, buildFrom: 1918, legacyType: 3, pop: 24, art: null },
  { id: 'cinzak', name: 'Činžovní dům', from: 1918, buildFrom: 1918, legacyType: 4, pop: 60, art: null },
  { id: 'kostel', name: 'Kostel', from: 1918, buildFrom: 1918, legacyType: 5, pop: 0, art: null },
  { id: 'vila', name: 'Vila', from: 1925, buildFrom: 1925, legacyType: null, pop: 8, art: null },
  { id: 'panelak_p1', name: 'Panelák P1', from: 1958, buildFrom: 1960, legacyType: null, pop: 90, art: null },
  { id: 'vezak', name: 'Sídlištní věžák', from: 1970, buildFrom: 1972, legacyType: null, pop: 140, art: null },
  { id: 'bytovy_nova', name: 'Bytový dům „Nová“', from: 1995, buildFrom: 1996, legacyType: null, pop: 70, art: null },
  { id: 'rezidence', name: 'Rezidence', from: 2005, buildFrom: 2006, legacyType: null, pop: 110, art: null },
];

VEHICLES.forEach(v => { v.speed = Math.round(v.speed * PACE * 1e5) / 1e5; });

// ---- dotazy: „co je dostupné v roce X“ ----
export const yearOf = (day, startYear) => startYear + Math.floor(day / 360);
export const eraOf = year => { let e = ERAS[0]; for (const q of ERAS) if (year >= q.from) e = q; return e; };
export const availableIn = (item, year) => (year >= item.from && (item.to == null || year <= item.to)) || (item.also || []).some(([a, b]) => year >= a && year <= b);   // also = další okna nabídky (např. zástupný autobus)
export const vehiclesIn = (year, kind) => VEHICLES.filter(v => (!kind || v.kind === kind) && availableIn(v, year));
export const newestIn = (year, kind, ev = false) => vehiclesIn(year, kind).filter(v => !!v.electric === ev).sort((a, b) => b.from - a.from)[0] || null;   // nejnovější model druhu v daném roce; elektrické (ev) jsou volba navíc, naftový model nikdy nenahradí
export const vehicleById = id => VEHICLES.find(v => v.id === id) || null;
export const introducedIn = year => VEHICLES.filter(v => v.from === year);   // co v daném roce přišlo do prodeje (1. ledna novinky)
export const buildingsIn = year => BUILDINGS.filter(b => year >= b.from);
export const canBuild = (id, year) => { const b = BUILDINGS.find(q => q.id === id); return !!b && year >= b.buildFrom; };
export const artFor = id => (VEHICLES.find(v => v.id === id) || BUILDINGS.find(b => b.id === id) || {}).art || null;   // obrázek, nebo null = kreslí se dnešní tvar z kódu
