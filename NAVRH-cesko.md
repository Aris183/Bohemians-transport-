# Návrh: česká města, Praha, hrady, krajina

Podklad pro stavbu, nic z toho není naprogramované. Stav 24. 12. 2026. Rozhodnutí autora: **z průmyslu se zatím nepřidává nic, jen pískovna, a ta až úplně nakonec** (oddíl E je proto krátký).

## Jak číst údaje
- **Zdroje se nepodařilo otevřít.** Česká Wikipedie 24. 12. večer odmítla všech 6 povolených pokusů (429, příliš mnoho dotazů). Skutečné údaje jsou proto **z obecné znalosti, neověřené**. Stránky v závorkách [takto] říkají, **kde údaj ověřit**, ne odkud pochází; i přesný název stránky je potřeba zkontrolovat.
- Ověřené dříve a převzaté z repozitáře je označené **✔** (`NAVRH-noviny-data.md`, `NAVRH-fotky-domu.md`).
- **Rozměry pro hru, barvy, hustoty, ceny a počty lidí jsou návrh**, ne měření. Než se roky a výšky objeví v textech hry, musí se ověřit; samotnému tvaru modelu to nevadí.
- Měřítko: **1 pole = 12 m, 1 hladina = 4,9 m**. Výšky jsou v metrech nad plošinou.

## Co jsem našel ve hře (důležité pro pořadí prací)
1. **3D svět nezná doby domů.** `houseart.js` má 36 podob podle roku, ale používá je jen stará 2D mapa. 3D (`houseModel` v `src/cabtown.js`) má 5 typů po 3 barvách, takže rok stavby ani český ráz není vidět. Největší přínos pro vzhled.
2. **Ve 3D chybí dobytek a ohrady.** Rozvržení pastvin už je (`src/fields.js`), zvířata (`herd`) kreslí jen 2D.
3. Pole jsou jen do 4 polí od farem, zbytek krajiny je prázdná tráva.
4. Město je kříž ulic s bočními po 3 polích, bez náměstí. Kostel dostane při založení jen `kind` 2 a 3, vesnice a městys ne.
5. Cestující mají za cíl jen města (`passengers.js`), hrad jako cíl potřebuje malé rozšíření.

---
## A. MĚSTA

### Společná pravidla
- Město dostane záznam `t.sq = { plan, x, y, w, h, ax }`. Uvnitř náměstí je nová stavba 1×1 `B.PLAZA`: růst města ji obejde, hráč ji nezastaví. Bourání zatím zakázat.
- Kolem náměstí vede ulice města (hodnota 2), na ní jdou stavět průjezdné zastávky jako dnes. **Náměstí nikdy neleží v ose průjezdu**: hlavní ulice ústí do jeho rohů nebo stran okružní ulice.
- Náměstí musí ležet v rovině. Když se nevejde, zkusí se menší vzor a nakonec dnešní kříž. Výběr místa (`findSite`) proto přidá podmínku roviny pro náměstí i s ulicí kolem.
- Platí **jen pro nové mapy**. Starým hrám se náměstí nedostaví, aby nic nezbouralo hráči.
- Veřejné stavby jsou `house` typ 5 (nikdo v nich nebydlí). Podobu určí nové pole `t.pub = [{ x, y, look }]`; typy domů 6 a 7 nechat volné. Změna uloženého formátu: `VERSION` + 1, chybějící `sq` a `pub` = prázdné.

### Pět vzorů půdorysu
Značky: `R` ulice, `.` náves nebo náměstí, `K` kostel, `V` radnice, `D` dům, `r` rybník.

| Vzor | Předloha | Pro velikost | Náměstí ve hře | Skutečnost |
|---|---|---|---|---|
| **1 Náves** | Holašovice, jižní Čechy [Holašovice] | vesnice (r 3) | 2×4 pole (24 × 48 m), kolem ulice | velká podlouhlá travnatá náves, štíty statků k ní, uprostřed kaplička a rybník |
| **2 Ulicovka** | běžná silniční nebo potoční ves [Vesnice] | vesnice (r 3), v kopcích | žádné; u ulice 1 pole s kapličkou | domy podél jedné cesty, zahrady dozadu |
| **3 Čtvercové náměstí** | České Budějovice [Náměstí Přemysla Otakara II.] | město (r 7) 3×3; velké město (r 10) 4×4 pole | 36 × 36 až 48 × 48 m, pravidelná síť ulic | asi 133 × 133 m, uprostřed Samsonova kašna, dokola podloubí |
| **4 Protáhlé náměstí** | Telč, Litomyšl [Telč], [Smetanovo náměstí (Litomyšl)] | městys (r 5) 2×5; město (r 7) 2×7 polí | 24 × 60 až 24 × 84 m, ulice po obou delších stranách | Telč do klínu, Litomyšl dlouhá, mírně prohnutá, asi 500 m |
| **5 Horní a dolní město** | Tábor, Kutná Hora, Český Krumlov [Tábor], [Kutná Hora] | město a velké město u svahu nebo vody | nahoře náměstí 3×3, dole druhé 2×3 u řeky, spojené jednou klikatou ulicí | nahoře náměstí a kostel nebo hrad, dole mlýny a řemeslníci |

