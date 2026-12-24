# 3D svět jako hlavní svět (krok 5)

3D svět (`lab/svet.html`) je od téhle změny hlavní svět hry. 2D mapa zůstává v kořeni jako záloha pro slabé telefony a prohlížeče bez WebGL 2. Nové věci přibývají jen ve 3D.

## Prověrka: co uměla 2D hra a jak je na tom 3D

| Oblast | Dřív ve 3D | Teď |
| --- | --- | --- |
| Hlavní menu, Pokračovat | vlastní úvodní okno, bez Pokračovat | jedno menu v kořeni, Nová hra a Pokračovat vedou do 3D |
| Volby nové hry | jen velikost, terén a města | všechny: i voda, průmysl a konkurence |
| Konkurence | běžela jen v kopii 2D hry | jde zapnout v nové 3D hře (panely a žebříček jsou společné) |
| Testovací svět | jen rok 1980 | výběr roku jako ve 2D (předvolený 1970) |
| Příběh | není ani ve 2D | šedá položka v menu |
| Uložené hry | 3 pozice a automatická | navíc „Naposledy hraná“, společný seznam s 2D, mazání 3D pozic |
| Přepsání pozice při ukládání | bez ptaní | hra si vyžádá potvrzení |
| Soubor s hrou | chyběl | uložit, poslat i nahrát v obou světech |
| Nastavení | kvalita, zvuk, počasí, období | navíc noviny, provozní náklady, inflace, automatické ukládání, celá obrazovka |
| Co je nového | chybělo | ☰ → Nastavení (posledních 25 verzí) |
| První kroky nového hráče | jen věta o ovládání | jednorázové okno se čtyřmi kroky |
| Noviny, nápověda, archiv, zprávy | bylo | beze změny; nová hra začíná novinami jako ve 2D |
| Banka, přehled, finance, sídlo firmy, název a znak | bylo (společné panely) | beze změny |
| Města, potřeby, hodnocení, stromy, úplatek, vyvlastnění | bylo (klepnutí na dům) | beze změny |
| Rok, období, počasí | bylo (horní lišta) | beze změny |
| Klávesnice | WASD, šipky, Q/E, R/F, +/−, Home, Esc | beze změny |
| Bankrot | bylo | odkazy vedou do nového menu |

## Co ve 3D pořád chybí (větší věci, jen popis)
1. **Průhlednost (🏠, klávesa X):** ve 2D zprůhlední nebo skryje stromy, domy a podniky. Ve 3D to z části nahrazuje otočení kamery a filtr popisků; skrýt domy ve městě při stavbě zastávky by se hodilo. Vyžaduje zásah do bloků (`chunks.js`, `objects.js`).
2. **Bubliny s výdělky** nad zastávkou. Výdělek je zatím vidět jen v panelu vozidla a v bance.
3. **Velká tlačítka** (volba ze 2D) ve 3D nejsou, tlačítka mají stejně aspoň 40 px.
4. **Příběh** se skutečnou mapou: viz ROADMAP.

## Jak je to udělané
- **Adresy:** kořen `/` je hlavní menu (`index.html`, `src/menu.js`). 3D svět dostane v adrese, co má otevřít: `lab/svet.html?nova&size=…`, `?test=rok`, `?hra=pozice`, `?prenos`. Po přečtení se adresa vyčistí. Bez údajů vrátí hráče do menu. Kořen umí `?2d` (záložní mapa), `?hry`, `?nova` a `?prenos`.
- **Uložené hry** (`src/gamelist.js`): oba světy mají dál vlastní pozice a stejný formát. Do pozic 2D se z menu nikdy nezapisuje. Kopie je bajt po bajtu stejná.
- **Kopie, když jsou 3D pozice plné:** menu se zeptá, kterou přepsat, a znovu si vyžádá potvrzení. Druhá možnost je otevřít kopii bez uložení.
- **Naposledy hraná:** 3D hra se uloží při odchodu do menu, při přepnutí na jinou aplikaci a při zavření karty. Nakouknutí do nové hry (do 30 dnů, bez stavby) ji nepřepíše. Testovací svět se neukládá.
- **Předání hry mezi stránkami** (soubor, přechod 3D → 2D) jde přes `sessionStorage`, takže nezabere žádnou pozici.
- **Plné úložiště:** neúspěšný zápis nechá původní obsah pozice být. Hráč dostane vysvětlení, může uložit do souboru nebo smazat 3D pozici.
- **Rychlý přechod:** během čtení menu se stáhne knihovna pro 3D. Při načítání je vidět ukazatel, při stavbě krajiny procenta.
- **Slabý telefon:** začíná se na střední kvalitě, na telefonu do 3 GB paměti na nízké. Když je i nízká asi 20 sekund pod 16 snímky za sekundu, objeví se jednou lišta s nabídkou 2D.

## Přesun souborů z `lab/` (návrh, neuděláno)
Hlavní svět by patřil spíš do `svet/` než do `lab/`. Hráč adresu skoro nevidí a přesun by rozbil záložky, testy a rozdělané větve. Doporučení: přesunout až ve chvíli, kdy neběží žádná souběžná práce na 3D, a na staré adrese nechat přesměrování.
