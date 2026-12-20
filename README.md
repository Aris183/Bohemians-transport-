# Bohemian Transport

Dopravní strategie inspirovaná hrou OpenTTD. Běží přímo v prohlížeči a je určená hlavně pro hraní na telefonu (Android) na šířku.
Celá hra je napsaná v čistém HTML, CSS a JavaScriptu. Nepoužívá žádné knihovny ani obrázky: vše se kreslí kódem na `<canvas>`.

**V jaké fázi hra je:** raný prototyp. Hraje se s jednou surovinou (dřevo), jedním druhem vozidla (nákladní auto) a jednou dvojicí podniků (lesní těžba a pila).
Podrobně v [ROADMAP.md](ROADMAP.md): co je hotové, co je rozpracované, známé chyby a plány.

## O co ve hře jde

- Začínáš v roce 1900 s 5 000 Kč na náhodně vytvořené mapě 56 × 56 polí (tráva, les, voda).
- Na mapě stojí **lesní těžba** (kácí okolní les a hromadí dřevo) a **pila** (dřevo zpracuje na prkna).
- Postavíš **zastávku** u lesní těžby (nakládka) a u pily (vykládka), spojíš je **silnicí** (přes vodu **mostem**), postavíš **depo** a koupíš **nákladní auto**.
- Auto vozí dřevo a za každý kus dodaný do pily dostaneš 10 Kč.
- Když dojdou peníze, můžeš si půjčit v bance. Úrok je 1 % měsíčně.

## Jak hru spustit

### Na internetu (GitHub Pages)
Hra se zveřejňuje z větve `main`:
**https://aris183.github.io/Bohemians-transport-/**

Po nahrání změn do `main` trvá zhruba minutu, než se nová verze objeví. Když se stránka nezmění, obnov ji, případně vymaž mezipaměť prohlížeče.

### Na počítači (lokálně)
Hra používá JavaScriptové moduly (`type="module"`). Ty prohlížeč z obyčejného souboru (`file://`) nespustí, proto je potřeba jednoduchý server:

```bash
# v kořenové složce projektu (tam, kde je index.html)
python3 -m http.server
```

Pak v prohlížeči otevři `http://localhost:8000`. Na počítači funguje i myš: tahem posouváš mapu, kolečkem ji přibližuješ.

## Ovládání na telefonu

Hra počítá s telefonem otočeným **na šířku**. Na výšku se ukáže výzva k otočení a tlačítko „Hrát i na výšku“.

### Prsty
| Pohyb | Co udělá |
|---|---|
| **Jeden prst – tah** (bez zvoleného nástroje) | posun mapy |
| **Jeden prst – klepnutí** na pole | popis pole (tráva, les a kolik zbývá dřeva, voda, silnice…) |
| **Klepnutí na budovu** | panel s údaji o budově (sklad, výroba, auta v depu) |
| **Klepnutí na auto** | panel auta (trasa, poslat na cestu nebo do depa, prodat) |
| **Dva prsty** | posun a přiblížení mapy. Funguje vždy, i se zvoleným nástrojem. |

### Horní lišta
- **Peníze ▾:** klepnutím otevřeš banku (půjčit nebo splatit 5 000 Kč, limit 50 000 Kč).
- **Datum:** rok má 12 měsíců po 30 dnech.
- **▶ ×1:** rychlost času. Klepáním přepínáš ×1 → ×2 → ×4 → pauza.
- **☰:** pauza a menu (Pokračovat, Uložit hru, Nahrát hru, Hlavní menu).

### Nástroje (tlačítka vpravo)
| Nástroj | Cena | Jak se používá |
|---|---|---|
| 🚏 **Zastávka** | 100 Kč | Klepni na trávu nejdál 3 pole od lesní těžby (vznikne **nakládka**, modrá střecha) nebo od pily (**vykládka**, oranžová střecha). Objeví se náhled 2×2. Šipkami ho doladíš a stiskneš **Potvrdit**. |
| 🏠 **Depo** | 200 Kč | Stejně jako zastávka: klepnutí, náhled, šipky, Potvrdit. |
| 🛣️ **Silnice** | 10 Kč/pole | **Táhni jedním prstem.** Vytyčí se rovná čára: zelená pole se postaví, červená ne. Silnice se postaví, když prst pustíš. Staví se jen na volnou trávu. |
| 🌉 **Most** | 50 Kč/pole | Stejně jako silnice, jen přes vodu. Most musí navazovat na břeh nebo na jiný most. |
| 🚜 **Buldozer** | 5–60 Kč | Klepnutím zboříš zastávku nebo depo. Tahem bouráš silnice, mosty a les (pokácení 15 Kč). Lesní těžbu ani pilu zbourat nejde. |