```
1 Náves (r 3)          3 Čtvercové (r 7)         4 Protáhlé (r 5)
 D D D D D D            D D D D D D D            D D D D D D D
 R R R R R R            D R R R R R D            R R R R R R R
 D R . . . R D          D R . . . R V            D R . . . . . R D
 D R . r K R D          K R . o . R D  o kašna   D R . o . + . R D  + sloup
 R R R R R R            D R . . . R D            R R R R R R R
 D D D D D D            D R R R R R D            D D V D D K D
                        D D D D D D D
```
Náčrtky ukazují uspořádání, ne přesný počet polí. Kaplička stojí na poli `.`, rybník ve vesnici je jen ozdoba na poli náměstí (**ne** `T.WATER`, aby nepletl lodě, mosty a studny).

**Výběr:** vesnice 60 % vzor 1, jinak 2. Městys vzor 4. Město 50 % vzor 3, 30 % vzor 4, 20 % vzor 5. Velké město 60 % vzor 3, 40 % vzor 5. Vzor 5 jen tam, kde je do 6 polí rozdíl aspoň 2 hladiny, jinak vzor 3. Jména drží charakter: Telč a Litomyšl vždy vzor 4, České Budějovice vzor 3, Tábor, Kutná Hora a Český Krumlov vzor 5.

**Stavba v kódu:** `src/squares.js` s čistou funkcí `planTown(kind, name, rng)`, která vrátí seznam polí (ulice, náměstí, vyhrazená pole pro kostel a radnici). `buildTown` ho položí místo prvního kříže a boční ulice po 3 polích pokračují od okružní ulice.

### Prostředek náměstí
| Prvek | Kde | Tvar (m) |
|---|---|---|
| Kašna | město vždy, městys 50 % | osmihranná nádrž průměr 5, výška 0,9, voda `#6f9fb0`; dřík 0,5 × 2,2; postava jako 2 kvádry; kámen `#b8ae98` |
| Morový (mariánský) sloup | město 60 %, městys 40 % | 3 stupně 3 → 1,8, podstavec 1,4 × 2, sloup 0,5 × 6, zlatá socha 1,2; celkem asi 9. V Olomouci je sloup Nejsvětější Trojice asi 35 m [Sloup Nejsvětější Trojice v Olomouci] |
| Dlažba | celé náměstí | `#a79f8e`, u obrubníku světlejší pruh |
| Náves | vesnice | tráva, kaplička, 2–3 lípy, rybníček |
| Lípy a lavičky | všude | 2–6 stromů z dnešních instancí po obvodu, **ne** před radnicí |
| Od 1960 | město | část plochy asfalt `#77787a` a 4–6 stojících aut; od 1995 zpět dlažba a stromy |

Obsah podle data (jeden sloučený model na město): trhy v sobotu, v prosinci strom 9 m a 4 stánky.

### Domy kolem náměstí
Řadové, **přesně 12 m na šířku od hranice k hranici**, bez zahrady a plotu. Jedno pole = dvě úzké fasády po 6 m, každá v jiné barvě a s jiným štítem. Vyplní dojem historického města nejlevněji ze všeho.

| Doba stavby | Podoba | Výška okapu / štítu | Znaky |
|---|---|---|---|
| do 1700 | renesanční (Telč) | 7 / 11 | podloubí: 2 oblouky na fasádu, hloubka 3; stupňovitý nebo obloučkový štít |
| 1700–1849 | barokní | 7,5 / 12 | podloubí, zvlněný štít s volutami, šambrány kolem oken |
| 1850–1918 | historismus a secese | 11 / 13 | rovná římsa, 3 podlaží, výkladec místo podloubí, občas nárožní věžička |
| 1919–1949 | funkcionalismus | 11 / 11 | plochá střecha, pásová okna, prosklené přízemí |
| 1950–1989 | sorela, od 1962 obchodní středisko ✔ | 10 / 11 | **nejvýš 1–2 pole na náměstí** |
| od 1990 | oprava starého | jako původní | čistší a sytější barvy, reklamní štíty |

Pravidlo: pole u náměstí se při založení postaví jako staré (rok 1600–1880) a **růst je nepřestavuje na paneláky**; přestavba smí změnit nejvýš každé čtvrté pole. Podloubí mají vzory 3 a 4, vesnice nikdy.

