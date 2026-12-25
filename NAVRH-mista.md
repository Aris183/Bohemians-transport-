# Návrh: skutečná města a vesnice

Podklad pro budoucí skutečnou mapu a příběhovou část hry. **Ve hře se zatím nic nezměnilo.** Stav 25. 12. 2026. Data jsou v `src/places.js`, kontroluje je `node tools/check-places.js`.

## Co je ověřené a co ne

| Údaj | Stav | Odkud |
|---|---|---|
| poloha, kraj a dnešní počet obyvatel u 141 z 159 míst | **ověřeno** | databáze [GeoNames](https://www.geonames.org), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), výtah zveřejněný 10. 3. 2023 (balíček npm `cities-500-structured` 1.0.1). Rok počtu obyvatel databáze neuvádí, u některých měst může být starší (Praha je tu zjevně menší než dnes) |
| hranice Česka | **ověřeno**, zjednodušená asi na 2,5 km | [Natural Earth](https://www.naturalearthdata.com) 1:10m, volné dílo |
| 15 staveb s hvězdičkou (*) | **ověřeno**, že existují | už dříve pro tuto hru (`sights.js`, `nuclear.js`, `newsdata.js`) |
| poloha 18 malých obcí (v tabulkách **?**) | odhad, chyba nejspíš do 1 až 2 km | z obecné znalosti; GeoNames má ve výtahu jen obce nad 500 lidí |
| druh obce, řeky, ostatní stavby, výroba, roky železnice, starší počty lidí, poznámky | **neověřeno** | z obecné znalosti |

Wikipedie 25. 12. odmítla oba povolené dotazy (chyba 429), proto z ní tady **není nic**. Neověřené údaje mají v datech značku v poli `q`. Než se kterýkoli objeví v textu hry, musí se ověřit. Velikost a půdorys jsou návrh pro hru, ne údaj.

Velikosti: 0 vesnice, 1 městys, 2 město, 3 velké město. Půdorys: 1 náves, 2 ulicovka, 3 čtvercové náměstí, 4 protáhlé náměstí, 5 horní a dolní město (viz `squares.js`). „Vlak“ je odhad roku, kdy přijel první vlak; „–“ znamená nevíme nebo trať nevede.

---
## Místa po krajích

### Praha (1)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **Praha**<br>Vltava | 3 velké město, vzor 3 | 1 165 581 | 1845 | Pražský hrad*, Týnský chrám*, Karlův most*, Petřínská rozhledna* | továrna, pivovar, elektrárna | Hlavní město a střed všech tratí. Stavby už má hotové src/praha.js. |

### Středočeský (18)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **Kladno** | 2 město, vzor 3 | 66 903 | 1855 | Poldi, Kladenský zámek, Důl Mayrau (Vinařice) | uhelný důl, huť, elektrárna | Uhlí a ocel. Komíny hutě Poldi, jejíž značkou byla hlava ženy. |
| **Mladá Boleslav**<br>Jizera | 2 město, vzor 3 | 43 684 | 1865 | Automobilka Škoda, Mladoboleslavský hrad, Stará radnice | továrna | Město aut. Laurin a Klement tu začínali s koly a motocykly. |
| **Kutná Hora**<br>Vrchlice | 2 město, vzor 5 | 21 280 | 1869 | Chrám sv. Barbory, Vlašský dvůr, Kostel sv. Jakuba, Kostnice v Sedlci | – | Stříbrné město nad údolím. Chrám se třemi stanovými střechami. |
| **Kolín**<br>Labe | 2 město, vzor 3 | 29 690 | 1845 | Chrám sv. Bartoloměje, Elektrárna s komínem v Zálabí, Synagoga | továrna, elektrárna | Železniční uzel na Labi, chemie a později automobilka. |
| **Příbram**<br>Litavka | 2 město, vzor 3 | 35 251 | 1875 | Svatá Hora, Důl Ševčinský na Březových Horách, Důl Vojtěch | železný důl | Hornické město. Stříbro, olovo a později uran (ve hře je nejblíž železný důl). |
| **Beroun**<br>Berounka | 2 město, vzor 3 | 17 550 | 1862 | Plzeňská brána, Pražská brána, Husovo náměstí | lom, cihelna | Dvě zachované městské brány, kolem vápencové lomy a cementárna. |
| **Mělník**<br>Labe | 2 město, vzor 5 | 19 231 | 1874 | Mělnický zámek, Kostel sv. Petra a Pavla, Elektrárna Horní Počaply | vinohrad, elektrárna | Zámek a kostel na hraně vinice nad soutokem Labe s Vltavou. |
| **Benešov** | 2 město, vzor 3 | 16 257 | 1871 | Konopiště, Zvonice, Torzo minoritského kláštera | pivovar | Vysoké gotické okno zbylé z kláštera a nedaleký zámek Konopiště. |
| **Nymburk**<br>Labe | 2 město, vzor 3 | 14 373 | 1870 | Městské hradby z cihel, Kostel sv. Jiljí, Vodárenská věž, Pivovar | pivovar, továrna | Červené cihlové hradby u vody, velké seřaďovací nádraží a pivovar. |
| **Poděbrady**<br>Labe | 2 město, vzor 3 | 13 128 | 1870 | Poděbradský zámek, Lázeňská kolonáda, Nádraží s kolonádou, Vodní elektrárna | továrna | Lázně na Labi, kvetoucí hodiny a sklárna. |
| **Rakovník** | 2 město, vzor 4 | 16 473 | 1871 | Vysoká brána, Pražská brána, Kostel sv. Bartoloměje | chmelnice, pivovar, cihelna | Dvě pozdně gotické brány na koncích protáhlého náměstí, keramička a chmel. |
| **Karlštejn**<br>Berounka | 1 městys, vzor 2 | 705 | 1862 | Karlštejn* | lom, vinohrad | Městys v rokli pod nejznámějším hradem, zastávka na trati do Plzně. |
| **Křivoklát**<br>Rakovnický potok | 1 městys, vzor 2 | 676 | 1876 | Křivoklát* | lesní těžba | Hrad s kulatou věží v hlubokých lesích u Berounky. |
| **Český Šternberk** ?<br>Sázava | 0 vesnice, vzor 2 | – | 1901 | Český Šternberk | lesní těžba | Hrad na dlouhé skále přímo nad řekou a tratí. |
| **Lány** | 0 vesnice, vzor 1 | 2 252 | – | Lánský zámek, Hrob T. G. Masaryka | lesní těžba | Letní sídlo prezidentů s velkou oborou. |
| **Třebíz** ? | 0 vesnice, vzor 1 | – | – | Cífkův statek, Kaplička na návsi | farma | Památková vesnice na Slánsku s kamennými statky kolem návsi. |
| **Přerov nad Labem**<br>Labe | 0 vesnice, vzor 1 | 1 067 | – | Polabské národopisné muzeum, Přerovský zámek | farma | Jeden z nejstarších skanzenů v zemi, roubené chalupy Polabí. |
| **Lužná** | 0 vesnice, vzor 2 | 1 806 | 1871 | Nádraží a železniční muzeum | lesní těžba | Uzlová stanice v lesích, dnes velké muzeum parních lokomotiv. |

### Jihočeský (13)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **České Budějovice**<br>Vltava | 3 velké město, vzor 3 | 93 426 | 1868 | Černá věž, Samsonova kašna, Modrá barokní radnice, Pivovar Budvar | pivovar, továrna | Velké čtvercové náměstí s podloubím. Konec koněspřežky z Lince, hotové 1832. |
| **Tábor**<br>Lužnice | 2 město, vzor 5 | 36 264 | 1871 | Kotnov, Děkanský kostel na Žižkově náměstí, Rybník Jordán | továrna | Husitské město s křivými ulicemi. První elektrická dráha v zemi vedla odtud do Bechyně (1903). |
| **Písek**<br>Otava | 2 město, vzor 3 | 29 774 | 1875 | Kamenný most, Vodní elektrárna, Písecký hrad | lesní těžba, pila, továrna | Nejstarší dochovaný most v Čechách se sochami. |
| **Strakonice**<br>Otava | 2 město, vzor 5 | 23 545 | 1868 | Strakonický hrad s věží Rumpál, Pivovar | pivovar, továrna | Hrad na soutoku, výroba motocyklů ČZ a červených fezů. |
| **Český Krumlov**<br>Vltava | 2 město, vzor 5 | 14 146 | 1891 | Zámek Krumlov s věží*, Plášťový most, Kostel sv. Víta | lom, lesní těžba | Město v zákrutu řeky pod dlouhým zámkem s pestrou věží. V okolí papírna a těžba tuhy. |
| **Jindřichův Hradec**<br>Nežárka | 2 město, vzor 4 | 22 812 | 1887 | Zámek s rondelem, Rybník Vajgar, Stanice úzkokolejky | lesní těžba, pila | Zámek u rybníka a dvě úzkokolejné tratě do lesů. |
| **Třeboň** | 2 město, vzor 4 | 8 862 | 1871 | Třeboňský zámek, Rybník Svět, Pivovar Regent, Masarykovo náměstí | pivovar | Město rybníkářů, kapři, rašelinové lázně a pivovar. |
| **Prachatice** | 2 město, vzor 3 | 11 803 | 1893 | Písecká brána, Stará radnice se sgrafity, Kostel sv. Jakuba | lesní těžba, pila | Okrouhlé renesanční město na Zlaté stezce, po které se vozila sůl. |
| **Hluboká nad Vltavou**<br>Vltava | 1 městys, vzor 4 | 4 682 | 1868 | Hluboká* | – | Bílý zámek s cimbuřím nad řekou, předloha je už ve hře. |
| **Suchdol nad Lužnicí**<br>Lužnice | 1 městys, vzor 3 | neuvedeno | neuvedeno | Kostel sv. Mikuláše, Radnice | pískovna, lesní těžba | Městečko u Lužnice s pískovnami v okolí, vlastní plán má v `suchdol.js`. |
| **České Velenice**<br>Lužnice | 1 městys, vzor 2 | 3 479 | 1869 | Pohraniční nádraží, Železniční dílny | továrna | Vyrostly kolem nádraží a dílen dráhy císaře Františka Josefa, hned za hranicí je Gmünd. |
| **Holašovice** ? | 0 vesnice, vzor 1 | – | – | Statky ve stylu selského baroka, Kaplička sv. Jana Nepomuckého | farma | Nejznámější česká vesnice se zvlněnými bílými štíty kolem návsi, památka UNESCO. |
| **Temelín** | 0 vesnice, vzor 1 | 766 | – | Jaderná elektrárna se čtyřmi chladicími věžemi* | jaderná elektrárna, farma | Čtyři chladicí věže viditelné z půlky jižních Čech. |
| **Orlík nad Vltavou** ?<br>Vltava | 0 vesnice, vzor 2 | – | – | Orlík, Orlická přehrada | elektrárna, lesní těžba | Zámek stával vysoko na skále, od zatopení údolí je skoro u hladiny. |

### Plzeňský (10)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **Plzeň**<br>Radbuza | 3 velké město, vzor 3 | 168 733 | 1861 | Katedrála sv. Bartoloměje, Brána Prazdroje, Velká synagoga, Škodovy závody | pivovar, továrna, huť | Ležák, Škodovka a nejvyšší kostelní věž v zemi. |
| **Klatovy** | 2 město, vzor 3 | 23 102 | 1876 | Černá věž, Jezuitský kostel, Radnice | továrna | Černá věž těsně vedle kostela se dvěma věžemi, město karafiátů. |
| **Domažlice** | 2 město, vzor 4 | 10 944 | 1861 | Šikmá kulatá věž, Chodský hrad, Dolní brána | farma, pila | Dlouhé náměstí s podloubím, kulatá věž se sklání. Chodsko. |
| **Sušice**<br>Otava | 2 město, vzor 3 | 11 483 | 1888 | Radnice, Svatobor, Sirkárna Solo | lesní těžba, pila, továrna | Brána Šumavy, po dlouhá léta se tu dělaly zápalky. |
| **Stříbro**<br>Mže | 2 město, vzor 3 | 7 689 | 1872 | Most s věží, Renesanční radnice | železný důl | Bývalé hornické město, kamenný most s branou uprostřed. |
| **Železná Ruda** | 1 městys, vzor 2 | 2 096 | 1877 | Kostel s cibulovou bání, Nádraží na státní hranici, Pancíř | lesní těžba, pila | Šumavské středisko. Hranice kdysi vedla přímo nádražní budovou. |
| **Plasy**<br>Střela | 1 městys, vzor 2 | 2 527 | 1873 | Cisterciácký klášter | farma | Obrovský barokní klášter na dubových pilotách. |
| **Rabí** ?<br>Otava | 0 vesnice, vzor 2 | – | – | Rabí | lom | Největší zřícenina hradu v Čechách nad městečkem u Otavy. |
| **Dobřív**<br>Klabava | 0 vesnice, vzor 2 | 1 110 | – | Vodní hamr | železný důl, lesní těžba | Funkční vodní hamr na zpracování železa. |
| **Konstantinovy Lázně** | 0 vesnice, vzor 2 | 927 | 1901 | Lázeňský dům a park | – | Malé lázně v lesích západně od Plzně. |

### Karlovarský (9)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **Karlovy Vary**<br>Teplá | 2 město, vzor 5 | 45 500 | 1870 | Mlýnská kolonáda, Kostel sv. Máří Magdalény, Diana, Sklárna Moser | továrna | Lázně v úzkém údolí, horké vřídlo, porcelán, sklo a bylinný likér. |
| **Cheb**<br>Ohře | 2 město, vzor 4 | 33 242 | 1865 | Špalíček, Chebský hrad s Černou věží, Kostel sv. Mikuláše | továrna | Špalíček, dva bloky vysokých hrázděných domů. Velké pohraniční nádraží. |
| **Sokolov**<br>Ohře | 2 město, vzor 3 | 24 901 | 1870 | Sokolovský zámek, Hnědouhelné lomy | uhelný důl, elektrárna, továrna | Hnědouhelná pánev, uhlí mizí z krajiny a vznikají jezera. |
| **Mariánské Lázně** | 2 město, vzor 2 | 14 277 | 1872 | Litinová kolonáda, Zpívající fontána, Kostel Nanebevzetí Panny Marie | – | Žluté lázeňské domy kolem parku a dlouhá litinová kolonáda. |
| **Františkovy Lázně** | 1 městys, vzor 3 | 5 355 | 1865 | Pavilon Františkova pramene | cihelna | Přísně pravidelné žlutobílé lázeňské město v parcích. |
| **Loket**<br>Ohře | 1 městys, vzor 5 | 3 217 | – | Loket, Silniční obloukový most | továrna | Hrad a městečko na skále v ostré smyčce řeky. Porcelán. |
| **Jáchymov** | 1 městys, vzor 4 | 3 143 | 1896 | Důl Svornost, Radium Palace, Radnice | železný důl | Stříbrné tolary, uran a první radonové lázně. |
| **Boží Dar** ? | 0 vesnice, vzor 2 | – | – | Kostel sv. Anny, Klínovec | lesní těžba | Nejvýš položené město v Česku, lyže a Ježíškova pošta. |
| **Valeč** ? | 0 vesnice, vzor 1 | – | – | Valečský zámek, Sloup Nejsvětější Trojice | farma | Zapomenutá barokní vesnice v Doupovských horách se sochami v zahradě. |

### Ústecký (13)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **Ústí nad Labem**<br>Labe | 3 velké město, vzor 3 | 90 378 | 1850 | Střekov, Mariánský most, Kostel se šikmou věží | uhelný důl, továrna, elektrárna | Chemie, uhlí a přístav. Zřícenina Střekov na skále u zdymadla. |
| **Děčín**<br>Labe | 2 město, vzor 5 | 52 058 | 1851 | Děčínský zámek, Tyršův most, Pastýřská stěna | továrna | Brána Labe do Německa, zámek na skále, přístav a hraniční nádraží. |
| **Teplice** | 2 město, vzor 3 | 51 223 | 1858 | Lázeňské domy, Teplický zámek, Sklárny | uhelný důl, továrna | Lázně uprostřed uhelné pánve, ploché sklo. |
| **Most**<br>Bílina | 2 město, vzor 3 | 67 905 | 1870 | Přesunutý kostel, Hněvín, Povrchové hnědouhelné doly | uhelný důl, elektrárna | Staré město ustoupilo uhlí, gotický kostel se v roce 1975 přesunul po kolejích. |
| **Chomutov**<br>Chomutovka | 2 město, vzor 4 | 50 251 | 1870 | Radnice v bývalé komendě, Městská věž, Válcovny trub Mannesmann | huť, uhelný důl, elektrárna | Válcovny trub a velké podkrušnohorské elektrárny v okolí. |
| **Litoměřice**<br>Labe | 2 město, vzor 3 | 24 489 | 1874 | Dům Kalich, Katedrála sv. Štěpána, Stará radnice | vinohrad, pivovar, farma | Biskupské město, dům se střešní vyhlídkou ve tvaru kalicha, Zahrada Čech. |
| **Louny**<br>Ohře | 2 město, vzor 3 | 19 147 | 1872 | Chrám sv. Mikuláše, Žatecká brána | chmelnice, pivovar, továrna | Chrám se třemi stanovými střechami, příbuzný Svaté Barboře. Železniční dílny. |
| **Žatec**<br>Ohře | 2 město, vzor 4 | 19 607 | 1871 | Chmelový maják, Sušárny chmele s komíny, Kostel Nanebevzetí Panny Marie | chmelnice, pivovar | Hlavní město chmele, desítky komínů sušáren a skladů. |
| **Varnsdorf**<br>Mandava | 2 město, vzor 2 | 15 895 | 1869 | Starokatolický kostel, Hrádek, Pivovar Kocour | továrna, pivovar | Textilní město ve Šluknovském výběžku na hranici. |
| **Terezín**<br>Ohře | 1 městys, vzor 3 | 2 992 | – | Cihlová pevnost ve tvaru hvězdy, Malá pevnost | cihelna | Pevnost z konce 18. století, za války ghetto a věznice. Místo piety, ne atrakce. |
| **Hřensko** ?<br>Labe | 0 vesnice, vzor 2 | – | – | Pravčická brána, Soutěsky Kamenice | lesní těžba, lom | Hrázděné domy pod pískovcovými skalami, nejníž položené místo v Čechách. |
| **Zubrnice** ? | 0 vesnice, vzor 2 | – | 1890 | Skanzen Zubrnice, Muzejní železnice | lesní těžba, farma | Vesnice jako skanzen, s muzejní železnicí. |
| **Ctiněves** ? | 0 vesnice, vzor 1 | – | – | Říp s rotundou sv. Jiří | farma | Vesnice pod Řípem, osamělou horou z pověsti o praotci Čechovi. |

### Liberecký (11)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **Liberec**<br>Lužická Nisa | 3 velké město, vzor 3 | 102 951 | 1859 | Radnice, Ještěd, Divadlo F. X. Šaldy | továrna | Hyperboloid vysílače a hotelu na Ještědu, sukna a textil. |
| **Jablonec nad Nisou**<br>Lužická Nisa | 2 město, vzor 3 | 44 878 | 1888 | Kostel Nejsvětějšího Srdce Ježíšova, Funkcionalistická radnice, Jablonecká přehrada | továrna | Skleněná bižuterie a mincovna. |
| **Česká Lípa**<br>Ploučnice | 2 město, vzor 3 | 38 841 | 1867 | Vodní hrad Lipý, Letohrádek Červený dům, Radnice | továrna, pivovar | Železniční uzel, výroba vagonů, v okolí se těžil uran. |
| **Turnov**<br>Jizera | 2 město, vzor 3 | 14 507 | 1859 | Hrubý Rohozec, Kostel sv. Mikuláše, Hruboskalsko | továrna, lom | Drahokamy a sklo, srdce Českého ráje. |
| **Frýdlant**<br>Smědá | 1 městys, vzor 3 | 7 471 | 1875 | Frýdlant, Radnice | továrna | Hrad a zámek na čedičovém kopci, Valdštejnovo panství. |
| **Harrachov**<br>Mumlava | 1 městys, vzor 2 | 1 700 | 1902 | Sklárna, Skokanské můstky | lesní těžba | Hory, sklo a můstky. Ze sousedního Kořenova jezdila zubačka. |
| **Kořenov**<br>Jizera | 0 vesnice, vzor 2 | 1 014 | 1902 | Zubačka Tanvald–Kořenov, Štěpánka | lesní těžba, pila | Ozubnicová trať Tanvald–Kořenov, unikát v Česku. |
| **Sychrov** ?<br>Mohelka | 0 vesnice, vzor 1 | – | 1859 | Sychrov, Sychrovský viadukt | farma | Červený novogotický zámek a vysoký kamenný viadukt. |
| **Kryštofovo Údolí** ?<br>Rokytka | 0 vesnice, vzor 2 | – | 1900 | Novinský viadukt, Orloj v bývalé trafostanici, Dřevěný kostel sv. Kryštofa | lesní těžba | Roubené a hrázděné domy v údolí pod viaduktem. |
| **Bezděz** ? | 0 vesnice, vzor 2 | – | – | Bezděz* | lesní těžba | Vesnice pod dvěma kuželovitými kopci s hradem. |
| **Troskovice** ? | 0 vesnice, vzor 2 | – | – | Trosky* | farma | Panna a Baba, dvě věže na sopečných skalách. |

### Královéhradecký (12)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **Hradec Králové**<br>Labe | 3 velké město, vzor 3 | 90 596 | 1857 | Bílá věž, Katedrála sv. Ducha, Muzeum východních Čech, Vodní elektrárna Hučák | továrna, pivovar | Moderní město první republiky od Josefa Gočára, klavíry Petrof. |
| **Náchod**<br>Metuje | 2 město, vzor 5 | 21 263 | 1875 | Náchodský zámek, Masarykovo náměstí, Pivovar | továrna, pivovar | Zámek na kopci nad městem, textil, cesta do Kladska. |
| **Trutnov**<br>Úpa | 2 město, vzor 3 | 31 398 | 1868 | Krakonošovo náměstí, Radnice, Elektrárna Poříčí | elektrárna, uhelný důl, továrna, pivovar | Brána Krkonoš, kašna s Krakonošem a uhlí ze Žacléře. |
| **Jičín**<br>Cidlina | 2 město, vzor 3 | 16 328 | 1871 | Valdická brána, Valdštejnský zámek, Valdštejnovo náměstí | farma, továrna | Pohádkové město, vysoká brána u náměstí s podloubím. |
| **Dvůr Králové nad Labem**<br>Labe | 2 město, vzor 3 | 16 150 | 1858 | Šindelářská věž, Přehrada Les Království, Stará radnice | továrna | Textil, vánoční ozdoby, zoo a kamenná přehrada s věžičkami. |
| **Jaroměř**<br>Labe | 2 město, vzor 4 | 12 831 | 1857 | Pevnost Josefov, Wenkeův obchodní dům, Železniční výtopna | továrna | Železniční uzel a sousední barokní pevnost Josefov. |
| **Vrchlabí**<br>Labe | 2 město, vzor 4 | 12 898 | 1871 | Vrchlabský zámek, Radnice, Tři historické domy | továrna, lesní těžba | Renesanční zámek se čtyřmi věžemi, začátek cest na hřebeny Krkonoš. |
| **Broumov**<br>Stěnava | 1 městys, vzor 4 | 8 254 | 1875 | Benediktinský klášter, Dřevěný hřbitovní kostel | továrna, lom | Klášter na ostrohu a skupina barokních kostelů v okolí. |
| **Kuks** ?<br>Labe | 0 vesnice, vzor 2 | – | 1858 | Hospital Kuks se sochami | – | Barokní hospital a sochy Ctností a Neřestí od Matyáše Brauna. |
| **Adršpach**<br>Metuje | 0 vesnice, vzor 2 | 527 | 1877 | Adršpašské skály, Adršpašský zámek | lom, lesní těžba | Skalní město s jezírkem ve staré pískovně. |
| **Stará Paka**<br>Oleška | 0 vesnice, vzor 2 | 2 026 | 1858 | Uzlové nádraží | farma, továrna | Vesnice na křížení tratí v Podkrkonoší. |
| **Libošovice** ? | 0 vesnice, vzor 2 | – | – | Kost*, Rybníky v údolí Plakánek | farma, lesní těžba | K obci patří hrad Kost s bílou lichoběžníkovou věží. |

### Pardubický (10)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **Pardubice**<br>Labe | 3 velké město, vzor 3 | 88 520 | 1845 | Zelená brána, Pardubický zámek, Winternitzovy mlýny, Hlavní nádraží | mlýn, továrna, pivovar | Perník, dostihy, chemie a velké Gočárovy mlýny. |
| **Chrudim**<br>Chrudimka | 2 město, vzor 3 | 23 630 | 1871 | Kostel Nanebevzetí Panny Marie, Mydlářovský dům, Sloup Proměnění Páně | továrna, farma | Renesanční dům s věžičkou, loutky, město na ostrohu. |
| **Česká Třebová**<br>Třebovka | 2 město, vzor 4 | 16 655 | 1845 | Velký železniční uzel, Rotunda sv. Kateřiny | továrna | Největší seřaďovací nádraží mezi Prahou a Olomoucí. |
| **Litomyšl**<br>Loučná | 2 město, vzor 4 | 10 146 | 1882 | Zámek se sgrafity a arkádami, Smetanovo náměstí, Piaristický kostel | pivovar, farma | Dlouhé prohnuté náměstí, zámek UNESCO, rodiště Bedřicha Smetany. |
| **Svitavy**<br>Svitava | 2 město, vzor 4 | 17 427 | 1849 | Náměstí s podloubím, Ottendorferův dům | továrna | Dlouhá podloubí a textilní továrny na moravské hranici. |
| **Polička** | 2 město, vzor 3 | 9 129 | 1880 | Gotické hradby s baštami, Barokní radnice, Kostel sv. Jakuba s rodnou světničkou B. Martinů | pivovar, továrna | Skoro úplný okruh hradeb. Skladatel Bohuslav Martinů se narodil ve věži kostela. |
| **Hlinsko**<br>Chrudimka | 2 město, vzor 2 | 10 411 | 1871 | Betlém, Kostel Narození Panny Marie | továrna, pivovar | Roubená čtvrť Betlém uprostřed města, vysavače ETA. |
| **Ráby**<br>Labe | 0 vesnice, vzor 2 | 560 | – | Kunětická hora | lom | Hrad na osamělém kopci v rovině u Pardubic. |
| **Kladruby nad Labem**<br>Labe | 0 vesnice, vzor 1 | 623 | – | Národní hřebčín | farma | Bílí starokladrubští koně, krajina hřebčína je památka UNESCO. |
| **Svojanov** ? | 0 vesnice, vzor 2 | – | – | Svojanov | lesní těžba | Hrad na staré Trstenické stezce, zbytek gotiky a empíru. |

### Vysočina (10)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **Jihlava**<br>Jihlava | 2 město, vzor 3 | 50 108 | 1871 | Brána Matky Boží, Kostel sv. Jakuba, Morový sloup | pivovar, továrna | Horní město s obřím náměstím, stříbro a podzemní chodby. Ve znaku má ježka. |
| **Třebíč**<br>Jihlava | 2 město, vzor 5 | 38 785 | 1886 | Bazilika sv. Prokopa, Židovské město a Zadní synagoga, Městská věž | továrna | Bazilika a židovské město UNESCO, obuv v Borovině. |
| **Havlíčkův Brod**<br>Sázava | 2 město, vzor 3 | 24 356 | 1870 | Stará radnice s kostlivcem Hnátem, Věž kostela Nanebevzetí | továrna, pivovar, farma | Železniční uzel, kostlivec na štítě radnice, brambory. |
| **Žďár nad Sázavou**<br>Sázava | 2 město, vzor 3 | 20 847 | 1898 | Zelená hora, Žďárský zámek v klášteře, Žďas | huť, továrna | Hvězdicový poutní kostel Zelená hora, strojírny. |
| **Pelhřimov**<br>Bělá | 2 město, vzor 3 | 16 541 | 1888 | Jihlavská brána, Rynárecká brána, Zámek | pivovar, farma | Brány s hodinami a muzeum rekordů. |
| **Telč** | 2 město, vzor 4 | 5 883 | 1898 | Náměstí s barevnými štíty, Telčský zámek, Věž sv. Ducha | farma | Protáhlé náměstí s podloubím a pestrými štíty mezi rybníky, UNESCO. |
| **Náměšť nad Oslavou**<br>Oslava | 1 městys, vzor 3 | 5 192 | 1886 | Zámek, Kamenný most se sochami | farma | Barokní most se sochami pod zámkem. |
| **Dukovany**<br>Jihlava | 0 vesnice, vzor 1 | 781 | – | Jaderná elektrárna s osmi chladicími věžemi*, Zámek | jaderná elektrárna, farma | Osm chladicích věží v rovině nad údolím Jihlavy. |
| **Lipnice nad Sázavou** | 0 vesnice, vzor 2 | 657 | – | Lipnice, Památník Jaroslava Haška | lom | Hrad, zatopené žulové lomy a hospoda, kde Hašek psal Švejka. |
| **Želiv**<br>Želivka | 0 vesnice, vzor 2 | 1 152 | – | Premonstrátský klášter, Klášterní pivovar | pivovar, farma | Klášter na soutoku u řeky, která plní vodou Prahu. |

### Jihomoravský (14)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **Brno**<br>Svratka | 3 velké město, vzor 5 | 379 466 | 1839 | Petrov, Špilberk, Stará radnice s drakem, Vila Tugendhat | továrna, cihelna, pivovar | Dvě štíhlé věže Petrova a pevnost Špilberk. První parní vlak v českých zemích přijel z Vídně. |
| **Znojmo**<br>Dyje | 2 město, vzor 5 | 35 280 | 1870 | Radniční věž, Rotunda sv. Kateřiny, Železniční viadukt přes Dyji, Znojemský hrad | vinohrad, pivovar, farma | Město nad kaňonem Dyje, okurky, víno a devítiboká věž. |
| **Břeclav**<br>Dyje | 2 město, vzor 2 | 25 789 | 1839 | Břeclavský zámek, Hraniční uzlové nádraží, Moderní kostel sv. Václava | farma | Železniční křižovatka u hranic s Rakouskem a Slovenskem. |
| **Hodonín**<br>Morava | 2 město, vzor 3 | 26 345 | 1841 | Secesní radnice, Elektrárna Hodonín*, Ropné kozlíky | elektrárna, vinohrad, továrna | Rodiště T. G. Masaryka, lignit a ropné pumpy v polích. |
| **Mikulov** | 2 město, vzor 5 | 7 608 | 1872 | Mikulovský zámek, Svatý kopeček s kaplemi, Horní synagoga | vinohrad, lom | Zámek na skále proti bílému kopci s křížovou cestou, víno. |
| **Blansko**<br>Svitava | 2 město, vzor 2 | 20 384 | 1849 | Blanenský zámek, Železárny, Propast Macocha | železný důl, huť, továrna | Umělecká litina a brána Moravského krasu. |
| **Slavkov u Brna** | 1 městys, vzor 3 | 5 936 | 1887 | Slavkovský zámek, Kostel Vzkříšení Páně, Mohyla míru | farma | Bitva tří císařů roku 1805. Mohyla míru stojí u vsi Prace. |
| **Ivančice**<br>Jihlava | 1 městys, vzor 3 | 9 737 | 1870 | Ivančický viadukt, Věž kostela Nanebevzetí, Dům pánů z Lipé | farma, uhelný důl | Rodiště Alfonse Muchy. Starý ocelový viadukt u nového. |
| **Lednice**<br>Dyje | 1 městys, vzor 2 | 2 355 | 1901 | Lednice, Minaret | vinohrad, farma | Novogotický zámek se skleníkem a šedesátimetrový minaret v parku. |
| **Nedvědice**<br>Svratka | 0 vesnice, vzor 2 | 1 330 | 1905 | Pernštejn | lom, lesní těžba | Pod Pernštejnem, dobře zachovaným hradem s vysutými arkýři. Těžil se zde mramor. |
| **Vranov nad Dyjí**<br>Dyje | 0 vesnice, vzor 2 | 878 | – | Vranov, Vranovská přehrada | elektrárna, lesní těžba | Bílý zámek s kupolí na konci skály, přehrada kousek proti proudu. |
| **Petrov** | 0 vesnice, vzor 1 | 1 354 | 1887 | Vinné sklepy Plže | vinohrad | Řada bílomodrých sklepů s malovanými průčelími. |
| **Černá Hora** | 0 vesnice, vzor 2 | 2 190 | – | Černohorský zámek, Pivovar Černá Hora | pivovar | Městys s pivovarem pod velkým zámkem. |
| **Křtiny** | 0 vesnice, vzor 2 | 753 | – | Poutní kostel Jména Panny Marie | lesní těžba, lom | Velký poutní chrám s kupolí v lesnatém údolí Moravského krasu. |

### Zlínský (11)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **Zlín**<br>Dřevnice | 3 velké město, vzor 2 | 72 973 | 1899 | Baťův mrakodrap 21, Baťovy závody, Baťovské cihlové domky, Zámek | továrna, cihelna | Cihlové město Baťovy obuvi, ředitelství s pojízdnou kanceláří ve výtahu. |
| **Kroměříž**<br>Morava | 2 město, vzor 3 | 29 126 | 1880 | Arcibiskupský zámek, Květná zahrada s rotundou, Kostel sv. Mořice | farma, vinohrad | Zámek s vysokou věží a zahrady UNESCO. |
| **Uherské Hradiště**<br>Morava | 2 město, vzor 3 | 26 421 | 1883 | Jezuitský kostel, Mariánský sloup, Stará radnice | vinohrad, továrna, farma | Střed Slovácka. Hlavní trať vede od roku 1841 přes sousední Staré Město. |
| **Vsetín**<br>Vsetínská Bečva | 2 město, vzor 2 | 28 575 | 1885 | Vsetínský zámek s vyhlídkovou věží, Zbrojovka | továrna, lesní těžba, pila | Brána Valašska, zbrojovka a ohýbaný nábytek. |
| **Valašské Meziříčí**<br>Bečva | 2 město, vzor 3 | 27 481 | 1884 | Zámek Žerotínů, Zámek Kinských, Sklárna | továrna | Soutok obou Bečev, sklo a gobelíny. |
| **Rožnov pod Radhoštěm**<br>Rožnovská Bečva | 2 město, vzor 3 | 17 238 | 1892 | Valašské muzeum v přírodě, Tesla | lesní těžba, továrna | Největší skanzen v zemi, dřevěná radnice a obrazovky Tesla. |
| **Luhačovice**<br>Šťávnice | 1 městys, vzor 2 | 5 554 | 1905 | Jurkovičův dům, Lázeňská kolonáda, Luhačovická přehrada | – | Barevné hrázděné lázeňské domy Dušana Jurkoviče. |
| **Buchlovice** | 1 městys, vzor 3 | 2 487 | – | Buchlovice, Buchlov | vinohrad, lesní těžba | Italská barokní vila v parku a na kopci královský hrad Buchlov. |
| **Velehrad**<br>Salaška | 0 vesnice, vzor 1 | 1 323 | – | Bazilika Nanebevzetí Panny Marie a sv. Cyrila a Metoděje | farma, vinohrad | Největší moravské poutní místo se dvěma věžemi. |
| **Vlčnov**<br>Vlčnovský potok | 0 vesnice, vzor 2 | 3 037 | – | Vinné búdy Kojiny | vinohrad, farma | Jízda králů a bílé vinné búdy s modrou podrovnávkou. |
| **Velké Karlovice**<br>Vsetínská Bečva | 0 vesnice, vzor 2 | 2 651 | 1908 | Dřevěný kostel Panny Marie Sněžné | lesní těžba, pila | Roubené dřevěnice podél dlouhého horského údolí a dřevěný kostel. |

### Olomoucký (11)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **Olomouc**<br>Morava | 3 velké město, vzor 3 | 99 496 | 1841 | Sloup Nejsvětější Trojice, Radnice s orlojem, Katedrála sv. Václava, Barokní kašny | továrna, pivovar, mlýn | Sloup UNESCO, orloj a šest barokních kašen, syrečky z Loštic. |
| **Prostějov**<br>Hloučela | 2 město, vzor 3 | 47 374 | 1870 | Nová radnice, Národní dům, Zámek | továrna, farma, mlýn | Město oděvů, secesní Národní dům od Jana Kotěry. |
| **Přerov**<br>Bečva | 2 město, vzor 5 | 47 311 | 1841 | Přerovský zámek, Uzlové nádraží | továrna, pivovar, farma | Křižovatka severní dráhy, strojírny, lovci mamutů. |
| **Šumperk**<br>Desná | 2 město, vzor 3 | 28 768 | 1871 | Radnice s věží, Divadlo, Klášterní kostel | továrna, lesní těžba | Malá Vídeň pod Jeseníky, plátno a hedvábí. |
| **Jeseník**<br>Bělá | 2 město, vzor 3 | 12 457 | 1888 | Priessnitzovy lázně, Vodní tvrz | lesní těžba, lom | První vodoléčebné lázně na světě nad městem, v okolí žula. |
| **Hranice**<br>Bečva | 2 město, vzor 3 | 19 582 | 1847 | Hranický zámek, Synagoga, Hranické viadukty, Hranická propast | lom, cihelna, továrna | Cementárna, viadukty severní dráhy a nejhlubší zatopená propast. |
| **Šternberk**<br>Sitka | 2 město, vzor 5 | 13 967 | 1870 | Šternberk, Kostel Zvěstování Páně | továrna | Hrad nad velkým barokním kostelem, hodiny a textil. |
| **Javorník** | 1 městys, vzor 4 | 2 967 | 1897 | Jánský Vrch | lom, lesní těžba | Zámek na skále nad posledním slezským městečkem. |
| **Bouzov** | 0 vesnice, vzor 2 | 1 490 | – | Bouzov, Javoříčské jeskyně | lesní těžba, farma | Pohádkový hrad s vysokou věží, přestavěný řádem německých rytířů. |
| **Velké Losiny**<br>Losinka | 0 vesnice, vzor 2 | 2 862 | 1873 | Zámek, Ruční papírna | lesní těžba | Ruční papírna, renesanční zámek a termální lázně. |
| **Příkazy** | 0 vesnice, vzor 1 | 1 224 | 1883 | Hanácké muzeum v přírodě s velkými stodolami | farma | Hanácká ves s nepálenými statky a obřími stodolami. |

### Moravskoslezský (16)
| Místo | Velikost a půdorys | Lidé dnes | Vlak | Stavby | Výroba (podniky ve hře) | Čím je poznatelné |
|---|---|---|---|---|---|---|
| **Ostrava**<br>Ostravice | 3 velké město, vzor 3 | 279 791 | 1847 | Dolní Vítkovice, Nová radnice s vyhlídkou*, Důl Michal, Landek | uhelný důl, huť, továrna, elektrárna | Černé srdce republiky. Tři vysoké pece, plynojem a těžní věže. |
| **Opava**<br>Opava | 2 město, vzor 3 | 60 252 | 1855 | Hláska, Konkatedrála Nanebevzetí, Slezské zemské muzeum | továrna, farma | Hlavní město Slezska, bývalé sídlo zemské vlády. |
| **Frýdek-Místek**<br>Ostravice | 2 město, vzor 5 | 59 416 | 1871 | Frýdecký zámek, Bazilika Navštívení Panny Marie, Válcovny plechu | huť, továrna | Dvě města na dvou březích, Slezsko a Morava. Textil a plech. |
| **Karviná**<br>Olše | 2 město, vzor 2 | 63 677 | 1869 | Šikmý kostel sv. Petra z Alkantary, Důl ČSA, Fryštát, Lázně Darkov | uhelný důl, elektrárna | Doly. Po těžbě se země propadla a kostel se naklonil. |
| **Třinec**<br>Olše | 2 město, vzor 2 | 38 415 | 1871 | Třinecké železárny, Kostel sv. Albrechta | huť, uhelný důl | Největší huť v zemi, dodnes tavící železo. |
| **Nový Jičín**<br>Jičínka | 2 město, vzor 3 | 26 547 | 1880 | Čtvercové náměstí s podloubím, Žerotínský zámek | továrna | Město klobouků (Tonak) a pravidelné náměstí. |
| **Kopřivnice** | 2 město, vzor 2 | 23 424 | 1881 | Tatra, Šostýn, Muzeum nákladních automobilů | továrna | Tatra. Odtud jezdí auta s páteřovým rámem a motoráček Slovenská strela. |
| **Krnov**<br>Opava | 2 město, vzor 3 | 25 547 | 1872 | Poutní kostel na Cvilíně, Synagoga, Varhany Rieger-Kloss | továrna | Textil, varhany a limonáda Kofola. |
| **Bruntál**<br>Černý potok | 2 město, vzor 3 | 17 686 | 1872 | Bruntálský zámek, Vyhaslá sopka Uhlířský vrch | lesní těžba, železný důl | Nejstarší město českých zemí s doloženým právem, sopky poblíž. |
| **Bohumín**<br>Odra | 2 město, vzor 3 | 23 075 | 1847 | Hlavní nádraží Bohumín, Radnice, Železárny a drátovny | huť, továrna | Hraniční uzel, kde se potkala severní dráha s pruskou a košickou tratí. |
| **Český Těšín**<br>Olše | 2 město, vzor 3 | 25 750 | 1869 | Nádraží, Hraniční mosty, Radnice | továrna | Město rozdělené v roce 1920 hraniční řekou. |
| **Štramberk** | 1 městys, vzor 5 | 3 380 | 1881 | Trúba, Kostel sv. Jana Nepomuckého | lom | Válcová věž Trúba nad roubenými domky, vápencový lom Kotouč a Štramberské uši. |
| **Hukvaldy** | 0 vesnice, vzor 2 | 1 924 | – | Hukvaldy | lesní těžba | Velká zřícenina v oboře, rodiště Leoše Janáčka. |
| **Karlova Studánka** ?<br>Bílá Opava | 0 vesnice, vzor 2 | – | – | Dřevěné lázeňské domy | lesní těžba | Dřevěné lázně pod Pradědem. |
| **Stonava**<br>Stonávka | 0 vesnice, vzor 2 | 1 771 | – | Důl ČSM | uhelný důl | Obec nad černouhelným dolem, poslední doly v zemi byly tady. |
| **Mosty u Jablunkova** | 0 vesnice, vzor 2 | 3 989 | 1871 | Jablunkovský tunel, Jablunkovské šance, Dřevěný kostel | lesní těžba | Tunel na trati na Slovensko a pohraniční opevnění. |

---
## Jak z toho postavit skutečnou mapu

**Měřítko.** Jedno pole ve hře je 12 m, ve skutečnosti by takové Česko mělo asi 40 000 polí na šířku. Mapa proto musí být „jako model“: vzdálenosti mezi městy se zmenší, domy a vlaky zůstanou velké. `toMap()` zachovává směry a poměry vzdáleností, zmenšuje jen všechno stejně.

**Natočení.** Sever hry je roh mapy (0, 0), na obrazovce nahoře. Česko se tak na mapu položí na koso a čtverec využije překvapivě dobře: je široké asi 406 a 338 km ve směru os mapy. Čtverec o straně 420 km pokryje celou republiku a vyplní ji asi ze 45 %.

| Mapa | 1 pole | Kolik míst se vejde bez překryvu | Hodnocení |
|---|---|---|---|
| Celé Česko na 256 | 1,64 km | 77 ze 159 při dnešních velikostech měst. Hradec Králové vytlačí Pardubice, Ostrava Karvinou | těsné |
| Celé Česko na 256, města zmenšená (poloměry 2, 3, 4, 6) | 1,64 km | 151 ze 159, města uhnou nejvýš o 5 polí | jde to, ale města nemají kam růst |
| Celé Česko na 512 | 0,82 km | 134 ze 159 | nejhezčí, ale mapa má 4× víc polí; výkon na telefonu je potřeba nejdřív změřit |
| **Kraj na 256** | asi 0,35 až 0,5 km | skoro všechna místa výřezu | **doporučuji začít tady** |

**Doporučení:** nezačínat celou republikou. Příběh postavit z krajských map 256 × 256, každá je jedna kapitola. Celé Česko udělat později jako přehledovou mapu mezi kapitolami, na které hráč vybírá.

### Pět výřezů (jsou v `VIEWS`)
| Pořadí | Výřez | Strana | Místa | Proč |
|---|---|---|---|---|
| **1** | **Střední Čechy** | 115 km | 22 z 23 | Praha už je hotová. Uhlí a ocel na Kladně, řeky, Karlštejn a Křivoklát, tratě paprskovitě do středu. Celý výřez je uvnitř Česka, takže není potřeba řešit hranice. Nejlepší výuková mapa |
| **2** | **Ostravsko a Beskydy** | 90 km | 17 z 18 | hotový řetězec uhlí → huť → továrna, který hra už umí. Krátké vzdálenosti, husté osídlení, na jihu hory a dřevo, hranice pro dovoz rudy |
| **3** | **Podkrkonoší a Český ráj** | 95 km | 20 z 20 | hory, svahy, tunely a viadukty, Trosky, Kost a Bezděz už jsou namodelované. Klidnější kapitola o turistech, dřevě a textilu |
| 4 | Jižní Morava | 130 km | 27 z 27 | roviny, víno, hrady a zámky, dálkové tratě, začátek v roce 1839 s prvním vlakem |
| 5 | Západní lázně a pánve | 120 km | 20 z 22 | protiklad lázní a hnědého uhlí, chmel ze Žatce, pivo z Plzně |

Kus za hranicí (Ostravsko 31 %, Podkrkonoší 19 % plochy) doporučuji nechat jako les a louky bez měst, s hraničním nádražím na okraji.

### Co ještě chybí k opravdové mapě
1. **Výšky.** V podkladech nejsou. Potřebujeme volný výškopis, stačí hrubá mřížka jednoho bodu na 1 až 2 pole.
2. **Řeky.** Známe jen jejich jména. Stačí 8 velkých jako lomené čáry (Vltava, Labe, Ohře, Berounka, Sázava, Morava, Odra, Dyje).
3. **Lesy** odhadnout z výšky a ručně doplnit Šumavu, Brdy a hory.
4. **Skutečné tratě** jako seznam „odkud, kam, rok“, protože by z nich šly dělat úkoly („doveď trať do Liberce do roku 1859“).
5. V kódu: generátor měst dnes jména losuje, musel by umět dostat hotový seznam `{ jméno, x, y, velikost, půdorys }`. Přesně to vrací `arrange()`.

Postup po malých krocích: a) mapa Střední Čechy jen s městy na skutečných místech a náhodným terénem, b) řeky, c) výšky, d) podniky podle pole `inds`, e) úkoly příběhu.

