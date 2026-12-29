// Skutečná místa v Česku: podklady pro budoucí skutečnou mapu a příběhovou hru. Jen data a čisté funkce, hra je zatím nepoužívá (nic neimportuje a nečte stav hry).
// ZDROJ „G“: poloha, dnešní počet obyvatel a kraj z databáze GeoNames (https://www.geonames.org), licence CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
//   Výtah cities500 z 10. 3. 2023 (balíček npm cities-500-structured 1.0.1); číslo za G je geonameid. Vybraná místa, jména česky, kraj převeden na písmeno. Rok počtu obyvatel databáze neuvádí.
// ZDROJ „R“ (hvězdička za jménem stavby): stavba je už popsaná a ověřená jinde v této hře (sights.js, nuclear.js, newsdata.js); platí to jen pro samotnou stavbu, ne pro její podrobnosti.
// HRANICE (BORDER): Natural Earth 1:10m, volné dílo, zjednodušeno na přesnost asi 2,5 km.
// VŠE OSTATNÍ JE NEOVĚŘENÉ, z obecné znalosti: druh obce, řeka, stavby, výroba, rok železnice, starší počty lidí, poznámky a polohy míst bez „G“. V záznamu to říká pole q.
// Velikost a vzor půdorysu jsou návrh pro hru, ne údaj.

export const KRAJE = { A: 'Praha', S: 'Středočeský', C: 'Jihočeský', P: 'Plzeňský', K: 'Karlovarský', U: 'Ústecký', L: 'Liberecký', H: 'Královéhradecký', E: 'Pardubický', J: 'Vysočina', B: 'Jihomoravský', Z: 'Zlínský', M: 'Olomoucký', T: 'Moravskoslezský' };
export const STATUS = { V: 'vesnice', T: 'městys', M: 'město' };
// Druhy staveb (krátký klíč → české jméno druhu)
export const KINDS = {
  hrad: 'hrad', zricenina: 'zřícenina', zamek: 'zámek', hradby: 'hradby a pevnost', vez: 'věž nebo brána', radnice: 'radnice', namesti: 'náměstí', kasna: 'kašna', sloup: 'sloup', pomnik: 'pomník', kostel: 'kostel', kaplicka: 'kaple nebo kaplička', klaster: 'klášter', synagoga: 'synagoga',
  most: 'most', viadukt: 'viadukt', tunel: 'tunel', nadrazi: 'nádraží', trat: 'zvláštní trať', dul: 'důl', tezba: 'těžba', hut: 'huť', tovarna: 'továrna', pivovar: 'pivovar', mlyn: 'mlýn nebo hamr', elektrarna: 'elektrárna', prehrada: 'přehrada nebo rybník',
  kolonada: 'kolonáda', lazne: 'lázně', divadlo: 'divadlo', muzeum: 'muzeum', vila: 'vila', domky: 'domky', statek: 'statek', skanzen: 'skanzen', sklep: 'vinné sklepy', zahrada: 'zahrada', rozhledna: 'rozhledna', mustky: 'skokanské můstky', hora: 'hora', skaly: 'skály a jeskyně',
};

