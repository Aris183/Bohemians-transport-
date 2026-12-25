# Šikmé koleje a oblouky ve svahu

Schválená varianta B: násep **a** skutečné stoupání. Stav: hotovo.

## Jedna funkce pro výšku koleje
Výšku jízdní plochy v libovolném bodě dává jen `src/world.js`: `groundAt(x, y)`, která se na náspu ptá `rampLevel` / `onRamp`. Používá ji simulace (zpomalení do kopce), 2D, 3D, kabina i semafory. Na oblouku se výška bere z bodu na ose trati, ze kterého oblouk vychází (`curveTile().mid`), takže kolej je napříč vždy vodorovná. Holý terén bez náspu vrací `landCorners` / `landAt`.

Šikmý spoj vede ze středu pole přes společný roh do středu souseda. Obě pole tam mají stejnou výšku rohu, a proto nevznikne schod.

## Povolené tvary pole
Výšky jsou v polovinách hladiny a ukládají se do `state.fnd` (číslo od 4096 výš). Menší čísla jsou dosavadní rovný základ, staré hry se proto nemění a verze uložené hry zůstává.

- rovné pole (jako dřív),
- rampa po ose x nebo y,
- rampa po úhlopříčce,
- pole s jedním jiným rohem: zlom, konec a výhybka. Do středu pole je vodorovné a teprve pak stoupá k rohu, takže rovná větev leží rovně.

## Pravidla
- **Jen násep, žádný zářez:** kolej je ve všech rozích nejmíň ve výšce terénu a nejvýš 2 hladiny nad ním (`FILL_MAX`).
- **Stoupání** nejvýš 1 hladina na pole. Šikmé pole je delší, sklon je tam mírnější než na rovné trati.
- **Dlouhé stoupání** (`CLIMB_MAX`): v kuse nejvýš 2 hladiny (dvě prudká pole za sebou), pak aspoň jedno rovné pole. Platí pro rovné i šikmé koleje, násep si umí mezipodestu udělat sám, když má před svahem místo. Tah, který to nesplní, se postaví jen po začátek problému a náhled poradí. Měřeno na náhodných mapách: rovina a pahorky 0 % zamítnutých tahů, hory 0 % rovných a obloukových, 23 % šikmých. Tratě ze starších her zůstávají a dá se na ně navázat, jen nejdou prodloužit dalším stoupáním. Silnice beze změny.
- **Výhybka** jen v rovině, na hotovou kolej se navazuje ve stejné výšce.
- **Výjimka: spojka ve svahu.** Šikmý spoj mezi dvěma hotovými kolejemi těsně vedle sebe smí vést i z rovného svahu (`portOf` v `railslope.js`). Obě pole mají ve společném rohu stejnou výšku, takže spojka leží přímo na svahu, nic se nenasypává a není strmější než koleje vedle. Odbočka ze svahu na nové pole ani spojka různě vysokých kolejí nejde.
- **Cena:** 30 Kč (`COST.foundation`) za každý roh a zvednutou hladinu, stejně jako základ rovné koleje.
- Průběh vybírá `railProfile()` (`src/railslope.js`): nejlevnější násep, který splní pravidla. Když žádný není, tah se v tom místě přeruší a náhled napíše konkrétní důvod (dlouhé stoupání, výhybka ve svahu, jiná výška hotové koleje, málo místa na vyrovnání).
- Rovný tah se staví jako dřív, pokud se nedotýká šikmé koleje nebo náspu a nestoupá moc dlouho.
- Na náspu nejde nádraží, přejezd ani vjezd do tunelu, most jen ve stejné výšce. Terén pod kolejí nejde měnit, bourání násep odstraní.

## Návrh do budoucna (nehotovo): pomaleji v ostrém oblouku
Poloměr oblouku je znám (`curveList()`), vlak by mohl v těsném oblouku jet nejvýš na zlomek rychlosti (třeba 60 % pod 2 pole, 80 % pod 4 pole). Hráč by tím měl důvod stavět velké oblouky. Mění to délku jízd i ve starých hrách, proto až po schválení.
