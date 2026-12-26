# Návrh: Příběh (Československo od roku 1918)

Původní návrh z 25. 12. 2026. **Hotová je kapitola 1** (0.209), její skutečná podoba je v `src/story.js` a `src/sites.js`. Vychází z `ROADMAP.md`, `NAVRH-obdobi.md`, `NAVRH-mista.md`, `NAVRH-noviny-data.md` a `NAVRH-cesko.md`.

**Jak číst historická fakta:** ✔ = údaj je ve hře už ověřený (noviny `newsdata.js`, vozidla `eras.js`, nebo stavby `sights.js`). ❓ = z obecné znalosti, bez zdroje; než se dostane do hry, musí se ověřit. Práce je v **krocích**: jeden krok = jedna úprava, kterou jde samostatně vyzkoušet a schválit (jeden pull request).

---
## 1. O co jde

Volná hra se tě neptá na nic: postav si, co chceš. **Příběh** ti dá důvod. Je rok 1918, vznikla republika a ty zakládáš dopravní firmu. Hra ti postupně dává úkoly, které patří k té době a k místu na mapě („dovez uhlí z Kladna“, „svez turisty na Karlštejn“), a noviny ti říkají, co se zrovna děje.

Co se přitom **nemění**: stavění, ceny, vozidla ani ovládání. Příběh je jen vrstva navrch. Kdo ji nechce, hraje dál Volnou hru nebo Skutečnou mapu.

## 2. Co už máme hotové a co chybí

Hotového je překvapivě hodně, proto jde začít malým krokem.

| Kousek | Stav |
|---|---|
| Skutečná mapa Česka (512 × 512) a Československa (1024 × 512) s městy, řekami a průmyslem | hotovo (0.190) |
| Devět období, hláška 1. ledna, název doby v Přehledu | hotovo, období nemění pravidla |
| Vozidla, která se v pravých letech objevují a mizí | hotovo |
| Noviny s událostmi pro každý rok 1918–2025 | hotovo (texty ✔) |
| Přehrady Lipno, Orlík, Orava a další | na mapě jsou, jen když hra **začne** po jejich vzniku; za hry se nenapustí |
| Hrady s turisty, letiště, lodě, městská doprava, konkurence | hotovo |
| Účetnictví: kolik firma celkem vydělala na uhlí, lidech, poště… | hotovo a **ukládá se** (`fin.total`), z toho jde poznat splněný úkol |
| Položka Příběh v menu | je tam, ale šedá |
| **Úkoly**, panel s úkoly, odměny | chybí |
| **Kapitoly** (co hráč vidí, když se změní doba) | chybí |
| Změny mapy podle roku (nová elektrárna, přehrada, zavřený důl) | chybí, výjimkou je jaderná elektrárna a konec železných dolů |
| Skutečné tratě s roky | jen neověřený rok příchodu železnice u měst (❓) |

**Jak dlouho to trvá:** jeden herní rok je 12 minut při rychlosti ×1 a 3 minuty při ×4. Roky 1918 až 1938 jsou tedy 4 hodiny (×1) nebo 1 hodina (×4), celé století 1918 až 2025 zhruba 21 hodin (×1) nebo 5 a půl hodiny (×4). Z toho plyne, že **kapitola má mít 10 až 20 let** a úkol by měl jít splnit za 1 až 3 herní roky.

---
## 3. Tři varianty

### Varianta A: Úkoly nad skutečnou mapou (nejmenší)
- **Co to je:** hraješ na mapě Česka nebo Československa jako dnes, navíc máš tlačítko 📖 se třemi úkoly najednou. Splníš jeden, přijde další. Celkem 15 až 20 úkolů, jeden společný seznam.
- **Co zažiješ:** pořád víš, co dělat dál. Úkol ti ukáže místo na mapě, po splnění přijde odměna a krátký text s historií.
- **Pokrok:** podle toho, co firma opravdu udělala. Nic nejde pokazit, úkol se dá přeskočit.
- **Práce:** 3 až 4 kroky.
- **Rizika:** malá. Hra se nemění, jen se čte její stav. Nevýhoda: po dvaceti úkolech „jen“ pokračuje Volná hra a dějiny jsou hlavně v textech.

