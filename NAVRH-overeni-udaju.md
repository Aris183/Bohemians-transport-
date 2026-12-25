# Ověření údajů o vozidlech

Zdroj je jen česká Wikipedie. Texty stránek byly stažené 22. a 23. 12. 2026. Rychlost ve hře není skutečná rychlost: auta mají měřítko „Tatra 43 = 40 km/h“, letadla vzorec 0,22 · √(km/h ÷ 130), aby byla hra hratelná. Kapacita letadel je zhruba 3,5 · √(počet cestujících). Proto se porovnává **pořadí a poměr** modelů, ne holé číslo.

Závěr: **opraveno** = změna je v kódu, **sedí** = zdroj hru potvrzuje, **návrh** = jen doporučení, v kódu nic, **odhad** = zdroj se nepodařilo stáhnout nebo údaj neuvádí.

## 1. Lodě

Modely ve hře jsou obecné typy, ne konkrétní lodě. Ověřit jdou jen podle podobných skutečných lodí.

| Model | Údaj ve hře | Údaj ve zdroji | Odkaz | Závěr |
|---|---|---|---|---|
| Kolesový parník | prodej 1900–1969 | parník Praha 1865, Vyšehrad 1938, Vltava 1940; pozdější stavba ve stažených článcích není | [Vltava](https://cs.wikipedia.org/wiki/Parník_Vltava), [Vyšehrad](https://cs.wikipedia.org/wiki/Parník_Vyšehrad_(1938)), [Vltavská doprava](https://cs.wikipedia.org/wiki/Osobní_vodní_doprava_na_Vltavě) | opraveno: prodej 1900–1956, doplněn text |
| Osobní motorová loď | prodej od 1970 | dvoupalubové lodě Mír a Gladius 1957, Svoboda 1957–1958 | [Mír](https://cs.wikipedia.org/wiki/Mír_(loď,_1957)), [Gladius](https://cs.wikipedia.org/wiki/Gladius_(loď)), [Svoboda](https://cs.wikipedia.org/wiki/Svoboda_(loď)) | opraveno: prodej od 1957, doplněn text |
| Rychlost osobních lodí | parník 0,05, motorová 0,06 (poměr 0,83) | Vltava asi 16,5 km/h, Vyšehrad asi 17 km/h, motorové lodě 18 km/h (poměr 0,92–0,94) | tytéž stránky | návrh: parník 0,055 |
| Kapacita osobních lodí | parník 60, motorová 80 | Vltava 300 (původně 650), Vyšehrad 350, Mír 60, Gladius 77 osob | tytéž stránky | návrh: ve skutečnosti veze víc parník; prohození by obrátilo smysl nákupu novější lodi, proto neprovedeno |
| Nákladní parník | 1900–1949, 90 kusů | v roce 1922 dostala ČSPL 18 parníků a 189 člunů, náklad se tedy vozil hlavně v člunech; roky stavby, rychlost ani nosnost nejsou | [ČSPL](https://cs.wikipedia.org/wiki/Československá_plavba_labská) | odhad, doplněn text |
| Motorová nákladní loď | 1950–1969, 110 kusů | stavba prvních dvou začala ještě před druhou světovou válkou, rok dokončení ani nosnost nejsou | [ČSPL](https://cs.wikipedia.org/wiki/Československá_plavba_labská) | rok 1950 zdroji neodporuje; zbytek odhad |
| Tlačný remorkér | od 1970, 140 kusů | remorkér TR 500 s člunem do 1 230 t vozil uhlí do Chvaletic; rok začátku není | [Střední Labe](https://cs.wikipedia.org/wiki/Střední_Labe_(vodní_cesta)) | odhad, doplněn text |
| Rozměry (`shipart.js`) | délky lodí ve hře zkrácené kvůli úzkým řekám, parník o málo delší než motorová | Vltava 53,46 × 5,10 m (9,10 m přes kolesnice), Mír 25,5 × 4,67 m, Gladius 26,15 × 5,1 m | tytéž stránky | bez změny; poměr 2 : 1 by se do řeky nevešel |

## 2. Malá letadla a vrtulníky

| Model | Údaj ve hře | Údaj ve zdroji | Odkaz | Závěr |
|---|---|---|---|---|
| Aero Ae-45 | 1947–1961, 590 ks, rychlost odpovídá 250 km/h, 7,77 × 12,25 m | 1947–1961, 590 ks, cestovní 230 (Ae-45S) až 250 km/h (Ae-145), délka 7,54–7,77 m, rozpětí 12,25–12,27 m | [Ae-45](https://cs.wikipedia.org/wiki/Aero_Ae-45) | sedí, označeno jako ověřené (počet cestujících ve stránce v textu není, zůstává odhad) |
| Let L-200 Morava | výroba 1957–1966, 367 ks | 1957–1964, 361 ks | [L-200](https://cs.wikipedia.org/wiki/Let_L-200_Morava) | opraveno (i konec prodeje 1964) |
| | rychlost odpovídá 290 km/h | cestovní 256 km/h | | opraveno: 0,329 → 0,309. Návratnost viz níže |
| | 8 míst (Ae-45 má 7) | pilot a 3–4 cestující, stejně jako Ae-45 | | návrh: 7 míst; neprovedeno, letadlo by nebylo ničím lepší |
| | jedna kýlovka | dvojitá svislá ocasní plocha | | opraven tvar v `airart.js` |
| | 8,61 × 12,31 m | 8,61 × 12,31 m | | sedí |
| Let L-410 Turbolet | rychlost odpovídá 335 km/h | nejvyšší 335 km/h | [L-410](https://cs.wikipedia.org/wiki/Let_L-410_Turbolet) | sedí, z popisku zmizel „odhad“ u rychlosti; konec prodeje 2017 zůstává odhad |
| HC-2, Mi-1, Mi-2, Mi-8 | viz karta v depu | ověřeno už 22. 12. 2026 | karty ve hře | beze změny |
| Antonov An-2 | 1947–2002, přes 18 000 ks, 12 cestujících, rychlost odpovídá 180 km/h | 1947–2002, přes 18 000 ks, 12 cestujících, cestovní 185 km/h | [An-2](https://cs.wikipedia.org/wiki/Antonov_An-2) | sedí, označeno jako ověřené |
| | délka 12,4 m, rozpětí 18,18 m | 12,74 m, 18,18 m | | opravena délka v `airart.js` |
| Cessna 208 Caravan | „od 1984“, prodej od 1985 | první let 9. 12. 1982; rok začátku výroby ve stránce není | [Cessna 208](https://cs.wikipedia.org/wiki/Cessna_208_Caravan) | opraven popisek na první let 1982; rok prodeje zůstává odhad |
| | asi 9 cestujících, rychlost odpovídá 340 km/h | až 13 osob, nejvyšší 355 km/h | | opraven text; místa (12) ani rychlost se nemění |
| | 11,5 × 15,9 m | 12,67 × 15,88 m | | opraveno v `airart.js`. Počet kusů má na stránce značku „chybí zdroj“, proto nepřevzat |
| Eurocopter EC 135 | „od 1995“, prodej od 1996, rychlost odpovídá 250 km/h | první let 15. 2. 1994, zaveden 1. 8. 1996, přes 1 220 ks (2016), nejvyšší 259 km/h | [EC 135](https://cs.wikipedia.org/wiki/Eurocopter_EC_135) | opraven popisek a počet kusů, označeno jako ověřené; počet cestujících ve stránce není, zůstává odhad |

**Návratnost L-200** (měřeno sadou letišť, město 450 obyvatel, jedno letadlo, včetně dvou letišť): na 80 polí 10,3 → 10,0 roku, na 20 a 40 polí je linka ztrátová před změnou i po ní (zisk −417 → −914 Kč na 40 polích). Oprava tedy nic neposunula z meze 0,5–2 roky, malá letadla v ní s cenou letišť nebyla ani předtím.

## 3. Nákladní auta a autobusy

Roky výroby ve hře souhlasí u všech modelů. Odkazy: [Praga L](https://cs.wikipedia.org/wiki/Praga_L), [Tatra 43](https://cs.wikipedia.org/wiki/Tatra_43), [27](https://cs.wikipedia.org/wiki/Tatra_27), [111](https://cs.wikipedia.org/wiki/Tatra_111), [138](https://cs.wikipedia.org/wiki/Tatra_138), [148](https://cs.wikipedia.org/wiki/Tatra_148), [815](https://cs.wikipedia.org/wiki/Tatra_815), [24](https://cs.wikipedia.org/wiki/Tatra_24), [Praga NDO](https://cs.wikipedia.org/wiki/Praga_NDO), [706 RO](https://cs.wikipedia.org/wiki/Škoda_706_RO), [706 RTO](https://cs.wikipedia.org/wiki/Škoda_706_RTO), [ŠM 11](https://cs.wikipedia.org/wiki/Karosa_ŠM_11), [B 731](https://cs.wikipedia.org/wiki/Karosa_B_731), [B 931](https://cs.wikipedia.org/wiki/Karosa_B_931), [Citaro](https://cs.wikipedia.org/wiki/Mercedes-Benz_Citaro).

| Model | Výroba | Rychlost: hra → zdroj (km/h) | Náklad nebo místa: hra → zdroj | Závěr |
|---|---|---|---|---|
| Praga L | 1912–1936 | 37 → neuvedeno | 18 → neuvedeno | roky sedí, zbytek odhad |
| Tatra 43 | 1929–1936 | 40 → 60 | 20 → 1,5 t | sedí; doplněno 1 121 ks |
| Tatra 27 | 1930–1946 | 46 → neuvedeno | 22 → 2,5–3 t | sedí |
| Tatra 111 | 1942–1962 | 51 → 75, později 62 | 25 → 8–10,3 t | sedí |
| Tatra 138 | 1959–1971 | 57 → 71,6 | 28 → 12 t | sedí; počet kusů si ve stránce odporuje, proto nedoplněn |
| Tatra 148 | 1972–1982 | 63 → neuvedeno | 30 → 12 t v textu, 16 t v tabulce | sedí; doplněno 113 647 ks |
| Tatra 815 | 1983–2025 | 66 → neuvedeno | 33 → až 35,5 t | sedí |
| Tatra 24 (autobus) | 1929–1939 (tabulka uvádí 1928) | 40 → 45 | 30 → neuvedeno | sedí |
| Praga NDO | 1938–1948 | 43 → neuvedeno | 32 → 42 sedících nebo 65 celkem | sedí |
| Škoda 706 RO | 1947–1958 | 46 → neuvedeno | 34 → 22–43 k sezení | sedí; doplněno „přes 13 000 ks“ |
| Škoda 706 RTO | 1958–1972 | 51 → 65 (městský) | 38 → 63 až 97 | sedí; doplněno „přes 14 451 ks“ (bez dalších závodů) |
| Karosa ŠM 11 | 1964–1981 | 57 → neuvedeno | 40 → 29 + 67 = 96 | sedí; asi 9 900 ks doplněno do textu |
| Karosa B 731 | 1981–1996 (sériově od 1982) | 60 → neuvedeno | 44 → 31 + 59 až 63 | sedí; doplněno 4 909 ks |
| Karosa B 931 | 1995–2002 | 63 → neuvedeno | 46 → 31 + 63 = 94 | sedí; doplněno 338 ks. Ve hře se prodává do 2004, aby navázalo Citaro |
| Mercedes-Benz Citaro | od 1997 | 66 → neuvedeno | 50 → 26–40 + 65–79 | sedí |

Poměr nosností je ve hře schválně stlačený (skutečný rozdíl Tatry 43 a 815 je přes dvacetinásobek). **Návrh, neprovedeno:** přiblížení by znamenalo přepočítat ceny všech aut, jinak návratnost vyjede z meze 0,5–2 roky.

## 4. Tvary aut a autobusů ve 3D

Poloha náprav a počet dveří autobusů jsou z rozměrů a popisu na stránkách výše. Porovnání s fotkou se podařilo jen u tří modelů, server s obrázky většinu dotazů odmítl (chyba 429).

| Model | Ve hře dřív | Ve zdroji | Závěr |
|---|---|---|---|
| Tatra 27 | úzká kapota nad přední nápravou, šikmá zaoblená kabina | [fotka `Tatra T27.jpg`](https://cs.wikipedia.org/wiki/Soubor:Tatra_T27.jpg): chladič se svislými lamelami daleko před nápravou, hranatá kabina se dvěma skly; text: mezi kapotou a kabinou je velký díl s nádrží | opraveno. Fotka je hasičská úprava, délka a rozvor zůstávají odhad |
| Tatra 138 | vodorovné lamely, jednobarevná cihlová | [fotka z muzea v Kopřivnici](https://cs.wikipedia.org/wiki/Soubor:Kopřivnice_-_Muzeum_nákladních_automobilů_Tatra,_Tatra_138_obr01.jpg): oválná mřížka se svislými lamelami, tyrkysová se světlými blatníky a střechou, blikače na blatnících, velké dělené sklo | opraveno. Na fotce je sklápěč, hra má valník |
| Karosa ŠM 11 | celý spodek červený, jedno světlo na straně | [fotka vozu 7135](https://cs.wikipedia.org/wiki/Soubor:Střešovice,_Karosa_ŠM_11,_levá_přední_strana.jpg): krémové čelo, mřížka, dvojice kulatých světel, červený nárazník a pás pod okny | opraveno |
| Karosa ŠM 11 | nápravy 2,60 a 8,10 m od čela, přední dveře dvoukřídlé | přední převis 2,22 m, rozvor 5,5 m; přední dveře trojkřídlé, ostatní čtyřkřídlé; dělené čelní sklo | opraveno |
| Škoda 706 RO | přední náprava 2,35 m od čela, troje dveře | převis 1,41 m, rozvor 5,4 m; dvoje čtyřkřídlé dveře, vlevo dvířka řidiče | opraveno; přesná poloha dveří je odhad |
| Škoda 706 RTO | přední náprava 2,35 m od čela, troje dveře | převis 1,57 m, rozvor 5,45 m; dvoje dvojkřídlé dveře, vlevo dvířka řidiče | opraveno; přesná poloha dveří je odhad |
| Karosa B 731 | dělené čelní sklo, čtyřkřídlé dveře, převis 2,65 m | dělené okno zmizelo právě u B 731; troje dvoukřídlé dveře, přední užší; převis 2,29 m | opraveno |
| Karosa B 931 | převis 2,75 m | převis 2,355 m, rozvor 5,6 m, troje dvoukřídlé dveře | opraveno |
| Mercedes-Benz Citaro | převis 2,72 m | převis 2,805 m, rozvor 5,9 m | opraveno |
| Praga NDO | motor pod kapotou před karoserií, dvoje dveře | motor pod kapotou mimo interiér; dvoudveřové vozy pro Prahu měly dveře na obou koncích | sedí podle textu, bez fotky |
| Tatra 43, 111, 148, 24 | rozměry ze stránek | rozměry sedí, fotka se nestáhla | tvar zůstává odhad |
| Praga L, Tatra 815 | – | rozměry na stránce nejsou, fotka se nestáhla | tvar i rozměry zůstávají odhad |

### Kontrola 25. 12. 2026 (0.194), bez fotek

Commons dvakrát odpověděly chybou 429, takže se **nestáhla ani jedna fotka** a žádný tvar tím není nově ověřený. Modely byly jen prohlédnuté ve hře ze čtyř stran a opravily se vady, které jsou vidět i bez předlohy.

| Model | Vada | Závěr |
|---|---|---|
| Tatra 24, 43, 111, Praga NDO | nárazník visel před vozem bez držáku | opraveno, dvě konzoly k rámu (`t.bumper` v `road.js`). Tvar a poloha konzol jsou odhad |
| Škoda Perun | šikmý spodní okraj čelního skla byl složený ze zubatých pruhů | opraveno, jeden hladký oblouk (`drop` u `t.decal`). Průběh oblouku je odhad |
| Praga L, Tatra 148 a 815, Škoda 706 RO a RTO, Karosa B 731 a B 931, Citaro, SOR EBN 10,5, E'City, Tesla Semi | žádná zjevná vada | beze změny, **tvar, maska, světla a barvy neověřené** |

Soubory na Commons vybrané jen podle názvu, **neprohlédnuté**: `Lešany - vojenské muzeum, Praga L, 2024-08, obr01.jpg`; `Tatra 43.JPG`; `Tatra T24 bus.jpg`; `Brno, Řečkovice, depozitář TMB, Tatra 111 C (01).jpg`; `Tatra 148 valnik.jpg`; `Kopřivnice - Muzeum nákladních automobilů Tatra, Tatra 815 S1, obr01.jpg`; `PragaNDOVysokéMýto2009II.JPG`; `Brno, Řečkovice, depozitář TMB, Škoda 706 RO č. 22 (02).jpg`; `Ostrava, Škoda 706 RTO (1).jpg`; `Lešany, Vojenské muzeum, Karosa B 731.JPG`; `Karosa B 931 number 7458 in Brno.jpg`; `Pisek Citaro.jpg`. Pro elektrická vozidla se soubory ještě nehledaly.

## 5. Co zbývá

- Fotky pro Pragu L, Tatry 43, 111, 148, 815 a 24, Pragu NDO, Škodu 706 RO a RTO, Karosy B 731 a B 931 a Citaro. Názvy souborů jsou v `NAVRH-fotky-modelu.md`.
- Nákladní lodě: roky, rychlost a nosnost (české články o konkrétních typech se nepodařilo najít).
