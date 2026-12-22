# Domy podle doby stavby: předlohy, podoby a rozměry

Podklad pro 2D domy na mapě (`src/houseart.js`) a později pro 3D modely ze stejných předloh.
Fotky v repozitáři nejsou. Jsou tu jen názvy souborů, které používá česká Wikipedie: soubor se otevře na stránce
`https://cs.wikipedia.org/wiki/Soubor:<název souboru>`. Licence u souborů nebyly zjišťovány; před použitím fotky samotné (ne jen jako předlohy) je potřeba je ověřit.

## Jak číst údaje o ověření

- **článek** – údaj stojí v textu uvedené stránky české Wikipedie (přečteno 22. 12. 2026).
- **soubor** – soubor je na stránce použitý a jeho existence je ověřená dotazem; obsah známe jen z názvu a popisku.
- **viděno** – fotka byla stažena, prohlédnuta a porovnána s kresbou.
- **neověřeno** – chybí zdroj, jde o návrh podle obecné znalosti.

**Letopočty „staví se od–do“ jsou herní nastavení**, sestavené z údajů v článcích tak, aby v žádném roce nechyběla možnost. Nejsou to přesné historické hranice.
**Rozměry v tabulkách jsou návrh** pro pole 12 × 12 m, ne naměřené hodnoty skutečných domů. Skutečné rozměry, které zdroj uvádí, jsou v části „Co je doložené“.

## Přehled: období × typ domu

Typ je číslo domu ve hře (1–5). V závorce je označení podoby v kódu.

| Období | 1 chalupa | 2 rodinný dům | 3 dům s obchodem | 4 činžovní / bytový | 5 kostel / veřejná stavba |
|---|---|---|---|---|---|
| do 1918 | roubená chalupa (`roubenka`), selské baroko (`baroko`), zděná chalupa (`chalupa`) | předměstský domek (`vilka`) | měšťanský dům (`mestansky`), dům s obchodem (`obchod19`) | novorenesanční (`neorenesance`), secesní (`secese`) | barokní (`kostelbaroko`), novogotický (`novogotika`) |
| první republika | zděná chalupa | zahradní město (`zahradni`), baťovský (`bata`), funkcionalistická vila (`funkcvila`) | národní sloh (`narodni`), funkcionalistický (`funkcobchod`) | s cihlovými pásy (`cihlovy`), funkcionalistický (`funkccinzak`) | funkcionalistický (`husuvsbor`) |
| protektorát a obnova | finský domek (`finsky`) | dvouletkový řadový (`dvouletka2`) | funkcionalistický | dvouletkový dům (`dvouletka`) | funkcionalistický |
| socialismus (50. a 60. léta) | zděná chalupa, finský domek | dvouletkový řadový | sorela (`sorelaobchod`), od 1962 středisko (`prior`) | sorela (`sorela`), panelák (`panelak`) | kulturní dům (`kulturak`) |
| normalizace | okál (`okal`) | šumperák (`sumperak`) | obchodní středisko (`prior`) | panelák, věžový panelák (`vezak`) | kulturní dům |
| po roce 1989 | bungalov (`bungalov`) | katalogový dům (`katalog`) | postmoderna (`postmoderna`) | bytový dům (`bytovy90`) | moderní kostel (`novykostel`) |
| současnost | bungalov, moderní stodola (`stodola`) | moderní rodinný dům (`kubus`) | současný (`soucasny3`) | současný (`soucasny`) | moderní kostel |

## Předlohy