// [jméno, šířka, délka, obyvatel dnes (0 = nevíme), V/T/M, velikost ve hře 0–3, vzor půdorysu 1–5 (squares.js), kraj, řeka, 'druh:Stavba, …', 'podniky z config.js', rok železnice (0 = nevíme nebo žádná), zdroj, poznámka, { rok: lidé }]
const ROWS = [
  // ---- A ----
  ['Praha', 50.08804, 14.42076, 1165581, 'M', 3, 3, 'A', 'Vltava', 'hrad:Pražský hrad*, kostel:Týnský chrám*, most:Karlův most*, vez:Petřínská rozhledna*', 'factory brewery power', 1845, 'G3067696', 'Hlavní město a střed všech tratí. Stavby už má hotové src/praha.js.', { 1930: 849000 }],
  // ---- S ----
  ['Kladno', 50.14734, 14.10285, 66903, 'M', 2, 3, 'S', '', 'hut:Poldi, zamek:Kladenský zámek, dul:Důl Mayrau (Vinařice)', 'coal smelter power', 1855, 'G3073699', 'Uhlí a ocel. Komíny hutě Poldi, jejíž značkou byla hlava ženy.'],
  ['Mladá Boleslav', 50.41135, 14.90318, 43684, 'M', 2, 3, 'S', 'Jizera', 'tovarna:Automobilka Škoda, hrad:Mladoboleslavský hrad, radnice:Stará radnice', 'factory', 1865, 'G3070544', 'Město aut. Laurin a Klement tu začínali s koly a motocykly.'],
  ['Kutná Hora', 49.94839, 15.26816, 21280, 'M', 2, 5, 'S', 'Vrchlice', 'kostel:Chrám sv. Barbory, zamek:Vlašský dvůr, kostel:Kostel sv. Jakuba, kostel:Kostnice v Sedlci', '', 1869, 'G3072463', 'Stříbrné město nad údolím. Chrám se třemi stanovými střechami.'],
  ['Kolín', 50.02806, 15.1998, 29690, 'M', 2, 3, 'S', 'Labe', 'kostel:Chrám sv. Bartoloměje, elektrarna:Elektrárna s komínem v Zálabí, synagoga:Synagoga', 'factory power', 1845, 'G3073371', 'Železniční uzel na Labi, chemie a později automobilka.'],
  ['Příbram', 49.68988, 14.01043, 35251, 'M', 2, 3, 'S', 'Litavka', 'klaster:Svatá Hora, dul:Důl Ševčinský na Březových Horách, dul:Důl Vojtěch', 'iron', 1875, 'G3067542', 'Hornické město. Stříbro, olovo a později uran (ve hře je nejblíž železný důl).'],
  ['Beroun', 49.96382, 14.072, 17550, 'M', 2, 3, 'S', 'Berounka', 'vez:Plzeňská brána, vez:Pražská brána, namesti:Husovo náměstí', 'quarry brick', 1862, 'G3079467', 'Dvě zachované městské brány, kolem vápencové lomy a cementárna.'],
  ['Mělník', 50.3505, 14.47411, 19231, 'M', 2, 5, 'S', 'Labe', 'zamek:Mělnický zámek, kostel:Kostel sv. Petra a Pavla, elektrarna:Elektrárna Horní Počaply', 'vineyard power', 1874, 'G3070862', 'Zámek a kostel na hraně vinice nad soutokem Labe s Vltavou.'],
  ['Benešov', 49.78162, 14.68697, 16257, 'M', 2, 3, 'S', '', 'zamek:Konopiště, vez:Zvonice, klaster:Torzo minoritského kláštera', 'brewery', 1871, 'G3079508', 'Vysoké gotické okno zbylé z kláštera a nedaleký zámek Konopiště.'],
  ['Nymburk', 50.18605, 15.04167, 14373, 'M', 2, 3, 'S', 'Labe', 'hradby:Městské hradby z cihel, kostel:Kostel sv. Jiljí, vez:Vodárenská věž, pivovar:Pivovar', 'brewery factory', 1870, 'G3069236', 'Červené cihlové hradby u vody, velké seřaďovací nádraží a pivovar.'],
  ['Poděbrady', 50.14242, 15.11881, 13128, 'M', 2, 3, 'S', 'Labe', 'zamek:Poděbradský zámek, kolonada:Lázeňská kolonáda, nadrazi:Nádraží s kolonádou, elektrarna:Vodní elektrárna', 'factory', 1870, 'G3068107', 'Lázně na Labi, kvetoucí hodiny a sklárna.'],
  ['Rakovník', 50.1037, 13.7334, 16473, 'M', 2, 4, 'S', '', 'vez:Vysoká brána, vez:Pražská brána, kostel:Kostel sv. Bartoloměje', 'hopyard brewery brick', 1871, 'G3067051', 'Dvě pozdně gotické brány na koncích protáhlého náměstí, keramička a chmel.'],
  ['Karlštejn', 49.93735, 14.18605, 705, 'T', 1, 2, 'S', 'Berounka', 'hrad:Karlštejn*', 'quarry vineyard', 1862, 'G3073798', 'Městys v rokli pod nejznámějším hradem, zastávka na trati do Plzně.'],
  ['Křivoklát', 50.03785, 13.87036, 676, 'T', 1, 2, 'S', 'Rakovnický potok', 'hrad:Křivoklát*', 'lumber', 1876, 'G3072699', 'Hrad s kulatou věží v hlubokých lesích u Berounky.'],
  ['Český Šternberk', 49.81, 14.929, 0, 'T', 0, 2, 'S', 'Sázava', 'hrad:Český Šternberk', 'lumber', 1901, '', 'Hrad na dlouhé skále přímo nad řekou a tratí.'],
  ['Lány', 50.12471, 13.95041, 2252, 'V', 0, 1, 'S', '', 'zamek:Lánský zámek, pomnik:Hrob T. G. Masaryka', 'lumber', 0, 'G3072325', 'Letní sídlo prezidentů s velkou oborou.'],
  ['Třebíz', 50.259, 14.035, 0, 'V', 0, 1, 'S', '', 'statek:Cífkův statek, kaplicka:Kaplička na návsi', 'farm', 0, '', 'Památková vesnice na Slánsku s kamennými statky kolem návsi.'],
  ['Přerov nad Labem', 50.16027, 14.82502, 1067, 'V', 0, 1, 'S', 'Labe', 'skanzen:Polabské národopisné muzeum, zamek:Přerovský zámek', 'farm', 0, 'G3067577', 'Jeden z nejstarších skanzenů v zemi, roubené chalupy Polabí.'],
  ['Lužná', 50.12377, 13.77004, 1806, 'V', 0, 2, 'S', '', 'nadrazi:Nádraží a železniční muzeum', 'lumber', 1871, 'G3071319', 'Uzlová stanice v lesích, dnes velké muzeum parních lokomotiv.'],
  // ---- C ----
  ['České Budějovice', 48.97447, 14.47434, 93426, 'M', 3, 3, 'C', 'Vltava', 'vez:Černá věž, kasna:Samsonova kašna, radnice:Modrá barokní radnice, pivovar:Pivovar Budvar', 'brewery factory', 1868, 'G3077916', 'Velké čtvercové náměstí s podloubím. Konec koněspřežky z Lince, hotové 1832.'],
  ['Tábor', 49.41441, 14.6578, 36264, 'M', 2, 5, 'C', 'Lužnice', 'vez:Kotnov, kostel:Děkanský kostel na Žižkově náměstí, prehrada:Rybník Jordán', 'factory', 1871, 'G3064379', 'Husitské město s křivými ulicemi. První elektrická dráha v zemi vedla odtud do Bechyně (1903).'],
  ['Písek', 49.3088, 14.1475, 29774, 'M', 2, 3, 'C', 'Otava', 'most:Kamenný most, elektrarna:Vodní elektrárna, hrad:Písecký hrad', 'lumber sawmill factory', 1875, 'G3068293', 'Nejstarší dochovaný most v Čechách se sochami.'],
  ['Strakonice', 49.26141, 13.90237, 23545, 'M', 2, 5, 'C', 'Otava', 'hrad:Strakonický hrad s věží Rumpál, pivovar:Pivovar', 'brewery factory', 1868, 'G3065067', 'Hrad na soutoku, výroba motocyklů ČZ a červených fezů.'],
  ['Český Krumlov', 48.81091, 14.31521, 14146, 'M', 2, 5, 'C', 'Vltava', 'zamek:Zámek Krumlov s věží*, most:Plášťový most, kostel:Kostel sv. Víta', 'quarry lumber', 1891, 'G3077889', 'Město v zákrutu řeky pod dlouhým zámkem s pestrou věží. V okolí papírna a těžba tuhy.'],
  ['Jindřichův Hradec', 49.14404, 15.00301, 22812, 'M', 2, 4, 'C', 'Nežárka', 'zamek:Zámek s rondelem, prehrada:Rybník Vajgar, nadrazi:Stanice úzkokolejky', 'lumber sawmill', 1887, 'G3074149', 'Zámek u rybníka a dvě úzkokolejné tratě do lesů.'],
  ['Třeboň', 49.00364, 14.77065, 8862, 'M', 2, 4, 'C', '', 'zamek:Třeboňský zámek, prehrada:Rybník Svět, pivovar:Pivovar Regent, namesti:Masarykovo náměstí', 'brewery', 1871, 'G3064079', 'Město rybníkářů, kapři, rašelinové lázně a pivovar.'],
  ['Prachatice', 49.01292, 13.99752, 11803, 'M', 2, 3, 'C', '', 'vez:Písecká brána, radnice:Stará radnice se sgrafity, kostel:Kostel sv. Jakuba', 'lumber sawmill', 1893, 'G3067713', 'Okrouhlé renesanční město na Zlaté stezce, po které se vozila sůl.'],
  ['Hluboká nad Vltavou', 49.05225, 14.43427, 4682, 'M', 1, 4, 'C', 'Vltava', 'zamek:Hluboká*', '', 1868, 'G3075731', 'Bílý zámek s cimbuřím nad řekou, předloha je už ve hře.'],
  ['Suchdol nad Lužnicí', 48.894, 14.877, 0, 'M', 1, 3, 'C', 'Lužnice', 'kostel:Kostel sv. Mikuláše, radnice:Radnice', 'sandpit lumber', 0, '', 'Městečko u Lužnice s pískovnami v okolí. Vlastní plán má v suchdol.js.'],
  ['Veselí nad Lužnicí', 49.1843, 14.6973, 6211, 'M', 1, 2, 'C', 'Lužnice', 'nadrazi:Železniční uzel, kostel:Kostel', 'sandpit', 1871, '', 'Křižovatka tratí z Prahy na Budějovice a Velenice, v okolí pískovny. Počet lidí je ze sčítání 2021, poloha odhad.'],
  ['České Velenice', 48.76851, 14.96368, 3479, 'M', 1, 2, 'C', 'Lužnice', 'nadrazi:Pohraniční nádraží, tovarna:Železniční dílny', 'factory', 1869, 'G3077903', 'Vyrostly kolem nádraží a dílen dráhy císaře Františka Josefa, hned za hranicí je Gmünd.'],
  ['Holašovice', 48.9597, 14.2436, 0, 'V', 0, 1, 'C', '', 'statek:Statky ve stylu selského baroka, kaplicka:Kaplička sv. Jana Nepomuckého', 'farm', 0, '', 'Nejznámější česká vesnice se zvlněnými bílými štíty kolem návsi, památka UNESCO.'],
  ['Temelín', 49.19283, 14.34874, 766, 'V', 0, 1, 'C', '', 'elektrarna:Jaderná elektrárna se čtyřmi chladicími věžemi*', 'nuclear farm', 0, 'G3064305', 'Čtyři chladicí věže viditelné z půlky jižních Čech.'],
  ['Orlík nad Vltavou', 49.512, 14.168, 0, 'V', 0, 2, 'C', 'Vltava', 'zamek:Orlík, prehrada:Orlická přehrada', 'power lumber', 0, '', 'Zámek stával vysoko na skále, od zatopení údolí je skoro u hladiny.'],
  // ---- P ----
  ['Plzeň', 49.74747, 13.37759, 168733, 'M', 3, 3, 'P', 'Radbuza', 'kostel:Katedrála sv. Bartoloměje, pivovar:Brána Prazdroje, synagoga:Velká synagoga, tovarna:Škodovy závody', 'brewery factory smelter', 1861, 'G3068160', 'Ležák, Škodovka a nejvyšší kostelní věž v zemi.'],
  ['Klatovy', 49.39552, 13.29505, 23102, 'M', 2, 3, 'P', '', 'vez:Černá věž, kostel:Jezuitský kostel, radnice:Radnice', 'factory', 1876, 'G3073660', 'Černá věž těsně vedle kostela se dvěma věžemi, město karafiátů.'],
  ['Domažlice', 49.44049, 12.92976, 10944, 'M', 2, 4, 'P', '', 'vez:Šikmá kulatá věž, hrad:Chodský hrad, vez:Dolní brána', 'farm sawmill', 1861, 'G3076587', 'Dlouhé náměstí s podloubím, kulatá věž se sklání. Chodsko.'],
  ['Sušice', 49.23106, 13.52018, 11483, 'M', 2, 3, 'P', 'Otava', 'radnice:Radnice, rozhledna:Svatobor, tovarna:Sirkárna Solo', 'lumber sawmill factory', 1888, 'G3064662', 'Brána Šumavy, po dlouhá léta se tu dělaly zápalky.'],
  ['Stříbro', 49.75565, 12.997, 7689, 'M', 2, 3, 'P', 'Mže', 'most:Most s věží, radnice:Renesanční radnice', 'iron', 1872, 'G3064919', 'Bývalé hornické město, kamenný most s branou uprostřed.'],
  ['Železná Ruda', 49.13743, 13.2352, 2096, 'M', 1, 2, 'P', '', 'kostel:Kostel s cibulovou bání, nadrazi:Nádraží na státní hranici, rozhledna:Pancíř', 'lumber sawmill', 1877, 'G3061567', 'Šumavské středisko. Hranice kdysi vedla přímo nádražní budovou.'],
  ['Plasy', 49.93449, 13.39035, 2527, 'M', 1, 2, 'P', 'Střela', 'klaster:Cisterciácký klášter', 'farm', 1873, 'G3068222', 'Obrovský barokní klášter na dubových pilotách.'],
  ['Rabí', 49.279, 13.618, 0, 'M', 0, 2, 'P', 'Otava', 'zricenina:Rabí', 'quarry', 0, '', 'Největší zřícenina hradu v Čechách nad městečkem u Otavy.'],
  ['Dobřív', 49.71566, 13.68681, 1110, 'V', 0, 2, 'P', 'Klabava', 'mlyn:Vodní hamr', 'iron lumber', 0, 'G3077023', 'Funkční vodní hamr na zpracování železa.'],
  ['Konstantinovy Lázně', 49.88115, 12.97787, 927, 'V', 0, 2, 'P', '', 'kolonada:Lázeňský dům a park', '', 1901, 'G3073276', 'Malé lázně v lesích západně od Plzně.'],
  // ---- K ----
  ['Karlovy Vary', 50.23271, 12.87117, 45500, 'M', 2, 5, 'K', 'Teplá', 'kolonada:Mlýnská kolonáda, kostel:Kostel sv. Máří Magdalény, rozhledna:Diana, tovarna:Sklárna Moser', 'factory', 1870, 'G3073803', 'Lázně v úzkém údolí, horké vřídlo, porcelán, sklo a bylinný likér.'],
  ['Cheb', 50.07963, 12.37392, 33242, 'M', 2, 4, 'K', 'Ohře', 'namesti:Špalíček, hrad:Chebský hrad s Černou věží, kostel:Kostel sv. Mikuláše', 'factory', 1865, 'G3077835', 'Špalíček, dva bloky vysokých hrázděných domů. Velké pohraniční nádraží.'],
  ['Sokolov', 50.1813, 12.6401, 24901, 'M', 2, 3, 'K', 'Ohře', 'zamek:Sokolovský zámek, dul:Hnědouhelné lomy', 'coal power factory', 1870, 'G3065617', 'Hnědouhelná pánev, uhlí mizí z krajiny a vznikají jezera.'],
  ['Mariánské Lázně', 49.96459, 12.70118, 14277, 'M', 2, 2, 'K', '', 'kolonada:Litinová kolonáda, kasna:Zpívající fontána, kostel:Kostel Nanebevzetí Panny Marie', '', 1872, 'G3071024', 'Žluté lázeňské domy kolem parku a dlouhá litinová kolonáda.'],
  ['Františkovy Lázně', 50.12033, 12.35174, 5355, 'M', 1, 3, 'K', '', 'kolonada:Pavilon Františkova pramene', 'brick', 1865, 'G3076136', 'Přísně pravidelné žlutobílé lázeňské město v parcích.'],
  ['Loket', 50.186, 12.75405, 3217, 'M', 1, 5, 'K', 'Ohře', 'hrad:Loket, most:Silniční obloukový most', 'factory', 0, 'G3071627', 'Hrad a městečko na skále v ostré smyčce řeky. Porcelán.'],
  ['Jáchymov', 50.35846, 12.93465, 3143, 'M', 1, 4, 'K', '', 'dul:Důl Svornost, lazne:Radium Palace, radnice:Radnice', 'iron', 1896, 'G3074587', 'Stříbrné tolary, uran a první radonové lázně.'],
  ['Boží Dar', 50.411, 12.924, 0, 'M', 0, 2, 'K', '', 'kostel:Kostel sv. Anny, rozhledna:Klínovec', 'lumber', 0, '', 'Nejvýš položené město v Česku, lyže a Ježíškova pošta.'],
  ['Valeč', 50.175, 13.256, 0, 'V', 0, 1, 'K', '', 'zamek:Valečský zámek, sloup:Sloup Nejsvětější Trojice', 'farm', 0, '', 'Zapomenutá barokní vesnice v Doupovských horách se sochami v zahradě.'],
  // ---- U ----
  ['Ústí nad Labem', 50.6607, 14.03227, 90378, 'M', 3, 3, 'U', 'Labe', 'hrad:Střekov, most:Mariánský most, kostel:Kostel se šikmou věží', 'coal factory power', 1850, 'G3063548', 'Chemie, uhlí a přístav. Zřícenina Střekov na skále u zdymadla.'],
  ['Děčín', 50.78215, 14.21478, 52058, 'M', 2, 5, 'U', 'Labe', 'zamek:Děčínský zámek, most:Tyršův most, rozhledna:Pastýřská stěna', 'factory', 1851, 'G3077244', 'Brána Labe do Německa, zámek na skále, přístav a hraniční nádraží.'],
  ['Teplice', 50.6404, 13.82451, 51223, 'M', 2, 3, 'U', '', 'lazne:Lázeňské domy, zamek:Teplický zámek, tovarna:Sklárny', 'coal factory', 1858, 'G3064288', 'Lázně uprostřed uhelné pánve, ploché sklo.'],
  ['Most', 50.50301, 13.63617, 67905, 'M', 2, 3, 'U', 'Bílina', 'kostel:Přesunutý kostel, hrad:Hněvín, dul:Povrchové hnědouhelné doly', 'coal power', 1870, 'G3070291', 'Staré město ustoupilo uhlí, gotický kostel se v roce 1975 přesunul po kolejích.'],
  ['Chomutov', 50.46048, 13.41779, 50251, 'M', 2, 4, 'U', 'Chomutovka', 'radnice:Radnice v bývalé komendě, vez:Městská věž, hut:Válcovny trub Mannesmann', 'smelter coal power', 1870, 'G3077685', 'Válcovny trub a velké podkrušnohorské elektrárny v okolí.'],
  ['Litoměřice', 50.53348, 14.1318, 24489, 'M', 2, 3, 'U', 'Labe', 'vez:Dům Kalich, kostel:Katedrála sv. Štěpána, radnice:Stará radnice', 'vineyard brewery farm', 1874, 'G3071677', 'Biskupské město, dům se střešní vyhlídkou ve tvaru kalicha, Zahrada Čech.'],
  ['Louny', 50.35699, 13.79667, 19147, 'M', 2, 3, 'U', 'Ohře', 'kostel:Chrám sv. Mikuláše, vez:Žatecká brána', 'hopyard brewery factory', 1872, 'G3071507', 'Chrám se třemi stanovými střechami, příbuzný Svaté Barboře. Železniční dílny.'],
  ['Žatec', 50.32717, 13.54577, 19607, 'M', 2, 4, 'U', 'Ohře', 'vez:Chmelový maják, tovarna:Sušárny chmele s komíny, kostel:Kostel Nanebevzetí Panny Marie', 'hopyard brewery', 1871, 'G3061822', 'Hlavní město chmele, desítky komínů sušáren a skladů.'],
  ['Varnsdorf', 50.91154, 14.61824, 15895, 'M', 2, 2, 'U', 'Mandava', 'kostel:Starokatolický kostel, rozhledna:Hrádek, pivovar:Pivovar Kocour', 'factory brewery', 1869, 'G3063375', 'Textilní město ve Šluknovském výběžku na hranici.'],
  ['Terezín', 50.511, 14.15055, 2992, 'M', 1, 3, 'U', 'Ohře', 'hradby:Cihlová pevnost ve tvaru hvězdy, hradby:Malá pevnost', 'brick', 0, 'G3064268', 'Pevnost z konce 18. století, za války ghetto a věznice. Místo piety, ne atrakce.'],
  ['Hřensko', 50.874, 14.243, 0, 'V', 0, 2, 'U', 'Labe', 'skaly:Pravčická brána, skaly:Soutěsky Kamenice', 'lumber quarry', 0, '', 'Hrázděné domy pod pískovcovými skalami, nejníž položené místo v Čechách.'],
  ['Zubrnice', 50.647, 14.22, 0, 'V', 0, 2, 'U', '', 'skanzen:Skanzen Zubrnice, nadrazi:Muzejní železnice', 'lumber farm', 1890, '', 'Vesnice jako skanzen, s muzejní železnicí.'],
  ['Ctiněves', 50.375, 14.306, 0, 'V', 0, 1, 'U', '', 'hora:Říp s rotundou sv. Jiří', 'farm', 0, '', 'Vesnice pod Řípem, osamělou horou z pověsti o praotci Čechovi.'],
  // ---- L ----
  ['Liberec', 50.76711, 15.05619, 102951, 'M', 3, 3, 'L', 'Lužická Nisa', 'radnice:Radnice, vez:Ještěd, divadlo:Divadlo F. X. Šaldy', 'factory', 1859, 'G3071961', 'Hyperboloid vysílače a hotelu na Ještědu, sukna a textil.'],
  ['Jablonec nad Nisou', 50.72431, 15.17108, 44878, 'M', 2, 3, 'L', 'Lužická Nisa', 'kostel:Kostel Nejsvětějšího Srdce Ježíšova, radnice:Funkcionalistická radnice, prehrada:Jablonecká přehrada', 'factory', 1888, 'G3074603', 'Skleněná bižuterie a mincovna.'],
  ['Česká Lípa', 50.68551, 14.53764, 38841, 'M', 2, 3, 'L', 'Ploučnice', 'hrad:Vodní hrad Lipý, zamek:Letohrádek Červený dům, radnice:Radnice', 'factory brewery', 1867, 'G3077929', 'Železniční uzel, výroba vagonů, v okolí se těžil uran.'],
  ['Turnov', 50.58356, 15.15186, 14507, 'M', 2, 3, 'L', 'Jizera', 'zamek:Hrubý Rohozec, kostel:Kostel sv. Mikuláše, skaly:Hruboskalsko', 'factory quarry', 1859, 'G3063853', 'Drahokamy a sklo, srdce Českého ráje.'],
  ['Frýdlant', 50.92139, 15.07974, 7471, 'M', 1, 3, 'L', 'Smědá', 'hrad:Frýdlant, radnice:Radnice', 'factory', 1875, 'G3076124', 'Hrad a zámek na čedičovém kopci, Valdštejnovo panství.'],
  ['Harrachov', 50.77209, 15.43141, 1700, 'M', 1, 2, 'L', 'Mumlava', 'tovarna:Sklárna, mustky:Skokanské můstky', 'lumber', 1902, 'G3075953', 'Hory, sklo a můstky. Ze sousedního Kořenova jezdila zubačka.'],
  ['Kořenov', 50.75926, 15.36532, 1014, 'V', 0, 2, 'L', 'Jizera', 'trat:Zubačka Tanvald–Kořenov, rozhledna:Štěpánka', 'lumber sawmill', 1902, 'G3073241', 'Ozubnicová trať Tanvald–Kořenov, unikát v Česku.'],
  ['Sychrov', 50.627, 15.089, 0, 'V', 0, 1, 'L', 'Mohelka', 'zamek:Sychrov, viadukt:Sychrovský viadukt', 'farm', 1859, '', 'Červený novogotický zámek a vysoký kamenný viadukt.'],
  ['Kryštofovo Údolí', 50.774, 14.934, 0, 'V', 0, 2, 'L', 'Rokytka', 'viadukt:Novinský viadukt, kaplicka:Orloj v bývalé trafostanici, kostel:Dřevěný kostel sv. Kryštofa', 'lumber', 1900, '', 'Roubené a hrázděné domy v údolí pod viaduktem.'],
  ['Bezděz', 50.539, 14.72, 0, 'V', 0, 2, 'L', '', 'zricenina:Bezděz*', 'lumber', 0, '', 'Vesnice pod dvěma kuželovitými kopci s hradem.'],
  ['Troskovice', 50.517, 15.231, 0, 'V', 0, 2, 'L', '', 'zricenina:Trosky*', 'farm', 0, '', 'Panna a Baba, dvě věže na sopečných skalách.'],
  // ---- H ----
  ['Hradec Králové', 50.20923, 15.83277, 90596, 'M', 3, 3, 'H', 'Labe', 'vez:Bílá věž, kostel:Katedrála sv. Ducha, muzeum:Muzeum východních Čech, elektrarna:Vodní elektrárna Hučák', 'factory brewery', 1857, 'G3074967', 'Moderní město první republiky od Josefa Gočára, klavíry Petrof.'],
  ['Náchod', 50.4167, 16.16289, 21263, 'M', 2, 5, 'H', 'Metuje', 'zamek:Náchodský zámek, namesti:Masarykovo náměstí, pivovar:Pivovar', 'factory brewery', 1875, 'G3070122', 'Zámek na kopci nad městem, textil, cesta do Kladska.'],
  ['Trutnov', 50.56101, 15.9127, 31398, 'M', 2, 3, 'H', 'Úpa', 'namesti:Krakonošovo náměstí, radnice:Radnice, elektrarna:Elektrárna Poříčí', 'power coal factory brewery', 1868, 'G3063907', 'Brána Krkonoš, kašna s Krakonošem a uhlí ze Žacléře.'],
  ['Jičín', 50.43723, 15.35162, 16328, 'M', 2, 3, 'H', 'Cidlina', 'vez:Valdická brána, zamek:Valdštejnský zámek, namesti:Valdštejnovo náměstí', 'farm factory', 1871, 'G3074204', 'Pohádkové město, vysoká brána u náměstí s podloubím.'],
  ['Dvůr Králové nad Labem', 50.43172, 15.81402, 16150, 'M', 2, 3, 'H', 'Labe', 'vez:Šindelářská věž, prehrada:Přehrada Les Království, radnice:Stará radnice', 'factory', 1858, 'G3061284', 'Textil, vánoční ozdoby, zoo a kamenná přehrada s věžičkami.'],
  ['Jaroměř', 50.3562, 15.92136, 12831, 'M', 2, 4, 'H', 'Labe', 'hradby:Pevnost Josefov, muzeum:Wenkeův obchodní dům, muzeum:Železniční výtopna', 'factory', 1857, 'G3074462', 'Železniční uzel a sousední barokní pevnost Josefov.'],
  ['Vrchlabí', 50.62697, 15.60937, 12898, 'M', 2, 4, 'H', 'Labe', 'zamek:Vrchlabský zámek, radnice:Radnice, namesti:Tři historické domy', 'factory lumber', 1871, 'G3062439', 'Renesanční zámek se čtyřmi věžemi, začátek cest na hřebeny Krkonoš.'],
  ['Broumov', 50.58566, 16.33181, 8254, 'M', 1, 4, 'H', 'Stěnava', 'klaster:Benediktinský klášter, kostel:Dřevěný hřbitovní kostel', 'factory quarry', 1875, 'G3078577', 'Klášter na ostrohu a skupina barokních kostelů v okolí.'],
  ['Kuks', 50.399, 15.888, 0, 'V', 0, 2, 'H', 'Labe', 'zamek:Hospital Kuks se sochami', '', 1858, '', 'Barokní hospital a sochy Ctností a Neřestí od Matyáše Brauna.'],
  ['Adršpach', 50.61866, 16.10857, 527, 'V', 0, 2, 'H', 'Metuje', 'skaly:Adršpašské skály, zamek:Adršpašský zámek', 'quarry lumber', 1877, 'G3079834', 'Skalní město s jezírkem ve staré pískovně.'],
  ['Stará Paka', 50.51032, 15.49444, 2026, 'V', 0, 2, 'H', 'Oleška', 'nadrazi:Uzlové nádraží', 'farm factory', 1858, 'G3065392', 'Vesnice na křížení tratí v Podkrkonoší.'],
  ['Libošovice', 50.488, 15.164, 0, 'V', 0, 2, 'H', '', 'hrad:Kost*, prehrada:Rybníky v údolí Plakánek', 'farm lumber', 0, '', 'K obci patří hrad Kost s bílou lichoběžníkovou věží.'],
  // ---- E ----
  ['Pardubice', 50.04075, 15.77659, 88520, 'M', 3, 3, 'E', 'Labe', 'vez:Zelená brána, zamek:Pardubický zámek, tovarna:Winternitzovy mlýny, nadrazi:Hlavní nádraží', 'mill factory brewery', 1845, 'G3068582', 'Perník, dostihy, chemie a velké Gočárovy mlýny.'],
  ['Chrudim', 49.95109, 15.79558, 23630, 'M', 2, 3, 'E', 'Chrudimka', 'kostel:Kostel Nanebevzetí Panny Marie, muzeum:Mydlářovský dům, sloup:Sloup Proměnění Páně', 'factory farm', 1871, 'G3077539', 'Renesanční dům s věžičkou, loutky, město na ostrohu.'],
  ['Česká Třebová', 49.90436, 16.44413, 16655, 'M', 2, 4, 'E', 'Třebovka', 'nadrazi:Velký železniční uzel, kaplicka:Rotunda sv. Kateřiny', 'factory', 1845, 'G3077920', 'Největší seřaďovací nádraží mezi Prahou a Olomoucí.'],
  ['Litomyšl', 49.86809, 16.31298, 10146, 'M', 2, 4, 'E', 'Loučná', 'zamek:Zámek se sgrafity a arkádami, namesti:Smetanovo náměstí, kostel:Piaristický kostel', 'brewery farm', 1882, 'G3071675', 'Dlouhé prohnuté náměstí, zámek UNESCO, rodiště Bedřicha Smetany.'],
  ['Svitavy', 49.75594, 16.46829, 17427, 'M', 2, 4, 'E', 'Svitava', 'namesti:Náměstí s podloubím, muzeum:Ottendorferův dům', 'factory', 1849, 'G3064454', 'Dlouhá podloubí a textilní továrny na moravské hranici.'],
  ['Polička', 49.71465, 16.26543, 9129, 'M', 2, 3, 'E', '', 'hradby:Gotické hradby s baštami, radnice:Barokní radnice, kostel:Kostel sv. Jakuba s rodnou světničkou B. Martinů', 'brewery factory', 1880, 'G3067882', 'Skoro úplný okruh hradeb. Skladatel Bohuslav Martinů se narodil ve věži kostela.'],
  ['Hlinsko', 49.76213, 15.90756, 10411, 'M', 2, 2, 'E', 'Chrudimka', 'skanzen:Betlém, kostel:Kostel Narození Panny Marie', 'factory brewery', 1871, 'G3075766', 'Roubená čtvrť Betlém uprostřed města, vysavače ETA.'],
  ['Ráby', 50.07278, 15.80252, 560, 'V', 0, 2, 'E', 'Labe', 'hrad:Kunětická hora', 'quarry', 0, 'G3067284', 'Hrad na osamělém kopci v rovině u Pardubic.'],
  ['Kladruby nad Labem', 50.05772, 15.48709, 623, 'V', 0, 1, 'E', 'Labe', 'statek:Národní hřebčín', 'farm', 0, 'G3073683', 'Bílí starokladrubští koně, krajina hřebčína je památka UNESCO.'],
  ['Svojanov', 49.629, 16.409, 0, 'T', 0, 2, 'E', '', 'hrad:Svojanov', 'lumber', 0, '', 'Hrad na staré Trstenické stezce, zbytek gotiky a empíru.'],
  // ---- J ----
  ['Jihlava', 49.3961, 15.59124, 50108, 'M', 2, 3, 'J', 'Jihlava', 'vez:Brána Matky Boží, kostel:Kostel sv. Jakuba, sloup:Morový sloup', 'brewery factory', 1871, 'G3074199', 'Horní město s obřím náměstím, stříbro a podzemní chodby. Ve znaku má ježka.'],
  ['Třebíč', 49.21492, 15.88166, 38785, 'M', 2, 5, 'J', 'Jihlava', 'kostel:Bazilika sv. Prokopa, synagoga:Židovské město a Zadní synagoga, vez:Městská věž', 'factory', 1886, 'G3064104', 'Bazilika a židovské město UNESCO, obuv v Borovině.'],
  ['Havlíčkův Brod', 49.6069, 15.57937, 24356, 'M', 2, 3, 'J', 'Sázava', 'radnice:Stará radnice s kostlivcem Hnátem, vez:Věž kostela Nanebevzetí', 'factory brewery farm', 1870, 'G3075919', 'Železniční uzel, kostlivec na štítě radnice, brambory.'],
  ['Žďár nad Sázavou', 49.56263, 15.93924, 20847, 'M', 2, 3, 'J', 'Sázava', 'kostel:Zelená hora, zamek:Žďárský zámek v klášteře, tovarna:Žďas', 'smelter factory', 1898, 'G3061695', 'Hvězdicový poutní kostel Zelená hora, strojírny.'],
  ['Pelhřimov', 49.43134, 15.22336, 16541, 'M', 2, 3, 'J', 'Bělá', 'vez:Jihlavská brána, vez:Rynárecká brána, zamek:Zámek', 'brewery farm', 1888, 'G3068445', 'Brány s hodinami a muzeum rekordů.'],
  ['Telč', 49.18418, 15.45275, 5883, 'M', 2, 4, 'J', '', 'namesti:Náměstí s barevnými štíty, zamek:Telčský zámek, vez:Věž sv. Ducha', 'farm', 1898, 'G3064316', 'Protáhlé náměstí s podloubím a pestrými štíty mezi rybníky, UNESCO.'],
  ['Náměšť nad Oslavou', 49.20726, 16.15849, 5192, 'M', 1, 3, 'J', 'Oslava', 'zamek:Zámek, most:Kamenný most se sochami', 'farm', 1886, 'G3070055', 'Barokní most se sochami pod zámkem.'],
  ['Dukovany', 49.08125, 16.19218, 781, 'V', 0, 1, 'J', 'Jihlava', 'elektrarna:Jaderná elektrárna s osmi chladicími věžemi*, zamek:Zámek', 'nuclear farm', 0, 'G3076305', 'Osm chladicích věží v rovině nad údolím Jihlavy.'],
  ['Lipnice nad Sázavou', 49.61302, 15.41356, 657, 'V', 0, 2, 'J', '', 'hrad:Lipnice, muzeum:Památník Jaroslava Haška', 'quarry', 0, 'G3071796', 'Hrad, zatopené žulové lomy a hospoda, kde Hašek psal Švejka.'],
  ['Želiv', 49.52984, 15.22181, 1152, 'V', 0, 2, 'J', 'Želivka', 'klaster:Premonstrátský klášter, pivovar:Klášterní pivovar', 'brewery farm', 0, 'G3061556', 'Klášter na soutoku u řeky, která plní vodou Prahu.'],
  // ---- B ----
  ['Brno', 49.19522, 16.60796, 379466, 'M', 3, 5, 'B', 'Svratka', 'kostel:Petrov, hrad:Špilberk, radnice:Stará radnice s drakem, vila:Vila Tugendhat', 'factory brick brewery', 1839, 'G3078610', 'Dvě štíhlé věže Petrova a pevnost Špilberk. První parní vlak v českých zemích přijel z Vídně.'],
  ['Znojmo', 48.8555, 16.0488, 35280, 'M', 2, 5, 'B', 'Dyje', 'vez:Radniční věž, kaplicka:Rotunda sv. Kateřiny, viadukt:Železniční viadukt přes Dyji, hrad:Znojemský hrad', 'vineyard brewery farm', 1870, 'G3061344', 'Město nad kaňonem Dyje, okurky, víno a devítiboká věž.'],
  ['Břeclav', 48.75897, 16.88203, 25789, 'M', 2, 2, 'B', 'Dyje', 'zamek:Břeclavský zámek, nadrazi:Hraniční uzlové nádraží, kostel:Moderní kostel sv. Václava', 'farm', 1839, 'G3078773', 'Železniční křižovatka u hranic s Rakouskem a Slovenskem.'],
  ['Hodonín', 48.84893, 17.13244, 26345, 'M', 2, 3, 'B', 'Morava', 'radnice:Secesní radnice, elektrarna:Elektrárna Hodonín*, tezba:Ropné kozlíky', 'power vineyard factory', 1841, 'G3075654', 'Rodiště T. G. Masaryka, lignit a ropné pumpy v polích.'],
  ['Mikulov', 48.80556, 16.6378, 7608, 'M', 2, 5, 'B', '', 'zamek:Mikulovský zámek, hora:Svatý kopeček s kaplemi, synagoga:Horní synagoga', 'vineyard quarry', 1872, 'G3070720', 'Zámek na skále proti bílému kopci s křížovou cestou, víno.'],
  ['Blansko', 49.36304, 16.64446, 20384, 'M', 2, 2, 'B', 'Svitava', 'zamek:Blanenský zámek, hut:Železárny, skaly:Propast Macocha', 'iron smelter factory', 1849, 'G3079273', 'Umělecká litina a brána Moravského krasu.'],
  ['Slavkov u Brna', 49.15325, 16.87649, 5936, 'M', 1, 3, 'B', '', 'zamek:Slavkovský zámek, kostel:Kostel Vzkříšení Páně, pomnik:Mohyla míru', 'farm', 1887, 'G3065824', 'Bitva tří císařů roku 1805. Mohyla míru stojí u vsi Prace.'],
  ['Ivančice', 49.10144, 16.37752, 9737, 'M', 1, 3, 'B', 'Jihlava', 'viadukt:Ivančický viadukt, kostel:Věž kostela Nanebevzetí, zamek:Dům pánů z Lipé', 'farm coal', 1870, 'G3074615', 'Rodiště Alfonse Muchy. Starý ocelový viadukt u nového.'],
  ['Lednice', 48.79992, 16.80339, 2355, 'V', 1, 2, 'B', 'Dyje', 'zamek:Lednice, vez:Minaret', 'vineyard farm', 1901, 'G3072232', 'Novogotický zámek se skleníkem a šedesátimetrový minaret v parku.'],
  ['Nedvědice', 49.45702, 16.33406, 1330, 'T', 0, 2, 'B', 'Svratka', 'hrad:Pernštejn', 'quarry lumber', 1905, 'G3069952', 'Pod Pernštejnem, dobře zachovaným hradem s vysutými arkýři. Těžil se zde mramor.'],
  ['Vranov nad Dyjí', 48.8947, 15.8127, 878, 'T', 0, 2, 'B', 'Dyje', 'zamek:Vranov, prehrada:Vranovská přehrada', 'power lumber', 0, 'G3062526', 'Bílý zámek s kupolí na konci skály, přehrada kousek proti proudu.'],
  ['Petrov', 48.88196, 17.2781, 1354, 'V', 0, 1, 'B', '', 'sklep:Vinné sklepy Plže', 'vineyard', 1887, 'G3068383', 'Řada bílomodrých sklepů s malovanými průčelími.'],
  ['Černá Hora', 49.41361, 16.5814, 2190, 'T', 0, 2, 'B', '', 'zamek:Černohorský zámek, pivovar:Pivovar Černá Hora', 'brewery', 0, 'G3078085', 'Městys s pivovarem pod velkým zámkem.'],
  ['Křtiny', 49.29706, 16.74409, 753, 'T', 0, 2, 'B', '', 'kostel:Poutní kostel Jména Panny Marie', 'lumber quarry', 0, 'G3072618', 'Velký poutní chrám s kupolí v lesnatém údolí Moravského krasu.'],
  // ---- Z ----
  ['Zlín', 49.22645, 17.67065, 72973, 'M', 3, 2, 'Z', 'Dřevnice', 'vez:Baťův mrakodrap 21, tovarna:Baťovy závody, domky:Baťovské cihlové domky, zamek:Zámek', 'factory brick', 1899, 'G3061370', 'Cihlové město Baťovy obuvi, ředitelství s pojízdnou kanceláří ve výtahu.', { 1921: 4700, 1930: 21600 }],
  ['Kroměříž', 49.29785, 17.39312, 29126, 'M', 2, 3, 'Z', 'Morava', 'zamek:Arcibiskupský zámek, zahrada:Květná zahrada s rotundou, kostel:Kostel sv. Mořice', 'farm vineyard', 1880, 'G3072649', 'Zámek s vysokou věží a zahrady UNESCO.'],
  ['Uherské Hradiště', 49.06975, 17.45969, 26421, 'M', 2, 3, 'Z', 'Morava', 'kostel:Jezuitský kostel, sloup:Mariánský sloup, radnice:Stará radnice', 'vineyard factory farm', 1883, 'G3063739', 'Střed Slovácka. Hlavní trať vede od roku 1841 přes sousední Staré Město.'],
  ['Vsetín', 49.33871, 17.99619, 28575, 'M', 2, 2, 'Z', 'Vsetínská Bečva', 'zamek:Vsetínský zámek s vyhlídkovou věží, tovarna:Zbrojovka', 'factory lumber sawmill', 1885, 'G3062339', 'Brána Valašska, zbrojovka a ohýbaný nábytek.'],
  ['Valašské Meziříčí', 49.47181, 17.97113, 27481, 'M', 2, 3, 'Z', 'Bečva', 'zamek:Zámek Žerotínů, zamek:Zámek Kinských, tovarna:Sklárna', 'factory', 1884, 'G3063447', 'Soutok obou Bečev, sklo a gobelíny.'],
  ['Rožnov pod Radhoštěm', 49.45853, 18.14302, 17238, 'M', 2, 3, 'Z', 'Rožnovská Bečva', 'skanzen:Valašské muzeum v přírodě, tovarna:Tesla', 'lumber factory', 1892, 'G3066651', 'Největší skanzen v zemi, dřevěná radnice a obrazovky Tesla.'],
  ['Luhačovice', 49.09982, 17.75747, 5554, 'M', 1, 2, 'Z', 'Šťávnice', 'lazne:Jurkovičův dům, kolonada:Lázeňská kolonáda, prehrada:Luhačovická přehrada', '', 1905, 'G3071407', 'Barevné hrázděné lázeňské domy Dušana Jurkoviče.'],
  ['Buchlovice', 49.08627, 17.33852, 2487, 'T', 1, 3, 'Z', '', 'zamek:Buchlovice, hrad:Buchlov', 'vineyard lumber', 0, 'G3078513', 'Italská barokní vila v parku a na kopci královský hrad Buchlov.'],
  ['Velehrad', 49.10543, 17.39426, 1323, 'V', 0, 1, 'Z', 'Salaška', 'kostel:Bazilika Nanebevzetí Panny Marie a sv. Cyrila a Metoděje', 'farm vineyard', 0, 'G3063321', 'Největší moravské poutní místo se dvěma věžemi.'],
  ['Vlčnov', 49.0099, 17.58183, 3037, 'V', 0, 2, 'Z', 'Vlčnovský potok', 'sklep:Vinné búdy Kojiny', 'vineyard farm', 0, 'G3062710', 'Jízda králů a bílé vinné búdy s modrou podrovnávkou.'],
  ['Velké Karlovice', 49.36064, 18.28355, 2651, 'V', 0, 2, 'Z', 'Vsetínská Bečva', 'kostel:Dřevěný kostel Panny Marie Sněžné', 'lumber sawmill', 1908, 'G3063202', 'Roubené dřevěnice podél dlouhého horského údolí a dřevěný kostel.'],
  // ---- M ----
  ['Olomouc', 49.59552, 17.25175, 99496, 'M', 3, 3, 'M', 'Morava', 'sloup:Sloup Nejsvětější Trojice, radnice:Radnice s orlojem, kostel:Katedrála sv. Václava, kasna:Barokní kašny', 'factory brewery mill', 1841, 'G3069011', 'Sloup UNESCO, orloj a šest barokních kašen, syrečky z Loštic.'],
  ['Prostějov', 49.47188, 17.11184, 47374, 'M', 2, 3, 'M', 'Hloučela', 'radnice:Nová radnice, divadlo:Národní dům, zamek:Zámek', 'factory farm mill', 1870, 'G3067421', 'Město oděvů, secesní Národní dům od Jana Kotěry.'],
  ['Přerov', 49.45511, 17.4509, 47311, 'M', 2, 5, 'M', 'Bečva', 'zamek:Přerovský zámek, nadrazi:Uzlové nádraží', 'factory brewery farm', 1841, 'G3067580', 'Křižovatka severní dráhy, strojírny, lovci mamutů.'],
  ['Šumperk', 49.96528, 16.97061, 28768, 'M', 2, 3, 'M', 'Desná', 'radnice:Radnice s věží, divadlo:Divadlo, kostel:Klášterní kostel', 'factory lumber', 1871, 'G3064673', 'Malá Vídeň pod Jeseníky, plátno a hedvábí.'],
  ['Jeseník', 50.22937, 17.20464, 12457, 'M', 2, 3, 'M', 'Bělá', 'lazne:Priessnitzovy lázně, hrad:Vodní tvrz', 'lumber quarry', 1888, 'G3074281', 'První vodoléčebné lázně na světě nad městem, v okolí žula.'],
  ['Hranice', 49.54796, 17.73469, 19582, 'M', 2, 3, 'M', 'Bečva', 'zamek:Hranický zámek, synagoga:Synagoga, viadukt:Hranické viadukty, skaly:Hranická propast', 'quarry brick factory', 1847, 'G3074893', 'Cementárna, viadukty severní dráhy a nejhlubší zatopená propast.'],
  ['Šternberk', 49.73044, 17.29889, 13967, 'M', 2, 5, 'M', 'Sitka', 'hrad:Šternberk, kostel:Kostel Zvěstování Páně', 'factory', 1870, 'G3065166', 'Hrad nad velkým barokním kostelem, hodiny a textil.'],
  ['Javorník', 50.39077, 17.00272, 2967, 'M', 1, 4, 'M', '', 'zamek:Jánský Vrch', 'quarry lumber', 1897, 'G3074398', 'Zámek na skále nad posledním slezským městečkem.'],
  ['Bouzov', 49.70426, 16.89288, 1490, 'V', 0, 2, 'M', '', 'hrad:Bouzov, skaly:Javoříčské jeskyně', 'lumber farm', 0, 'G3078885', 'Pohádkový hrad s vysokou věží, přestavěný řádem německých rytířů.'],
  ['Velké Losiny', 50.03197, 17.04058, 2862, 'V', 0, 2, 'M', 'Losinka', 'zamek:Zámek, tovarna:Ruční papírna', 'lumber', 1873, 'G3063197', 'Ruční papírna, renesanční zámek a termální lázně.'],
  ['Příkazy', 49.6436, 17.14337, 1224, 'V', 0, 1, 'M', '', 'skanzen:Hanácké muzeum v přírodě s velkými stodolami', 'farm', 1883, 'G3067514', 'Hanácká ves s nepálenými statky a obřími stodolami.'],
  // ---- T ----
  ['Ostrava', 49.83465, 18.28204, 279791, 'M', 3, 3, 'T', 'Ostravice', 'hut:Dolní Vítkovice, radnice:Nová radnice s vyhlídkou*, dul:Důl Michal, dul:Landek', 'coal smelter factory power', 1847, 'G3068799', 'Černé srdce republiky. Tři vysoké pece, plynojem a těžní věže.'],
  ['Opava', 49.93866, 17.90257, 60252, 'M', 2, 3, 'T', 'Opava', 'vez:Hláska, kostel:Konkatedrála Nanebevzetí, muzeum:Slezské zemské muzeum', 'factory farm', 1855, 'G3068927', 'Hlavní město Slezska, bývalé sídlo zemské vlády.'],
  ['Frýdek-Místek', 49.68333, 18.35, 59416, 'M', 2, 5, 'T', 'Ostravice', 'zamek:Frýdecký zámek, kostel:Bazilika Navštívení Panny Marie, hut:Válcovny plechu', 'smelter factory', 1871, 'G3076127', 'Dvě města na dvou březích, Slezsko a Morava. Textil a plech.'],
  ['Karviná', 49.854, 18.54169, 63677, 'M', 2, 2, 'T', 'Olše', 'kostel:Šikmý kostel sv. Petra z Alkantary, dul:Důl ČSA, zamek:Fryštát, lazne:Lázně Darkov', 'coal power', 1869, 'G3073789', 'Doly. Po těžbě se země propadla a kostel se naklonil.'],
  ['Třinec', 49.67763, 18.67078, 38415, 'M', 2, 2, 'T', 'Olše', 'hut:Třinecké železárny, kostel:Kostel sv. Albrechta', 'smelter coal', 1871, 'G3064000', 'Největší huť v zemi, dodnes tavící železo.'],
  ['Nový Jičín', 49.59438, 18.01028, 26547, 'M', 2, 3, 'T', 'Jičínka', 'namesti:Čtvercové náměstí s podloubím, zamek:Žerotínský zámek', 'factory', 1880, 'G3069305', 'Město klobouků (Tonak) a pravidelné náměstí.'],
  ['Kopřivnice', 49.59947, 18.1448, 23424, 'M', 2, 2, 'T', '', 'tovarna:Tatra, zricenina:Šostýn, muzeum:Muzeum nákladních automobilů', 'factory', 1881, 'G3073254', 'Tatra. Odtud jezdí auta s páteřovým rámem a motoráček Slovenská strela.'],
  ['Krnov', 50.08967, 17.70385, 25547, 'M', 2, 3, 'T', 'Opava', 'kostel:Poutní kostel na Cvilíně, synagoga:Synagoga, tovarna:Varhany Rieger-Kloss', 'factory', 1872, 'G3072656', 'Textil, varhany a limonáda Kofola.'],
  ['Bruntál', 49.98844, 17.4647, 17686, 'M', 2, 3, 'T', 'Černý potok', 'zamek:Bruntálský zámek, hora:Vyhaslá sopka Uhlířský vrch', 'lumber iron', 1872, 'G3078545', 'Nejstarší město českých zemí s doloženým právem, sopky poblíž.'],
  ['Bohumín', 49.90411, 18.35755, 23075, 'M', 2, 3, 'T', 'Odra', 'nadrazi:Hlavní nádraží Bohumín, radnice:Radnice, hut:Železárny a drátovny', 'smelter factory', 1847, 'G3079129', 'Hraniční uzel, kde se potkala severní dráha s pruskou a košickou tratí.'],
  ['Český Těšín', 49.74613, 18.62613, 25750, 'M', 2, 3, 'T', 'Olše', 'nadrazi:Nádraží, most:Hraniční mosty, radnice:Radnice', 'factory', 1869, 'G3077882', 'Město rozdělené v roce 1920 hraniční řekou.'],
  ['Štramberk', 49.59181, 18.11741, 3380, 'M', 1, 5, 'T', '', 'vez:Trúba, kostel:Kostel sv. Jana Nepomuckého', 'quarry', 1881, 'G3065062', 'Válcová věž Trúba nad roubenými domky, vápencový lom Kotouč a Štramberské uši.'],
  ['Hukvaldy', 49.62381, 18.22189, 1924, 'V', 0, 2, 'T', '', 'zricenina:Hukvaldy', 'lumber', 0, 'G3074733', 'Velká zřícenina v oboře, rodiště Leoše Janáčka.'],
  ['Karlova Studánka', 50.073, 17.306, 0, 'V', 0, 2, 'T', 'Bílá Opava', 'lazne:Dřevěné lázeňské domy', 'lumber', 0, '', 'Dřevěné lázně pod Pradědem.'],
  ['Stonava', 49.81691, 18.52518, 1771, 'V', 0, 2, 'T', 'Stonávka', 'dul:Důl ČSM', 'coal', 0, 'G3065098', 'Obec nad černouhelným dolem, poslední doly v zemi byly tady.'],
  ['Mosty u Jablunkova', 49.52737, 18.75417, 3989, 'V', 0, 2, 'T', '', 'tunel:Jablunkovský tunel, hradby:Jablunkovské šance, kostel:Dřevěný kostel', 'lumber', 1871, 'G3070271', 'Tunel na trati na Slovensko a pohraniční opevnění.'],
];