**Barvy fasád** (střídat, dva sousedé nikdy stejní): okrová `#e3c27a`, krémová `#efe3c2`, lososová `#e2a98c`, světle zelená `#c3cfa6`, šedomodrá `#b9c6cc`, růžová `#dcb4ac`, cihlově červená `#b9674d` (vzácně). Šambrány a římsy `#f6f0e0`, sokl `#8f8778`. V letech 1950–1989 násobit barvy zhruba 0,82 a posunout do šedé (oprýskané fasády).
**Střechy:** pálená taška `#a84f35` a `#b8623f`, stará `#8a4a38`, břidlice nebo plech `#5b5e62`, měděnka na věžích `#5f8f7a`, roubenky šindel `#6a5844`.

### Radnice a kostel
| Stavba | Kde | Pole | Hmoty (m) |
|---|---|---|---|
| Radnice s věží | město a větší, strana náměstí | 1×1, velké město 2×1 | blok 12 × 10 × 9, sedlová střecha 4, uprostřed průčelí věž 4 × 4 × 20, hodiny na 4 stranách, měděná báň a hrot 6; celkem 26 |
| Radnice malá | městys | 1×1 | dům s okapem 7, věžička 2 × 2 na hřebeni, celkem 14 |
| Kostel gotický | město a větší, **za** rohem náměstí | 2×1 | loď 18 × 9 × 9, strmá střecha 8, opěráky jako 4 kvádry na bok, věž 5 × 5 × 22 a jehlan 12; celkem 34 |
| Kostel barokní | městys, polovina měst | 1×1 | dnešní model kostela (19,5 m), místo jehlanu cibule ze 3 komolých jehlanů, barva `#e8cf8f` a bílá |
| Kaplička se zvoničkou | vesnice | 1×1 náměstí | 4 × 5 × 3,5, sedlová střecha 2, věžička 1,2 × 1,2 do 8; bílá, červená střecha [Kaplička] |

Synagogu, poštu nebo školu nedělat zvlášť: stačí dům s jiným štítem.

### Vesnice
| Stavba | Od roku | Tvar | Poznávací znak |
|---|---|---|---|
| Statek ve stylu selského baroka | 1820 ✔ | dva štíty 6 m + brána mezi nimi; 12 × 12 × 7 | zvlněné bílé štíty k návsi (Holašovice ✔ viděno) |
| Hospoda | vždy | 10 × 8, okap 4, polovalbová střecha | vývěsní štít, 2 stoly a slunečník venku |
| Hasičárna | asi 1880 | 6 × 7 × 3,5 + věž na sušení hadic 2 × 2 × 9 | červená dvoukřídlá vrata, prosklený vršek věže [Hasičská zbrojnice] |
| Sokolovna | 1905–1938 | sál 11 × 11, okap 7, plochá nebo nízká střecha | vysoká okna, červený nápis jako pruh; jen městys a větší vesnice [Sokolovna] |
| Kulturní dům | 1950–1989 ✔ | podoba už je v `houseart.js` | |
| Požární nádrž | 1950 | 6 × 8, betonový okraj, zelená voda | místo rybníčku v části vsí |

Vesnice dostane kapličku a hospodu vždy, hasičárnu při 8 domech, sokolovnu při 14.

### Panelová sídliště
- Jen město a velké město, **od 1957** (první G57 ✔), okraj města `d > 0,65 r`. Nikdy u náměstí.
- Blok 2–4 polí za sebou = jeden dlouhý dům 24–48 × 11 m, 8 podlaží = 22,4 m (podlaží 2,8 m ✔), věžák 12 × 12 × 34 (12 podlaží). Mezi řadami 1 pole trávníku s prolézačkou a klepadlem na koberce.
- Barvy: do 1995 šedá `#b5b2aa` s okrovým nebo modrým pruhem; od 1995 se domy postupně zateplí (pastelová žlutá, zelená, oranžová). Změna barvy podle roku **hry** je levná a hezky ukazuje čas.
- Pravidla se nemění: jsou to dál domy typu 4.

### Postup a hlídání výkonu
1. **A1** převést podoby domů podle roku do 3D zjednodušeně: společný stavitel (kvádr + střecha + štít + mřížka oken), pro každou podobu jen parametry, do 60 trojúhelníků zblízka, okna jako barva plochy, v dálce kvádr se střechou. 2. **A2** náměstí a řadové domy. 3. **A3** radnice, kostely, kašna, sloup. 4. **A4** vesnické stavby. 5. **A5** paneláky.

Vše patří do sloučené geometrie bloku krajiny (`chunks.js`), žádné nové materiály ani samostatné objekty. Nová data (`sq`, `pub`, pole `PLAZA`) musí být i v podpisu bloku a 2D `chunkSig()`.

---
## B. PRAHA