### Varianta B: Kapitoly s dobou (doporučuji)
- **Co to je:** varianta A rozdělená na kapitoly podle období. Kapitola = titulní strana novin, 5 až 8 úkolů, závěrečné hodnocení. Tvoje firma, tratě a peníze přecházejí **z kapitoly do kapitoly**, je to jedna dlouhá hra na jedné mapě. Navíc se v pravých letech mění pár míst na mapě (třeba otevření nové elektrárny).
- **Co zažiješ:** začneš s jedním náklaďákem Praga L ✔ v roce 1918, přijdou letadla, válečná léta v tichosti, poválečná obnova, socialistická stavba, dálnice, sametová revoluce. Vidíš, jak se s dobou mění vozidla, zprávy i úkoly.
- **Pokrok:** uloží se s hrou, co je splněné. Kapitola se dá dohrát i později, hra tě nevyhodí.
- **Práce:** první kapitola (1918–1938) 5 až 6 kroků, každá další 1 až 2 kroky (hlavně texty a ověřování), změny na mapě podle roku 1 krok na každý druh.
- **Rizika:** střední. Ověřit fakta trvá déle než programovat. Velká mapa je na slabším telefonu pomalá, proto začít Českem. Musí se zvýšit verze uložené hry (staré hry se dál načtou).

### Varianta C: Samostatné mise na krajských mapách (největší)
- **Co to je:** každá kapitola má vlastní menší mapu (Střední Čechy, Ostravsko, Český ráj…), vlastní začátek, peníze a cíl. Mezi misemi mapa republiky, na které si vybíráš.
- **Co zažiješ:** kratší hry na 1 až 2 hodiny, každá jiná. Dobře se hraje na telefonu, menší mapa je rychlejší.
- **Práce:** 10 a víc kroků. Každý kraj potřebuje vlastní výřez terénu v podrobnějším měřítku, vyvážení peněz a zkoušení.
- **Rizika:** velká. Firma se v každé misi staví znovu od nuly, což se může omrzet. Hodně práce, než je vidět výsledek.

### Srovnání

| | A: úkoly | **B: kapitoly** | C: mise |
|---|---|---|---|
| Kroků do prvního hraní | 1 | **1** | 4 až 5 |
| Kroků celkem | 3–4 | **asi 6 na první kapitolu, pak po jedné** | 10+ |
| Historie | v textech | **v textech, úkolech a trochu i na mapě** | nejhlubší |
| Moje firma pokračuje | ano | **ano** | ne |
| Telefon | podle mapy | **podle mapy, začít Českem** | nejlepší |
| Co když nás to přestane bavit | hotové je i tak | **hotové je po každé kapitole** | rozdělaná mise k ničemu |

**Doporučuji B a začít přesně tím, co je stejné jako A.** První krok je pro obě varianty totožný, takže se teď nic nerozhoduje napevno. `NAVRH-mista.md` dříve doporučoval krajské mapy; to bylo v době, kdy celá mapa Česka ještě nebyla. Mise z varianty C jde přidat později jako „scénáře“.

---
## 4. Kapitoly (varianta B)