const FACTS = ['pop', 'stat', 'kraj', 'river', 'sights', 'inds', 'rail', 'hist', 'note'];
function open([name, lat, lon, pop, stat, size, plan, kraj, river, sights, inds, rail, src, note, hist]) {
  const p = { name, lat, lon, pop, stat, size, plan, kraj, river, sights: sights.split(', ').map(s => { const i = s.indexOf(':'), ok = s.endsWith('*'); return { k: s.slice(0, i), name: s.slice(i + 1, ok ? -1 : undefined), ok }; }), inds: inds ? inds.split(' ') : [], rail, hist: hist || {}, note, src: {} };
  if (src[0] === 'G') { p.src.loc = p.src.kraj = src; if (pop) p.src.pop = src; }
  if (p.sights.every(s => s.ok)) p.src.sights = 'R';
  p.q = (p.src.loc ? [] : ['loc']).concat(FACTS.filter(k => !p.src[k] && (Array.isArray(p[k]) ? p[k].length : k === 'hist' ? Object.keys(p[k]).length : p[k])));   // vyplněné, ale neověřené údaje
  return p;
}
// Místo = { name, lat, lon, pop, stat, size, plan, kraj, river, sights: [{ k, name, ok }], inds, rail, hist, note, src: { údaj: zdroj }, q: [neověřené údaje] }
export const PLACES = ROWS.map(open);
export const placeByName = name => PLACES.find(p => p.name === name) || null;
export const isVerified = (p, key) => !!p.src[key];