| Podoba | Stránka na cs.wikipedia | Soubor | Ověření |
|---|---|---|---|
| roubenka | Roubená stavba; Podstávkový dům; Chalupa | Svatkovice (Bernartice). Okres Písek. (4).jpg · Rtyně v Podkrkonoší venkovský dům 02.jpg · Skupina chalup ve Sloupu.jpg · Staroceska chalupa.JPG | článek, soubor |
| baroko | Selské baroko | Holašovice10.jpg · Holašovice1.jpg · Záluží - selské baroko.JPG | článek, soubor · **viděno** (Holašovice10) |
| chalupa | Lidová architektura | Svatobořice - lidová architektura.JPG | soubor; podoba s omítkou a taškou neověřeno |
| finsky | Finský domek | Finské domky, Poděbrady (2020) 01.jpg · Finský domek Sodná ulice Muglinov.jpg | článek, soubor · **viděno** (Poděbrady; na fotce je patrový typ s mírnější střechou, kresba je přízemní typ se stejným obkladem) |
| okal | OKAL Haus | bez fotky | článek jen o firmě; vzhled neověřeno |
| bungalov, stodola | – | bez fotky | neověřeno |
| vilka | – | bez fotky | neověřeno |
| zahradni | Ořechovka; Spořilov | Cukrovarnická čp. 492-24.jpg · Praha, Střešovice čp. 250, Na Ořechovce.JPG · Boční II.jpg · Severovýchodní VI.jpg · Jižní III.jpg | článek, soubor |
| bata | Zlín | Social housing in Zlín 4.JPG | článek (čtvrti), soubor; rozměry neověřeno |
| funkcvila | Osada Baba; Müllerova vila | Baba - Zaorálek 01.jpg · Baba - Košťál 02.jpg · Baba - Lisý 02.jpg · Střešovice Müllerova vila 6.jpg | článek, soubor |
| dvouletka2 | Dvouletka; Sídliště Solidarita | Solidarita, Brigádníků.jpg | článek, soubor |
| sumperak | Šumperák | Klatovy-Pihovice 649 (8308).jpg · Šumperáky Heroutova 2024 (6).jpg · Zlaté Hory, Nádražní A02. Šumperák.jpg · Město Albrechtice, Odboje 263.jpg · Malonty 2024 04.jpg · Rodinné domy v Jiráskově ulici Slavkov u Brna.jpg | článek, soubor · **viděno** (Klatovy) |
| katalog, kubus | – | bez fotky | neověřeno |
| mestansky | – | Dřevěnka.JPG (Úpice, jen dřevěná obdoba) | neověřeno |
| obchod19 | Nájemní dům | Karoliny Světlé 15 - 19.jpg | soubor; výkladce neověřeno |
| narodni | Rondokubismus; Kubismus | Kladno KL CZ Maroldova 1967 1968 1969 127.jpg · Pardubice Trida Miru 58-5.JPG | článek, soubor · **viděno** (Kladno) |
| funkcobchod | – | bez fotky | neověřeno |
| sorelaobchod, sorela | Sorela; Poruba; Oblouk (Ostrava) | OV, Poruba, Hlavní třída.jpg · Ostrava, Poruba - Věžičky.jpg · Oblouk Ostrava-Poruba.jpg | článek, soubor · **viděno** (Věžičky) |
| prior | Obchodní dům Prior | Prachatice, Malé nám., OD Prior (2020-08-17; 01).jpg · Semily, Riegrovo náměstí 51, PRIOR a vodotrysk.jpg · Prior Brno 12.jpg · Kadaň, Prior.JPG | soubor; obklad neověřeno |
| postmoderna, soucasny3 | – | bez fotky | neověřeno |
| neorenesance | Novorenesance; Nájemní dům | Karoliny Světlé 15 - 19.jpg | článek, soubor |
| secese | Nájemní dům | Činžovní dům, Židovské město.jpg (1907) · Praha, Na Truhlářce, dům číslo 11 (3).jpg | soubor; arkýř s bání neověřeno |
| cihlovy | – | bez fotky | neověřeno |
| funkccinzak | – (vychází ze stejného slohu jako Baba) | bez vlastní fotky | neověřeno |
| dvouletka | Dvouletka; Sídliště Solidarita | Dvouletky 105 - 57, zahrádky.jpg · Dvouletky B V., 249-201.jpg | článek, soubor |
| panelak | Panelový dům; Konstrukční soustava T06B | Jahodová od Pražské.jpg · PůvodníPanelákSeverníTerasa.jpg · Paneláky.jpg · Písek, Za Pazdernou 4 (004).jpg | článek, soubor |
| vezak | Panelový dům; Konstrukční soustava T06B | Limuzská, od Počernické, věžáky.jpg · Háje, hotel Kupa, od Arkalycké.jpg | článek, soubor |
| bytovy90 | Bytový dům | Holasice - nová zástavba.jpg · U libeňského pivovaru, od Pivovarnické.jpg | soubor; mansarda neověřeno |
| soucasny | Bytový dům | Molákova 34, Rezidence Expo (01).jpg | soubor |
| kostelbaroko | Kostel svatého Mikuláše (Ostrava) | Kostel svatého Mikuláše, Ostrava-Poruba.JPG | soubor; cibulová báň neověřeno |
| novogotika | – | bez fotky | neověřeno |
| husuvsbor | Kostel svatého Václava (Vršovice); Sbor kněze Ambrože | Svaty Vaclav Vrsovice.jpg · Praha - kostel svatého Václava čelo.JPG · Husův sbor Hradec Králové.JPG | článek, soubor · **viděno** (Vršovice) |
| kulturak | – | bez fotky | neověřeno |
| novykostel | Kostel svatého Ducha (Ostrava) | Pohlednavěž.jpg | článek, soubor |

