# Návrh: kanály a zdymadla

**Stav: schváleno autorem (1A, 2A, 3A). Všechny tři kroky jsou hotové: kanály od verze 0.226, zdymadla se zvukem, nápovědou a příkladem v Testovacím světě od verze 0.227.** Voda se od verze 0.217 rozlévá sama, ale jen ve výšce hladiny.

## Jak to bylo před verzí 0.226
Veškerá voda ve hře leží ve výšce 0, i Vltava a přehrady na skutečné mapě. Lodě proto nikdy nejedou nahoru ani dolů a k továrně na kopci se nedostanou.

## Co by přibylo
| Věc | Jak funguje |
|---|---|
| **Kanál** | Tah po rovině v jakékoli výšce, jako silnice. Široký 1 pole, dvě lodě se v něm minou. Přístav jde postavit i u něj. |
| **Zdymadlo** | 3 pole v řadě: dolní voda, komora na svahu, horní voda. Překoná jednu výšku, víc zdymadel za sebou víc výšek. |
| **Proplutí** | Loď počká, vrata se otevřou, vpluje, hladina se zvedne nebo klesne, vypluje. Vždy jedna loď, ostatní čekají ve frontě. |
| **Silnice a koleje** | Přes kanál vedou mostem. Krátký most se před lodí zvedá jako dnes. |

Kanál vedle řeky ve stejné výšce se s ní spojí sám. V jiné výšce je spojí jen zdymadlo.

## Podle OpenTTD
Kanál se tam staví na každé rovné pole. Zdymadlo potřebuje dvě rovná pole a mezi nimi svah a loď v něm chvíli stojí. Zdroj: [Building canals](https://wiki.openttd.org/en/Manual/Building%20canals), [Waterway construction](https://wiki.openttd.org/en/Manual/Waterway%20construction).

Skutečná komora pro srovnání: České Vrbné u Českých Budějovic má 45 × 6 m a překonává 7 m. Pole ve hře má 12 m, takže 3 pole jsou velikostí blízko.

## Tři otázky
1. **Jak se staví zdymadlo?**
   - **A)** Táhneš kanál přes svah a hra zdymadla nabídne sama i s cenou, jako dnes mosty. *(doporučuji)*
   - B) Zdymadlo je zvláštní nástroj a na každý svah se klepe.
2. **Kolik to stojí?**
   - **A)** Kanál 600 Kč za pole jako Rozšířit vodu, zdymadlo asi 8 000 Kč a malá měsíční údržba (ceny 1930). *(doporučuji)*
   - B) Bez údržby.
3. **Zdymadla na skutečné Vltavě?**
   - **A)** Zatím ne: řeka je ve hře celá v jedné výšce, takže by byla jen na ozdobu. *(doporučuji)*
   - B) Postavit u přehrad a v Praze modely bez funkce.

## Postup po schválení (každý krok zvlášť)
1. Kanály v libovolné výšce: voda ve více výškách ve 3D, lodě a přístavy na nich, uložení hry.
2. Zdymadla: stavba, hledání cesty, proplutí a fronta, 3D model s vraty.
3. Příklad v Testovacím světě, nápověda, zvuk.

**Největší riziko:** hra na 95 místech počítá s jednou výškou vody. Proto první krok přidá jen kanály a teprve druhý zdymadla.