- **Vždy první město, jméno „Praha“**, na každé nové mapě s městy. Při volbě Města „Žádná“ doporučuji Prahu nestavět (hráč chtěl prázdnou mapu); autor může rozhodnout jinak.
- Velikost: vždy velké město, r 10 (mapa 64) nebo r 12 (128 a 256). Místo se hledá s předností u vody do 5 polí a se svahem poblíž, spíš uprostřed mapy. `TOWN_R_MAX` je 16.
- Dva středy: Staroměstské náměstí 3×3 (střed města) a Hradčany 5–9 polí od něj, nejlépe přes vodu a na vyšším místě.

**Výšky:** skutečné by přerostly mapu. Do 20 m 1 : 1, nad to přidat 30 % zbytku; stavby nad 100 m zastropovat na 60 m. U Prahy tak zůstane pořadí, kdo je vyšší. **K ověření při stavbě:** letadla létají ve 3–4 polích výšky, takže se podívat, zda neprolétají věžemi; Žižkovský vysílač případně dát stranou od letiště.

| Prvek | Skutečnost (ověřit na) | Pole | Zjednodušený tvar ve hře (m) |
|---|---|---|---|
| **1 Hradčany se sv. Vítem** | hlavní věž asi 97 m, západní asi 82 m [Katedrála svatého Víta, Václava a Vojtěcha]; dostavěno 1929 ✔ | 5×2 | plošina s kamennou zdí +5. Palác: dlouhý pás 58 × 9 × 12 ve tvaru L, světle žlutá `#e6d7a8`, šedá střecha, rytmus oken. Za ním katedrála: loď 34 × 11 × 16, střecha 7, opěráky jako 6 kvádrů na bok, **jižní věž 6 × 6 do 43 se zelenou bání**, **dvě západní věže s ostrými jehlany do 38**. Kámen `#8b8577` |
| **2 Týnský chrám** | dvě věže asi 80 m, každá trochu jiná [Chrám Matky Boží před Týnem] | 2×1 na východ od náměstí | loď 20 × 10 × 14, **dvě věže 5 × 5 × 26, jehlany do 38**, na každém 4 + 4 malé věžičky (kužel o 4 stěnách); černé jehlany `#2f3236`, zlatá špička. Před lodí řadový dům |
| **3 Staroměstská radnice** | věž asi 70 m, orloj z roku 1410 [Staroměstská radnice] | 1×1 na západ od náměstí | věž 6 × 6 × 28, jehlan se 4 věžičkami do 35, vedle dům 6 × 12 × 9. Orloj: dva kruhy pod sebou průměr 2,4, modrý a zlatý |
| **4 Karlův most** | asi 516 m dlouhý, 16 oblouků, stavba od 1357, 30 soch a sousoší [Karlův most] | jen vzhled | vzhled mostu, viz níže |
| **5 Prašná brána / mostecká věž** | asi 65 m [Prašná brána] | 1×1 | hranol 8 × 8 × 18, průchod 4 × 6, strmá střecha s hřebenem do 33, 4 rohové věžičky, tmavý kámen `#6f675a` |
| **6 Žižkovský vysílač** | 216 m, stavba 1985–1992 [Žižkovský vysílač] | 1×1 na východním okraji | 3 válce (průměr 2, dva do 38, jeden s hrotem do 60), 3 patra plošin: krabice 9 × 5 × 3 ve výškách 16, 26, 36; `#c9cdd0`. **Od 1985 staveniště s jeřábem, od 1992 hotový** |
| **7 Petřínská rozhledna** | asi 60 m, 1891 [Petřínská rozhledna] | 1×1 na kopci, kolem 6–10 ovocných stromů | příhradová věž: 4 nohy 9 → 3, 2 ochozy, do 32; `#6b5a48` |
| **8 Národní divadlo** | otevřené 1881 a 1883 [Národní divadlo] | 2×1 u vody | blok 22 × 11 × 13, **zlatý lem nad modrošedou klenutou střechou** do 20, lodžie s 5 oblouky |

Rezerva: Nuselský most (od 1973 ✔) jako vzhled silničního mostu, Tančící dům (asi 1996), chrám sv. Mikuláše na Malé Straně (zelená kopule), Národní muzeum. Ve vedlejších pražských kostelech stačí 3–4 dnešní kostely navíc (r 3–8, vzdálené od sebe aspoň 3 pole): **obraz „stověžaté Prahy“ udělá počet věží**, ne detail.

**Karlův most jako vzhled.** Doporučuji ho **nedělat jako překážku ani zvláštní stavbu**. Když je v Praze voda široká 2–8 polí, postaví generátor městu jeden silniční most (funguje jako ocelový, jde bourat jako ostatní) a nakreslí se kamenně: vozovka 6 m, oblouky po 12 m, pilíře s klínem 3 m, na každém pilíři oboustranně socha 2,2 m, na koncích mostecká věž (jen pokud je tam volné pole). Když most udělat nejde, Karlův most na mapě prostě není. Lodím stačí dnešní pravidla průjezdu pod mostem.

