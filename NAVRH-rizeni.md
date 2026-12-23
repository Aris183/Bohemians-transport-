# Ruční řízení vozidel z kabiny

Rozhodnuto: varianta A pro všechna vozidla a k ní zjednodušená varianta B („úplná kontrola“) pro auta a autobusy. Obě jsou ve hře.

## Jak to funguje, jednoduše
Hra se nepočítá plynule, ale v krocích: 20krát za vteřinu se každé vozidlo posune o kousek podle své rychlosti. Řízení tenhle systém nemění. Tlačítko jen do vozidla zapíše „hráč drží plyn“ a v dalším kroku se podle toho změní rychlost. Proto jízda dopadne stejně na rychlém i pomalém telefonu a hru jde kdykoli uložit.

- **Rychlost:** plyn přidá zrychlení, brzda ubere. Čísla jsou stejná jako u aut, která řídí hra (náklad, výkon, kopec).
- **Zatáčení:** „bicyklový model“. Auto si představ jako kolo: přední kolo natočíš, zadní jede za ním. Stačí poloha, směr, rychlost a úhel kol. Čím delší auto, tím větší oblouk.
- **Přilnavost:** v rychlosti kola neudrží ostrou zatáčku, oblouk se roztáhne. V trávě drží méně.

## Varianty
| | Co to je | Pro | Proti |
|---|---|---|---|
| **A – „Řídit“** | plyn a brzda, vozidlo drží trasu | bezpečné, funguje i pro vlak, nic nerozbije | nejde odbočit jinam |
| **B – „Úplná kontrola“** | navíc volné zatáčení (bicyklový model) | svoboda, jde zajet kamkoli | auto se musí umět vrátit, dá se zničit |
| **C – fyzikální engine** | knihovna počítá kola, tlumiče, převrácení | věrné nehody | velká knihovna, náročné na telefon, poloha by nešla spolehlivě spojit s kroky hry |

**Doporučení:** zůstat u A + B. C se nevyplatí: z pohledu mapy by rozdíl nebyl vidět a zpomalil by hru.

## Co znamená volné zatáčení pro mapu z polí
- Pole má 12 m, pruh je široký asi 3,6 m (střed 1,8 m od osy). Auto se zatočí asi na 5 m poloměru, autobus na 7,6 m, takže obyčejnou křižovatku (jedno pole) projedou pomalu.
- Auta řízená hrou jezdí po středech polí a zatáčejí na místě o 90°. Před autem hráče zastaví jako v koloně a po 40 s ho projedou (`QUEUE_MAX`), aby se silnice nikdy nezasekla.
- Budovy zabírají v pravidlech celé pole, i když je dům nakreslený menší. Auto se proto zastaví kousek před zdí.

## Rizika
- Při zničených závorách je přejezd pomalejší; na velmi rušné trati se může tvořit kolona.
- Auto nechané stát na silnici (nepojízdné) zdržuje ostatní, dokud ho hráč neodtáhne.
- Pohled z kabiny nekreslí jemné okraje silnice; v malé rychlosti na telefonu je hůř vidět, kde končí krajnice.

## Otázky pro tebe
1. Není plné poškození nárazem (38 %) moc nebo málo?
2. Má mít „Řídit“ i přidržení plynu (tempomat), aby se nemusel držet prst celou cestu?
3. Stačí oprava závor za 300 Kč (rok 1930), nebo má být dražší?
