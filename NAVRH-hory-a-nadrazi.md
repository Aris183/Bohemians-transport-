# Návrh: hory a rozhledny, Lednicko-valtický areál, nádraží, silničáři, loděnice

Stav: **návrh; z něj jsou hotové nádražní budovy (E4, verze 0.278) a bójky s loděnicí (C5, 0.273) a na ukázku Sněžka s lanovkou (0.279).** Čísla pro stavbu (polohy, výšky, rozměry, barvy) jsou v `NAVRH-hory-a-nadrazi.json`.

Značky: **[W]** = přečteno na cs.wikipedia.org 31. 12. 2026, **[V]** = jen z výsledků vyhledávače (stránka sama nebyla otevřená), **[měřeno]** = spuštěno ve hře nebo spočítáno z jejích dat, **[odhad]** = neověřeno.

## Přehled a doporučené pořadí

| Bod | Doporučení | Velikost | Rozehrané hry |
|---|---|---|---|
| E2 hory | zvednout vybrané vrcholy až po vytvoření mapy | malá | beze změny, hory jen v nové hře |
| C5 bójky, loděnice | nejdřív bójky, pak samostatná loděnice | střední | beze změny, staré přístavy prodávají lodě dál |
| E4 nádraží | 5 budov podle roku, jen vzhled | střední | budova přibude i u starých nádraží |
| E2 rozhledny a lanovka | 14 rozhleden s výhledem, pak lanovka na Sněžku | střední | jen v nové hře |
| E3 Lednice a Valtice | město Valtice a 4 stavby | střední | jen v nové hře |
| E1 silničáři | jen vzhled, bez vlivu na provoz | malá | projeví se hned |

---

## E2 Hory

### Co je na mapě dnes [měřeno]
Hra neukazuje nadmořskou výšku, ale **výšku nad nejbližší řekou**, a má strop **14 hladin**. Jedna mapa pro každý terén, semínko 4242. Číslo je nejvyšší bod do 5 polí od skutečného vrcholu.

| Vrchol | m n. m. | Česko 1024 | Československo 2048 | Je poznat? |
|---|---|---|---|---|
| Sněžka | 1603 | 14 | 14 | **ne**: do 10 polí je ve stejné výšce 116 z 317 bodů (Československo 243) |
| Praděd | 1491 | 14 | 14 | **ne**, stejná plošina (85 a 233 bodů) |
| Lysá hora | 1323 | 12 | 13 | ano, samostatná špička |
| Boubín | 1362 | 12 | 14 | středně |
| Kleť | 1084 | 13 | 12 | ano |
| Ještěd | 1012 | 10 | 11 | ano, stojí na něm i stavba |
| Kraví hora | 953 | 9 | 10 | ne, plochý hřbet |
| Vysoká (Novohradské hory) | 1034 | 9 | 10 | ne |
| Říp | 459 | 3 | 3 | sotva |
| Gerlach | 2654 | není na mapě | 14 (Slovensko 14) | **ne**: do 10 polí je všech 317 bodů stejně vysoko |

Hory tedy na mapě **jsou, ale nejvyšší z nich mají uříznutý vršek**. Nejhorší jsou Tatry: v mapě jsou jen vysoká rovina.

### Jak vysokou horu jde udělat
Sousední body se smějí lišit nejvýš o 1 hladinu (4,9 m na 12 m pole, asi 22°). Hora vyšší o 10 hladin tak potřebuje kolem dokola aspoň 10 polí. Aby na ní šla vést cesta, je lepší mírnější svah, asi 3 hladiny na 4 pole. Sněžka s 23 hladinami pak sahá asi 26 polí od vrcholu.