**Aby nezabíraly dopravu:** celkem asi 30 polí i s náměstím. Rozmisťují se po ulicích a před domy, nejsou v osách hlavních ulic a vždy zůstane aspoň 2 pole volného pásu ke kraji města ve třech směrech (nádraží, koleje). Ulice kolem náměstí průjezdná. Nejdou bourat, podniky a tratě je obejdou. Který prvek se nevejde, vynechá se v pořadí 8, 7, 5, 6; Hrad a Týn zůstávají vždy.
**Hra 1918–1929:** u Víta stojí lešení, od 1929 je hotový ✔. Levný a hezký detail; co přesně tehdy chybělo, je potřeba ověřit.

**Kód:** `src/praha.js` (umístění, čisté funkce, roky) a `lab/world3d/praha3d.js` (modely). Záznam `state.landmarks = [{ id, x, y, w, h, ang }]`, kód stavby `B.LANDMARK`. Cíl do 2 500 trojúhelníků celá Praha, v dálce jen hlavní hmoty (siluety věží vidět co nejdál).

---
## C. HRADY A ZÁMKY

| Typ | Předloha | Půdorys | Hmoty a výšky (m) | Barvy | Kde stojí |
|---|---|---|---|---|---|
| **1 Císařský hrad** | Karlštejn, založen 1348 [Karlštejn (hrad)] | 3×3, stoupá ve 3 stupních (0, +4, +8) | dole Studniční věž 5 × 5 × 12; uprostřed palác 22 × 9 × 12; výš Mariánská věž 8 × 8 × 16; nahoře **Velká věž 13 × 10 × 26**, valba, 4 nárožní arkýře; hradba 5. Ve skutečnosti asi 60 m | kámen `#c9b994`, střechy šedá břidlice `#59606a` | lesnatý kopec, ideálně nad řekou |
| **2 Zřícenina na dvou skalách** | Trosky [Trosky (hrad)] | 3×2 | dvě čedičové skály (nepravidelný 7stěn): vyšší 9 → 5 × 26 s hranolovou věžičkou 5 × 5 × 6 (**Panna**), nižší širší 11 → 7 × 18 s torzem zdi (**Baba**); mezi nimi zbytek zdi 3–5 | skála `#5d5a56`, zdivo `#a39a86` | osamocený vrch v polích, vidět zdaleka |
| **3 Hrad na kuželu** | Bezděz, 13. století [Bezděz (hrad)] | 3×2 | protáhlá hradba, **válcová věž průměr 8 × 24**, kaple 12 × 6 × 9 s vysokými okny, paláce bez střech | světlý kámen `#b0a68f` | nejvyšší kopec mapy, les po úbočí |
| **4 Královský hrad s kulatou věží** | Křivoklát [Křivoklát (hrad)] | 3×3 do trojúhelníku | **velká kulatá věž průměr 11 × 26, kuželová střecha do 34** (ve skutečnosti asi 42 m), tři křídla 7 × 10 kolem dvora | omítka `#d9c9a3`, taška `#8f4b38` | les, údolí potoka |
| **5 Vodní nebo skalní hrad** | Kost [Kost (hrad)] | 2×2 | **bílá lichoběžníková věž 10 × 9 × 22** s dřevěným patrem a valbou, nízká křídla 8, brána | `#d8cdb4`, dřevo `#6a4f38` | u rybníka nebo pískovcových skal |
| **6 Bílý zámek** | Hluboká, přestavba asi 1841–1871 [Hluboká (zámek)] | 3×3 + park 5×5 | obdélník s dvorem 34 × 26 × 11, **8 hranolových věží s cimbuřím**, hlavní 6 × 6 × 26, zimní zahrada ze skla | téměř bílá `#efece2`, zelené střechy `#6f8f80` | mírný kopec nad řekou nebo rybníkem, park a alej |
| **7 Zámek nad městem** | Český Krumlov [Český Krumlov (zámek)] | 4×1 na hraně svahu | palácový pás 44 × 9 × 12, **válcová malovaná věž průměr 7 × 16, na ní ochoz a zelená báň do 28** (ve skutečnosti asi 54 m), oblouky Plášťového mostu 3 × 12 | růžová a okrová věž `#d99c86`, taška `#a84f35` | **součást města** u vzoru 5 |

Pořadí stavby: 1, 2, 7, 6, 4, 3, 5. První čtyři mají úplně jiné siluety a stačí pro první verzi.
Drobné doplňky: vlajka na věži, cesta od brány (jen kresba, 2 pole), 3 stánky a parkoviště od 1960, v noci osvícení od elektrizace.