Opětovné klepnutí na zvolený nástroj ho vypne.

### Depo a auta
1. Postav **nakládku** u lesní těžby, **vykládku** u pily a **depo**. Všechno spoj silnicí.
2. Klepni na **depo**. V panelu stiskni **Koupit** (nákladní auto 150 Kč, uveze 20 ks dřeva). Auto zůstane stát v depu.
3. U auta stiskni **Nastavit**. V panelu auta šipkami ◀ ▶ vybereš, **odkud** (nakládka) a **kam** (vykládka) jezdí.
4. **🟢 Poslat na cestu:** auto vyjede a samo jezdí tam a zpět.
5. **🔴 Poslat do depa:** auto se vrátí. V depu ho můžeš **prodat** za 75 Kč.

Když auto nenajde cestu, napíše to v panelu („nenašlo cestu – spoj zastávky silnicí“). Auta jezdí po silnicích, mostech, zastávkách a depech.

### Ukládání a nastavení
- **Uložit hru / Nahrát hru:** 3 pozice v úložišti prohlížeče (localStorage). Uložená hra zůstává jen v tom prohlížeči a na tom zařízení.
- **Nastavení:** nápověda zapnuto/vypnuto, velká tlačítka, kvalita grafiky (nízká / střední / vysoká), celá obrazovka, **ukazatel FPS**.
- **Ukazatel FPS:** v horní liště ukazuje, kolik snímků za vteřinu se kreslí a kolik ms trvá jeden snímek. Hodí se ke kontrole plynulosti na telefonu. Když hra běží, kreslí se nejvýš 20 snímků za vteřinu (to stačí na animace). Při posouvání mapy prstem až tolik, kolik zvládne obrazovka.

## Soubory projektu

```
index.html     stránka hry: plátno, lišta, panely, tlačítka; spouští src/main.js
main.css       vzhled rozhraní (lišta, panely, tlačítka, menu, rozložení na šířku)
README.md      tento popis
ROADMAP.md     stav hry: hotovo, rozpracováno a známé chyby, plány
CLAUDE.md      pokyny pro Claude Code (jak se mnou pracovat)
src/           veškerý kód hry (jedna plochá složka)
```

### Co dělá který soubor v `src/`

**Základ**
| Soubor | K čemu slouží |
|---|---|
| `config.js` | **Všechna čísla na jednom místě:** velikost mapy, ceny, rychlost a kapacita aut, půjčky, výroba, rozmístění podniků. |
| `state.js` | Celý stav hry v jednom objektu `state` (mapa, budovy, auta, peníze, datum, ovládání). Funkce `resetGame()` vrací hru na začátek. |
| `main.js` | Spuštění hry: propojí menu, simulaci, grafiku a ovládání. Obsahuje hlavní smyčku (každých 50 ms simulace, rozhraní a kreslení). |

**Simulace** (neví nic o obrazovce)
| Soubor | K čemu slouží |
|---|---|
| `gameLoop.js` | Herní čas: 1 den = 1 vteřina při ×1, přepínání rychlosti, denní výroba, měsíční úrok, kroky aut. |
| `production.js` | Denní výroba: lesní těžba kácí nejbližší les, pila mění dřevo na prkna, vykácený les po 90 dnech doroste. |
| `trucks.js` | Nákladní auta: nákup, prodej, trasa odkud/kam, vyslání a návrat do depa, nakládka, vykládka a výdělek, jízda. |
| `economy.js` | Půjčka, splátka a měsíční úrok. |
| `pathfinding.js` | Hledání nejkratší cesty po silnicích (prohledávání do šířky). |
| `world.js` | Pomocné funkce mapy: je pole v mapě, je místo volné, zápis a smazání budovy, po čem se dá jezdit, vzdálenosti. |
| `generation.js` | Vytvoření náhodné mapy (šum → voda, les, tráva) podle semínka (`seed`) a generátor náhodných čísel. |
| `industries.js` | Rozmístění lesní těžby (3×3) a pily (4×4) na nové mapě. |
| `buildings.js` | Stavění a bourání: zastávky a depa s náhledem, silnice, mosty a buldozer v rovné čáře, ceny, texty do panelů budov. |