### Varianty
| | A: zrušit strop v datech | B: upravit kopce v datech | **C: zvednout vrcholy až po vytvoření mapy (doporučuju)** |
|---|---|---|---|
| Jak | hladina podle výšky dál, i nad 14 | přidat kopce do `cesko2data.js` | poslední krok generátoru zvedne okolí vrcholů, stavbám, cestám a vodě se vyhne |
| Sněžka | 16, vedlejší Luční hora 17 (vyšší než Sněžka!) | 23 | 23 |
| Města | beze změny [měřeno] | některá se posunou (Liberec, Třeboň, Český Krumlov…) a podniky taky | **zůstanou, kde jsou** |
| Verdikt | málo vidět | zbytečně míchá mapou | |

**Varianta C vyzkoušená nanečisto [měřeno]:** upravených bodů v Česku 5 277 (0,5 % mapy), v Československu 7 909, na Slovensku 5 064. Trvá do 0,1 s a nevznikl ani jeden nový schod.

| Vrchol | dnes → potom (Česko) | poznámka |
|---|---|---|
| Sněžka / Praděd / Lysá hora | 14 → 23 / 14 → 20 / 12 → 18 | bez překážek |
| Boubín / Klínovec | 12 → 16 / 12 → 16 | |
| Vysoká / Kraví hora | 9 → 14 / 9 → 12 | leží asi 5 polí od sebe, vyjdou jako jeden hřeben se dvěma vrcholy; polohu obou je před stavbou potřeba zpřesnit (až 3 km) |
| Kleť / Ještěd | 13 → 15 / 10 → 11 | víc nejde, brání jim zástavba kolem |
| Milešovka / Říp | 7 → 10 / 3 → 5 | na Řípu brání Ctiněves |
| Kriváň / Chopok | 14 → 25 / 14 → 23 | Slovensko i Československo |
| Gerlach / Lomnický štít | 14 → 19 / 14 → 25 (Slovensko 21) | Gerlachu brání Vysoké Tatry na úpatí; na mapě Slovenska vyšlo jen 19 a 21, **nejvyšší by byl omylem Kriváň** |

**Dopad:** města ani řeky se nehnou. Stavět na horu je dražší a dlouhé stoupání omezuje pravidlo pro koleje; tunel pod horou zůstává. Vrchol je mimo hlavní spojení, takže to nikomu nepřekáží. Zůstává hlídat: vzhled zblízka (skály a kleč nad určitou hladinou místo lesa, jinak je Sněžka jen zalesněný jehlan), výšku letadel nad horou, pohled kamery u svahu a u Tater srovnat pořadí štítů (snížit Kriváň, nebo posunout obec).

**Upozornění:** snímky z 3D světa ukázaly, že při oddáleném pohledu shora hora vynikne méně, než napovídají čísla. Proto doporučuju nejdřív zkušebně jen Sněžku, ukázat snímek a teprve pak ostatní.

**Rozehrané hry:** výšky jsou uložené ve hře, takže se nezmění nic. Zvedat hory pod hotovými cestami nedoporučuju.

**Soubory:** nový `src/hory.js` (seznam a zvednutí, asi 60 řádků), háček v `generation.js`, barvy skal ve 3D (`ground.js`), test. Verze uložené hry se nemění.

## E2 Rozhledny

Co má mapa už dnes: Petřín, Ještěd (od 1973, před ním vyhlídka) a minaret u zámku Lednice. Zbytek je nový.