### Umístění
- Počet na nové mapě: 64 → 2, 128 → 4, 256 → 8, pokaždé jiný typ, dokud se nevyčerpají. Zhruba **každý třetí patří k městu** (typ 7; menší město dostane typ 5 nebo 1), ostatní aspoň 8 polí od města a 25 polí od sebe.
- Hledání: 200 náhodných míst, body za výšku nad okolím do 6 polí, les a vodu poblíž. Musí jít udělat plošina (`prepareSite` v `import.js`) a z jedné strany do 3 polí volná rovina na zastávku, aby linka vždycky šla postavit.
- Umisťují se **po městech, před podniky**. Nejdou zbourat ani koupit. Zabírají nejvýš 9 polí, park se kreslí jen na volnou trávu a stavba ho smaže.
- Jména: vymyšlená podle vzoru typu nebo skutečná? Doporučuji **skutečné jméno předlohy** (hráč ho pozná). Skutečná jména měst už hra také používá.
- Starší hry: doplnit při načtení nejvýš 2 na volná místa, nebo nic. Doporučuji nic.

### Turistická linka (co nejjednodušší)
Hráč postaví osobní zastávku do 3 polí od hradu a do města a pustí mezi ně **obyčejný autobus**. Nic nového se neučí.
1. `state.castles = [{ id, type, name, x, y, w, h, visit }]`. V trasách a na zastávkách má hrad **záporné číslo** cíle (−id), takže se neplete s městy. `townReach` vrátí hrad, když v dosahu není žádný dům; `townById` pro záporné číslo vrátí hrad.
2. **Město → hrad:** obsluhovaný hrad přidá turisty **navíc k běžným cestujícím** (dnešním linkám nic neubere). Za měsíc `základ × sezóna × min(1, obyvatelé v dosahu městské zastávky / 800)`. Při více městech se základ rozdělí mezi zastávky, nesčítá se.
3. **Hrad → město:** co autobus přivezl, přičte se k `visit`; po 3 dnech se tolik lidí objeví na zastávce hradu s cílem v obsluhovaných městech. Kdo přijel, musí i odjet, autobus jede plný oběma směry.
4. Turista platí dnešní jízdné (`paxBase + paxTile × vzdálenost`), žádná zvláštní sazba. Vlak a letadlo fungují samy stejnou cestou.

| Typ | Základ za měsíc | | Sezóna | Násobek |
|---|---|---|---|---|
| Karlštejn, Hluboká, Krumlov | 30 | | červen–srpen | 1,3 |
| Křivoklát, Kost | 20 | | květen, září | 0,9 |
| Bezděz, Trosky | 14 | | duben, říjen | 0,6 |
| | | | listopad–březen | 0,2 |

Období: do 1929 × 0,6, válka × 0,3, od 1960 × 1, po 1990 × 1,3.
**Výpočet na papíře (neměřeno):** 30 polí, velký hrad: jízdné 0,75 × (4 + 0,55 × 30) = 15 Kč (ceny 1918), 60 lidí měsíčně tam i zpět × průměr sezóny 0,66 → asi 600 Kč měsíčně hrubého. Autobus stojí 4 500 Kč, po provozu návratnost zhruba 1 rok, tedy v požadovaném rozmezí 0,5–2 roky. Před zapojením změřit `tools/measure-economy.js` (jeden autobus, 20 a 40 polí, celý rok).
Panel hradu: název, předloha, jedna věta historie (až po ověření), „letos navštívilo“, tlačítko na zastávku. Noviny: první turisté, rekordní sezóna.

---
## D. KRAJINA

Vše je **jen vzhled**: počítá se z polohy a semínka mapy, neukládá se, na zastavěném poli zmizí, nestojí nic zbourat. Rozšířit `fields.js` (stejný princip jako dnešní pole u farem).

