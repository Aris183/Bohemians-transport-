# Návrh: hodnocení zastávek („víc spojů = víc zboží“)

**Stav: hotovo ve verzi 0.218 (autor zvolil 1B, limit na zastávce zatím zůstal).** Měření na 72 zkušebních linkách v letech 1930–2012: jedno vozidlo na delší trase vydělá stejně jako dřív, časté a dobré spojení o 20 až 46 % víc, žádná linka nevydělala méně.

## Jak to má OpenTTD
Každá zastávka má pro každé zboží hodnocení 0–100 %. Tolik procent výroby podniku se na ni dostane. Sčítají se body, 255 bodů = 100 %:

| Co se hodnotí | Body |
|---|---|
| Od poslední nakládky uběhlo méně než 15 s / 30 s / 60 s / 105 s | 51 % / 37 % / 20 % / 10 % |
| Rychlost posledního vozidla (nad 85 km/h; auta se počítají poloviční) | 0 až 17 % |
| Stáří posledního vozidla: nové / 1 rok / 2 roky | 13 % / 8 % / 4 % |
| Čeká málo zboží (do 100 / 300 / 600 ks) | 16 % / 12 % / 4 % |
| Čeká moc (nad 1 000 / 1 500 ks) | −14 % / −35 % |
| Socha ve městě | 10 % |

Pod 50 % začne čekající zboží mizet a nad 4 096 ks mizí vždy. Strop tedy existuje, jen je vysoko. Zdroj: [Game Mechanics](https://wiki.openttd.org/en/Manual/Game%20Mechanics/).

## Jak bych to udělal u nás
Hodnocení 0–100 % u každé zastávky, vidět v jejím panelu i s důvody („poslední nakládka před 9 dny: +37“):

| Co | Nejvíc bodů |
|---|---|
| Jak často odjíždí vozidlo | 50 |
| Nečeká moc zboží nebo lidí | 20 |
| Rychlost vozidel **vůči době** (Praga z roku 1930 není trest) | 15 |
| Stav a stáří vozidel | 15 |

Rychlost v km/h z OpenTTD převzít nejde: v roce 1930 by na ni nedosáhl nikdo.

**Co to udělá:** podnik s dobře hodnocenou zastávkou vyrábí víc a na zastávku chodí víc lidí. Při 50 % a méně zůstane všechno jako dnes, při 100 % je toho o polovinu víc. Mezi tím plynule.

## Dvě otázky
1. **Má špatné spojení i škodit?**
   - **A)** Ne, dobré spojení jen přidává. Nic z dnešních her se nezhorší. *(doporučuji)*
   - B) Ano jako v OpenTTD: pod 50 % čekající zboží a lidé ubývají.
2. **Limit na zastávce** (dnes 300 lidí a 1 000 ks na pole):
   - **A)** Nechat, stačí a brání nekonečnému hromadění. *(doporučuji)*
   - B) Zrušit; dává smysl jen spolu s 1B.

## Ověření po schválení
Před sloučením změřit výdělky na `tools/measure-economy.js` se zapnutým a vypnutým hodnocením, aby hra nezačala být příliš snadná.