| Rozhledna | Kde | Od roku | Výška | Zdroj |
|---|---|---|---|---|
| Josefova věž | Kleť | 1825 | 20 m | [W] první kamenná rozhledna v Čechách |
| Děčínský Sněžník | u Děčína | 1864 | 33 m | [W] |
| Libín | u Prachatic | 1883 | 27 m | [W] |
| Klínovec | Krušné hory | 1884 | 24 m | [W] stavba začala 1883, rok dokončení [odhad] |
| Petřín | Praha | 1891 | 58,7 m (celkem přes 65 m) | [W], ve hře je |
| Štěpánka | Kořenov | 1892 | 24 m | [W] rozestavěná od 1847 |
| Žalý | u Vrchlabí | 1892 | 18 m | [V] |
| Černá studnice | u Jablonce | 1905 | 26 m | [W] |
| Milešovka | České středohoří | 1905 | 19 m | [W] s observatoří |
| Praděd, kamenná věž | Jeseníky | 1912 až 1959 | 32,5 m | [W] zavřená 1957, zřítila se 2. 5. 1959 |
| Praděd, vysílač | tamtéž | 1980 | 162 m, od 1993 146,5 m | [W] stavba od 1968 |
| Diana | Karlovy Vary | 1914 | 40 m | [W] |
| Ještěd | Liberec | 1973 | asi 100 m | [W], ve hře je |
| Kozákov | Český ráj | 1995 | 40 m, plošina 24 m | [W] |
| Boubín | Šumava | 2005 | 21 m | [W] roku 2025 uzavřená |
| Kraví hora | Novohradské hory | 2001 | výška neověřena | [W] bývalá vojenská hláska |

**Co by dělala po klepnutí**
- **A: jen okno** s názvem a rokem. Malé, ale nuda.
- **B: výhled (doporučuju).** Tlačítko 👁 přesune kameru na ochoz, tahem prstu se rozhlížíš dokola, sama se pomalu otáčí, ✕ vrátí předchozí pohled. Nad vzdálenými městy a horami se ukážou názvy, nejvýš 8 najednou, aby to nezaplnilo telefon.
- **C: B a výletníci.** Rozhledna funguje jako hrad: zastávka u ní bere turisty. Hra to u hradů umí, takže přidat až po B.

Na telefonu musí být při výhledu **dohled omezený a dálka zjednodušená**, jinak se kreslí celá mapa až k obzoru; kamera dnes nízké pohledy zdálky ze stejného důvodu nedovoluje. Bez změření na telefonu to nevydávat.

**Soubory:** `sights.js` (záznamy), `hory.js` (umístění), nový `lab/world3d/rozhled3d.js` (asi 150 řádků), tvary do `cities3d.js`. Staré hry: rozhledny v nich nebudou, jen u Petřína a Ještědu se tlačítko 👁 objeví hned.

## E2 Lanovka na Sněžku

**Historie** [V: rozhlas.cz, stavbaweb.cz, Wikipedie]: dolní úsek Pec – Růžová hora od 15. 1. 1949, horní na Sněžku od 10. 11. 1949, trvalý provoz od 1. 7. 1950. Dvousedačky, 3 527 m, převýšení 704 m, 25 minut, konec v září 2012. Nová se čtyřmístnými kabinami: dolní úsek od prosince 2013, celá od 22. 2. 2014, 16 minut, nejvýš 250 lidí za hodinu. Tvoje roky 1949 a 2014 tedy sedí. Starší lanovky: Janské Lázně – Černá hora 31. 10. 1928 a Ještěd 27. 6. 1933 [V], Kleť 1961 [V].

- **A: jen vzhled.** Stožáry, lano a sedačky, od 2014 kabiny.
- **B: vzhled, jízda a turisté (doporučuju).** Klepneš na kabinku a svezeš se nahoru. Dolní stanice je cíl turistů stejně jako hrad: postavíš k ní **autobusovou zastávku** a vozíš lidi z měst. Lanovka stojí sama od roku 1949, nic nestojí a nic nevydělává; vydělá autobus.
- **C: stavitelné lanovky kdekoli.** Nový druh dopravy se vším všudy. Zatím ne.

Pec pod Sněžkou **na mapě chybí** (nejbližší je Vrchlabí, 38 polí). Vychází 12 polí od vrcholu, takže by lanovka měla asi 12 polí a 2 úseky, což sedí. Doporučuju přidat Pec jako vesnici. V nových hrách to může o pár polí posunout okolní obce.

**Soubory:** `places.js`, `sights.js`, `castles.js` (cíl turistů), nový `lab/world3d/lanovka3d.js`, háček v `ride.js`. Rozehrané hry beze změny.

---

## E3 Lednicko-valtický areál