| Prvek | Vzhled | Hustota | Pravidlo |
|---|---|---|---|
| **Políčka** do 1949 | úzké pásy 1×3 až 1×5 polí, sousedé různé plodiny, meze s keři | 45 % volné trávy do 8 polí od města, dál 20 % | barvy a měsíce z dnešního `YEAR` a `CROP` |
| **Velké lány** od 50. let | bloky 4×4 až 6×8 jedné plodiny, meze pryč | stejná plocha | kolektivizace; rozložení se změní 1. ledna, rozprostřít přes 1950–1960 po blocích mapy [Kolektivizace v Československu] |
| **Řepka** od 1995 | sytě žlutá `#e8cf2a` v květnu | 15 % lánů | okamžitě poznatelné Česko |
| **Louky** | světlejší tráva, v červnu a srpnu kopky (od 1990 kulaté balíky 1,4 m) | 15 % | u vody a ve svahu |
| **Pastviny** | ohrada z kůlů (0,12 × 1,2, dvě příčky), napajedlo, 1 strom | 1 na 12×12 polí + dnešní u farem | 6–9 polí, 4–8 zvířat |
| **Dobytek** | kráva: trup 1,6 × 0,6 × 0,7, hlava, 4 nohy, 1,3 vysoká; ovce menší | nejvýš 150 na mapě vidět | červenostrakatá `#a5532f` + bílá (český strakatý skot), od 90. let i černobílá; jedna instancovaná síť, občas 1 krok a sklonění hlavy, dál než 150 m nekreslit |
| **Remízky** | trs 5–9 listnáčů a keřů na jednom poli uprostřed lánu | 1 na 40 polí | neobsahuje dřevo, není to `T.FOREST` |
| **Aleje** | ovocné stromy 4 m, v květnu bílé nebo růžové, po 6 m po obou stranách | 35 % úseků silnice mimo město delších než 6 rovných polí | jen strana, kde není stavba, kolej ani zastávka; 4 m od osy silnice; mizí při stavbě [Alej] |
| **Rybníky** | nepravidelná hladina 3×3 až 5×4, hráz s duby, rákos, lodička | 2 na 64×64 | skutečné `T.WATER` při tvorbě mapy, aby platila dnešní pravidla mostů; jen v nížině [Rožmberk (rybník)] |
| **Boží muka a křížky** | sloupek 0,5 × 0,5 × 2,4 se stříškou, bílý; nebo kříž 2,2 na kameni, vedle 1–2 lípy | u 20 % rozcestí mimo město, nejvýš 1 na 10 polí | roh pole mimo jízdní pruhy [Boží muka] |
| **Posed, seník, včelín, balíky** | 1–2 kvádry | po jednom na 20×20 | okraj lesa a louky |

**Aby nezdržovala stavbu:** nic z tabulky (kromě rybníků) se nezapisuje do mapy, hráč staví přes ně bez potvrzení a bez ceny. Při kladení silnice a kolejí krajinu pod náhledem nekreslit výrazněji než nyní.
**Aby nezdržovala výkon:** pole jen mění barvu a texturu už existujících dlaždic (0 trojúhelníků navíc). Stromy alejí a remízků jdou do dnešních instancí a počítají se do jejich stropu. Dobytek, ohrady a drobnosti mají 3 stupně podle kvality: nízká jen barvy polí, střední aleje a dobytek, vysoká vše. Cíl: na telefonu ztráta nejvýš 1 FPS proti dnešku na mapě 128.
**Pořadí:** 1. políčka po celé mapě, 2. ohrady a dobytek ve 3D (hotové rozvržení, chybí jen kresba), 3. aleje, 4. remízky, boží muka, 5. rybníky, 6. velké lány a řepka podle roku.

---
## E. PRŮMYSL (jen přehled, nic se teď nepřidává)

**Máme (18):** lesní těžba, pila, uhelný důl, elektrárna, lom, cihelna, farma, mlýn, železný důl, huť, továrna, studna, vodojem, chmelnice, pivovar, vinohrad, hraniční nádraží, jaderná elektrárna. Pivo, chmel, víno, uhlí a ocel už tedy české jsou.

| Typické pro Česko, chybí | Skutečný příklad (ověřit) | Hlavní období ve hře | Poznámka |
|---|---|---|---|
| Pískovna | Třeboňsko, okolí Suchdola nad Lužnicí | celé | **jediná schválená, nakonec** |
| Sklo a bižuterie | Moser Karlovy Vary, Kavalier Sázava, Jablonec | celé | nejsilnější kandidát, navazuje na písek |
| Porcelán a kaolin | Karlovarsko | celé | |
| Cukrovar a řepa | Dobrovice | celé, vrchol první republika | řepa už na polích roste jako ozdoba |
| Hnědé uhlí povrchově | Mostecko | od 50. let nejvíc | rypadlo, obrovská jáma |
| Vápenec a cement | Koněprusy (Čertovy schody), Čížkovice | celé | |
| Papír | Větřní, Štětí | celé | |
| Textil | Liberec, Náchodsko, Brno | do 90. let | |
| Obuv | Baťa, Zlín | 1918–1945 a dál jako Svit | |
| Automobily | Škoda Mladá Boleslav, Tatra Kopřivnice | celé | jde o jméno a vzhled dnešní Továrny |
| Minerální voda, lázně | Mattoni, Karlovy Vary | celé | |
| Kapři | Třeboň | podzim | lepší jako slavnost, viz F |
| Stříbro, uran | Kutná Hora, Příbram, Jáchymov | uran 1945–1991 | |
| Tužky, zápalky, klavíry | Koh-i-noor, Sušice, Petrof | celé | hezká jména pro Továrnu |

**Levná česká stopa bez nového podniku:** pojmenovat dnešní Továrnu a Huť podle nejbližšího města (Mladá Boleslav → automobilka, Zlín → obuv, Kladno → hutě) a dát jí jiný štít. Pravidla beze změny.

