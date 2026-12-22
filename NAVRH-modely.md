# Návrh: seznam modelů vozidel 1918–2100 (K SCHVÁLENÍ, nic z toho ještě není ve hře)

Zdroj je moje paměť, nic jsem nemohl ověřit (Wikipedie je odsud nedostupná).
Proto **každý řádek má stav**: ✔ = jsem si tím docela jistý (rok ±2), ? = ověřit, než se to zavede.
„Ve hře od–do“ je doba, kdy se model **nabízí v depu**; nemusí přesně odpovídat výrobě.
Počty vyrobených kusů zatím neuvádím nikde, kde je neznám – v detailu bude „neznámo“, nikdy ne vymyšlené číslo.

Herní hodnoty (kapacita, rychlost, cena) se **neberou z reálných dat**, ale ze stupně modelu (tier 1–7) podle vyvážení; reálné údaje jsou jen informace v detailu.

## Nákladní auta (kind `truck`, lehká a střední)
| Tier | Model | Výrobce | Ve hře od–do | Stav |
|---|---|---|---|---|
| 1 | Tatra 23 | Tatra | 1918–1930 | ? |
| 1 | Tatra 43 | Tatra | 1926–1938 | ✔ |
| 2 | Praga RN | Praga | 1933–1948 | ? |
| 2 | Tatra 111 | Tatra | 1942–1962 | ✔ (těžší, tier 3) |
| 3 | Praga V3S | Praga | 1953–1992 | ✔ |
| 3 | Škoda 706 RT | Škoda / Liaz | 1957–1985 | ✔ |
| 4 | Liaz 100 | Liaz | 1974–1995 | ✔ |
| 5 | Tatra 815 | Tatra | 1983–2000 | ✔ |
| 6 | Tatra Phoenix | Tatra | 2011–2025 | ✔ |
| 7 | vymyšlené (po 2025) | fiktivní | 2026+ | – |

## Těžká nákladní (kind `truck`, větší kapacita; tier ≥ 3)
| Tier | Model | Výrobce | Ve hře od–do | Stav |
|---|---|---|---|---|
| 3 | Tatra 138 | Tatra | 1959–1975 | ✔ |
| 4 | Tatra 148 | Tatra | 1972–1990 | ✔ |
| 5 | Liaz 110 | Liaz | 1980–2000 | ✔ |
| 5 | Tatra 815-2 | Tatra | 1996–2012 | ? |
| 6 | Tatra Phoenix (8×8) | Tatra | 2011–2025 | ✔ |
| 7 | vymyšlené | fiktivní | 2026+ | – |

## Dodávky (kind `van`; pošta a drobné zboží)
| Tier | Model | Výrobce | Ve hře od–do | Stav |
|---|---|---|---|---|
| 2 | Tatra 43 (dodávka) | Tatra | 1926–1938 | ? |
| 2 | Avia A21 | Avia | 1948–1965 | ? |
| 3 | Avia A30 | Avia | 1960–1985 | ? |
| 3 | Škoda 1203 | AZNP Škoda | 1968–2001 | ✔ |
| 4 | Avia A31 | Avia | 1985–1996 | ? |
| 5 | Ford Transit | Ford | 1990–2010 | ✔ (od 1965 ve světě) |
| 5 | Mercedes-Benz Sprinter | Mercedes-Benz | 1995–2020 | ✔ |
| 6 | Mercedes-Benz eSprinter | Mercedes-Benz | 2018–2025 | ✔ (elektrická) |
| 7 | vymyšlené | fiktivní | 2026+ | – |

## Autobusy (kind `bus`)
| Tier | Model | Výrobce | Ve hře od–do | Stav |
|---|---|---|---|---|
| 1 | Praga (autobus, předválečný) | Praga | 1918–1939 | ? (přesný typ doplnit) |
| 2 | Škoda 706 RO | Škoda | 1947–1960 | ✔ |
| 2 | Škoda 706 RTO | Škoda | 1950–1969 | ✔ |
| 3 | Karosa ŠM 11 | Karosa | 1964–1983 | ✔ |
| 4 | Ikarus 280 (kloubový) | Ikarus | 1973–2002 | ✔ |
| 4 | Karosa B 731 | Karosa | 1981–1997 | ✔ |
| 4 | Karosa B 732 | Karosa | 1985–1997 | ✔ |
| 5 | Karosa B 931 | Karosa | 1997–2001 | ? |
| 5 | Mercedes-Benz Citaro | Mercedes-Benz | 1997–2025 | ✔ |
| 5 | Solaris Urbino 12 | Solaris | 1999–2025 | ✔ |
| 6 | Solaris Urbino 12 electric | Solaris | 2014–2025 | ✔ |
| 7 | vymyšlené (autonomní / vodík) | fiktivní | 2026+ | – |