Prohlédnuto bylo šest fotek (označené **viděno**). Podle nich se opravila podoba šumperáku (šikmý pás krytiny nad balkonem, zkosené boky), směr stupňů a věž funkcionalistického kostela, barvy selského baroka a národního slohu a obklad finského domku. Ostatní soubory se kvůli přísnému limitu Wikimedia zatím nestáhly.

## Co je doložené v článcích

- **Roubená stavba:** stěny z vodorovných trámů, spáry vymazané hlínou a natřené vápnem, bílým nebo modrým.
- **Selské baroko:** 19. století, hlavně jižní Čechy; nejstarší ze 20. let, nejvíc v 60. letech 19. století.
- **Finský domek:** 1946–1949 (pomoc UNRRA), někde ještě v 50. letech; dřevěný rám s dřevěným obkladem, přízemní i patrový, často ve dvojicích, 2+1 s 64 m², většinou podsklepený.
- **OKAL:** německá firma (1928), montované domy od roku 1959.
- **Ořechovka:** od 1919/20, plán Vondrák a Šenkýř, v družstevní části jen rodinné domy s jedním patrem, ploty na podezdívce, Janákovy vily z červených a bílých cihel. **Spořilov:** 1926–1929.
- **Zlín:** dělnické čtvrti Letná, Zálešná, Podvesná, Lesní čtvrť vznikaly po roce 1923.
- **Osada Baba:** funkcionalistické vily z přelomu 20. a 30. let.
- **Dvouletkový dům:** typový vícepodlažní cihlový blok se sedlovou střechou, obvykle okrové barvy. Solidarita (1947–1951): řadové domky o dvou podlažích bez sklepa a nájemní domy o čtyřech podlažích, střechy z pálených tašek.
- **Šumperák:** „rodinný dům typu V“, Josef Vaněk (1932–1999), konec 60. let, předchůdce z roku 1959 (Vladimír Kalivoda, Litovel), postaveno asi 20 000. Obytné patro s balkonem přes celé prosklené průčelí, v přízemí vlevo garáž a vpravo vchod, šikmé boční díly často s kulatými otvory, pultová střecha.
- **Rondokubismus:** příklady z let 1921–1925 (Kladno: Václav Košař, Jan Pilař).
- **Poruba:** stavba od roku 1952; Oblouk 1952–1954 (Evžen Šteflíček); „Věžičky“ s novorenesančními štíty.
- **Paneláky:** první prototyp ve Zlíně 1953 (G40, pět podlaží); G57 od roku 1957; T06B od roku 1962, 4 až 15 podlaží, rozpon 3,6 m, výška podlaží 2,8 m, vodorovné pásy s meziokenními vložkami; T08B rozpon 6 m; věžové T06B-OL čtvercový půdorys, lodžie 1,2 m hluboké.
- **Sv. Václav, Vršovice:** Josef Gočár, 1929–1930, výška 56 m. **Sv. Duch, Ostrava-Zábřeh:** základ požehnán 2004, zvony 2005; oválný půdorys 31 × 25 m, betonová věž 30 m (infobox uvádí 33 m).
- **Rodinný dům podle normy:** nejvýš dvě nadzemní podlaží, jedno podzemní a podkroví, nejvýš tři byty.

## Rozměry a znaky pro kresbu a 3D modely

Šířka × hloubka = průčelí × boční stěna v metrech. Výška zdi = po okap (nebo atiku), „celkem“ = přibližně po hřeben, u věží po vrchol bez kříže. Každá podoba má tři barevné varianty; přesné barvy a polohy oken jsou v `src/houseart.js`.