### Pískovna (až nakonec)
- 3×3 pole jako lom, rovina nebo nížina, od začátku hry. Zboží **písek**; protože sklárna nebude, odběratel je zatím **cihelna** (skutečné využití ve stavebnictví; ve hře náhrada kamene 1 : 1). Sklárna se později jen připojí.
- **Jáma s vodou** po stupních podle vytěženého množství: 0 = písčitá plocha s bagrem; 1 = tůň 1 pole; 2 = jezírko 2×2; 3 = jezero 3×3 a pláž; dál jen na dokoupených ložiscích. Voda `#4f9a9c`, světlý písčitý lem `#e0cf9c` 2 m, hromady písku, pás a třídička 9 m.
- **Loďka** od stupně 2: ponton 9 × 4 s kabinou a korečkovým ramenem, plovoucí potrubí na břeh. Jen ozdoba, pomalu krouží, 1 objekt na pískovnu.
- **Dokoupení ložiska:** v panelu „Koupit sousední pozemek“ se zvýrazní volná pole 3×3 těsně vedle (nejvýš 4). Cena zhruba čtvrtina ceny vylepšení na 2. úroveň a každé další o polovinu dražší (doladit měřením). Ložisko přidá těžbu +50 % základu a místo pro další jezero.
- Jezero je součást podniku (ne `T.WATER`), takže lodě, mosty a záplavy se ho netýkají. Uložit `m.lakes` a `m.mined`. Po vytěžení může ložisko zůstat jako jezero ke koupání s rákosem a dekou.

---
## F. NA CO AUTOR NEMYSLEL
Seřazeno podle poměru zábavy a pracnosti (odhad), nejlepší první.

| # | Nápad | Co to udělá | Práce |
|---|---|---|---|
| 1 | **Vlaková výpravčí a závory** | u průjezdu nádražím mávne plácačkou figurka v červené čepici, u nádraží květináče a cedule se jménem | malá |
| 2 | **Slavnosti podle kalendáře** | masopust, čarodějnice 30. dubna (hranice u vesnic), pouť s kolotočem, dožínky, sv. Martin, vánoční strom na náměstí. Město týden před tím chce víc lidí | malá až střední |
| 3 | **Výlov rybníka v říjnu** | rybník se vypustí, bahno, sítě a lidé; v prosinci kádě s kapry na náměstích | malá (vzhled) |
| 4 | **Turistické značky, rozhledny a chaty** | rozhledna na kopci je malý výletní cíl podle pravidel hradů (základ 8) | malá, až budou hrady |
| 5 | **Lázeňské město** | Karlovy Vary, Mariánské Lázně a Poděbrady dostanou kolonádu a párou zahalený pramen; hosté po celý rok | střední |
| 6 | **Vlastní vzhled podle jména města** | Pardubice zámek a perník, Plzeň věž a pivovar, Olomouc sloup, Hradec Králové bílá věž, Kutná Hora chrám sv. Barbory: vždy jedna stavba | střední, po jednom |
| 7 | **Výletní parní vlak** | v létě historická jízda na stávající trati, víc turistů u hradu | střední |
| 8 | **Trampové, houbaři a chatové osady** | od 20. let osada u řeky, v září postavičky s košíky u lesa, neděle večer plné vlaky do města | malá až střední |
| 9 | **Spartakiáda a sokolský slet** | v letech sletů (1932 ✔) a spartakiád (1960 ✔) dva týdny mimořádný nával do Prahy; odměna za přepravu | střední |
| 10 | **Přehrada na Vltavě** | v 50. letech hra oznámí stavbu; část údolí zatopí a hráč s předstihem překládá trať. Silný příběh | velká |

Drobnosti zdarma při jiné práci: komíny s čápem, králíkárny, prádlo na šňůře, tlampače na sloupech 1950–1989, billboardy po 1990, žluté telefonní budky.

---
## Doporučené pořadí celého balíku
1. **D1–D2** políčka a dobytek (levné, hned změní celou mapu). 2. **A1** domy podle doby ve 3D. 3. **A2–A3** náměstí. 4. **C** čtyři hrady, pak turistická linka. 5. **B** Praha (stojí na náměstích). 6. **A4–A5, D3–D6**. 7. F 1–3. 8. **Pískovna**.

Do Testovacího světa: po jednom vzoru města, všechny hrady vedle sebe, Praha a turistická linka. Nápověda: hrady a turisté, náměstí nejde zastavět, pole a dobytek jsou ozdoba.

## Rozhodnutí pro autora (doporučení je první)
1. Praha při volbě Města „Žádná“: nestavět / stavět vždy.
2. Hrady skutečným jménem / vymyšleným.
3. Staré uložené hry beze změny / dostanou 2 hrady.
4. Karlův most jako vzhled obyčejného mostu / samostatná nebouratelná stavba.