**Co na mapě je:** město Lednice a u něj jedna stavba 4×3 pole: zámek, skleník a minaret dohromady. Dál jsou tu Mikulov a Břeclav. **Chybí Valtice** (nejsou ani v seznamu míst), Lednické rybníky a všechny zámečky. Na mapě samotného Slovenska areál není, což je správně.

**Skutečnost:** areál má 283,09 km² a v UNESCO je od roku 1996 [V]. Minaret 1797 až 1802 (jiné zdroje do 1804), 60 m; Apollonův chrám 1817 až 1819; kolonáda na Reistně 1817 až 1823; Rendez-vous 1812; Hraniční zámeček v letech 1816 až 1827, zdroje se liší [vše V]. U Janohradu a Valtic jsem roky neověřil.

Na mapě je z Lednice do Valtic asi 18 polí, takže se tam areál **vejde**.

| | Co přibude | Práce |
|---|---|---|
| A: malý | Valtice jako město se zámkem | malá |
| **B: střední (doporučuju)** | A, minaret jako samostatná věž s výhledem, 3 stavby (kolonáda na Reistně, Rendez-vous, Janohrad), 3 rybníky mezi městy a alej Lednice – Valtice | střední |
| C: velký | všech asi 10 staveb, vlastní park, plavba k Janohradu | velká, na telefonu ji nikdo neocení |

**Rybníky:** vložit je v datech mapy (`tools/mapa.py`, seznam `PONDS`), ne v rozehrané krajině: Nesyt asi 6 × 3 pole, Hlohovecký a Mlýnský asi 3 × 2 [odhad]. Pozor, u Lednice už teče široká voda od Nových Mlýnů a Dyje, takže se rybníky nesmí spojit s řekou a musí zůstat místo na silnici a dráhu z Břeclavi. Pro hru přinesou: turisty na třech místech (jako hrady), víno z okolních vinohradů a plavbu lodí.

**Rozehrané hry:** nezmění se. Samostatný minaret v nové hře znamená, že ho zámek Lednice přestane mít v sobě; ve staré hře v něm musí zůstat, takže tvar potřebuje dvě podoby.

---

## E4 Nádraží a zastávky

### Co je dnes
Nádraží je jen nástupiště s přístřeškem a cedulí, **bez budovy a ve všech letech stejné**. Podle roku se dnes mění jen cedule autobusových zastávek.

### Jak to bylo
- **Rakouské dráhy, od 40. let 19. století.** Společnosti stavěly podle vzorových plánů („normálie“) nádraží, vodárny, výtopny i strážní domky v několika třídách podle velikosti stanice, z cihel nebo z místního kamene [W: Železniční normálie]. Autorem plánů Severozápadní dráhy byl Carl Schlimp; podle nich stojí třeba Chotěboř z roku 1871 i s vodárnou, zděnou omítanou patrovou budovou [W].
- **Ta žlutá.** Říká se jí „císařská žluť“ nebo „schönbrunnská“. Fórum modelářů uvádí odstín `#f0d077` a zavedení za Josefa II. pro státní budovy [V, **slabý zdroj**]. Dnešní venkovské stanice rakouského typu jsou v ní běžné [V: k-report.net]. **Od kdy přesně ji měla nádraží, jsem neověřil.** Neplatí to všude: Nový Bydžov je z neomítaného pískovce, Jihlava-město z režných cihel [V]. Ve hře proto: většina omítnutá žlutě, asi čtvrtina cihlová nebo kamenná.
- **Po roce 1908 a 1918:** dráhy převzal stát a různých typů ubylo [W].
- **První republika:** funkcionalismus. Vzor je Poděbrady; podle Wikipedie 1931, jiný zdroj uvádí 1926. Hala 28 × 10 m, výška 13 m [W].
- **60. až 80. léta:** ploché střechy, beton a sklo. Žďár nad Sázavou 1964 až 1965 [V], Cheb 1970 místo budovy zničené za války [W], Praha-Holešovice 1985 [W].
- **Vlnitý plech:** že se malé čekárny z plechu stavěly v 60. až 80. letech, jsem v žádném zdroji nenašel, je to **[odhad]** z obecné znalosti.
- **Dnes:** opravy starých budov a nová bezbariérová nástupiště, např. Chotěboř 2011 [W].
- **Voda a pára:** vodní jeřáb vysoký asi 4 m stál na konci nástupiště; výtopny byly u všech větších stanic [W]. Po konci páry zmizely.