### 1 – chalupa
| Podoba | Staví se | Šířka × hloubka | Zeď | Celkem | Střecha | Znaky |
|---|---|---|---|---|---|---|
| roubenka | do 1879 | 6,4 × 8,2 | 2,8 | 6,9 | sedlová, šindel nebo došky, štít do ulice | tmavé trámy se světlými spárami, kamenná podezdívka, štít z prken, malá okna |
| baroko | 1820–1899 | 6,2 × 9,4 + stodola | 3,1 | 6,8 | sedlová, stará taška | zvlněný štít s půlkruhovým vrcholem, orámování pruhy (bílé nebo šedé), brána a branka vedle štítu |
| chalupa | 1870–1969 | 9,2 × 6 | 3,1 | 6,5 | sedlová, taška | přízemní, hladká omítka, dva komíny |
| finsky | 1946–1960 | 8,4 × 6,4 | 3,3 | 6,8 | sedlová, taška | svislý dřevěný obklad, zděný sokl, krytý vchod |
| okal | 1968–1993 | 8,8 × 7,4 | 3,9 | 8,5 | strmá sedlová, eternit | vysoký sokl s garáží, štít obložený dřevem |
| bungalov | od 1994 | 9,8 × 7,6 | 2,8 | 5,1 | valbová, taška | přízemní, velký přesah střechy, francouzská okna |
| stodola | od 2013 | 6,6 × 8,8 | 2,9 | 6,9 | sedlová, plech, bez přesahu | prosklený štít, dřevo nebo bílá omítka |

### 2 – rodinný dům
| Podoba | Staví se | Šířka × hloubka | Zeď | Celkem | Střecha | Znaky |
|---|---|---|---|---|---|---|
| vilka | do 1918 | 8,6 × 7,2 | 4,4 | 7,6 | valbová s příčným štítem | cihlové nárožní kvádry, zdobená okna, plot na podezdívce |
| zahradni | 1919–1938 | 8,4 × 7 | 6 | 10,4 | strmá sedlová, vikýř | cihlové přízemí, světlé patro, okenice |
| bata | 1923–1948 | 8,2 × 7 | 6,2 | 6,5 | plochá | režné cihly, bílé rámy, bez plotu |
| funkcvila | 1928–1949 | 9,2 × 7 | 5,6 | 8 | plochá, terasa a nástavba | bílá omítka, pásová okna, trubkové zábradlí |
| dvouletka2 | 1946–1966 | 10,8 × 6,2 (dva domky) | 5,6 | 8,5 | sedlová, taška | břízolit, dva vchody |
| sumperak | 1966–1992 | 10 × 7 | 5,3 vzadu | 6,2 vpředu | nízká pultová, klesá dozadu | balkon přes celé patro, nad ním šikmý pás krytiny, zkosené boky s kulatým otvorem, garáž vlevo |
| katalog | 1993–2012 | 9,2 × 7,4 | 3,4 | 7,5 | sedlová s příčným štítem, střešní okna | pastelová omítka, garáž, balkon |
| kubus | od 2006 | 9,6 × 7,4 | 3,2 a 6,4 | 6,4 | plochá, panely | dvě posunuté krabice, velká skla, dřevěný obklad |

### 3 – dům s obchodem
| Podoba | Staví se | Šířka × hloubka | Zeď | Celkem | Podlaží | Znaky |
|---|---|---|---|---|---|---|
| mestansky | do 1869 | 8,2 × 9,6 | 7,2 | 12,7 (štít) | 2 + štít | podloubí se třemi oblouky, zvlněný štít |
| obchod19 | 1866–1918 | 9,8 × 9,4 | 11,2 | 14,6 | 3 | výkladec s markýzou, bosované přízemí, římsy |
| narodni | 1919–1930 | 9,6 × 9,4 | 11 | 15 | 3 | oblouky, kruhy a orámování ve dvou barvách (i žlutá s červenou), mansarda; sloupy z Kladna v kresbě chybí |
| funkcobchod | 1929–1949 | 10 × 9,6 | 11,6 | 13,4 | 4 | pásová okna, prosklené přízemí, markýza kolem domu |
| sorelaobchod | 1950–1961 | 10,2 × 9 | 10,6 | 13,8 | 3 | obloukové výklady, nárožní pilastry, štukové desky |
| prior | 1962–1991 | 10,6 × 9,6 | 9 | 10,5 | 2 | patro s kazetovým pláštěm přesahuje prosklené přízemí |
| postmoderna | 1992–2009 | 9,8 × 9,2 | 10 | 15,7 (věžička) | 3 + podkroví | válcová nárožní věžička s kuželem, pastelové barvy |
| soucasny3 | od 2008 | 10 × 9,4 | 9,8 | 12,5 | 3 + ustoupené | posunutá okna, skleněné balkony |