// Města, která si zaslouží vlastní stavbu, od největšího přínosu. Tvary a rozměry popisuje NAVRH-mista.md. [klíč modelu, místo, stavba]
export const LANDMARKS = [
  ['jested', 'Liberec', 'Ještěd'], ['vitkovice', 'Ostrava', 'Dolní Vítkovice'], ['barbora', 'Kutná Hora', 'Chrám sv. Barbory'], ['petrov', 'Brno', 'Petrov'],
  ['trojice', 'Olomouc', 'Sloup Nejsvětější Trojice'], ['prazdroj', 'Plzeň', 'Brána Prazdroje'], ['cernavez', 'České Budějovice', 'Černá věž'], ['bilavez', 'Hradec Králové', 'Bílá věž'],
  ['zelena', 'Pardubice', 'Zelená brána'], ['bata21', 'Zlín', 'Baťův mrakodrap 21'], ['vridlo', 'Karlovy Vary', 'Mlýnská kolonáda'], ['spalicek', 'Cheb', 'Špalíček'],
  ['minaret', 'Lednice', 'Minaret'], ['zelenahora', 'Žďár nad Sázavou', 'Zelená hora'], ['truba', 'Štramberk', 'Trúba'], ['mikulov', 'Mikulov', 'Mikulovský zámek'],
  ['decin', 'Děčín', 'Děčínský zámek'], ['kromeriz', 'Kroměříž', 'Arcibiskupský zámek'], ['valdicka', 'Jičín', 'Valdická brána'], ['marianky', 'Mariánské Lázně', 'Litinová kolonáda'],
  ['litomysl', 'Litomyšl', 'Zámek se sgrafity a arkádami'], ['karvina', 'Karviná', 'Šikmý kostel sv. Petra z Alkantary'], ['domazlice', 'Domažlice', 'Šikmá kulatá věž'], ['bazilika', 'Třebíč', 'Bazilika sv. Prokopa'],
  ['mostpisek', 'Písek', 'Kamenný most'], ['jurkovic', 'Luhačovice', 'Jurkovičův dům'], ['hlaska', 'Opava', 'Hláska'], ['mostkostel', 'Most', 'Přesunutý kostel'],
];