### Návrh: 5 modelů podle roku

| Model | Staví se | Rozměr (d × š × v) | Barvy: stěna / střecha / doplněk |
|---|---|---|---|
| 1 Rakouská zastávka | do 1918 | 10 × 6 × 6 m, přízemí, dřevěná veranda | `#e8c66f` / `#9c4a35` / `#7a5230` |
| 2 Rakouská stanice | do 1918 | 22 × 9 × 11 m, patro, střední štít | `#f0d077`, varianta cihla `#a8573f` / `#8a4634` / `#f3ead2` |
| 3 První republika | 1919 až 1948 | 24 × 9 × 9 m, plochá střecha, vysoká hala | `#e9dfc6` / `#8b8d8b` / `#4b5a63` |
| 4 Socialistická | 1949 až 1990 | 22 × 9 × 7 m, sklo a beton; u malých plechová čekárna 6 × 2,5 × 2,6 m | `#cfcbbf` / `#77797a` / `#5f8a9b`; plech `#7f9a86` |
| 5 Po modernizaci | od 1991 | podoba budovy zůstává, nová fasáda, prosklený přístřešek, vyšší nástupiště | `#f2dfa6` / `#8a4634` / `#2f6fa8` |

Barvy kromě `#f0d077` a všechny rozměry kromě haly v Poděbradech jsou [odhad].

**Doplňky:** dřevěné skladiště s rampou 14 × 7 × 5 m (hnědá `#6f4e35`), ukáže se, když nádraží bere zboží, do roku 1970; vodárna 7 × 7 × 10 m a vodní jeřáb 4 m do roku 1975; výtopna zůstává jako dnešní železniční depo, jen s dymníky na střeše.

**Podle velikosti nádraží:** 2 pole = zastávka (model 1, od 1949 plechová čekárna). 3 až 5 polí = stanice. 6 a víc polí nebo 3 a víc kolejí = stanice se dvěma křídly (dohromady 40 m) a vodárnou.

### Kam budovu dát
Na nástupišti je na ni jen asi 2 m, takže potřebuje pole vedle.
- **A: jen vzhled na volném poli vedle nádraží (doporučuju).** Hra sama najde volnou rovnou trávu na jedné straně; když tam není nebo tam později něco postavíš, zůstane přístřešek. Nic se neplatí ani neukládá a nic to neblokuje.
- **B: budova jako skutečná stavba.** Zabere pole, stojí peníze, zvedne hodnocení zastávky. Víc hry, ale problém se starými nádražími a s místem ve městech.
- **C: jen jiné přístřešky na nástupišti.** Nejlevnější, ale rozdíl skoro nebude vidět.

**Doba stavby nebo dnešní rok?** Navrhuju, aby budova zůstala podle roku, kdy nádraží vzniklo, a od 1991 se jen opravila. Hra ale rok stavby nádraží neukládá, takže nové nádraží dostane nepovinný údaj `built`. **Staré hry:** nádraží bez něj vezme počáteční rok hry. Verzi uložené hry není nutné zvyšovat.

**Soubory:** nový `src/nadrazi3d.js` s tvary (asi 200 řádků), háček v `lab/world3d/objects.js` a v otisku bloku (`chunks.js`), `built` v `buildings.js`, Testovací svět, nápověda. Výkon: jedna budova do 300 trojúhelníků, sloučená do bloku krajiny.

---

## E1 Silničáři v zimě

**Co je dnes:** sníh leží zhruba od konce listopadu do konce února. Auta jedou o 5 % pomaleji, po čerstvém sněhu až o 27 % navíc, a sníh se na silnici rozjezdí asi za 3 dny.