## Lokomotivy (kind `train`, pohon steam / diesel / electric)
Nahrazují dnešních 6 loků (loco_1–6). Staré uložené vlaky dostanou nejbližší model podle `legacyId`.
| Tier | Model | Pohon | Ve hře od–do | Stav |
|---|---|---|---|---|
| 1 | ČSD 310.0 | pára | 1918–1935 | ? |
| 2 | ČSD 423.0 | pára | 1918–1950 | ? |
| 2 | ČSD 556.0 | pára | 1924–1960 | ✔ |
| 3 | ČSD 534.03 | pára | 1930–1965 | ? |
| 4 | ČSD 475.1 Šlechtična | pára | 1947–1980 | ✔ |
| 4 | ČSD 498.0 Albatros | pára | 1947–1980 | ✔ |
| 5 | ČSD 477.0 Papoušek | pára | 1954–1985 | ✔ |
| 2 | ČSD M 131.1 Hurvínek | diesel | 1930–1960 | ✔ |
| 3 | ČSD T 435.0 | diesel | 1955–1990 | ? |
| 4 | ČSD T 478.1 (751) Bardotka | diesel | 1964–1995 | ✔ |
| 5 | ČSD T 478.3 (753) Brejlovec | diesel | 1968–2005 | ✔ |
| 5 | ČSD T 466.2 (742) Kocour | diesel | 1971–2000 | ✔ |
| 3 | ČSD E 499.0 | elektřina | 1933–1970 | ? |
| 4 | ČSD ES 499.0 Bobina | elektřina | 1963–1995 | ? |
| 5 | ČSD S 699.0 (flagship, 1970. léta) | elektřina | 1970–2000 | ? |
| 6 | Siemens EuroSprinter | elektřina | 2000–2025 | ✔ |
| 7 | vymyšlené (vysokorychlostní) | elektřina | 2026+ | – |

Pro rok 1918 by mělo smysl přidat pár rakousko-uherských a německých strojů, které u nás skutečně jezdily
(požadavek „ano“): kkStB 97 a kkStB 180 (?). Přesné typy doplním při ověřování.

## Co bude v detailu modelu (ikona ⓘ u modelu v depu)
Rozklik zobrazí kartu:
- Výrobce, země, roky výroby a **rok uvedení ve hře**.
- Pohon a výkon (kW / k), nejvyšší rychlost, nosnost nebo počet míst – **jako reálné údaje**.
- **Počet vyrobených kusů** (jen když je znám; jinak „neznámo“).
- Krátký popis **vlastními slovy** (2–3 věty, co bylo na modelu zajímavé) – žádné kopírování z Wikipedie.
- Pole `ověřeno` (ano/ne) a `zdroj` (odkaz nebo „z paměti“), ať se pozná, co je jisté.
- Zatím vyplněná jen pro modely s ✔; ostatní karta ukáže „údaje se doplňují“.

## Technicky (v `src/eras.js`)
`VEHICLES` dostane pole `maker`, `country`, `produced: [od, do]`, `units` (číslo nebo `null`), `info` (vlastní popis),
`verified`, `source`, `tier`. Herní čísla (`cap`, `speed`, `cost`) zůstávají odvozená z `tier` jako dnes.
Interní `id` (např. `tatra_815`) a uložení: nový `UPGRADE`, staré modely `poda_n1`… se přemapují na nejbližší nový.
Fiktivní jména po roce 2025 zůstanou hříčky (Soda, Fiaz, Vatra, Karoza).

## K rozhodnutí
1. Odsouhlasit **seznam a pořadí** (hlavně které řádky mají ?).
2. Mám nejdřív zavést jen **✔ modely** (a ? doplnit až po ověření)? Doporučuju ano.
3. Kolik bude „roků odchylky“ při zavedení (náhodný posun ±2 roky, aby hra nebyla pokaždé stejná)? Doporučuju ±2.

---
# OVĚŘENO z české Wikipedie (22. 12. 2026) – opravy oproti tabulkám výše

Zdroj: cs.wikipedia.org (úvod článku a infobox). Roky = **výroba**, ne nabídka v depu. Kusy = podle článku.
Kde se moje paměť mýlila, je to napsáno. Co není v tabulce, je dál neověřené (?).