// ---------- převod na mapu ----------
// Zjednodušená hranice Česka [šířka, délka]
export const BORDER = '50.86,14.81 50.86,14.98 50.99,14.96 51.02,15.00 50.98,15.11 51.01,15.14 50.95,15.27 50.90,15.26 50.78,15.36 50.80,15.44 50.73,15.67 50.74,15.79 50.67,15.85 50.68,15.97 50.60,15.98 50.65,16.09 50.64,16.33 50.57,16.43 50.49,16.35 50.45,16.21 50.41,16.20 50.36,16.26 50.37,16.34 50.09,16.66 50.19,16.82 50.22,17.02 50.41,16.86 50.43,16.89 50.38,17.19 50.34,17.21 50.31,17.34 50.25,17.35 50.27,17.39 50.24,17.43 50.26,17.63 50.31,17.71 50.22,17.75 50.16,17.59 50.11,17.63 50.10,17.73 49.97,17.84 50.00,18.03 50.05,18.00 49.91,18.29 49.93,18.37 49.91,18.56 49.71,18.62 49.66,18.79 49.51,18.83 49.48,18.53 49.39,18.39 49.34,18.38 49.26,18.16 49.05,18.07 49.02,17.93 48.93,17.88 48.86,17.73 48.81,17.53 48.87,17.21 48.83,17.11 48.60,16.94 48.72,16.87 48.73,16.67 48.78,16.64 48.80,16.53 48.80,16.44 48.73,16.37 48.74,16.09 48.87,15.82 48.86,15.68 48.99,15.27 48.94,15.14 48.99,15.14 49.01,15.00 48.78,14.95 48.78,14.80 48.58,14.68 48.64,14.46 48.56,14.32 48.60,14.04 48.70,13.99 48.77,13.82 48.95,13.61 48.96,13.43 49.09,13.30 49.12,13.18 49.30,13.00 49.34,12.89 49.33,12.78 49.43,12.65 49.67,12.50 49.74,12.38 49.78,12.45 49.91,12.52 49.98,12.45 50.04,12.25 50.17,12.18 50.24,12.08 50.32,12.08 50.30,12.17 50.16,12.30 50.26,12.34 50.39,12.51 50.39,12.69 50.44,12.82 50.40,12.95 50.49,13.01 50.50,13.16 50.58,13.23 50.57,13.29 50.63,13.37 50.60,13.45 50.71,13.56 50.72,13.83 50.78,13.89 50.88,14.35 50.92,14.38 50.98,14.24 51.04,14.29 51.01,14.40 51.04,14.48 50.98,14.57 50.91,14.55 50.92,14.63 50.85,14.61 50.81,14.76'.split(' ').map(s => s.split(',').map(Number));
export const inCzech = (lat, lon) => inside(BORDER, lat, lon);
export function inside(ring, lat, lon) {   // leží bod uvnitř obrysu [šířka, délka]?
  let r = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if ((a > lat) !== (c > lat) && lon < (d - b) * (lat - a) / (c - a) + b) r = !r; }
  return r;
}
// Výřez = střed a strana čtverce v km. Sever hry je roh (0, 0): na obrazovce nahoře, východ vpravo je roh (N, 0). Osy polí tedy míří na jihovýchod (x) a jihozápad (y).
// Vzdálenosti i poměr stran zůstávají (plocha je tak malá, že stačí jedna délka stupně pro celý výřez). n = strana mapy v polích.
export const CESKO = { name: 'Celé Česko', lat: 49.834, lon: 15.334, km: 420 };
// Československo na obdélníkové mapě 2 : 1: flat = sever míří podél osy y (kratší strana), km = delší strana. Na výšku je mapa n / 2 polí.
export const CSR = { name: 'Československo', lat: 49.395, lon: 17.33, km: 772, flat: true };
// Slovensko je dvakrát širší než vyšší, proto taky obdélník 2 : 1.
export const SLOVENSKO = { name: 'Slovensko', lat: 48.67, lon: 19.69, km: 448, flat: true };
const KM_LAT = 111.2, kmLon = lat => 111.32 * Math.cos(lat * Math.PI / 180), H = Math.SQRT1_2;
export function toMap(lat, lon, n, view = CESKO) {
  const e = (lon - view.lon) * kmLon(view.lat), s = (view.lat - lat) * KM_LAT, k = n / view.km; if (view.flat) return { x: n / 2 + e * k, y: n / 4 + s * k };
  return { x: n / 2 + (s + e) * H * k, y: n / 2 + (s - e) * H * k };   // necelá pole; Math.floor dá políčko
}
export function toGeo(x, y, n, view = CESKO) {
  if (view.flat) return { lat: view.lat - (y - n / 4) * view.km / n / KM_LAT, lon: view.lon + (x - n / 2) * view.km / n / kmLon(view.lat) };
  const k = view.km / n, u = (x - n / 2) * k, v = (y - n / 2) * k;
  return { lat: view.lat - (u + v) * H / KM_LAT, lon: view.lon + (u - v) * H / kmLon(view.lat) };
}
export const kmPerTile = (n, view = CESKO) => view.km / n;
export const kmBetween = (a, b) => Math.hypot((a.lat - b.lat) * KM_LAT, (a.lon - b.lon) * kmLon((a.lat + b.lat) / 2));