**Grafika** (jen čte stav a kreslí)
| Soubor | K čemu slouží |
|---|---|
| `renderer.js` | Kreslení celé mapy: terén, voda, stromy, silnice, mosty, budovy, auta, náhledy, popisky, úrovně kvality. Kvůli rychlosti kreslí nepohyblivé věci jednou do **mezipaměti** (viz níže). |
| `camera.js` | Kamera: posun, přiblížení, přepočet bodu na obrazovce na pole mapy. |
| `iso.js` | Přepočet pole na izometrický bod. Zatím ho nic nepoužívá (viz ROADMAP). |

**Ovládání a rozhraní**
| Soubor | K čemu slouží |
|---|---|
| `controls.js` | Dotykové ovládání: jeden prst, dva prsty, tah čáry, klepnutí na pole nebo auto, kolečko myši. |
| `interface.js` | Horní lišta, tlačítka nástrojů, panel náhledu stavby, panel budovy a depa, panel auta, banka, nápovědy. |
| `menu.js` | Hlavní menu, pauza, uložení a nahrání (3 pozice), Nastavení. |
| `settings.js` | Nastavení hráče, které se ukládá do prohlížeče zvlášť od uložených her. |
| `saves.js` | Ukládání celé hry do localStorage. Obsahuje číslo `VERSION` uloženého formátu. |

Odkazy mezi soubory: `config.js` a `state.js` čtou všichni. Simulace (`gameLoop`, `production`, `trucks`, `economy`) nevolá kreslení ani rozhraní. `renderer.js` jen čte `state`.

## Kde se co upravuje

| Chci změnit… | Kde |
|---|---|
| **Velikost mapy** | `config.js` → `N` (pozor, staré uložené hry s jinou velikostí nepůjdou nahrát) |
| **Kolik je vody a lesa** | `generation.js` → `generateWorld()`: řádek `w < 0.3 ? T.WATER : (f > 0.58 ? T.FOREST : T.GRASS)`. Větší číslo u `w` znamená víc vody, menší číslo u `f` víc lesa. |
| **Kolik a jak daleko jsou podniky** | `config.js` → `IND_PAIRS`, `IND_MIN_DIST`, `IND_MAX_DIST`, `IND_SPACING`; logika rozmístění v `industries.js` |
| **Ceny staveb a bourání** | `config.js` → `COST`, `DEMOLISH_COST` |
| **Startovní peníze a rok** | `config.js` → `START_MONEY`, `START_YEAR` |
| **Výdělek za dřevo** | `config.js` → `WOOD_PRICE` |
| **Půjčky a úrok** | `config.js` → `LOAN_STEP`, `LOAN_MAX`, `INTEREST`; výpočet v `economy.js` |
| **Les a výroba** | `config.js` → `FOREST_STOCK`, `REGROW_DAYS`, `REGROW_STOCK`, `LUMBER_RADIUS`, `PLANK_RATE`; logika v `production.js` |
| **Auta (kapacita, rychlost, cena, prodej)** | `config.js` → `TRUCK_CAP`, `TRUCK_SPEED`, `COST.truck`, `TRUCK_SELL`; chování v `trucks.js` |
| **Jak daleko smí stát zastávka od podniku** | `config.js` → `NEAR` |
| **Rychlosti času** | `config.js` → `SPEEDS`; popisky tlačítka v `interface.js` → `SPEED_LABELS` |
| **Grafika terénu, budov a aut** | `renderer.js`: barvy nahoře (`GRASS`, `FOREST`, `DIRT`), `groundTile()` (terén), `roadLayer()` (silnice a mosty), `drawLumber()`, `drawSawmill()`, `drawDepot()`, `drawStation()`, `truck()` |
| **Úrovně kvality grafiky** | `renderer.js` → `QUALITY` |
| **Mezipaměť kreslení (výkon, paměť)** | `renderer.js`, část „mezipaměť“: `RW`, `RH` (velikost obdélníku), `S_MAX` (od jakého přiblížení se kreslí přímo), `MAX_PIXELS` (kolik paměti smí zabrat), `REBUILD_MS` |
| **Vzhled tlačítek a panelů** | `main.css` |
| **Texty nápověd** | `interface.js` → `MODE_HELP`, `IDLE_TEXT` |

