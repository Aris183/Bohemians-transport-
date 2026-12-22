# Návrh: jaderné elektrárny, dovoz přes hranici a prodej elektřiny sousedům

Stav: **schváleno 22. 12. 2026** (nádraží varianta A = místo určí hra, elektrárny varianta A = staví se samy). Zatím nenaprogramované. Nápad autora hry z 22. 12. 2026.

## Skutečná data
| Elektrárna | Začátek stavby | Spuštění | Zdroj a stav |
|---|---|---|---|
| Dukovany | **1975** (práce na místě od roku 1974; v roce 1978 na čas přerušena; samotné bloky 1 a 2 od 1. 1. 1979) | 24. 2. 1985 první proud, 3. 5. 1985 komerční provoz prvního bloku | česká Wikipedie, článek „Jaderná elektrárna Dukovany“ (staženo 22. 12. 2026), ověřeno. Infobox téhož článku uvádí 1. 1. 1978, text a tabulka bloků ne |
| Temelín | únor 1987 (přípravné práce od léta 1983) | 21. 12. 2000 první proud (den ověřit), 10. 6. 2002 zkušební provoz | česká Wikipedie, ověřeno |

Palivo pro Dukovany dodávala od spuštění ruská firma TVEL (tentýž článek), tedy dovoz z východu.

Propojení se sousedy (česká Wikipedie, článek „Vysoké napětí“, staženo 22. 12. 2026): soustava Mír (Československo, Polsko, NDR, Maďarsko) se budovala od roku 1959, její řídicí organizace vznikla v Praze v roce **1962**, v roce 1963 přibylo spojení se SSSR. Rozvodna se proto ve hře staví od roku 1962. Od kdy šel proud do NSR a Rakouska, ověřené není.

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