| Model | Výroba | Vyrobeno kusů | Poznámka |
|---|---|---|---|
| Tatra 43 | 1929–1936 | neuvedeno v úvodu | lehký nákladní, 1,5 t (já: 1926–) |
| Tatra 23 | 1920–(30.) | neuvedeno | těžký nákladní 4 t, Kopřivnice |
| Tatra 111 | 1942–1962 | – | |
| Tatra 138 | 1959–1971 | – | nosnost 12 t |
| Tatra 148 | 1972–1982 | – | |
| Tatra 815 | 1983–2025 | – | (815-2 modernizace v 1. pol. 90. let) |
| Škoda 706 RO | 1947–1958 | – | autobus |
| Škoda 706 RTO | 1958–1972 | – | autobus (já: 1950–) |
| Karosa ŠM 11 | 1964–1981 | – | |
| Karosa B 731 | 1981–1996 | – | |
| Karosa B 732 | 1983–1997 | – | |
| Karosa B 931 | 1995–2002 | – | (já: 1997–) |
| Ikarus 280 | 1971–2002 | – | (já: 1973–) |
| Mercedes-Benz Citaro | od 1997 | přes 60 000 | |
| Solaris Urbino 12 | od 1999 | – | |
| LIAZ 100 | 1974–1994 | desítky tisíc (54 507 v Mnichově Hradišti) | |
| Lokomotiva 423.0 | 1921–1946 | 231 | |
| Lokomotiva 475.1 Šlechtična | 1947–1950 | 172 (25 do KLDR) | |
| Lokomotiva 498.0 Albatros | 1946–1947 | 40 | |
| Lokomotiva 477.0 Papoušek | 1951–1952, 1955 | 60 | |
| Lokomotiva 556.0 „štokr“ | 1951–1958 | 510 | **moje 1924 bylo špatně** |
| Lokomotiva 720 (T 435.0) | 1958–1962 | 233 | |
| Lokomotiva 751 (T 478.1) Bardotka | 1964–1971 | 230 | |
| Lokomotiva 753 (T 478.3) Brejlovec | 1968–1977 | 408 | |
| Lokomotiva 742 (T 466.2) | 1977–1986 | 494 | **já: 1971 – špatně** (přezdívka v článku neověřena) |
| Lokomotiva 150 | 1978 | 27 | elektrická, Škoda 65E |
| Lokomotiva 163 (E 499.3) | 1984–1986, 1991–1992 | 147 | |
| Siemens ES64 EuroSprinter | od ~2000 | – | rodina lokomotiv |

Nenalezeno / zatím bez údajů: Praga RN, Liaz 706 RT (správně „Škoda 706 RT“), Tatra 815-2, Avia A21/A30/A31 (stránky
prázdné), řady 310, 534.03, M 131.1 a E 499.0 (jiný název stránky). Ty zůstávají „?“ – doplním při dalším kole.

Zásada: roky a počty kusů se do hry zapíšou **jen u ověřených** modelů a s odkazem na zdroj.

---
# DALŠÍ OVĚŘENÍ (druhé kolo, cs.wikipedia.org)

| Model | Výroba | Kusů | Poznámka |
|---|---|---|---|
| Tatra 27 | 1930–1946 | 7208 | 3 t, 4×2 (**ve hře od 0.80**) |
| Tatra 24 | 1929–1939 | asi 353 (jinde přes 430) | 6 t, 6×4, valník i autobus, sklápěč (**ve hře jako autobus**) |
| Tatra 23 | 1920–(30.) | neuvedeno | 4 t, první páteřový rám Tatry – zatím ne |
| Praga L | 1912–1936 | – | lehký až střední nákladní – kandidát |
| Praga T | 1912–1938 | – | těžký nákladní – kandidát |
| Praga AN | 1924–1940 | – | nákladní / dodávka (kandidát na dodávky) |
| Walter PN | od 1924 | – | nákladní řada; autobusy Walter jsou na stránce zmíněné, bez typu |
| Škoda 706 (rodina) | od konce 30. let (do 1980s) | – | těžké užitkové; 706 R nástupce |
| ČSD 534.0 | 1923–1947 | 377 | pětispřežní nákladní parní, 60 km/h (**ve hře od 0.80**) |
| ČSD 310.0 (97) | 1878–1913 | 228 (+ jiné dráhy) | malá tendrová parní – kandidát |
| Motorový vůz M 131.1 „Hurvínek“ | – | – | je to **motorový vůz**, ne lokomotiva – nezavádět jako loko |

Stále chybí ověřený **autobus 1940–1946** (zástupný K1), Praga RN/RND/ND (články prázdné nebo nenalezené), Avia A21/A30/A31,
řada E 499.0, Liaz 706 RT (správně Škoda 706 RT → článek „Škoda 706“). Wikipedie je zatím dostatečný zdroj; jiné servery
nebyly potřeba, ale pro autobusy 40. let a Avii by se hodil třeba web o historii Karosy nebo o autobusech (Autobusy.cz) – povolit jen na požádání.

---
# TŘETÍ KOLO – autobus 1940–1946 (cs.wikipedia.org, 22. 12. 2026)

| Model | Výroba | Kusů | Poznámka |
|---|---|---|---|
| Praga NDO | 1938–1948 (hlavní dodávky 1947) | celkem neuvedeno (14 ks 1938–39, 100 + 5 + 50 ks 1947–48) | autobusový podvozek, karoserie Sodomka / Karosa; **ve hře od 0.83 pro 1940–1946** |
| Praga ND | – | – | samostatný článek neexistuje (je to nákladní podvozek, z něj NDO vychází) |
| Škoda 706 R | – | – | stránka neexistuje (jen rodina „Škoda 706“) |