**Pozor:** některé texty mají čísla napsaná přímo, například „10 Kč za pole“ v `MODE_HELP`, „veze 20 ks“ a „Půjčit 5 000“ v `interface.js` nebo „1 ks za den“ v `buildings.js`. Když změníš číslo v `config.js`, uprav i tyto texty (seznam je v ROADMAP.md).

## Jak funguje kreslení (mezipaměť)

Kreslit celou mapu tvar po tvaru každý snímek je na telefonu pomalé. Proto `renderer.js` kreslí ve vrstvách:

1. **Podklad a stromy z mezipaměti.** Mapa je rozdělená na obdélníky (256 × 128 bodů mapy). Každý se nakreslí jednou do skrytého plátna (terén, silnice, mosty, stromy) a pak se jen kopíruje. Obdélník se překreslí sám, když se v něm změní terén, silnice, most, budova nebo počet stromů. Pozná to podle „otisku“ (`chunkSig`). Po větší změně přiblížení se obdélníky překreslují postupně, aby se hra nezasekla.
2. **Vlnící se voda** se kreslí každý snímek, ale hromadně (pole se sdruží podle jasu). Voda těsně vedle lesa a pod mosty se nevlní, protože je v mezipaměti.
3. **Stromy před auty a budovami** se kreslí znovu přes ně (z malých hotových obrázků), aby je správně zakryly.
4. **Auta, budovy, náhledy a popisky** se kreslí každý snímek jako dřív.

Při velkém přiblížení (`S_MAX`) je vidět málo polí, takže se kreslí přímo postaru, bez mezipaměti.

**Důležité:** když přidáš do podkladu něco, co závisí na novém údaji ve `state` (např. koleje nebo nový druh terénu), přidej ho i do otisku v `chunkSig()`. Jinak se změna na mapě neukáže, dokud se obdélník nepřekreslí z jiného důvodu.

## Jak přidávat nové funkce

1. **Nejdřív popiš, co a proč** (a u větší změny si ji nech schválit, viz CLAUDE.md).
2. **Nová čísla** (ceny, rychlosti, velikosti) dej do `config.js`, ne přímo do kódu.
3. **Nová data hry** přidej do `state.js`. Když se mají ukládat, přidej je i do seznamu `FIELDS` v `saves.js` a **zvyš `VERSION`**. Staré uložené hry se pak slušně odmítnou místo toho, aby hru rozbily.
4. **Logiku** (co se děje každý den nebo krok) piš do souborů simulace (`gameLoop.js`, `production.js`, `trucks.js`, `economy.js`). Ty nesmějí sahat na obrazovku. Když chtějí překreslit, nastaví `state.redraw = true`, případně `state.hudDirty = true` pro horní lištu.
5. **Kreslení** patří jen do `renderer.js` (u věcí v podkladu nezapomeň na `chunkSig`, viz výše), **tlačítka a panely** do `interface.js` (+ `index.html`, `main.css`), **gesta** do `controls.js`.
6. **Nová budova:** kód v `config.js` (`B`, `SIZE`), záznam v `BUILDING_TYPES` v `buildings.js` (už má připravené `inputs` a `outputs` pro výrobní řetězce), kreslicí funkce v `renderer.js` → `drawBuilding()`.
7. **Ověř změnu:**
   - `node --check src/*.js` (kontrola syntaxe),
   - spusť hru (`python3 -m http.server`) a vyzkoušej ji, ideálně i na telefonu se zapnutým ukazatelem FPS.
8. **Aktualizuj README.md a ROADMAP.md.** Změny dávej do samostatné větve a přes pull request do `main`.
