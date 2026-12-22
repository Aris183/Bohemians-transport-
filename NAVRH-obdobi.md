# Návrh: devět období (éry) hry – K SCHVÁLENÍ, nic z toho ještě není v kódu

Dnes má `eras.js` tři období (od 1918, 1948, 1990), která jen vypisují hlášku 1. ledna. Návrh je rozšířit je na devět podle tvého dělení.
Podrobné ověřování dalších modelů přijde později; tady jsou jen hranice období, jejich smysl a co se k nim připojí.

## 1. Devět období

Hranice jsou volené podle dějin Československa a Česka, ale **ve hře jde jen o rok 1. ledna**: období „platí“ od svého roku do 31. 12. roku před dalším.

| # | Od roku | Název (návrh) | Stručně k období |
|---|---|---|---|
| 1 | 1918 | První republika | vznik Československa (28. 10. 1918); meziválečný rozvoj |
| 2 | 1939 | Protektorát a válka | okupace (od března 1939), válečná výroba |
| 3 | 1945 | Poválečná obnova | konec války, znárodnění, obnova (1945–1947) |
| 4 | 1948 | Budování socialismu | únor 1948; centrální plánování, těžký průmysl |
| 5 | 1969 | Normalizace | po srpnu 1968; panelová výstavba, sídliště |
| 6 | 1989 | Pád režimu a přechod | listopad 1989; privatizace, nové typy vozidel ze zahraničí |
| 7 | 1993 | Česká republika | rozdělení Československa (1. 1. 1993); nová měna |
| 8 | 2004 | Evropská unie | vstup do EU (1. 5. 2004); přísnější normy, nové autobusy |
| 9 | 2020 | Současnost a budoucnost | 2020 až 2025 skutečnost, **po roce 2025 vymyšlené modely** |

Poznámky:
- Rok **1968** jsi uvedl u normalizace; do hry píšu **1969**, protože hra počítá celé roky (srpen 1968 patří ještě období 4). Řekni, jestli chceš 1968.
- Roky 1939–1944 mají být **jen tematické** (vzhled, zprávy, dostupnost modelů). Nic o válce se nehraje ani se nezobrazuje graficky.
- Poslední období nemá konec, hra běží třeba do 2100; modely po 2025 budou fiktivní (viz níže).

## 2. Co se k období připojí

Každé období bude záznam v `ERAS` s těmito poli:
- `from`, `name` (hotovo),
- `tone` – krátký popis do zprávy 1. ledna a do Přehledu („Nová doba: …“),
- `houses` – které domy a budovy se v tomto období **stavějí** (etapa 2, data jsou už v `BUILDINGS`),
- `news` – seznam krátkých „novinových“ událostí (etapa 3; jen ověřená fakta do 2025, vlastními slovy, s polem `source`),
- `art` – id obrázku nebo stylu (zatím `null`, hra kreslí jako dnes).

Co už funguje (nezávisle na období): **modely vozidel** se nabízejí podle roku (`from`, `to`, `also`). Období je dnes jen štítek a hláška.

## 3. Které modely dnes patří do kterého období (podle dat ve hře)

| Období | Nákladní | Autobus | Lokomotivy v nabídce |
|---|---|---|---|
| 1 První republika 1918–1938 | Praga L, Tatra 43, od 1937 Tatra 27 | K1 (zástupný), Tatra 24 (1930–) | ČSD 310.0, 423.0 (od 1921), 534.0 (od 1923) |
| 2 Protektorát 1939–1944 | Tatra 27 | K1 (zástupný) | beze změny |
| 3 Poválečná obnova 1945–1947 | Tatra 27 (do 1946), Tatra 111 (od 1947) | K1 (do 1946), Škoda 706 RO (od 1947) | + 475.1 (1947) |
| 4 Socialismus 1948–1968 | Tatra 111, 138 | 706 RO, 706 RTO, Karosa ŠM 11 | + 556.0, 720, 751 |
| 5 Normalizace 1969–1988 | Tatra 148, 815 (od 1983) | ŠM 11, B 731 | + 150 (1978) |
| 6 Přechod 1989–1992 | Tatra 815 | B 731 | beze změny |
| 7 ČR 1993–2003 | Tatra 815 | B 731, B 931 (od 1997) | beze změny |
| 8 EU 2004–2019 | Tatra 815 | Citaro (od 2005) | beze změny |
| 9 Současnost 2020– | Tatra 815 → po 2025 fiktivní | Citaro → po 2025 fiktivní | fiktivní po 2025 |

**Mezery, které se doplní při dalším ověřování** (ne teď):
- 1939–1946: ověřený **autobus** (je tam zástupný K1).
- 1950–1990: **dodávky** a **těžká nákladní** (Liaz, Avia; zatím ověřené nejsou).
- 1990–2025: **novější lokomotivy** (je tam jen 150 z roku 1978; kandidáti jsou 163, 363, 749, 742 a moderní motorové a elektrické).
- po 2025: fiktivní modely všech druhů (nákladní, autobus, lokomotiva).

## 4. Technická část (malá, bez velkého přepisu)

1. `ERAS` v `eras.js`: devět záznamů, každý s `from`, `name`, `tone` (a prázdným `houses`, `news`, `art`).
2. `eraOf(year)` už funguje podle `from`, beze změny.
3. Hláška 1. ledna: `Nová doba: <název>. <tone>`.
4. Přehled (panel financí nebo info): v záhlaví „Rok 1948 – Budování socialismu“.
5. Test `smoke-eras`: každý rok 1918–2100 patří právě jednomu období, hranice odpovídají tabulce.
6. Do uložení **nic nového** (období se počítá z roku).

Odhad: malá změna (1 PR), asi 30 řádků v `eras.js`, pár ve `gameLoop.js` a `interface.js`; žádná změna výpočtu ekonomiky.

## 5. Co NEdělám bez dalšího schválení

- Období **nemění herní pravidla** (ceny, inflaci, výrobu). Pokud chceš, aby např. válečná léta (2) měla omezení nebo změnu cen, je to samostatné rozhodnutí; **nedoporučuju** (pro začátečníka by to bylo matoucí a nespravedlivé).
- Žádné obrázky ani nové budovy v této etapě (budovy jsou etapa 2).
- Noviny jsou etapa 3 a jen s ověřenými fakty.

## 6. K rozhodnutí

1. Souhlasíš s **devíti hranicemi** (1918, 1939, 1945, 1948, **1969**, 1989, 1993, 2004, 2020)? Chceš u normalizace 1968 místo 1969?
2. Souhlasíš s **názvy** (jsou návrh; třeba „Protektorát a válka“ může být jemnější, např. „Válečná léta“)?
3. Mám období napojit **jen na hlášku a Přehled** (doporučuju), nebo už teď i na vzhled měst/budov?
4. Souhlasíš s tím, že období **nemění pravidla hry**?