| # | Kapitola | Roky | O čem je | Co je pro ni ve hře nového |
|---|---|---|---|---|
| 1 | **První republika** | 1918–1938 | první firma, uhlí, autobusy, pivo, turisté, první letadla | úkoly a panel |
| 2 | **Těžká léta** | 1939–1947 | málo nových vozidel ✔, pak obnova: opravit a znovu rozjet dopravu | klidná kapitola, viz otázka 4 |
| 3 | **Velké stavby** | 1948–1968 | ocel, elektrárny, stavba přehrad: Lipno od roku 1952 ✔ | nové podniky se otevírají podle roku, později napouštění přehrady |
| 4 | **Sídliště a dálnice** | 1969–1988 | hodně lidí do práce, D1 od roku 1971 ✔, metro 1974 ✔, Dukovany 1985 ✔ | městská doprava už je, úkol s jadernou elektrárnou |
| 5 | **Svobodná doba** | 1989–2003 | nová vozidla ze zahraničí, konkurence, turisté | silnější soupeři |
| 6 | **Dnešek a zítřek** | 2004– | elektrobusy, obnovitelné zdroje, Pendolino 2005 ✔ | elektromobilita už je |

Kapitola začíná 1. ledna svého roku, i když předchozí úkoly nejsou hotové. Ty zůstanou v seznamu jako „dohnat“.

---
## 5. První kapitola: ukázka úkolů

Čísla jsou odhad, po prvním hraní se doladí. Sloupec „Jak to hra pozná“ ukazuje, že skoro všechno už umí.

| # | Úkol | Co hráč udělá | Jak to hra pozná | Odměna (odhad) | Historie |
|---|---|---|---|---|---|
| 1 | **První fůra** (1918) | koupí Pragu L a odveze uhlí z dolu u Kladna do elektrárny | výdělek na uhlí je větší než nula | 2 000 Kč | Praga L ✔; těžba u Kladna ❓ (u nás přibližné místo) |
| 2 | **Autobus do Prahy** | spojí Kladno a Prahu autobusem, vydělá první tisícovku na lidech | výdělek na cestujících | 3 000 Kč | autobus Laurin & Klement ✔ |
| 3 | **Velká Praha** (1922) | postaví v Praze městskou linku o třech zastávkách | výdělek městské dopravy | 3 000 Kč | 1. ledna 1922 se k Praze připojily okolní obce ✔ |
| 4 | **Chmel a pivo** | doveze chmel do pivovaru a pivo do města | výdělek na chmelu i pivu | 4 000 Kč | chmel u Žatce a Rakovníka ❓ |
| 5 | **Na Karlštejn!** | sveze z města k hradu 200 turistů | hrad už si návštěvy počítá | 4 000 Kč | hrad založen okolo roku 1348 ✔ |
| 6 | **Vlastní koleje** | postaví první trať s nádražím na obou koncích a rozjede vlak | vlak s výdělkem | 6 000 Kč | trať na Kladno vznikla už před republikou ❓, viz otázka 5 |
| 7 | **První let** (od 1923) | postaví dvě letiště a pustí mezi nimi Aero A-10 | výdělek letadla | 8 000 Kč | ČSA vznikly 6. října 1923 ✔, Aero A-10 ✔ |
| 8 | **Deset let republiky** (28. 10. 1928) | zkouška na konec: 5 měst spojených, firma není v mínusu | trasy vozidel a stav peněz | oslavný výtisk novin | vznik republiky 28. října 1918 ✔ |

Úkoly 1 a 2 zároveň nahradí výuku pro nového hráče. Do roku 1938 se pak přidají další 2 až 3, například dovoz rudy do hutě, víno z jižní Moravy a výletní sezóna.

**Pravidla úkolů, která navrhuji:**
- Najednou jsou vidět nejvýš tři, vždy s tlačítkem **Ukázat na mapě**.
- Žádný nemá trest. Kdo nechce, dá **Přeskočit** a nepřijde o nic kromě odměny.
- Odměna je malá (pomůže, ale nevydělá za tebe). Jinak by se rozbila ekonomika, která je vyladěná.
- Jeden úkol = nejvýš dvě krátké věty zadání, aby se vešel na telefon. Delší historie je až po splnění, v novinách.

## 6. První malý krok (jde udělat samostatně)

**„Tři úkoly na mapě Česka.“** Jeden pull request.