// ---------- výběr ----------
// Místa ve výřezu, od největšího. opt: sizes = povolené velikosti [2, 3], kraj = 'S' nebo 'SA', edge = odstup od kraje mapy jako díl strany (0,02).
export function placesIn(view = CESKO, { sizes = null, kraj = '', edge = 0.02 } = {}) {
  return PLACES.filter(p => { if ((sizes && !sizes.includes(p.size)) || (kraj && !kraj.includes(p.kraj))) return false; const m = toMap(p.lat, p.lon, 1, view); return m.x >= edge && m.y >= edge && m.x <= 1 - edge && m.y <= 1 - edge; }).sort((a, b) => b.size - a.size || b.pop - a.pop);
}
export const placesOfSize = (...sizes) => PLACES.filter(p => sizes.includes(p.size));
// Rozestaví místa výřezu na mapu n × n tak, aby se města nepřekrývala: větší mají přednost, menší uhnou nejvýš o shift polí, jinak zůstanou v left.
// radii = poloměry měst podle velikosti (TOWN_SIZES v config.js), gap = volná pole mezi okraji měst, max = nejvyšší počet míst.
export function arrange(n, view = CESKO, { sizes = null, kraj = '', radii = [3, 5, 7, 10], gap = 3, shift = 4, max = Infinity } = {}) {
  const put = [], left = [];
  for (const p of placesIn(view, { sizes, kraj })) {
    const m = toMap(p.lat, p.lon, n, view), x0 = Math.floor(m.x), y0 = Math.floor(m.y), r = radii[p.size]; let best = null;
    if (put.length < max) for (let j = -shift; j <= shift; j++) for (let i = -shift; i <= shift; i++) {
      const x = x0 + i, y = y0 + j, d = Math.hypot(i, j); if (d > shift || (best && d >= best.moved) || x < r + 1 || y < r + 1 || x > n - r - 2 || y > n - r - 2) continue;
      if (put.every(q => Math.hypot(q.x - x, q.y - y) >= r + radii[q.p.size] + gap)) best = { p, x, y, moved: d };
    }
    if (best) put.push(best); else left.push(p);
  }
  return { put, left };
}
// Navržené výřezy pro příběhové mapy (důvody v NAVRH-mista.md)
export const VIEWS = {
  stredni: { name: 'Střední Čechy', lat: 49.98, lon: 14.55, km: 115, n: 256 },
  podkrkonosi: { name: 'Podkrkonoší a Český ráj', lat: 50.50, lon: 15.55, km: 95, n: 256 },
  ostravsko: { name: 'Ostravsko a Beskydy', lat: 49.68, lon: 18.20, km: 90, n: 256 },
  jizniMorava: { name: 'Jižní Morava', lat: 49.05, lon: 16.90, km: 130, n: 256 },
  lazne: { name: 'Západní lázně a pánve', lat: 50.25, lon: 13.10, km: 120, n: 256 },
};
