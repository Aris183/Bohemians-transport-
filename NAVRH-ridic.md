# Režim Řidič (návrh, neschváleno)

Přání hráče: řídit auto, vystoupit, nasednout do jiného a vozit náklad na zakázky.

## Co už hra má
Řízení aut volantem a pedály i mimo silnici (`src/drive.js`), nehody, potopení, odtah, pohled z kabiny a zezadu, poškození. Postavu má jen jako parašutistu (`skydive.js`).

## Kroky
| | Co přibude | Náročnost |
|---|---|---|
| 1 | **Lepší jízda:** náklon a houpání, ruční brzda, smyk v dešti a na sněhu, váha nákladu, zvuk motoru podle otáček | střední |
| 2 | **Chůze:** vystoupit, projít se a nasednout do jiného vlastního vozidla | střední |
| 3 | **Zakázky:** tabule u podniku („12 t uhlí do elektrárny, odměna, čas“), navigace, výplata podle času a poškození | střední |
| 4 | **Život řidiče:** peníze a pověst, palivo, vlastní garáž, delší zakázky | větší |
| 5 | **Provoz ve městech:** osobní auta a chodci | největší, hlídat výkon telefonu |

Bez násilí a honiček s policií: hra je o dopravě.

## Varianty fyziky
- **A – vylepšit dnešní model** (doporučeno): běží v krocích hry, půjde uložit, telefon ho zvládne.
- **B – fyzikální knihovna:** věrnější skoky a převrácení, ale velká knihovna, náročnější na telefon a hůř se spojí s dopravou, kterou řídí hra.

## Rizika
- Města jsou z polí a křižovatek o 90°, dlouhá volná jízda jako v ETS z toho nebude.
- Auta řízená hrou se musí hráči umět vyhnout (dnes za ním zastaví a po chvíli ho projedou).
- Ovládání na telefonu se musí ladit podle skutečného hraní.

## Otázky
1. Zkusit nejdřív kroky 1 až 3 jako malou hratelnou verzi?
2. Má to být součást běžné hry (řidič ve vlastní firmě), nebo samostatný režim v Nové hře? Doporučuju součást běžné hry.