1. Nový soubor `src/story.js`: seznam tří úkolů (první fůra, autobus, Karlštejn) a funkce „je hotovo?“. Jen data a čtení stavu, nic nekreslí.
2. Na Skutečné mapě přibude tlačítko **📖 Úkoly**: panel se třemi řádky, u každého postup („uhlí: 340 z 1 000 Kč“), **Ukázat na mapě**, a po splnění ✅ s jednou větou historie.
3. Bez odměn, bez kapitol a **bez změny uložené hry**: splněno se pozná z toho, co se už dnes ukládá (celkový výdělek podle zboží, návštěvy hradu).
4. Test `smoke-story.js`: nová hra nemá splněno nic, po dovozu uhlí je splněný první úkol a po uložení a načtení zůstane.

Co tím zjistíme: jestli tě úkoly baví, jestli je panel na telefonu čitelný a jak dlouho jeden trvá. Když ne, zahodí se jeden malý soubor.

**Další kroky potom** (každý zvlášť, pořadí jde měnit):

| Krok | Obsah | Uložená hra |
|---|---|---|
| 2 | položka Příběh v menu ožije: začátek 1918 na mapě Česka, titulní strana novin, seznam 8 úkolů, odměny, Přeskočit | verze + 1 |
| 3 | noviny a období napojené na úkoly (událost roku přinese úkol) | beze změny |
| 4 | hodnocení na konci kapitoly a přechod do další | beze změny |
| 5 | místa podle roku: podnik se v pravém roce otevře nebo zavře, s rokem předem ohlášeným v novinách | verze + 1 |
| 6 | ověření a doladění první kapitoly podle tvého hraní | beze změny |
| 7 a dál | kapitoly 2 až 6, po jedné | beze změny |
| zvlášť | napuštění přehrady za hry (Lipno, Orlík): voda zatopí údolí a s ním cesty. Nejtěžší kousek, jen samostatně po schválení | verze + 1 |

## 7. Jak zapojit historická období

Dnes období mění jen název a hlášku. V Příběhu navrhuji, aby **období určovalo nabídku úkolů a zprávy, ne pravidla hry**. Konkrétně:

- **Ano:** kapitola podle období, titulní strana novin na začátku, úkoly „na dobu“, otevírání podniků ve správných letech.
- **Ano, po malých kouscích:** vzhled nových domů podle doby (už z části je), barvy vozidel podle dopravce.
- **Ne:** jiné ceny, přídělový systém, znárodnění firmy. Pro hráče by to bylo nespravedlivé („sebrali mi autobusy“) a pro nás těžké na vyvážení. Znárodnění roku 1948 může být jen v novinách.

## 8. Rizika a co s nimi

| Riziko | Co s ním |
|---|---|
| Nepřesná historie | do hry jde jen to, co má zdroj; ostatní zůstane bez letopočtu. Roky příchodu železnice (126 údajů) jsou všechny ❓, proto na nich žádný úkol nestavět |
| Skutečné podniky jsou jen přibližně | v textu psát „u Kladna“, ne jméno konkrétního dolu |
| Velká mapa na telefonu | začít Českem 512 × 512; Československo nabídnout až jako druhou možnost |
| Prázdno mezi úkoly, dlouhé vzdálenosti | první úkoly dát blízko sebe (Praha, Kladno, Karlštejn, Rakovník) |
| Hráč úkol nemůže splnit (vozidlo se už neprodává, podnik zanikl) | u každého úkolu test, že jde splnit v celém svém období; vždy jde přeskočit |
| Náhodná hra se nechtěně změní | úkoly jen čtou stav; společná pravidla zůstávají |

## Rozhodnutí autora (26. 12. 2026)