**Háček nápadu:** města **nejsou na začátku spojená silnicí**. „Mezi městy“ by sypače jezdily jen po silnicích hráče a soupeřů, takže v prvních letech hry skoro nikde.

| | A: nic | **B: jen vzhled (doporučuju)** | C: skutečná vozidla |
|---|---|---|---|
| Co vidíš | | v zimě poblíž kamery 4 až 6 sypačů s pluhem a majáčkem, za nimi tmavší pruh | dílny ve městech a jejich auta |
| Výkon | | malý, kreslí se jen okolí | **159 měst × 2 auta = 318 vozidel navíc.** Krok s 500 vozidly trvá na počítači asi 7,5 ms (ROADMAP), telefon bude několikrát pomalejší |
| Provoz | | neblokují, protože ve hře neexistují | pomalé auto v jediném pruhu, kolony, víc aut na přejezdech a zastávkách |
| Dílna | | jako vzhled na okraji města později | pole v každém městě, změna rozmístění domů |

**Co by to přineslo hře:** hlavně náladu. Peníze skoro nic, protože zpomalení trvá pár dní. Kdyby sis přál i výhodu, stačí jedno pravidlo bez vozidel: **na silnici, která vede do města, mizí čerstvý sníh za 1,5 dne místo 3.** To ale dnes hra počítá pro celou mapu stejně, takže by se musel rozlišovat každý kus silnice. Doporučuju až podle dojmu z varianty B.

**Podoba podle doby:** do 1950 pluh tažený koňmi nebo za nákladním autem [odhad], potom Škoda 706 RTHP jako nejrozšířenější sypač a Tatra 138, 148 a 815 do hor [V: denik.cz]; oranžová barva [odhad].

**Soubory:** nový `lab/world3d/sypace3d.js` (asi 120 řádků), háček v `moving.js`, vypnutí s nízkou kvalitou a s vypnutým počasím. Simulace ani uložené hry se nemění, takže se sypače ukážou i v rozehraných.

---

## C5 Loděnice a bójky

**Jak to je dnes v kódu:** přístav (2×2 na břehu) je zastávka i loděnice najednou. Při stavbě se kromě zastávky uloží i depo s příznakem `port`. Loď se kupuje v přístavu, má ho jako domov a bez něj nevypluje. Cestu si hledá sama, drží se dál od břehu a pod mosty jede jen tam, kde se vejde. Trasa zná jen přístavy; určit, kudy má plout, nejde.

### Bójky (doporučuju udělat první)
Trasa už umí položku, která není zastávka: „do depa“. Bójka bude další taková.
- Nástroj **Bójka** v nabídce Lodě: klepnutí na vodu, malá cena, jde zbourat (z tras se odebere).
- V trase řádek 🟡 Bójka 3. Loď k ní dopluje asi na 1 pole a **bez zastavení** pokračuje. Nezapočítá se do dvou povinných přístavů.
- Nesmí být pod mostem, ve zdymadle ani u mola a lodě se o ni nezastaví.
- Bóje patří i mezi skutečné plavební znaky [W], ve 3D stačí žlutý plovák s tyčí, v noci světlo.

### Loděnice
| | A: nechat | **B: samostatná loděnice (doporučuju)** | C: jen loděnice prodává |
|---|---|---|---|
| Jak | přístav dál prodává | nová stavba 2×2 na břehu, kupuje, parkuje a prodává lodě; **přístavy prodávají dál** | přístav nákup ztratí |
| Pro | nic se nerozbije | loď nemusí zabírat místo u mola, dá se poslat „do depa“ | čisté jako v TTD |
| Proti | loď zabírá molo | dvě místa na nákup | rozbije příběh, úkoly a staré hry |

**Odhad změn:** bójky asi 150 řádků, loděnice asi 200.

