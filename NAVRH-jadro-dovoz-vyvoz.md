# Návrh: jaderné elektrárny, dovoz přes hranici a prodej elektřiny sousedům

Stav: **schváleno 22. 12. 2026** (nádraží varianta A = místo určí hra, elektrárny varianta A = staví se samy). Zatím nenaprogramované. Nápad autora hry z 22. 12. 2026.

## Skutečná data
| Elektrárna | Začátek stavby | Spuštění | Zdroj a stav |
|---|---|---|---|
| Dukovany | rok ještě ověřit (noviny ve hře: „výstavba trvala devět let“) | 3. 5. 1985 první blok | česká Wikipedie, spuštění ověřeno, začátek ne |
| Temelín | únor 1987 (přípravné práce od léta 1983) | 21. 12. 2000 první proud (den ověřit), 10. 6. 2002 zkušební provoz | česká Wikipedie, ověřeno |

Ověřit před stavbou: začátek stavby Dukovan, odkud se palivo dováželo, od kdy bylo Československo elektricky propojené se sousedy.

## 1. Prodej elektřiny (nejmenší krok, staví na hotovém `power.js`)
- Na okraji mapy postavíš **hraniční rozvodnu** (1×1) a dovedeš k ní vedení od elektrárny.
- Prodává se jen **přebytek**: výkon sítě minus odběr vlaků. Vlaky mají vždy přednost.
- Peníze chodí jednou za měsíc, ve financích je vlastní řádek „prodej elektřiny“.
- Jedna rozvodna přenese jen omezený výkon. Bez stropu by šlo o peníze zadarmo.
- Podle strany mapy se soused jmenuje Německo, Polsko, Slovensko nebo Rakousko. Je to jen text.

## 2. Hraniční nádraží (dovoz)
- **Varianta A (doporučená):** přechod umístí hra na okraj mapy, na větší mapě dva. K němu dovedeš kolej a naložíš tam dovezené zboží. Vzdálenost, a tím i výdělek, určuje mapa.
- **Varianta B:** hráč si nádraží postaví na okraji, kde chce. Je to volnější, ale postaví ho hned vedle elektrárny a doprava ztratí smysl.
- První dovážené zboží: **jaderné palivo**, jen vlakem, v malém množství a dobře placené. Později třeba ropa nebo auta.

## 3. Dukovany a Temelín
- V roce začátku stavby se objeví **staveniště** (jeřáby, rostoucí chladicí věže) a zpráva v novinách. Spustí se ve skutečném roce.
- Místo se hledá na volné rovné ploše, nejlépe u vody. Hra kvůli tomu **nikdy nezbourá nic, co hráč postavil**. Když místo není, zkusí to další rok.
- **Varianta A (doporučená):** staví se samy podle skutečných let.
- **Varianta B:** navíc potřebují ocel a cihly, které jim hráč vozí. Bez nich se stavba zpozdí. Dá se přidat později.
- Výkon v měřítku hry (uhelná má 18 MW na úrovni 1): návrh Dukovany asi 80 MW, Temelín asi 120 MW. Doladí se měřením.
- Palivo stačí přivézt zhruba jednou za herní rok. Když dojde, reaktor se bezpečně odstaví a výkon klesne na nulu. **Žádná havárie.**

## Pořadí a dopad
1. Prodej elektřiny. 2. Hraniční nádraží a palivo. 3. Elektrárny. Po každém kroku samostatný pull request a měření ekonomiky.
- Uložené hry: nové číslo `VERSION` a převod. Starší hra dostane přechod i elektrárny, když se najde volné místo.
- Dotčené soubory: `power.js`, `powerart.js`, `config.js`, `industries.js`, `production.js`, `finance.js`, `interface.js`, `renderer.js`, `saves.js`, `testworld.js`.
- Začít až po spojení semaforů, letiště, domů a továren, které mění stejné soubory.
