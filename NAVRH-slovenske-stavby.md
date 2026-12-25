# Slovenské hrady a jaderné elektrárny (podklady k verzi 0.198)

**Zdroje:** podklady se měly ověřit na české Wikipedii a v OpenStreetMap. Wikipedie ale 25. 12. 2026 hned na první dotaz odpověděla „příliš mnoho dotazů“ (429) a server Overpass (OpenStreetMap) dvakrát přerušil spojení. Další dotazy se proto neposílaly.
**Všechno níže je obecná znalost, NEOVĚŘENÁ podle zdroje.** Z databáze GeoNames (viz `src/slovensko.js`) jsou jen polohy obcí, ke kterým hrady patří. Do hry (panely staveb) se dostaly jen hlavní roky. Až půjde zdroj otevřít, je potřeba je zkontrolovat.

## Hrady a zámky

| | Spišský hrad | Oravský hrad | Bojnický zámek | Děvín | Bratislavský hrad |
|---|---|---|---|---|---|
| Poloha (šířka, délka) | 48,999; 20,768 | 49,262; 19,359 | 48,780; 18,578 | 48,174; 16,978 | 48,142; 17,100 |
| Obec v mapě | Spišské Podhradie | Oravský Podzámok | Bojnice, Prievidza | okraj Bratislavy | Bratislava |
| První zmínka | 1120 | 1267 | 1113 | 864 | 907 |
| Důležité změny | vyhořel 1780, od té doby zřícenina; UNESCO 1993 | přestavba Thurzů začátkem 17. století; požár 1800, potom opraven | romantická přestavba hraběte Jána Pálfiho 1889–1910 | zničen Napoleonovým vojskem 1809 | za Marie Terezie královské sídlo; vyhořel 1811; obnoven 1953–1968 |
| Na čem stojí | holý travertinový kopec nad krajinou | úzká skála nad řekou Oravou, asi 112 m | nízká travertinová kupa, kolem příkop a park | skála nad soutokem Moravy a Dunaje, asi 212 m n. m. | kopec nad Dunajem |
| Půdorys | velmi dlouhý: horní hrad na skále, pod ním dvě velká nádvoří | tři stupně nad sebou: dolní, střední a horní hrad | sevřený ovál kolem nádvoří, vysoký palác uprostřed | horní hrad na skále, níž střední hrad a opevnění | téměř čtverec kolem nádvoří |
| Věže | jedna mohutná válcová | štíhlá hranolová citadela, dole branská a okrouhlá věž | několik válcových a hranolových s vysokými střechami | úzká samostatná Panenská věž na skalním zubu | čtyři v rozích, jihozápadní Korunní je nejvyšší |
| Zdi a střechy | světle šedobílý kámen, bez střech | světlá omítka a kámen, hnědočervené střechy | světlý kámen, příkré šedomodré střechy (odstín odhad), nižší části červené | šedobéžový kámen, bez střech | bílá omítka, červené střechy |

### Jak je to ve hře
- Modely kreslí kód (`lab/world3d/castlessk3d.js`), jsou zmenšené stejně jako české hrady (jedno pole = 12 m) a zachovávají hlavně siluetu. Rozměry jsou návrh pro hru, ne měření.
- Bratislavský hrad je do roku 1967 zobrazený jako vyhořelé zdi bez střech, od roku 1968 bílý s červenými střechami.
- Hrady stojí jen na mapě Československa. Hra hledá volné místo co nejblíž skutečné poloze; Bratislavský hrad proto stojí na kraji zástavby, ne uprostřed města.

## Jaderné elektrárny

| | Jaslovské Bohunice | Mochovce |
|---|---|---|
| Poloha | 48,494; 17,682 | 48,264; 18,457 |
| Začátek stavby | V1 1972 (starší A1 už 1958) | 1983 |
| Připojení bloků | A1 1972 (odstavena 1977); V1 1978 a 1980; V2 1984 a 1985 | 1998, 1999, třetí 2023; čtvrtý se podle poslední známé informace teprve dokončoval |
| Bloky a reaktory | 4 × 440 MW (V1 a V2), tlakovodní VVER-440 | zatím 3 × asi 440–470 MW, VVER-440 |
| Chladicí věže | 8 (po čtyřech u každé dvojice bloků) | 8 |
| Konec provozu | V1 2006 a 2008, V2 běží | běží |

### Jak je to ve hře
- Stejný typ elektrárny jako Dukovany (také 4 × VVER-440 a 8 věží): stejný model, palivo i pravidla, jen jiné jméno, místo a roky. Žádný nový podnik ani zboží.
- Bohunice mají 4 bloky (V1 a V2) a 80 MW jako Dukovany, Mochovce 3 bloky a 60 MW (20 MW na blok; herní odhad).
- Odstavení bloků V1 a malá elektrárna A1 ve hře nejsou: hra odstavování bloků neumí.
