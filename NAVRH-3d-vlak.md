# Návrh: jeden 3D model vlaku ve hře (ke schválení, nic se zatím nedělá)

## Cíl
Zkusit, jestli jde jeden vlak (např. první parní lokomotiva) mít jako skutečný 3D model, zatímco zbytek hry běží po staru na Canvasu.

## Co je potřeba rozhodnout
1. **Technika.** Phaser je herní knihovna hlavně pro 2D; 3D umí jen přes přídavky. Pro jediný model je vhodnější **Three.js** (samostatná knihovna na 3D, jeden soubor). Obě jdou do hry přidat jako druhé plátno položené nad mapu.
2. **Pravidlo „bez knihoven a obrázků“.** Hra dnes nemá žádné závislosti. Three.js by byla první. Návrh: zatím jen jako **zkouška na samostatné stránce** `lab/vlak3d.html`, hra se nemění.
3. **Odkud model vezmeme.**
   - *Poskládaný z kvádrů a válců v kódu* (jako dnešní budovy): dá se dělat s vámi krok za krokem, bez licencí, věrnost střední.
   - *Z fotek:* fotky Wikimedia Commons mají licence (často nutné uvést autora). Do repozitáře bych je nekopíroval; sloužily by jako předloha a rozměry/proporce bych si ověřil z cs.wikipedie. Věrná kopie z fotek je ruční práce po částech (kotel, komín, kabina, kola, tendr).

## Varianty
- **A (doporučuji): prototyp mimo hru.** Samostatná stránka, vlak z primitiv, otáčení a jízda po kolejích, ověříme vzhled a výkon na Androidu. Hra beze změny.
- **B: prototyp + zasazení do hry** jako druhé plátno synchronizované s kamerou (jen vlaky; potřeba převést izometrickou kameru na 3D kameru, což je největší riziko a velká práce).
- **C: nechat 2D** a model použít jen v ⓘ kartě vozidla (otočný náhled). Nejlevnější, přináší nejvíc „historické přidané hodnoty“.

## Odhad pro celý svět
Každý model (asi 50 vozidel a 20 budov) = vlastní ruční práce; věrnost vyžaduje předlohy. Smysl má až po úspěšném prototypu a rozhodnutí o B/C.

## Otázky
1. Varianta A, B, nebo C?
2. Smí se do projektu přidat Three.js (jediná externí knihovna)?
3. Který vlak jako první (ČSD 310.0, 423.0 …)?
