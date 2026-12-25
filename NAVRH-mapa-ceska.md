# Skutečná mapa Česka

**Rozhodnuto: varianta C (celé Česko 512 × 512), hotovo v 0.184.** Mapa začíná bez silnic a tratí, za hranicí se smí stavět, nic tam ale nestojí. Dál: Československo na obdélníku 1024 × 512. Níže je původní návrh.

Navazuje na `NAVRH-mista.md` a `src/places.js` (159 míst s polohou, velikostí a stavbami).

## Co je vyzkoušené (jen mimo hru, náhledy)
- **Výšky** jdou stáhnout z otevřených dlaždic Terrain Tiles (AWS); evropská část je z EU-DEM (Copernicus). Licence chce uvést zdroj.
- **Řeky** jde spočítat z výšek (kam by tekla voda). Vyšla Vltava, Labe, Ohře, Berounka, Sázava, Otava, Lužnice, Nežárka, Morava i Dyje. Volná data Natural Earth část z nich nemají.
- **Výška nad řekou:** hra má vodu vždy na hladině 0. Skutečné nadmořské výšky by proto nefungovaly (83–90 % řeky by leželo nad hladinou 0). Terén proto ukazuje **výšku nad nejbližší řekou**: údolí a hory zůstanou, náhorní plošiny (Vysočina) vyjdou nižší než ve skutečnosti.
- **Rovných polí** zůstane 52–64 %, 11 hladin (0–10) stačí.
- **Velikost dat:** 256 × 256 asi 11 kB po zabalení, 512 × 512 asi 36 kB. Hra nic nestahuje, mapa je její součástí.

## Varianty
| | Mapa | 1 pole | Místa z databáze | Pro | Proti |
|---|---|---|---|---|---|
| **A – Jižní Čechy** | 256 × 256 | 0,47 km | 13 z 13, je kam přidat další | místo mezi městy, poznatelné řeky, Lipno, Orlík, Temelín; velikost, kterou hra už umí | jen jeden kraj |
| **B – Celé Česko** | 256 × 256 | 1,64 km | 77 ze 159 | celá země hned | města se skoro dotýkají, na tratě a stanice zbývá málo místa; 55 % mapy je cizina |
| **C – Celé Česko velké** | 512 × 512 | 0,82 km | 134 ze 159 | celá země i s místem | čtyřikrát víc polí; plynulost a paměť na telefonu nejsou změřené |

**Doporučení: začít A.** Nástroj na výrobu mapy bude stejný pro všechny výřezy, takže další kraje a C přidáme jen jinými čísly. C až po měření na telefonu.

## Kroky (každý samostatně)
1. **Mapa Jižní Čechy v Nové hře:** nástroj `tools/mapa.py`, data v `src/`, terén, řeky, hranice (za ní se nestaví), města na svých místech.
2. **Voda:** Lipno, Orlík a třeboňské rybníky. Přehrady podle roku hry (Lipno 1959, Orlík 1961; roky před stavbou ověřit).
3. **Podniky podle skutečnosti** (jen druhy, které hra už má), Temelín na svém místě, hraniční přechody.
4. **Další výřezy**, potom měření 512 × 512.

## Rizika
- Města ve hře jsou proti skutečnosti mnohem větší než krajina (pole má pro vozidla 12 m). Jinak by nebylo co stavět.
- Na malých výřezech se blízká města musí posunout o pár polí.
- Mapa je vždy stejná, náhodné jsou jen lesy a podniky (pokud nerozhodneme jinak).

## Otázky
1. Začít Jižními Čechami (A)?
2. Mají být na začátku postavené hlavní silnice a tratě, nebo prázdná krajina?
3. Co za hranicí: zašedlá krajina, kam se nesmí stavět, nebo volná jako jinde?