---
## 28 měst s vlastní stavbou, od největšího přínosu

Přínos = jak snadno stavbu pozná každý × jak je vidět zdálky × kolik výřezů ji využije. Praha a sedm hradů a zámků už hotové jsou, proto tu nejsou.

- **Rozměry jsou návrh pro hru**, v metrech, šířka × hloubka × výška. Jedno pole je 12 × 12 m. Výšky dodržují pravidlo z `NAVRH-cesko.md`: do 20 m skutečnost, z toho, co je nad 20 m, asi 30 %.
- „Skutečně“ je výška z obecné znalosti, **neověřená**. Před stavbou se podívat na fotky.
- Kde není řečeno jinak: zdi hladké, okna jen jako tmavší plochy `#4a4f55`, do 400 trojúhelníků, v dálce jen hlavní hmoty.
- Barvy, které se opakují: taška `#a84f35`, břidlice `#59606a`, měděnka `#5f8f7a`, světlá omítka `#efe3c2`, pískovec `#c2ae86`, cihla `#a8543c`, zlato `#d8b04a`.

| # | Klíč | Město a stavba | Pole | Tvar (m) a barvy | Skutečně |
|---|---|---|---|---|---|
| 1 | `jested` | **Liberec – Ještěd** | 2×2, na nejvyšším kopci do 12 polí od města | jediná hladká křivka: kruh o průměru 20 u země se plynule zužuje (výška 6 → průměr 13, 14 → 7, 24 → 3, 34 → 1,2), hrot do 42. 16 stěn. Dole prstenec oken ve výšce 3 až 6, nahoře světlé kroužky. Stříbrná `#cfd4d8`, okna `#39424c`, špička červenobílá. V noci červené světlo | asi 94 m |
| 2 | `vitkovice` | **Ostrava – Dolní Vítkovice** | 4×2, u řeky nebo kolejí | dvě vysoké pece: válec průměr 8 × 24, nad ním šikmé potrubí do 38. U každé 3 ohřívače, válce průměr 4 × 20 s kopulí. Šikmý most na vsázku 3 × 3 od země do 28. Vedle plynojem, válec průměr 18 × 12 s plochou kupolí. Rez `#7a4a38`, ocel `#565b60`, plynojem `#8f9498`. Do roku 1998 kouř a rudá záře, potom bez kouře a večer barevné osvětlení | asi 80 m |
| 3 | `barbora` | **Kutná Hora – chrám sv. Barbory** | 3×2, na hraně svahu | loď 32 × 18 × 14, nad ní **tři stanové střechy za sebou**: jehlany 10 × 14, výšky 14, 16, 14 (celkem 30). Po stranách dvě řady opěrných oblouků, 6 na stranu, nahoře malé jehlánky. Pískovec `#b9a987`, střechy `#4f5660` | asi 40 m nad podlahou |
| 4 | `petrov` | **Brno – Petrov** | 2×3, na kopci | loď 24 × 12 × 14, sedlová střecha 8. V průčelí **dvě stejné úzké věže** 5 × 5 × 24, jehlany do 39, mezi nimi mezera 3. Na jehlanech 4 malé rohové věžičky. Kámen `#8d8578`, střechy téměř černé `#3a3f45` | asi 84 m |
| 5 | `trojice` | **Olomouc – sloup Nejsvětější Trojice** | 1×1, uprostřed náměstí | kruhová základna průměr 11 ve třech stupních (kaple, výška 7), zúžení 6 → 3 do 13, štíhlý dřík do 21, nahoře zlaté sousoší do 24,5. Kolem 3 × 6 světlých postav jako úzké kvádry 0,8 × 2. Pískovec `#b3a78e`, zlato | asi 35 m |
| 6 | `prazdroj` | **Plzeň – Brána Prazdroje** | 1×1 přes ulici k pivovaru | dvojitý oblouk 14 × 4 × 9: tři pilíře 2 široké, dva stejné průjezdy 4 × 6, nad nimi rovná římsa a uprostřed štít do 11. Na pilířích 4 lucerny. Žlutý pískovec `#d2bd8c`, nápisový pruh tmavý. Vedle vodárenská věž pivovaru 6 × 6 × 26 s jehlanem | brána asi 13 m |
| 7 | `cernavez` | **České Budějovice – Černá věž** | 1×1, u rohu náměstí | štíhlý hranol 7 × 7 × 26, ve výšce 24 ochoz přesahující o 0,8, nad ním osmihranný nástavec 5 × 4 a nízká báň do 36 s hrotem. Tmavý kámen `#6e6a63`, báň `#5f8f7a`, hodiny na 4 stranách | asi 72 m |
| 8 | `bilavez` | **Hradec Králové – Bílá věž** | 1×1, vedle kostela | hranol 9 × 9 × 28 s pěti římsami, ochoz, osmiboká lucerna 5 × 4 a cibule do 36. Světlý kámen `#d9d2c0`, báň `#4f5660`. Za ní cihlový kostel se **dvěma úzkými věžemi** 4 × 4 × 26 | asi 72 m |
| 9 | `zelena` | **Pardubice – Zelená brána** | 1×1, konec hlavní ulice | hranol 8 × 8 × 18 s průchodem 3,5 × 5, nahoře 4 nárožní věžičky průměr 1,6 a **vysoká strmá zelená střecha** se zářezem a hrotem do 32. Zdi `#d8c9a0`, střecha `#5f9a80`. Předsunutá nízká brána 6 × 4 × 7 | asi 59 m |
| 10 | `bata21` | **Zlín – Baťův mrakodrap 21** | 2×2 | hranol 30 × 14 × 34 (16 pater), na užší straně výtahová věž 6 × 6 do 37. Pravidelná mřížka: světlé betonové sloupy `#d3cdbf` po 6 m, mezi nimi cihla `#a8543c` a pásy oken. Plochá střecha s terasou. Od roku 1938. Kolem domy jako cihlové kostky 8 × 8 × 7 | asi 77 m |
| 11 | `vridlo` | **Karlovy Vary – Mlýnská kolonáda** | 4×1, podél řeky | dlouhá otevřená hala 46 × 10 × 8 se dvěma řadami sloupů (20 v řadě, průměr 0,8), plochá střecha se zábradlím a 12 sochami. Kámen `#cfc3a4`, vnitřek tmavý. Před ní gejzír: sloup páry do 10 | – |
| 12 | `spalicek` | **Cheb – Špalíček** | 1×1, na náměstí | dva bloky těsně vedle sebe 14 × 6, mezi nimi ulička 1,5. Celkem 8 úzkých domů s **různě vysokými štíty** (12 až 17), horní patra vystupují o 0,5. Hrázdění hnědé `#5b4030` na krémové, zelené a okrové, taškové střechy | asi 20 m |
| 13 | `minaret` | **Lednice – minaret a zámek** | 1×1 a 3×2 v parku | minaret: přízemí 12 × 12 × 7, na něm hranol 5 × 5 × 7, osmihran 4 × 10, válec 2,5 do 30, půlměsíc do 32; bílá `#e8e0cc` s červenými pruhy. Zámek: 34 × 16 × 12, cimbuří, 3 věžičky do 20, krémová `#e5d9b8`, střechy `#59606a`, vedle **skleník** 28 × 8 × 7 jako půlválec | minaret asi 60 m |
| 14 | `zelenahora` | **Žďár nad Sázavou – Zelená hora** | 2×2, na kopečku | půdorys **pěticípá hvězda**, průměr 20, výška 12, uprostřed kupole průměr 9 do 18, lucerna a hvězda do 21. Kolem desetiboký nízký ochoz výška 4, průměr 24. Bílá se žlutými pruhy `#f3efe2` a `#e2c67e`, střecha `#8a4a38` | – |
| 15 | `truba` | **Štramberk – Trúba** | 1×1, na skále nad městem | **válec** průměr 10 × 18 z lomového kamene, nahoře prstenec okének, kuželová střecha do 27 s malou věžičkou. Kámen `#b5a98f`, šindel `#6a5844`. Pod ní 6 roubených domků 6 × 8 × 6 | asi 40 m |
| 16 | `mikulov` | **Mikulov – zámek** | 3×2, na skále uprostřed města | skála 34 × 22 × 8, na ní křídla do tvaru U 30 × 7 × 12, uprostřed **kulatá věž** průměr 7 do 26 s bání a vlevo hranol 6 × 6 do 24. Zdi `#e9dcb8`, střechy taška. Proti němu bílý kopec s kaplí 5 × 5 × 9 a křížovou cestou z 6 bílých kapliček | – |
| 17 | `decin` | **Děčín – zámek nad Labem** | 3×2, na skále u řeky | skála 36 × 20 × 12 se svislou stěnou k vodě, na ní dlouhý palác 34 × 10 × 12 s **pravidelnou řadou oken**, uprostřed štíhlá věž 4 × 4 do 28 (nad skálou) s cibulí. Omítka `#e6d3a3`, taška | – |
| 18 | `kromeriz` | **Kroměříž – arcibiskupský zámek** | 3×3 a zahrada | čtverec s dvorem 34 × 34 × 14, na jednom rohu **věž** 9 × 9 do 30, osmihran, zelená báň do 39. V zahradě osmiboká rotunda průměr 10 × 12 a dlouhý bílý oblouk. Zdi `#efe0b4`, střechy `#8a4a38`, báň `#5f8f7a` | věž asi 84 m |
| 19 | `valdicka` | **Jičín – Valdická brána** | 1×1, u náměstí přes ulici | hranol 8 × 8 × 20 s průjezdem 3,5 × 5, dřevěný ochoz ve výšce 20, nad ním užší patro 6 × 4 a osmiboká střecha do 30. Dole pískovec, nahoře omítka `#dccb9f`, střecha `#4f5660` | asi 52 m |
| 20 | `marianky` | **Mariánské Lázně – litinová kolonáda** | 5×1, mírně do oblouku | hala 58 × 8 × 9, 2 kopule na koncích do 14, střed vyvýšený do 12. Tenké litinové sloupky po 3 m, prosklené oblouky. Krémová a okrová `#dcb978`, střecha `#6b7a72`. Před ní kruhová fontána průměr 10 | délka asi 120 m |
| 21 | `litomysl` | **Litomyšl – zámek** | 3×2 | čtyři křídla kolem dvora 34 × 24 × 13, **řada malých štítů po celém obvodu** (12 kusů, 4 × 4), sgrafito jako jemná mřížka obdélníků, světlá `#e9dfc6` a šedá `#a49c8a`. Z jedné strany otevřené arkády ve třech patrech | – |
| 22 | `karvina` | **Karviná – šikmý kostel** | 1×1, na kraji města v trávě | barokní kostel 16 × 9 × 9, věž 5 × 5 × 14 s bání do 22, **celý skloněný o 7° k jihu**, okolní pole o hladinu níž. Omítka `#e8d9ae`, plech `#6d7f78`. Kolem žádné domy, jen křoví a za ním těžní věž | sklon asi 7° |
| 23 | `domazlice` | **Domažlice – šikmá kulatá věž** | 1×1, u náměstí | válec průměr 7 × 23 skloněný o 1,5 m k vrcholu, ochoz, osmiboká střecha do 31. Zdi `#dccba4`, střecha taška. Náměstí protáhlé, celé s podloubím | asi 56 m |
| 24 | `bazilika` | **Třebíč – bazilika sv. Prokopa** | 3×1, nad řekou | nízká dlouhá loď 34 × 11 × 12, sedlová střecha 6, na západě **dvě věže** 5 × 5 × 18 se střechou do 24, na východě oblá apsida s řadou malých oblouků. Žula `#a79a86`, taška. Pod ní u vody shluk malých domků židovského města | – |
| 25 | `mostpisek` | **Písek – kamenný most** | jen vzhled silničního mostu přes 4 až 8 polí | 7 oblouků po 12, pilíře s klínem 3, vozovka 5, plné zábradlí 1. Čtyři sousoší výška 3. Hrubý kámen `#9c8f78`. Stejný stavební prvek jako Karlův most v Praze, jen bez věží, takže skoro zdarma | délka asi 110 m |
| 26 | `jurkovic` | **Luhačovice – Jurkovičův dům** | 2×1, v parku | 22 × 11 × 9, dole kámen, nahoře **bílé patro s barevným hrázděním** (modrá `#4a78a8`, červená `#b04a38`), dřevěné lodžie, střecha s mnoha vikýři a štíty do 16, šindel `#7a5a44` | – |
| 27 | `hlaska` | **Opava – Hláska** | 2×1, na náměstí | radniční blok 20 × 12 × 14 s věží uprostřed 7 × 7 do 30, ochoz, hodiny, měděná báň do 36. Omítka `#e6d6ab`, římsy bílé, báň `#5f8f7a` | asi 72 m |
| 28 | `mostkostel` | **Most – přesunutý kostel** | 2×1, sám v trávě na okraji města | gotická hala 30 × 14 × 13, strmá střecha 9 (celkem 22), vysoká úzká okna, malá věž 4 × 4 do 26. Cihla `#b0664a` s kamennými nárožími, střecha `#59606a`. Vedle kousek kolejí, po kterých kostel údajně přijel (1975, ověřit): v tom roce může hra ukázat přesun jako událost v novinách | – |

