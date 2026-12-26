# Návrh: trasy jako v OpenTTD

Zadání: propracovat nastavení tras, převzít rozložení oken a logiku z OpenTTD. Připomínka z testování: chybí možnost změnit, ke které zastávce trasy vozidlo právě jede.
Podklad: oficiální příručka OpenTTD (wiki.openttd.org, stránky Orders, Conditional Orders, Timetable, Servicing). Přebírají se myšlenky a rozložení, ne zdrojový kód ani obrázky (OpenTTD je pod licencí GPL).

## Jak to bylo dosud
- Trasa byla schovaná dole v dlouhém panelu vozidla, na telefonu na šířku nebyla bez posouvání vidět.
- Každá zastávka měla vlastních šest tlačítek (◀ ▶ Vybrat, plno, ↑, ✖), takže se na telefon vešla sotva jedna.
- Nová zastávka šla jen na konec. Sudé místo v trase bylo vždy nakládka, liché vykládka, takže dvě nakládky za sebou nastavit nešly.
- Nešlo přeskočit na jinou zastávku a stejná trasa pro víc vozidel se musela nastavovat u každého zvlášť.

## Co má OpenTTD a co přebíráme

| OpenTTD | U nás | Rozhodnutí |
|---|---|---|
| Okno příkazů: seznam nahoře, tlačítka dole platí pro vybraný řádek, ▶ ukazuje, kam vozidlo jede | samostatné okno **Trasa** ve stejném panelu, klepnutím vybereš řádek | přebíráme |
| Skip (přeskočit na další, s Ctrl na vybraný) | **Jet sem teď** u vybraného řádku, **Přeskočit na další** bez výběru | přebíráme |
| Go To vkládá před vybraný příkaz, jinak na konec | **Vložit před** / **Přidat**, zastávka se vybírá klepnutím do mapy | přebíráme |
| Load if available / Full load / No loading | Naložit, co je / Čekat na plno / Nenakládat | přebíráme |
| Full load any (stačí jeden druh nákladu) | – | ne, u vlaků se smíšenými vagóny by to začátečníka mátlo |
| Unload if accepted / Transfer / No unloading | Vyložit / Složit do skladu / Nevykládat | přebíráme; překládku už hra měla |
| Unload all (vyložit i bez platby) | – | ne, dělá totéž co Složit do skladu, jen bez výdělku |
| Rozdělená platba při překládce hned | platí se až v cíli a výdělek se rozdělí | zůstává naše pravidlo |
| Go to depot: vždy / jen když je potřeba | **Do depa na servis**: jen pod 80 % / pokaždé | přebíráme |
| Vozidlo s příkazem do depa už samo do servisu nejezdí | jezdí dál, když stav klesne pod 50 % | ne, chrání začátečníka |
| Copy orders, Shared orders, Stop sharing, seznam vozidel se společnou trasou | Zkopírovat od…, Sdílet s…, Zrušit sdílení, počet a seznam vozidel | přebíráme |
| Kontrola příkazů (málo zastávek, dvakrát za sebou totéž) | varování přímo v okně trasy, navíc „nikde se nenakládá / nevykládá“ | přebíráme |
| Non-stop, Go via, waypoint | vozidla u nás po cestě nikde nestaví; „jen projet“ = nenakládat a nevykládat | není potřeba |
| Refit (přestavba na jiný náklad) | – | ne, vozidlo má u nás druh nákladu daný při koupi |
| Podmíněný skok, jízdní řád | – | až další krok, viz níže |

## Jak to funguje uvnitř
- Příkaz zůstává `{ id, full, act }` a má nové nepovinné údaje: `nl` (nenakládat), `nu` (nevykládat), `dep: 'need' | 'always'` (do depa, bez `id`). Staré hry je nemají a chovají se stejně, číslo verze uložených her se proto nemění.
- Společná trasa: vozidla mají stejné číslo `k.sh` a **každé svou kopii** seznamu. Úprava (src/orders.js) se provede u všech. Díky tomu se nic nemusí po načtení hry znovu spojovat a zbourání zastávky funguje jako dřív.
- **Jet sem teď** starou cestu hned zahodí. Auto a autobus se otočí na místě, kde zrovna jsou; na mostě, v tunelu, ve svahu nebo v zastávce až na nejbližším vhodném poli. Vlak dojede na začátek dalšího pole a cestu si najde podle semaforů, loď míří rovnou, letadlo ve vzduchu přeletí na jiné letiště (když už přistává, dosedne a hned odletí dál). Aby to šlo rychle, má panel vozidla hned nahoře řádek se zastávkami a stačí jedno klepnutí.
- **Náklad se přeskočením neztratí.** Zboží zůstane na voze. Lidé a pošta zůstanou sedět, dokud jejich město na trase je; zatím se nenabírá nikdo jinam a nečeká se na plno, takže vozidlo nikde neuvázne.
- Co se na zastávce děje, určují podniky u ní a příkaz, ne pořadí v seznamu.

## Další kroky (neimplementováno)
1. **Podmíněný skok.** Řádek „když je náklad pod 50 %, skoč na 1“. Podmínky náklad v %, stav v %, stáří. Potřebuje výběr tří hodnot na malé obrazovce a ochranu proti nekonečnému skákání; polovinu užitku (do depa podle stavu) už dává „jen když je potřeba“.
2. **Jízdní řád.** Hlavní užitek v OpenTTD je, že se vozidla na lince neshlukují. Jednodušší a pro začátečníka srozumitelnější by byl jeden přepínač „držet rozestupy“ u společné trasy: vozidlo na první zastávce počká, až ujede dost času od předchozího.