### 4 – činžovní a bytový dům
| Podoba | Staví se | Šířka × hloubka | Zeď | Celkem | Podlaží | Znaky |
|---|---|---|---|---|---|---|
| neorenesance | do 1899 | 10,4 × 10,4 | 15,4 | 18,5 | 4 | bosované přízemí, trojúhelníkové štítky nad okny, konzolová římsa |
| secese | 1899–1918 | 10,4 × 10,2 | 15,2 | 21 (báň) | 4 | nárožní arkýř s měděnou bání, štuk, zlaté detaily |
| cihlovy | 1919–1932 | 10,4 × 10 | 15 | 18,8 | 4 | cihlové pásy kolem oken, hranolový arkýř |
| funkccinzak | 1930–1949 | 10,4 × 9,8 | 15,4 | 18,1 | 5 + ustoupené | hladká omítka, trojdílná okna, řada balkonů |
| dvouletka | 1947–1955 | 11 × 7,8 | 12,6 | 16,2 | 4 | okrový břízolit, sedlová střecha, lehké balkony |
| sorela | 1951–1961 | 11 × 9,6 | 15,8 | 19 | 5 | štít jako na Věžičkách, kvádrované nároží, římsa |
| panelak | 1957–1974 | 11,4 × 7,6 | 14,9 | 17,2 | 5 | podlaží 2,8 m, viditelné spáry, barevné vložky, balkony |
| vezak | 1972–1994 | 9,8 × 9,4 | 20,1 | 22,8 | 7 | zapuštěné lodžie, barevná zábradlí, strojovna výtahu |
| bytovy90 | 1993–2009 | 10,4 × 8,8 | 12 | 15,8 | 4 + podkroví | mansarda s vikýři, garáže v přízemí |
| soucasny | od 2006 | 10,6 × 9,6 | 17,3 | 20,3 | 6 + ustoupené | lodžie se sklem, úzká vysoká okna |

### 5 – kostel a veřejná stavba
| Podoba | Staví se | Loď (šířka × hloubka) | Věž (půdorys, výška) | Znaky |
|---|---|---|---|---|
| kostelbaroko | do 1849 | 5,8 × 9 | 3,8 × 3,8, celkem 23,2 | bílé lizény, hodiny, měděná cibulová báň |
| novogotika | 1850–1919 | 6,2 × 8,4 | 4 × 4, celkem 25,4 | režné cihly nebo kámen, lomená okna, opěráky, jehlan |
| husuvsbor | 1920–1949 | 6,6 × 7,6, čtyři stupně 7–10,9 | 3,2 × 2,4, výška 20,8 | loď po stupních stoupá dozadu, horní díl věže ustupuje, sklobetonový pás, žaluzie zvonů, široký portikus s nápisem |
| kulturak | 1950–1990 | 10,4 × 7,8, výška 7,2 | sál 6 × 4,6, výška 12 | prosklené průčelí, mozaika na boku, stožáry |
| novykostel | od 1990 | kruh Ø 8,6, výška 9 | dva pilíře, 21,4 | oválná loď, zvony mezi pilíři |

Kostely a věžáky jsou proti skutečnosti zmenšené, aby se vešly na jedno pole (12 × 12 m) a nezakrývaly okolí. Skutečný kostel ve Vršovicích má věž 56 m, skutečné paneláky až 15 podlaží. Pro 3D model stačí vzít rozměry z tabulky; větší měřítko by muselo dostat více polí.

## Napojení pro 3D

Háček `view3d.house(ctx, type, h, h2, x, y, look)` v `src/renderer.js` dostává jako poslední údaj
`look = { style, year, v, flip }`: označení podoby z první tabulky, rok stavby, barevnou variantu 0–2 a otočení průčelí (ne = k +y, vlevo dole; ano = k +x, vpravo dole).