- **Varianta B**, mapa **Československo** 1024 × 512 (na telefonu jede bez dopravy plynule). Přehrady se už za hry napouštějí (0.196).
- Provází **starý výpravčí** a noviny. Za dokončenou kapitolu může být sběratelské auto do garáže (návrh).
- **Válka se nevynechává**, je to kus historie a má být vidět. Platí místo „tiché kapitoly“ v oddílu 4 a otázky 4: mobilizace a Mnichov 1938, protektorát a Slovenský stát, málo pohonných hmot a žádná nová vozidla, zatemněná města (využije noc ve 3D), poničené tratě a mosty, květen 1945 a obnova. Vážně a věcně, bez bojů a bez oslavování. Každý údaj musí mít zdroj.
- **Velké stavby z materiálu:** být u vzniku ikonických staveb. Kapitola 1 má pět staveb, na řadu přijde materiál na **Lipno** a na **elektrárny** (kapitola 3).
- **Čas běží normálně.** Stavba má termín a odměnu; kdo nestihne, tomu ji dostaví jiní bez odměny, aby příběh držel kontinuitu. Ostatní úkoly termín nemají.
- **Víc úkolů než osm:** kapitola 1 jich má 24. Odměna: menší peníze za úkol a auto do garáže za kapitolu.

### Zdroje údajů v kapitole 1 (ověřeno 26. 12. 2026)
- cs.wikipedia.org: Městská autobusová doprava v Praze (linka A 21. 6. 1925), Vodní nádrž Vranov (1929–1933), Československé státní dráhy (28. 10. 1918), Vítkovické železárny (pec 1836, koks), Slovenská strela (červenec 1936), Žatecký chmel, Velká hospodářská krize, Wikov 35 (Kapka 1931, 110 km/h).
- Vyhledávač, shoda více webů: Veletržní palác (Tyl a Fuchs, otevřen 1928 k 10. výročí; začátek stavby se uvádí 1924 i 1925), Nová radnice v Ostravě (28. 10. 1930, věž 85,6 až 86 m; začátek 1924 nebo 1925), Baťův mrakodrap (77,5 m, Karfík; stavba se uvádí 1937–1938 i 1936–1939), první let ČSA 29. 10. 1923 Kbely – Bratislava.
- Noviny ve hře (`newsdata.js`): Velká Praha 1922, katedrála 1929, Ruzyně 1937, Mnichov 1938. Věty výpravčího bez letopočtu jsou jen vyprávění.

## 9. Otázky pro autora

Doporučená odpověď je vždy první.

1. **Která varianta?** B (kapitoly), A (jen úkoly), nebo C (mise)? První krok je u A i B stejný.
2. **Která mapa?** Česko 512 × 512 (rychlejší), nebo rovnou Československo 1024 × 512? Když Česko, chceš slovenské úkoly přidat později jako druhý příběh?
3. **Mají úkoly peněžní odměnu?** Malou, nebo žádnou (jen pochvala v novinách)?
4. **Roky 1939 až 1945:** krátká tichá kapitola bez válečných témat (jen „málo nových vozidel“ a pak obnova), nebo je v Příběhu úplně přeskočit?
5. **Koleje na začátku:** v roce 1918 už skutečná železnice stála. Má být mapa bez kolejí jako dnes (stavíš si vlastní firmu), nebo mají stát hlavní tratě hotové a cizí? Druhá možnost je výrazně víc práce.
6. **Smí se úkol nesplnit?** Navrhuji bez časového limitu a s přeskočením. Nebo chceš u některých termín s bonusem?
7. **Čím končí Příběh?** Rokem 2025 s celkovým hodnocením a pokračováním ve volné hře, nebo dřív (třeba 1989)?
8. **Kdo ti úkoly dává?** Noviny Bohemský Návěstník (už jsou), nebo postava, třeba starý výpravčí, který tě provází?
9. **Chceš do příběhu Suchdol nad Lužnicí** jako jedno z prvních míst (třeba úkol s pískem nebo dřevem)?
10. **Který úkol z tabulky v oddílu 5 bys vyhodil a co ti tam chybí?**

Stačí odpovědět čísly, třeba „1B, 2 Česko, 3 malou…“. Podle toho se udělá první krok z oddílu 6.