**Levné skupiny:** 7, 8, 9, 19, 23 a 27 jsou věže se stejnou stavbou (hranol nebo válec, ochoz, báň), takže stačí jedna funkce s parametry. Totéž 11 a 20 (kolonády) a 16, 17, 18, 21 (zámky). Prakticky jde o 28 staveb z asi 14 dílů.
**Doporučené první kolo:** 1 až 6. Mají úplně jinou siluetu a každá patří do jiného kraje.
**Náhradníci:** Znojmo (radniční věž se svazkem špiček), Klatovy (Černá věž u kostela se dvěma věžemi), Tábor (Kotnov), Litoměřice (dům Kalich), Kuks (hospital se schodištěm), Prostějov (secesní radnice), Poděbrady (zámek u Labe), Mladá Boleslav a Kopřivnice (automobilky jako vzhled Továrny).

U Terezína doporučuji hvězdicové hradby jen jako klidnou součást krajiny, bez turistické linky a bez odměn.

---
## Co zbývá ověřit (podle důležitosti)
1. **Poloha 18 obcí** označených „?“, hlavně Český Šternberk, Třebíz, Holašovice, Orlík nad Vltavou, Rabí, Boží Dar, Valeč, Hřensko, Zubrnice, Ctiněves, Sychrov, Kryštofovo Údolí, Bezděz, Troskovice, Kuks, Libošovice, Svojanov, Karlova Studánka.
2. **Roky příchodu železnice** (126 údajů). Když se z nich mají stát úkoly příběhu, musí sedět na rok. Nejistější jsou místa, kde první nádraží stálo mimo město (Uherské Hradiště, Hluboká, Třeboň) a menší tratě.
3. **Výšky a barvy 28 staveb** podle fotek, před modelováním každé z nich.
4. **Starší počty obyvatel.** Vyplněné jsou jen u Prahy a Zlína (zaokrouhlené, neověřené). Pro růst měst v příběhu by se hodily roky 1869, 1900, 1930, 1950 a 1991; vydává je Český statistický úřad ve sčítání lidu.
5. **Druh obce** (vesnice, městys, město) a řeky, výroba podle doby.
6. Dnešní počet obyvatel Prahy a dalších měst z novějšího zdroje.

Nejrychlejší cesta: jakmile Wikipedie zase pustí dotazy, stačí pár dotazů po 50 stránkách, odpovědi se dají projít naráz.
