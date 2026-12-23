# Semafory podle OpenTTD: rozbor a úpravy

Zdroj: wiki.openttd.org, stránky *Manual/Signals* a *Manual/Building signals* (čteno 23. 12. 2026).

## Co dělá OpenTTD, co hra měla a co je teď

| Věc | OpenTTD | Hra dřív | Teď |
| --- | --- | --- | --- |
| Typy | blokový, vjezdový, výjezdový, kombinovaný, cestový, cestový jednosměrný | stejné | beze změny |
| První klepnutí | dvousměrný semafor, u cestových jeden směr | stejné | beze změny |
| Další klepnutí | jednosměrný → opačný směr → zpět dvousměrný; cestový se jen otáčí | třetí klepnutí semafor smazalo | stejně jako OpenTTD, nemaže |
| Odebrání | buldozer v liště kolejí, klepnutím i tahem, kolej zůstane | posledním klepnutím; buldozer vzal semafor i s kolejí | tlačítko 🗑 v liště semaforů (klepnutí i tah); obecný buldozer vezme klepnutím nejdřív semafor, dalším kolej |
| Změna typu | zvláštní tlačítko (převod), Ctrl + klepnutí střídá typy | klepnutí s jiným vybraným typem, zdarma | beze změny, na telefonu je to jednodušší než Ctrl |
| Řada tahem | tah po koleji, semafory po N polích (výchozí 4) | nebylo | tah po trati ve 3D, rozestup 4, 6, 8, 12, 16 |
| Směr řady | podle prvního semaforu; tah od něj postaví stejně otočené | – | vždy **ve směru tahu** (přání autora); tlačítko ➜ / ⇄ dovolí i oba směry |
| Tah od vjezdového, výjezdového, kombinovaného | dál staví blokové stejného směru | – | stejně |
| Ctrl + tah | staví až k nádraží, semaforu nebo rozvětvení | – | není; prst dojede kamkoli a mapa se u okraje posouvá |
| Kde nesmí být | výhybky, přejezdy, mosty, tunely | navíc ani šikmá kolej a zatáčka | šikmá kolej i oblouk jdou, zákazy jako OpenTTD |
| Kam semafor patří | cestový před výhybku, ne hned za ni | jen v popisu | tah to dělá sám: poslední volné místo před výhybkou, za ní 4 pole volná |
| Vzhled | mechanická návěstidla do nastaveného roku (1950), potom světelná | jen světelná | jen světelná, viz Co zbývá |

## Rozhodnutí
- **Výchozí rozestup 8 polí.** OpenTTD má 4, tam je ale vlak krátký. Tady měří lokomotiva s tendrem 1,8 pole a vagón s mezerou 1,25 pole, vlak se 4 vagóny tedy 6,8 pole. Při 8 polích stojí čekající vlak celý v jednom úseku. Rozestup se měří délkou trati, na šikmé koleji je jedno pole 1,41.
- **Buldozer místo mazání klepáním.** Kdo hledá správný směr, klepe vícekrát a semafor by mu mizel.
- **Tah přes hotové semafory je otočí** a sjednotí typ, zdarma. Celou kolej tak jde přesměrovat jedním tahem zpátky.
- **Tah začíná a pokračuje po skutečných kolejích.** Prst smí být o pole vedle. Na smyčce vede cesta tudy, kudy jel prst.
- **Vpravo od koleje.** Ve 3D stojí návěstidlo vpravo ve směru jízdy, na začátku pole a čelem k přijíždějícímu vlaku. Na 2D mapě zůstává vždy na odvrácené straně, aby ho vlak nezakryl.
- **Šipka na zemi:** žlutá a modrá = z druhé strany zavřeno, bílá = z druhé strany se smí. Semafor pro oba směry má dva sloupky a žádnou šipku.

## Opravené chyby pravidel
1. **Křížení dvou šikmých kolejí** nemá společné pole, takže každá kolej byla jiný úsek a blokový semafor druhý vlak neviděl. Vlaky se tam srazily (test: srážka po 528 krocích). Teď je křížení jeden úsek.
2. **Směr na šikmé koleji napříč** (x roste, y klesá) vycházel 0. Semafor má teď dva konce koleje (`signalLinks`) a směr se určuje podle nich. Na rovných kolejích se nic nemění, uložené hry platí dál.
3. **Vlak s trasou naplánovanou před otočením semaforu** stál v protisměru, dokud se po dlouhé době nevrátil do depa. Teď si hned hledá jinou cestu.
4. **Semafor zůstával viset** po zrušené koleji nebo pod nově postaveným nádražím. Teď zmizí s kolejí.
5. **Semafor vedle oblouku** zlomil velký oblouk do ostrého rohu. Teď oblouk zůstane a návěstidlo stojí podle něj.
6. **Úsek se uvolnil o kus dřív, než z něj zmizel poslední vagón.** Konec vlaku ještě stál na poli semaforu, další vlak dojel na pole před ním a narazil (`tools/smoke-signals.js` „se semafory“ hlásil srážku i před touto změnou). Pole semaforu teď patří k oběma sousedním úsekům.

## Co zbývá (jen se schválením autora)
- Mechanická návěstidla do poloviny 50. let. Hra vzhled podle doby nerozlišuje.
- Tah i na 2D mapě: pravidla jsou společná (`src/siglay.js`), chybí jen ovládání. Vývoj 2D je zastavený.

Po sloučení se souběžnými kolejemi: napojení kolejí určuje jen `railJoined` (world.js), takže dvě koleje těsně vedle sebe mají vlastní úseky i směr. Když prst při tahu sklouzne na sousední kolej, řada zůstane na té, kde tah začal.