| Soubor | Bójky | Loděnice |
|---|---|---|
| `src/bojky.js` / `src/lodenice.js` (nové) | ano | ano |
| `config.js`, `build.js`, `help.js`, `testworld.js` | ano | ano |
| `orders.js`, `ordersui.js`, `route.js` | ano | malý háček |
| `trucks.js` (`stepShip`, příkazy, nákup) | malý háček | ano |
| `ships.js` | ne | místo na břehu, kotvení |
| `buildings.js` | umístění a bourání | umístění a bourání |
| `saves.js` | nové pole `buoys` | depo s příznakem `yard` |
| 3D | plovák | hala s kolejí do vody |

**Rozehrané hry:** nic se nemění. Verzi uložené hry navrhuju zvýšit o 1 kvůli bójkám (starší hra dostane prázdný seznam). `buildings.js` a `trucks.js` teď upravuje jiný agent, proto až po sloučení jeho práce.

---

## Rozhodnutí, která jsou na tobě
1. Hory: varianta C a nejdřív jen Sněžka na ukázku?
2. Rozhledny: všech 14 nových podob, nebo začít šesti (Kleť, Sněžník, Štěpánka, Libín, Praděd, Diana)?
3. Přidat na mapu Pec pod Sněžkou a Valtice?
4. Nádražní budovy jen jako vzhled (A), nebo jako skutečná stavba za peníze (B)?
5. Silničáře jen jako vzhled?
6. Bójky dřív než loděnice?

## Zdroje
- Wikipedie [W], 31. 12. 2026: Josefova věž, Kleť, Děčínský Sněžník, Libín, Klínovec, Petřínská rozhledna, Štěpánka, Černá studnice, Milešovka, Praděd, Rozhledna a televizní vysílač Praděd, Rozhledna Diana, Ještěd (hotel a vysílač), Kozákov, Boubín, Kraví hora, Vysoká, Gerlachovský štít, Železniční normálie, Chotěboř, Poděbrady, Cheb, Praha-Holešovice (nádraží), Výtopna, Vodní jeřáb, Bóje.
- Výsledky vyhledávače [V]: lanovka [rozhlas.cz](https://hradec.rozhlas.cz/nova-kabinkova-lanovka-na-snezku-slavi-10-let-provozu-doba-jizdy-se-zkratila-z-9179824), [stavbaweb.cz](https://www.stavbaweb.cz/clanek/nejstarsi-pvodni-lanovka-v-r-na-snzku-po-63-letech-skonila-8089/), [ČT24 o Ještědu](https://ct24.ceskatelevize.cz/clanek/regiony/jestedske-lanovce-je-80-byla-druha-dnes-je-nejstarsi-308172), [krkonošské lanovky](https://www.region-krkonose.cz/lanove-drahy/lanova-draha-janske-lazne-cerna-hora/); Žalý [hrady.cz](https://www.hrady.cz/rozhledna-zaly-benecko); areál [unesco-czech.cz](https://www.unesco-czech.cz/lednicko-valticky-areal/historie/), [invia.cz](https://www.invia.cz/blog/lednicko-valticky-areal-perla-jizni-moravy/), [lazne-lednice.cz](https://www.lazne-lednice.cz/volny-cas/pamatky); žlutá [fórum modelářů](http://diskuze.modely.biz/viewtopic.php?f=10&t=13178), [k-report.net](https://www.k-report.net/budova-16h/budova/); nádraží [stoplusjednicka.cz](https://www.stoplusjednicka.cz/pribeh-ceskoslovenskych-nadrazi-ukazuje-jak-se-promenovala-spolecnost-i-samotna-zeleznice), [Jihlava](https://jam.jihlava.cz/objekt/5-zeleznicni-stanice-jihlava-mesto); sypače [denik.cz](https://www.denik.cz/automagazin/automagazin-sypace-zimni-udrzba-silnic-modernizace/).
- Články Wikipedie o areálu a o lanovce se nepodařilo stáhnout (omezení počtu dotazů), před stavbou je potřeba je dočíst.
