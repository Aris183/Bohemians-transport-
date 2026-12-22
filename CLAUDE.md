# Bohemian Transport – pokyny pro Claude Code

Hra inspirovaná OpenTTD, běží v prohlížeči (HTML + JavaScript moduly + Canvas, bez knihoven a obrázků).
Hostuje se na GitHub Pages, hlavní větev je `main`. Autor je začátečník, hraje a testuje z Androidu.

## Jak se mnou pracovat
- Piš česky. Postupuj po malých krocích a vysvětluj důležitá rozhodnutí.
- Nevytvářej zbytečně složitou architekturu. Zachovej funkční části.
- U větší změny řekni: co se změnilo, proč, které soubory jsou nové a upravené, jak to ověřit.
- Velké změny nejdřív popiš a nech schválit. U důležitých rozhodnutí nabídni varianty a doporuč jednu.
- Chyby v původním kódu nejdřív popiš.
- Jasně rozliš, co bylo skutečně otestováno (spuštěno) a co jen zkontrolováno v kódu.
- Změny dávej do samostatné větve a otevři pull request, nikdy nepřepisuj `main` přímo.

## Struktura (vše v `src/`, jedna plochá složka)
- `state.js` – celý stav hry na jednom místě. `config.js` – čísla a ceny.
- Simulace (`gameLoop.js`, `trucks.js`, `production.js`, `economy.js`) nezná obrazovku.
- `renderer.js` jen čte stav a kreslí. Podklad a stromy kreslí do mezipaměti; nový údaj, na kterém podklad závisí, přidej do `chunkSig()` (popis v README). `controls.js` + `interface.js` + `main.js` – ovládání a rozhraní.
- `saves.js` – ukládání; při změně struktury stavu zvyš `VERSION`.

## Testování
- `node --check src/*.js` ověří syntaxi. Hru lze spustit `python3 -m http.server` v kořeni a otevřít v prohlížeči.
- Při změnách kreslení a ovládání zkus skutečný prohlížeč (Playwright) a ověř snímky obrazovky.
- **Po každé implementaci spusť aktuální verzi v Testovacím světě:** `python3 -m http.server 8765 &` a `NODE_PATH=$(npm root -g) node tools/smoke-testworld.js` (staví svět s řekou, mosty, tunely, svahy a řetězcem podniků; hlásí chyby). Nové věci (vozidla, budovy, terén) přidej i do Testovacího světa (`src/testworld.js`), ať jdou hned vyzkoušet.

## Pravidla pro každou změnu
- Po každé větší změně aktualizuj `README.md` (popis, ovládání, soubory) a `ROADMAP.md` (hotovo, rozpracováno a známé chyby, plány).
- U každé změny, kterou hráč nebo tester uvidí, přidej nahoru záznam do `src/changelog.js` (nové číslo verze, datum, název, stručné body česky). Čistě dokumentační změny (např. měření) záznam mít nemusí.
- Každou novou věc ve hře (nástroj, budova, zboží, vozidlo, pravidlo, nastavení) zohledni i v **nápovědě** `src/help.js` a oprav v ní, co přestalo platit. Pak spusť `tools/smoke-help.js`, který hlídá chybějící názvy.
- Na konci práce vždy napiš, co bylo skutečně otestováno (spuštěno) a co jen zkontrolováno v kódu.
- Změny dávej do samostatné větve a otevři pull request.

## Plány do budoucna (zatím neimplementovat bez schválení)
Historická období, další dopravní prostředky, výrobní řetězce (vstupy/výstupy budov), reálné mapy, grafika z obrázků.
