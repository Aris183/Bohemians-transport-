# Návrh: letadla a letiště – K SCHVÁLENÍ (v kódu zatím nic není)

Podle pravidel projektu je to velká změna, proto nejdřív varianty a doporučení. Letadla jsou v ROADMAPU zapsaná jako „další dopravní prostředky“.

## 1. Co letadlo ve hře znamená

Nové vozidlo (`kind: 'plane'`), které **neleží na silnici ani na kolejích**, ale letí po přímce mezi dvěma letišti. Proto nepotřebuje hledání cesty (`bfs`) a může létat přes vodu i kopce, což je jeho hlavní výhoda proti autobusu a vlaku. Platí se za osobu a kus pošty jako u autobusu; zvláštností jsou rychlost, cena a dlouhé vzdálenosti.

## 2. Tři varianty rozsahu

| | A – Letiště jako zastávka (doporučuju) | B – Letiště s kapacitou | C – Plný letecký provoz |
|---|---|---|---|
| Letiště | jedna budova (dráha, odbavovací budova, hangár) | + více stání, fronta, třídy letišť | + řízení letového provozu, vzletové a přistávací dráhy zvlášť |
| Letadlo | cestující + pošta, přímý let, vzlet / let / přistání s výškou a stínem | + nákladní letadla, poruchy | + počasí, přeplněný vzdušný prostor |
| Objednávky | stejné jako u autobusu (seznam zastávek) | stejné | složitější plán |
| Nárok | střední (asi 3 pull requesty) | velký | velmi velký |
| Riziko | nízké (znovu se používá kód autobusů) | střední | vysoké |

**Doporučení: A.** Vejde se do dnešní stavby (stanice, objednávky, ceny podle vzdálenosti) a dá se později rozšířit na B.

## 3. Jak to funguje ve variantě A

**Letiště** (nový nástroj v nabídce Silnice nebo nová skupina „Letecká doprava“):
- Plocha podle éry: od 1920. let **travnatá dráha** (např. 5×2 pole, rovina), později asfaltová dráha a odbavovací budova (větší, dražší).
- Umístění: rovné pole bez budov, silnice a vody; dráha rovná a dostatečně dlouhá (kontrola jako u nádraží).
- Letiště je zároveň **stanice** (`state.stations`, druh `air`) – přijímá cestující jako osobní zastávka (stejný dosah měst, stejné čekání).
- Hangár je součástí letiště (nákup letadla přímo v něm, jako v depu).

**Letadlo:**
- Nový stav pohybu: `parked` → `takeoff` → `cruise` → `landing` → `parked`. Dráha je přímka v mapě; letadlo má výšku `z` (kreslí se o `z` výš a stín zůstane na zemi).
- Rychlost v polích za krok je několikanásobně větší než u autobusu; cena letenky stejným vzorcem jako u autobusu, ale s vyšším koeficientem vzdálenosti, aby se vyplatily jen dlouhé spoje.
- Přistání obsazuje dráhu: další letadlo čeká ve vzduchu (jednoduchá fronta, žádné srážky).
- Letadlo má model (`eras.js`) s kapacitou, rychlostí, cenou a kartou ⓘ jako ostatní vozidla.

**Éry a modely** (ověřím na Wikipedii v samostatném kole, nic nevymýšlím):
- První letadlo ve hře asi **1920. léta** (přesný rok a typ ověřím; je spojené s počátky československých aerolinií).
- Další modely podle období: vrtulová, proudová, turbovrtulová, moderní dopravní letadla; po roce 2025 vymyšlené.
- Zástupné letadlo označím jako „zástupné“ jako u autobusu K1, dokud není ověřený typ.

**Vzhled:** letadla i letiště kreslím kódem (žádné obrázky), stín, vrtule se točí, podvozek se zasune ve výšce. Pohled z kabiny letadla zatím ne.

## 4. Technicky (malé kroky, každý jako PR)

1. **Letiště:** `air.js` (pravidla umístění, údaje), kreslení v `renderer.js`, nástroj v `interface.js`, uložení (`VERSION` +1), `testworld.js`.
2. **Letadlo:** nový druh vozidla, pohyb po přímce s výškou, příkazy a výdělek v `trucks.js` / `air.js`, vykreslení se stínem, panel vozidla.
3. **Modely:** záznamy `plane` v `eras.js` s ověřenými údaji, nabídka v hangáru, karta ⓘ.
4. **Doladění:** vyvážení ceny, rychlosti a kapacity simulací, zvuk motoru, README / ROADMAP / changelog.

Každý krok: aktualizace README + ROADMAP, záznam v changelogu, testy (`smoke-testworld` + nový `smoke-air.js`) a snímek obrazovky.

## 5. Co by letadlo NEMĚLO dělat (v rámci A)
- Nelétá počasí, nehody ani přeplněný vzdušný prostor.
- Nemění pravidla jiných vozidel ani růst měst (hluk letiště a podobné jsou případné rozšíření).
- Neběží po silnici ani kolejích.

## 6. K rozhodnutí
1. **Souhlasíš s variantou A** (doporučeno), nebo chceš B / C?
2. **Kdy mají letadla začít:** od nějakého roku z 20. let (doporučuju „kdy opravdu začaly lety v Československu“, ověřím), nebo až později (třeba 1945)?
3. **Pošta:** má letadlo vozit i poštu (jako autobus), nebo jen cestující? Doporučuju obojí.
4. **Letiště:** jedna velikost podle éry (doporučuju), nebo si hráč vybírá z několika velikostí?
5. Mám nejdřív udělat **jen krok 1 (letiště)** a pak se ptát, nebo rovnou 1 a 2 v jednom PR? Doporučuju po krocích.
