# Bohemian Transport – stav a plány

Tento soubor říká, **v jaké fázi hra je**. Aktualizuje se po každé větší změně.

Poslední aktualizace: prosinec 2026 (nabídka Cesty, tři druhy mostů s nájezdy, bankrot, oprava panelů a silnic).

---

## 1. Hotovo (co hra dnes umí)

### Mapa a svět
- Náhodná mapa ze šumu: tráva, les, voda. Každá mapa má semínko (`seed`).
- **Velikost mapy** se volí v Nové hře: 64 × 64, 128 × 128 (výchozí), 256 × 256, 512 × 512 (0.183) nebo na zkoušku 1024 × 1024. Počet dvojic lesní těžba + pila roste s plochou (1 / 4 / 16).
- **Kopce:** výška v každém rohu pole, volba krajiny v Nové hře (Rovina / Mírné kopce / Hory). Svahy nejsou nikdy strmější než 1 výška na pole, voda je jen ve výšce 0, okolí podniků je srovnané. Budovy jen na rovině, silnice po rovině nebo po rovném svahu ve svém směru, auto do kopce na 70 % rychlosti.
- **Města:** volba v Nové hře (Žádná / Málo / Středně / Hodně = 0 / 1 / 2 / 4 na každých 64 × 64 polí). Skutečná česká jména, velikost od vesnice po velké město (druh podle počtu domů), ulice do kříže s bočními ulicemi každá 3 pole, domy pěti typů (chalupa, domek, patrový dům, činžovní dům, kostel) s detaily (komíny, dveře, okna s rámy a okenicemi, ploty, keře, markýzy, balkony, římsy, střešní nástavby, hodiny na věži), na svahu na kamenné opěrné zdi (spodek sleduje terén, navazuje na sousední svah; nahoře štěrk); kostel s oblouky, římsou a věžičkou, činžák s pilastry, oblouky, okapovou rourou a vodní nádrží na střeše, střechy s taškami, zapuštěná okna s parapety, komíny s hlavicí. Popisek se jménem a počtem obyvatel, panel domu po klepnutí. Silnice měst nejdou zbourat a neplatí se za ně údržba. Města stojí aspoň 7 polí od lesních těžeb a pil.
- **Růst měst (krok 1):** města mají „potřeby“ (tabulka `NEEDS` v `config.js`). Zatím se počítají cestující: autobus, který do města nebo z něj vozí lidi, město zrychlí. Bez obsluhy 1 krok za ~180 dní, s obsluhou ~60 až ~14 dní. Krok = nový dům (u ulice nebo hráčovy silnice v poloměru města) nebo přestavba domu na větší. Město nekácí les. Zpráva o přerostení do větší kategorie, kostel od druhé kategorie. Panel domu ukazuje potřeby (✅/❌) a čas do dalšího kroku. Uložení verze 13.
- **Cestující (krok 1):** osobní zastávka sbírá cestující z domů do 3 polí. Každý chce do konkrétního jiného města (víc do velkých a blízkých). Čekají na zastávce podle cíle (nejvýš 100). Náhled stavby ukazuje dosah a počet obyvatel, panel zastávky čekající podle cílů.
- **Nástroj ⛰️ Krajina:** zvednout a snížit jednotlivý roh (klepnutím blízko rohu), tahem srovnat obdélník. 15 Kč za každý změněný roh, okolí se samo dorovná. Ne pod budovami, silnicemi, mosty a u vody; opěrnou stěnu u rovné stavby jde zasypat i odkopáním svahu vytvořit (0.189).
- Na každé mapě se vytvoří jedna dvojice podniků: **lesní těžba** (3×3, uprostřed lesa) a **pila** (4×4, na trávě, 12–30 polí od těžby). Kolem podniků je vykácený pás na zastávky.
- Les má zásobu dřeva (20 ks na pole). Vytěžené pole se změní na trávu a za 90 dní doroste (12 ks). Les vykácený buldozerem už nedoroste.

### Stavění
- **Šikmé koleje a oblouky ve svahu (0.156):** násep nejvýš 2 výšky, stoupání nejvýš 1 výška na pole, výhybka jen v rovině (`src/railslope.js`, `NAVRH-sikme-svahy.md`). **Spojka ve svahu (0.158):** dvě hotové koleje těsně vedle sebe na rovném svahu jdou propojit. *Rozhodnuto:* obecná výhybka ve svahu (různě vysoké koleje, násep) se dělat nebude. *Možná později:* zářez do terénu, zaoblené zlomy sklonu.
- **Souběžné koleje se samy nespojují (0.148):** spoje drží `state.cut`, ptá se na ně jediná funkce `railJoined`, nastavuje je `raillinks.js`. Stejně se chovají i **silnice (0.153):** `roadJoined`, `joinRoads`. *Známé:* rada při nespojeném tahu se neukazuje u oblouků a šikmých kolejí; zastávka u cesty mezi dvěma souběžnými silnicemi je propojí.
- **Šikmé koleje 45° (hotovo, etapa 1):** tah nástrojem Koleje šikmo, jen na rovině bez silnic a budov; vlak jede pod 45° a vozidla se kreslí otočená. Mosty, tunely a šikmé koleje na svahu se stavět nebudou (rozhodnuto). Zbývá: nádraží, depa a přejezdy na šikmých kolejích, plynulé 45° zatáčky (zatím se rovná a šikmá kolej potkají v ostrém úhlu ve středu pole); čelní pohled na vozidla při jízdě nahoru/dolů je první verze; vagón stojící přesně na zlomu (rovná → šikmá) se na okamžik nakreslí celý pod 45°.
- **Čtyři druhy zastávek** (podnabídka Cesty → Zastávky): nákladní a osobní, každá **průjezdná** (1 pole na rovné silnici, 60 Kč, auto jí projede a z boku na ni nevjede) nebo **velká** (2×2 na trávě, 100 Kč, uvnitř asfaltová plocha, silnice do ní vjíždějí, nástupiště jen na okrajích bez vjezdu). Nákladní podle polohy sama pozná nakládku (u lesní těžby) nebo vykládku (u pily), smí stát nejdál 3 pole od podniku. Osobní stojí kdekoli a zatím ji nic nevyužívá (pro budoucí město).
- **Depo** (2×2, 200 Kč).
- Zastávka i depo se staví přes **náhled**: zelený nebo červený, posun šipkami, Potvrdit nebo Zrušit.
- Nástroje jsou v nabídce jako v OpenTTD: hlavní lišta **Cesty** a **Buldozer**, v Cestách **Silnice, Most, Zastávka, Depo, Zpět**. Druhé klepnutí na zvolený nástroj ho vypne.
- **Silnice** (10 Kč) se staví tahem prstu v rovné čáře. Náhled ukazuje cenu a červeně pole, která nejdou. Na lese se stromy při stavbě pokácejí za příplatek 15 Kč za pole (pokácený les už nenaroste).
- **Most** se táhne od trávy přes vodu na trávu (nejméně 1 pole vody). Po puštění prstu se vybírá typ: **dřevěný** (50 Kč/pole, max 4 pole, auta poloviční rychlostí), **ocelový** (120 Kč/pole, max 8), **lanový** (250 Kč/pole, bez omezení). Silnice na obou koncích se postaví s ním. Na most se nedá vjet z boku.
- **Buldozer:** zastávky, depa (jen bez aut), silnice, mosty, les. Lesní těžbu a pilu zbourat nejde. Nebourá se, když na místě stojí auto.

### Auta a doprava
- Nákladní auto (150 Kč, 20 ks dřeva) se kupuje v depu a patří mu.
- Trasa **odkud → kam** se volí šipkami. Zelená vlaječka auto pošle na cestu, červená zpět do depa.
- Auto samo hledá nejkratší cestu po silnicích, mostech, zastávkách a depech. Když cesta není, hlásí to.
- Na nakládce nabere dřevo (čeká, dokud nějaké není). Na vykládce ho vyloží, hráč dostane základ 14 Kč za kus a dřevo jde do pily.
- Auto v depu lze prodat za 75 Kč.
- **Prkna do města:** pila prkna vyrábí, **nákladní auto na prkna** (150 Kč, 20 ks, `cargo: 'planks'`) je vozí z nákladní zastávky u pily do nákladní zastávky u města. Platí se 15 Kč za kus a prkna zrychlí růst města (potřeba `planks`). Nákladní zastávka může stát i do 3 polí od domů města. Uložení verze 14.
- **Autobus** (250 Kč, 30 míst) jezdí mezi dvěma osobními zastávkami v různých městech. Berou ho jen lidé, kteří chtějí do města druhé zastávky. Jízdné podle vzdálenosti a rychlosti cesty (nejméně 30 %). Panel ukazuje obsazenost, převezené lidi a poslední jízdu. Autobus žije v `state.trucks` s `type: 'bus'` (uložení verze 12).
- Po zboření silnice si jedoucí auta najdou novou cestu. Po zboření zastávky dostanou jinou.

- **Vlak:** železniční depo a nádraží (nákladní i osobní), parní lokomotiva (6 500 Kč, 57 km/h) a až 6 vagónů (Přidat = koupit a připojit, Odebrat = prodat za polovinu); vlak jezdí po kolejích, do kopce zpomalí podle počtu vagónů, vagóny se kreslí za lokomotivou. Nákladní (dřevo, prkna) i osobní vlaky, jinak stejné jako auta.

### Výroba a ekonomika
- Lesní těžba vytěží 1 ks dřeva denně z nejbližšího lesa (dosah 5 polí) a hromadí ho ve skladu.
- **Pomalejší čas (0.76):** den = `DAY_TICKS` (2) ekonomické kroky, rok 12 min při ×1 (360 dní zůstává). Výroba, cestující, růst měst a opotřebení běží za vteřinu stejně; měsíční částky (provoz, úrok, výmoly, `NEEDS.step`) jsou ×`DAY_TICKS`. Dny počítané od `state.day` (vrak, odklad servisu +30 d, stáří vozidel, inflace) se prodloužily. Měřeno: výdělky regresí 2076/2145/288/270 beze změny, 1800 kroků uhelné trasy 34 176 → 34 368 Kč.
- Pila zpracuje 1 ks dřeva denně na 1 prkno.
- Start 25 000 Kč, rok 1918 (ukládá se jako `state.startYear`; starší uložení mají 1930). Banka půjčuje po 10 000 Kč, limit 100 000 Kč (s inflací víc), úrok 1 % měsíčně.
- **Ceny a inflace:** všechny ceny a výdělky platí pro rok 1930 a rostou o 0 / 2 / 3 / 5 % ročně (volba v Nastavení). Vozidlo si pamatuje cenu nákupu, prodej = polovina. Dřevo a prkna se platí podle vzdálenosti. Návratnost vozidla vyladěna měřením na ~1–2 roky.
- **Provozní náklady:** každý měsíc se platí za auta (pevná částka + za každé ujeté pole) a údržba silnic a mostů. Výše nízká / střední / vysoká v Nastavení (i v menu pauzy). Banka ukazuje náklady tohoto a minulého měsíce.
- **Auta mají údaje a životnost:** panel auta ukazuje rychlost v km/h, náklad, stáří (životnost 15 let, pak „dosloužilé“ a hlášení), ujeto, provoz a výdělek.
- **Stav auta, poruchy a servis:** stav 0–100 % klesá opotřebením (dosloužilé auto 2× rychleji) a přejetím výmolu (−8 %). Čím horší stav, tím častější porucha (auto 3 dny stojí, kouří a má výstražný trojúhelník). Pod 50 % zajede auto samo do svého depa do servisu (20 Kč, oprava na 100 %) a pokračuje; ručně tlačítkem Do servisu.
- **Výmoly:** náhodně vznikají na silnicích (ne pod zastávkou), kreslí se na silnici, klepnutím se otevře panel s opravou (100 Kč). Zbouráním silnice výmol zmizí.
- **Bankrot jako v OpenTTD:** do mínusu se jde jen úrokem a provozními náklady, v mínusu nic nepostavíš ani nekoupíš, hra každý měsíc varuje. Po 3 měsících v mínusu po sobě je bankrot a konec hry.
- **Konkurence (0.135, `rivals.js`, panel `rivalui.js`):** volba ve Volné hře (výchozí vypnutá), virtuální firmy s autobusovými linkami, krizemi a krachy, podíly po 10 % až do převzetí, prodej nejvýš 40 % vlastní firmy. *Změřeno (10 let, 3 mapy, před 0.129):* klidná mění tržby z cestujících v průměru o +1 až −2 %, nejhorší mapa −15 %; rozptyl mezi běhy je ale desítky procent. *K doladění podle hraní:* `RIVAL_LEVELS`, `FIRM`, `STAKE`. *Plán (neschváleno):* konkurence o poštu a zboží, nabídky převzetí, skutečná vozidla firem na mapě (číslo firmy = číslo vlastníka, hráč = 0).
- **3D auta a autobusy (0.136, `lab/models/road.js`, `trucks3d.js`, `buses3d.js`):** všechny typy z `eras.js` kromě čtyř elektrických; náklad podle zboží a zatížení, plynulé zatáčení, sklon, sníh, ořez v portálu, jízda mimo silnici a potápění. Ve 3D krajině je zblízka kreslí `lab/world3d/roadcars.js`. *Zbývá:* modely elektrobusů a elektrických náklaďáků; porovnat tvary s fotkami (zatím odhad); zkusit na skutečném telefonu. *Známé:* dvě Citara v koloně se mohou překrýt asi o 0,7 m (simulace počítá všem autobusům 10 m).
- Kalendář: 12 měsíců po 30 dnech. Rychlost ×1, ×2, ×4 a pauza.

### Rozhraní a ovládání
- **Připomínky z telefonu (0.154):** výrazný aktivní nástroj, podezdívky domů ve svahu (`plinth.js`), plynulá dráha aut na křižovatkách (`cartrack.js`), mřížka terénu při stavění (`gridview.js`). *Zbývá ověřit* na telefonu plynulost mřížky a čitelnost na slunci.
- **Opravy vzhledu ve 3D (0.157):** čelo nedokončeného náspu a výmol ve svahu (`lab/world3d/ways.js`), díra mezi vjezdem do tunelu a podezdívkou domu (`lab/world3d/ground.js`). *Zbývá ověřit* na telefonu.
- **Pohodlí na telefonu (0.159):** nabídky prohlížeče při podržení, celá obrazovka, nezhasínání displeje, hra na ploše (`src/phone.js`, `manifest.webmanifest`), klidné posuvné panely (`src/keepscroll.js`), obrázky všech vozidel v depu (`src/thumbs.js`, `lab/thumb3d.js`). *Zbývá ověřit na skutečném telefonu.*
- **Hromadná výměna vozidel (0.176):** `swap.js` (`k.swap`), auta, autobusy a od 0.178 lokomotivy (nejlevnější novější, aspoň tak silná a rychlá; vagóny zůstávají). Nafta se mění za naftu, elektřina za elektřinu. Možné příště: letadla, lodě a automatická výměna dosloužilých.
- **Devět dalších měst (0.174):** tvary v `cities3d.js` (`lean` naklání stavbu). Tvary, výšky a barvy jsou odhad podle popisu v `NAVRH-mista.md`, ne podle plánů. V 0.177 dalších šest. Z návrhu zbývá jen kamenný most v Písku (potřebuje řeku přesně ve městě).
- **Pískovna (0.173):** `sandpit.js`, `sandpitart.js`, ve 3D `sandpit3d.js`, zkouška `tools/smoke-piskovna.js`, VERSION 56. Známé: vzdálenost zastávky se počítá od původní pískovny, ne od dokoupených pozemků; starší hry pískovnu nemají; roky těžební techniky jsou odhad; počet volání kreslení ve zkoušce `world3d` je těsně pod mezí.
- **Předjíždění (0.172):** `overtake.js` (`k.side`, `k.pass`), rozdíl rychlosti aspoň o 15 %, nejvýš 10 polí v protisměru. Známé: po velmi dlouhém čekání (800 kroků, čelně 200) auto dál projede skrz, aby se provoz nikdy nezasekl. K doladění podle hraní: `MAX`, `SHIFT`, `PATIENT`.
- **Rozestupy aut (0.170):** délka `len` u každého typu v `eras.js` = délka 3D modelu, roh a přednost v `blockedAhead` (`trucks.js`), zkouška `tools/smoke-rozestup.js`. Projíždění skrz nahradilo předjíždění (0.172).
- **Městská doprava a malé autobusy (0.169):** `mhd.js`, `stopname.js`, `stopsign.js`, `stopui.js`. Známé: na trase A1 → A2 → B lidé z A1 do B nenastoupí, dokud je další zastávka v A. Neověřené rozměry a počty míst: Laurin & Klement, Praga AO, Praga RN, Robur LO. Plány: tramvaje a trolejbusy, zastávky soupeřů na mapě.
- **Suchdol nad Lužnicí a stavby měst (0.168):** `suchdol.js`, `cities.js`, ve 3D `suchdol3d.js`, `cities3d.js`. Odhadnuté roky: kino 1960, konec sklárny 1945. Plán: další stavby z `NAVRH-mista.md`, skutečná mapa. Velká mapa se tvoří asi o 0,1 s déle.
- **Podklady skutečných míst (zatím mimo hru):** `src/places.js` se 159 městy a vesnicemi, převod souřadnic na mapu, pět výřezů pro příběhové mapy a popis 28 vlastních staveb v `NAVRH-mista.md`. Kontrola `tools/check-places.js`. Neověřené údaje jsou v datech označené. Až je hra použije, musí být v nápovědě uvedené GeoNames (CC BY 4.0). Chybí výšky terénu, řeky a tratě.
- **Česká města, Praha a hrady (0.167):** `sights.js`, `squares.js`, `praha.js`, `castles.js`, ve 3D `houses3d.js`, `sights3d.js`, `castles3d.js`. Uložená hra verze 54. Ověřit: plynulost na telefonu, návratnost turistických linek z malých měst.
- **Zvedací a vysoké mosty, nové lodě (0.166):** `lift.js`, `boat3d.js`, `lifts3d.js`, `boats3d.js`. Možné později: zvuk zvedání, volba vysokého mostu i pro krátký úsek. Vzhled zvedacího mostu ve 2D není prohlédnutý.
- **Řízení letadla, parašutista a pády (0.165):** `fly.js`, `jump.js`, `crash.js`, jen ve 3D. Nápady: citlivost páky, otočené stoupání. Známé: v Testovacím světě nesedí počet domů u Betova a Cetova.
- **Uvítací obrazovka, ⛶ a Ukončit hru (0.164):** `src/intro.js`, `intro.css`, obrázek `intro.webp` (složený z 3D modelů hry). Ověřit na telefonu: otočení po klepnutí na Hrát, lišta po návratu z jiné aplikace. Kartu prohlížeče hra sama zavřít nemůže.
- **Česká krajina ve 3D (0.163):** pole podle období a měsíce, pastviny s dobytkem, aleje, remízky, boží muka, stromy ve třech stupních detailu, točící se kola. Chybí rybníky. Ověřit plynulost na telefonu; na „vysoké“ kvalitě byl hluboký les a na „nízké“ celá mapa v měření o něco pomalejší. Na „nízké“ se dobytek nekreslí. Při otočení vlaku na konečné kola poskočí.
- **Údržba, elektřina a města (0.162):** poruchy a výmoly podle provozu, volby četnosti, automatické opravy (`src/upkeep.js`), konec prodeje starých modelů, elektřina od 1918, zašedlé stavby bez vozidel, bourání ulic, reklama a dotace (`src/townwork.js`, `src/townui.js`). *K rozmyšlení:* hromadná výměna starých vozidel ve hře není; automatické opravy se při volbě Málo výmolů penězi nevrátí, šetří klikání.
- **Koleje (0.161):** tah složí rovné a šikmé kusy až pod prst (`src/railpath.js`), otočení celé soupravy naráz (`src/trainturn.js`), oblouky s přechodnicemi (`src/curves.js`), nejvýš 2 výšky v kuse (`CLIMB_MAX` v `src/railslope.js`; v horách zamítne asi čtvrtinu šikmých tahů). *Známé:* výhybna kratší než vlak vagóny dál namačká. *Návrh:* zpomalení v ostrém oblouku.
- **Průhlednost staveb a bubliny s částkami ve 3D (0.160):** `lab/world3d/see3d.js`, `seekind.js`, `pops.js`. Nová stavba v `objects.js` nebo `ways.js` musí nastavit `b.kind`. Pohled zezadu si sám udělá výřez před vozidlem. *Zbývá ověřit výkon na telefonu.*
- **3D svět (0.146):** přehledová mapa s filtrem podniků a zboží, popisky podniků v krajině (`mapa.js`, `mapdata.js`, `labels.js`).
- Ovládání pro dotyk: jeden prst posouvá mapu nebo staví, dva prsty vždy posouvají a přibližují, klepnutí otevírá pole, budovu nebo auto. Na počítači myš a kolečko.
- Panely: budova (sklad, výroba, les v okolí), depo (nákup aut, seznam aut), auto (trasa, stav, vlaječky, prodej), banka, výběr mostu. Vlevo nahoře je vždy jen jeden panel.
- Hlavní menu, pauza, 3 pozice pro uložení (localStorage, verze formátu 14, mapy se ukládají zkráceně; hry uložené ve verzi 3 až 13 se převedou (starší hry bez výšek jsou rovina, staré hry mají mapu 56 × 56, hry starší než verze 10 nemají města, starší než 11 mají prázdné osobní zastávky, ve starších než 12 jsou všechna vozidla nákladní auta, ve starších než 13 jsou města bez obsluhy, v nákladních autech ze starších než 14 se vozí dřevo)), Nastavení (nápověda, velká tlačítka, kvalita grafiky, celá obrazovka).
- Rozložení na šířku s výzvou k otočení telefonu. Pokus o celou obrazovku a zamčení orientace (Android).

### Grafika
- Izometrický pohled kreslený kódem: terén s okraji a břehy, animovaná voda, stromy (ubývají s těžbou), silnice kreslené bez mezer (spoje bez trojúhelníčků trávy), tři druhy mostů (dřevěný, ocelový příhradový, lanový) s plynulými nájezdy, auta jedou po mostovce. Silnice má dva pruhy a auto (s okny, světly, koly a korbou, náklad roste s množstvím) jede v pravém pruhu, budovy s hromadami dřeva a prken, kouř z komína pily, auta s nákladem.
- Popisky: sklad dřeva u lesní těžby, prkna u pily, čísla zastávek (Z1, Z2…), plovoucí částky (+/− Kč).
- Tři úrovně kvality. Při oddálení se kreslí jednodušeji. Na pomalém zařízení se snímky přeskakují.

### Výkon (technické zázemí)
- **Mezipaměť kreslení:** podklad mapy a stromy se kreslí jednou do skrytých obrázků a pak se jen kopírují. Každý snímek se kreslí jen vlnící se voda, auta, budovy, stromy před nimi a popisky. Popis je v README, část „Jak funguje kreslení“.
- **Ukazatel FPS** v Nastavení (snímky za vteřinu a ms na snímek) pro kontrolu na skutečném telefonu.
- Měření v prohlížeči s procesorem zpomaleným 4× (zhruba běžný telefon), posouvání mapy, střední kvalita: **9 → 30 FPS** při výchozím přiblížení, **13 → 22 FPS** při úplném oddálení, vysoká kvalita **8 → 13 FPS**. Čas JavaScriptu na snímek klesl z ~19 ms na ~2 ms. Na skutečném telefonu zatím neověřeno.
- Po přidání kopců (prosinec 2026) je výkon srovnatelný: při 4× zpomaleném procesoru Rovina 34 / 35 / 25 FPS a Hory 51 / 31 / 22 FPS (výchozí přiblížení / oddálení / vysoká kvalita). Měření kolísá o několik FPS.
- Velikost mapy rychlost kreslení neovlivní: každý snímek se prochází jen viditelná část mapy a nejvyšší kopec se nepočítá znovu každý snímek. Čas jednoho kreslení je 2–4 ms u 56 × 56 i 256 × 256 (bez zpomalení procesoru). FPS se liší hlavně podle toho, kolik je na obrazovce vlnící se vody.

---

### Tempo hry
- **Klidnější tempo (0.118, přání testera):** všechna vozidla jedou po mapě poloviční rychlostí (`PACE`), sazby a růst měst přepočítané, větrník, solární pole a úložiště zdražené. *K doladění podle hraní:* `PACE`, `FARE`. *Známé:* silné vlaky a víc aut na jednom podniku vydělají až dvojnásobek proti dřívějšku (dřív čekaly na náklad); jízda z kabiny je proti ukazateli km/h pomalejší. *Neudělaná varianta:* zpomalit i kalendář (rok 24 minut).
- **Rozjezdy a brzdění (0.120):** auta, autobusy a vlaky zrychlují a brzdí podle nákladu a výkonu, sazby zvýšené asi o 5 %. *K doladění podle hraní:* `MOTION`. *Známé:* na úplně zaplněné trati se semafory projede asi o 15 % vlaků méně; v zatáčkách vlaky nezpomalují. Porucha zastaví vozidlo naráz.
- **Nižší jízdné (0.121, připomínka hráče):** lidé a pošta × 0,75 místo × 2. Cestujících na obyvatele je polovina, růst měst z obsluhy zůstal stejný. Trasa mezi vesnicemi nejdřív prodělává a zaplatí se růstem (přání hráče). Plný autobus se zaplatí za 0,5–1,1 roku. *Známé:* moderní elektrický osobní vlak mezi středními městy se splácí 8–18 let, vyplatí se jen u velkých měst a na delší trati. *K doladění podle hraní:* `FARE.people`, moderní elektrické vlaky a nejnovější letadla.

- **0.134:** revize podniků (chmelnice, pivovar, vinohrad, voda na chmelnice, dovoz rudy od 1992) a růst měst ve třech skupinách. *Ověřit hraním:* jestli nevadí méně ostatních řetězců na mapě a rychlejší přestavba na činžáky.

## 2. Rozpracováno a známé chyby

### Rozpracováno (začaté, ale nedokončené)
- **Prkna jdou jen do měst.** Pila prkna vyrábí a auto je vozí do měst, jinam se nedají využít. Další zboží a podniky navážou na tabulku `NEEDS`.
- **`BUILDING_TYPES`** v `buildings.js` má připravené `inputs` a `outputs` pro výrobní řetězce, ale zatím ho žádná část hry nepoužívá.
- **`src/iso.js`** (funkce `tileTop`, `blockCenter`) se nikde neimportuje. `renderer.js` má vlastní přepočet `P()`. Soubor zůstal z dřívější verze. Lze ho smazat, nebo začít používat.
- **Dva druhy vozidel** (nákladní auto na dřevo a autobus). Údaje o nich jsou zatím v samostatných konstantách v `config.js`, ne v jednom seznamu vozidel.

### Známé chyby a nedostatky
- **Přehledová mapa ve 3D (0.146):** na mapě 256 s volbou „Hodně“ podniků se značky při zobrazení všech druhů překrývají (pomůže filtr nebo přiblížení). Popisek podniku může ležet pod tlačítky u okraje.
- **Menu na telefonu ujíždělo doleva (opraveno, neověřeno na telefonu):** pravděpodobná příčina je přiblížení nebo posun celé stránky při dvojklepnutí a štípnutí na tlačítku či panelu (jen plátno mělo `touch-action: none`). Přidáno `maximum-scale=1, user-scalable=no`, `touch-action: pan-x pan-y` na rozhraní, `position: fixed` na `body` a návrat posunu stránky na 0. Nešlo to vyzkoušet na skutečném telefonu, tak se po sloučení ověří.
- **Posouvání oken (hotovo):** úchyt ⠿ nahoře v každém panelu (`drag.js`), dvojklepnutím zpět. Zbývá: minimapa a nová tabulka zpráv se neposouvají, poloha se neukládá do uložené hry.
- Vozidla jedou po kolejích rovně, nákladní vagón bez nákladu má tmavé dno; vzhled budov a továren zatím není ve stylu vlaků (další kroky grafiky).
- Posun šipkami a okrajem je ověřen jen v headless prohlížeči (Playwright); na skutečném počítači s myší a víc monitory ještě ne.
- Vagón dokoupený k už jezdícímu vlaku se při odebrání prodává za odepsanou cenu celého vlaku (nemá vlastní datum nákupu).
- Klepnutí na jedoucí vozidlo se dřív netrefovalo na kopci (nepočítalo s výškou terénu); opraveno, zatím ověřeno jen načtením stránky, ne klikáním na jedoucí auto. Vagóny vlaku se kliknutím netrefují, jen lokomotiva.
- Základní výroba je 2 ks/den; víc než 3 vagóny se na úrovni 1 nevyplatí, vyšší úrovně továren to mění (viz Vylepšování továren).
- Vlak: zatáčky kolejí jsou přímá ramena, vlak se na místě otáčí (nemá výhybky ani smyčky), vagóny se při obratu překrývají s lokomotivou; vlaky se nesrážejí; koleje přejdou vodu mostem a kopec tunelem.
Seřazeno od nejdůležitějších.

*Opraveno v prosinci 2026: překrývání panelů, peníze do mínusu bez následků, trojúhelníčky trávy na silnicích a mostech, druhé klepnutí na nástroj ho nevypnulo.*

1. **Most se bourá po polích.** Buldozer zboří jen pole, přes která táhneš. Když zbouráš kus uprostřed, zbytek mostu zůstane viset nad vodou. Lepší by bylo bourat celý most najednou.
2. **Čísla napsaná přímo v textech:** když se změní `config.js`, tyto texty budou lhát:
   - `interface.js`: „veze 20 ks“ (místo `TRUCK_CAP`), „Půjčit 5 000“ / „Splatit 5 000“ (místo `LOAN_STEP`), „úrok 1 % měsíčně“ (místo `INTEREST`), v `MODE_HELP` „3 dlaždice“;
   - `buildings.js`: „nejdál 3 dlaždice“, „nejdál 3 dlaždice“ v hlášce `canPlace` (zastávka smí podle úrovně 3–5 polí);
   - `config.js`: komentář u `TRUCK_SELL` říká „polovina ceny“, ale je to pevné číslo 75. Při změně ceny auta se nepřepočítá.
3. **Sklad lesní těžby nemá limit.** Dřevo se hromadí bez omezení. Jedno auto odveze méně, než se vytěží (v testu za ~3 roky 381 ks odvezeno, 800 ks zůstalo ve skladu). Není to chyba programu, ale nevyvážená hratelnost.
4. **Panel výběru mostu může zakrýt most** na malé obrazovce. Mapou lze pod ním posunout dvěma prsty.
5. **Voda vedle lesa a pod mosty se nevlní** (od zrychlení kreslení). Záměrné zjednodušení, na pohled drobnost.
6. **Při oddálení nebo přiblížení** se mapa může na pár snímků ukázat lehce rozmazaně nebo ve zjednodušené podobě, než se mezipaměť dokreslí. Záměr, aby se hra při zoomu nezasekla.
7. **Auto v zatáčce přeskočí do nového pruhu.** Pruh se mění najednou ve středu pole, ne obloukem. Na pohled drobnost.
8. **Auta jezdí skrz sebe.** Nemají kolize ani fronty na zastávce. U prototypu je to záměr, jen zatím chybí.
9. **Uložená hra nepamatuje kameru.** Po nahrání se mapa vycentruje.
10. **Do velké zastávky vjíždí silnice ze všech stran,** i když by v OpenTTD vedla jen jedním směrem. Auto v ní zastaví na prvním poli, na které dojede.
11. **Výmoly vznikají všude stejně často,** bez ohledu na stáří silnice a provoz (stáří silnice se neukládá). Nový výmol hra neohlásí, je vidět jen na mapě.
12. **Auto zastaví v servisu jen ve svém depu.** Když k němu nevede cesta, zkusí to za měsíc.
13. **Zbytky v repozitáři:** `src/Ttt.txt` (prázdný soubor) a tři kopie starého prototypu `hra-prototyp.html`, `hra-prototyp (1).html`, `hra-prototyp (2).html`. Hra je nepoužívá. Doporučuji je smazat (zatím se nemazaly).
14. **Kopce – zatím chybí:** mosty jen přes vodu (ne přes suché údolí), auto se na svahu nenaklání (kreslí se rovně, jen ve správné výšce), Stromy na kopci mohou výjimečně lehce překrýt vlnící se vodu před sebou. Zvednout/Snížit nemá náhled: cenu (i dorovnaných okolních rohů) hráč uvidí až po klepnutí, velký kopec může jedním klepnutím stát i stovky Kč.
15. **Velká mapa:** nejvíc oddálený pohled (přiblížení 0,6) ukáže jen část mapy 256 × 256. Mapy 512 a 1024 jsou v nabídce od 0.183; plynulost a paměť na telefonu ověří autor. *Známé:* 1024 vzniká na telefonu déle a hra v paměti zabere asi 320 MB. Hledání cesty aut používá textové klíče a na velké síti silnic může být pomalejší (zatím nezměřeno).
16. **Města:** domy ani silnice města nejdou zbourat a zatím pod nimi nejde upravovat terén. Popisek města může zakrýt domy u středu. Dům na svahu stojí na kamenné podezdívce; klepnutí na zvednutý dům občas vybere pole za ním. V horách vznikají spíš menší města (ulice musí dodržet pravidla svahů).
17. **Cestující:** jména měst se v textech neskloňují (proto „Tábor 20“ místo „20 do Tábora“). Na plnou zastávku další cestující nepřijdou. Zastávka patří k městu s nejvíc obyvateli v dosahu.
18. **Autobus:** vzdálenost pro jízdné se počítá vzdušně po osách (|dx| + |dy| mezi zastávkami), ne po skutečné silnici – dlouhá objížďka se zaplatí jen přes nižší rychlost. Když se trasa změní, když autobus veze lidi, vystoupí na nové zastávce bez placení. Poslaný do depa je vysadí v depu (také bez placení). Autobus nezná jízdní řád ani čekání na plné obsazení. Víc autobusů na jedné trase si lidi rozdělí podle toho, kdo přijede dřív.
19. **Růst měst:** poloměr roste prodlužováním ulic a novými bočními ulicemi, nejvýš na 16 polí. Když není kam ulici postavit (voda, podnik, jiné město, příliš strmý svah), město se zaplní a roste jen přestavbou. Město nekácí les ani nestaví u podniků (stavět tam nejde, takže les zůstane lesníkovi). Dům může vyrůst i u hráčovy silnice (hráč se tomu nevyhne a dům nejde zbourat). Obsluha se počítá klouzavě (část dřívějších dodávek se přenáší), takže autobus s dlouhým intervalem město pořád obsluhuje.

---

- **Tunely podle OpenTTD (hotovo, 0.130):** kamenný portál zasazený ve svahu, stavba beze změny terénu, klepnutí na svah najde trasu, výjezd je vidět ze všech stran, 3D model portálu, z kabiny je vidět skrz tunel (`portalart.js`, `lab/models/portal.js`, `tools/smoke-tunnel.js`). Známá chyba: trolej u odvráceného portálu končí krátkým zalomením nad hrbolem.
- **Nádraží s volitelnou délkou** (hotovo): táhne se po rovné koleji (aspoň 2 pole, 200 Kč za pole), počet vagónů vlaku omezí kratší nádraží na trase (délka − 1), vlak dojede až na konec nástupiště; uložení VERSION 20. Zbývá: větší nádraží s více kolejemi.
- **Nákup vlaku jako v OpenTTD** (hotovo): okno Nový vlak v železničním depu se seznamem lokomotiv (3, s roky uvedení 1930/1940/1950, rychlost, tažná síla, cena) a druhů vagónů (dřevo, prkna, osobní); počet vagónů omezí tažná síla a nádraží; tabulky `LOCOS`/`WAGONS` v config.js se rozšíří s dalšími továrnami; uložení VERSION 22. Sestava a smíšený náklad viz níže (hotovo). Zbývá: další lokomotivy s obdobími.
- **Okno depa a Nová vozidla jako v OpenTTD (hotovo):** nový modul `depotui.js`. Okno depa ukazuje vozidla depa (vlak = řádek z malých obrázků lokomotivy a vagónů), výběr řádku, vyslání, prodej, Trasa, odebrání vagónu; vedle něj okno Nová vozidla (seznam, podrobnosti, Postavit). Lokomotiva se koupí zvlášť (vlak bez vagónů, nevyjede), vagón se připojí k vybranému vlaku v depu. Samostatné řádky vagónů bez lokomotivy a přetahování zatím nejsou (simulace nemá vlak bez lokomotivy). Zbývá: přetahování vagónů, klonování vlaku, ověření na telefonu.
- **Zastávky u cesty a depa 1×1** (hotovo): všechna depa a zastávky aut mají 1×1, zastávka vedle cesty (auto zajede a otočí se) i průjezdná; uložení VERSION 21 (starší uložené hry se nenačtou, depa měla 2×2).

## 3. Plány (zatím neimplementovat bez schválení)
- **Plynulost 3D mapy (0.140, hotovo):** modely aut se staví ve vedlejším vlákně, podrobná auta se kreslí jen zblízka, stíny jsou levnější a automatická kvalita je otestovaná (`autoq.js`, měření v `NAVRH-3d-krajina.md`). *Známé:* na skutečném telefonu nezměřeno; mapa 256 má ve vysoké kvalitě dál přes 300 tis. trojúhelníků.
- **Ověření údajů vozidel (0.143, hotovo):** lodě, malá letadla, auta a autobusy, zdroje v `NAVRH-overeni-udaju.md`. *Zbývá:* porovnat s fotkou Pragu L, Tatry 24, 43, 111, 148 a 815, Pragu NDO, Škody 706 RO a RTO, Karosy B 731 a B 931 a Citaro; najít zdroj k nákladním lodím.
- **Elektrická vozidla ve 3D (0.140, hotovo):** `electric3d.js`, `evlook.js`. *Zbývá:* ověřit rozměry a tvary podle fotek, Tesla Semi má tuhý návěs.
- **Postupný přechod do 3D světa (schváleno 23. 12. 2026):** 3D dostane po krocích všechno, co umí 2D, a pak se stane hlavním světem. **Vývoj 2D světa je od 23. 12. 2026 zastavený:** nové věci se dělají jen ve 3D, ve 2D se opravují jen chyby. 2D zůstane jako záloha pro slabé telefony, pravidla a výpočet hry mají oba světy společné.
  1. ~~Silnice, koleje a bourání~~ (hotovo, 0.142: `lab/world3d/build.js`, `src/linetool.js`).
  2. ~~Nádraží, zastávky, depa, nákup vozidel a příkazy~~ (hotovo, 0.145: `ops.js`, `place.js`, `src/route.js`). *Známé:* hláška po nákupu chvíli překrývá spodek okna; noviny a nápověda ve 3D chybí.
  3. ~~Mosty, tunely, úpravy terénu a elektřina~~ (hotovo, 0.147: `spans.js`, `corner.js`). ~~Semafory~~ (hotovo, 0.150: `signals3d.js`, `sigmodel.js`, `src/siglay.js`, `src/sigpose.js`, rozbor v `NAVRH-semafory.md`; tah řady semaforů je jen ve 3D). Barva drátů podle proudu a vyznačení odběratelů: 0.151. *Návrh ke schválení:* při tahu kolejí přes kopec nabídnout „Po povrchu / Tunelem“ s oběma cenami (bez dotazu by se tunel nikdy nenabídl, hra na svazích staví základy).
  4. ~~Letiště, přístavy, vodojem, přehledová mapa, noviny a nápověda~~ (hotovo, 0.146 a 0.149: `mapa.js`, `press.js`). ~~Počasí a zvuky provozu~~ (hotovo, 0.151: `sound3d.js`, `weather3d.js`, `powerview.js`; nikdo je zatím neposlouchal). ~~Kabina a řízení~~ (hotovo, 0.152: `ride.js`). *Zbývá:* chybějící nahrávky, pilotování letadel a kormidlování lodí (neumí ani 2D), podrobnější interiér kabiny. *Známé:* při pohledu zezadu může blízký dům vyplnit kraj obrazu, vozidlo je v tunelu světlejší než okolí. *Známé:* bílé vločky jsou nad zasněženou zemí málo vidět.
  5. ~~3D jako hlavní svět a otevírání 2D her jako kopie~~ (hotovo, 0.155: `src/gamelist.js`, `lab/world3d/menu3.js`, prověrka v `NAVRH-hlavni-3d.md`). *Zbývá:* průhlednost staveb a bubliny s výdělky ve 3D, přesun `lab/svet.html` do vlastní složky. *Známé:* když hráč převede 3D hru na 2D a hraje ji tam dál, novoroční automatické uložení přepíše 2D pozici „Automaticky“ jako u každé 2D hry.
- **Optimalizace 2D a simulace (0.144, hotovo):** hledání cest, semafory, cestující, měsíční součty, start a posouvání; měří `tools/measure-perf.js`. *Známé:* rychlé oddálení a skok na jiné místo velké mapy se na zpomaleném procesoru zadrží až na 1–2 s, na skutečném telefonu nezměřeno. *Návrh:* automatická kvalita ve 2D a postupné dokreslení mapy po oddálení (bylo by vidět, nutné schválit).
- **Zvuk a hudba (0.139, 0.182):** nahrávky mají parní a motorové lokomotivy, auta, letadla, vrtulník, lodě, koleje, přejezd, les a voda (zdroje v `audio/ZDROJE.md`, výroba `tools/zvuk.py`). Hudba (0.141): 19 skladeb na zkoušku z Wikimedia Commons, autor s testerem vyberou, které se stáhnou natrvalo (`NAVRH-hudba.md`). *Zbývá:* elektrická lokomotiva, houkačka motorové lokomotivy, město a podniky (pila, důl, továrna); ve hře je pro ně místo, dokud soubor chybí, zní jednoduchý zvuk nebo ticho. Hlasitosti jsou nastavené jen podle měření, nikdo je zatím neposlouchal.
- **Seskok padákem (nápad autora, zatím jen myšlenka, neschváleno):** z letadla v pohledu z kabiny vyskočíš, letíš volným pádem, otevřeš padák, řídíš ho a někde přistaneš. Jen zábava, na ekonomiku nemá vliv.
  - *Potřebuje:* 3D model postavy a padáku, pohled z výšky dolů (nejspíš v 3D krajině `lab/world3d/`, ne v kabině) a ovládání dotykem.
  - *Možné kroky:* 1. skok, padák a přistání s bodováním podle přesnosti (třeba terč na poli nebo letišti); 2. vítr podle počasí, přistání do vody nebo na strom; 3. chůze po krajině po přistání, případně nasednutí do vlastního vozidla.
  - *Doporučení:* začít krokem 1, chůze je samostatná větší věc.
- **Rozšíření nádraží (hotovo, 0.192, `planExtend` a `extendStation` v `buildings.js`):** tah na dotek nádraží ho prodlouží nebo mu přidá koleje; číslo, název, náklad a trasy zůstanou, dosah se počítá z nového tvaru. Nádraží je vždy obdélník, chybějící pole se doplní. *Dál (až podle hraní):* sloučit dvě hotová nádraží v jedno, zmenšit nádraží.
- **Semafor svítí jen dopředu (hotovo, 0.191, `sigmodel.js`):** světlo je plochá čočka na přední straně hlavy, zezadu a skoro ani z boku ho není vidět. 2D mapa beze změny.
- **Sídlo společnosti (hotovo, 0.137, `hq.js`):** budova 2×2 v pěti stupních podle hodnoty firmy, název, logo, barva, záložka Přehled → Firma. *K doladění podle hraní:* meze `HQ.value`. *Hotovo (0.181):* auta a autobusy v barvě firmy (`livery.js`, jen ve 3D; možné příště i vlaky a letadla). *Hotovo (0.184):* skutečné Česko 512 × 512 (`cesko.js`, varianta C z `NAVRH-mapa-ceska.md`). *Hotovo (0.188):* obdélníkové mapy (`N` šířka, `NY` výška). *Hotovo (0.190):* Československo 1024 × 512 (sever podél delší strany, 117 slovenských míst, terén z `tools/mapa.py … csr`). *Neověřeno:* polohy a výběr podniků, roky přehrad, plynulost na telefonu. *Dál:* slovenské hrady (Spiš, Orava, Bojnice, Devín), Jaslovské Bohunice a Mochovce, hraniční nádraží na skutečných přechodech. *Rozpracováno:* režim Řidič, kroky 1 až 3 (`NAVRH-ridic.md`). *Plán (neschváleno):* vlastní hodnocení firmy jako v TTD místo hodnoty.

Pořadí je jen návrh. Každý bod před začátkem rozepsat a schválit.

### Vyvažování (měřeno simulací, roční zisk jednoho vozidla při plné nabídce, ceny 1930, bez inflace)
Skripty: Playwright na rovné mapě, vozidlo jede 360 dní mezi dvěma zastávkami (vzdálenost 15 / 30 / 50 polí).
- Auto (20 ks): dřevo 1,8–2,1 tis. Kč ročně, uhlí 2,2–2,8 tis., prkna 2,9–3,4 tis. Návratnost 1,2–2,2 roku, provoz ~830 Kč ročně. Vzdálenost zisk snižuje jen mírně, takže delší trasa se vyplatí hlavně kvůli většímu počtu aut.
- Vlak: s 3 vagóny 6,7–9 tis. ročně (návratnost 1,3–1,7 roku), s 5 vagóny na dlouhém nádraží 15–19 tis. (1,1–1,2), s 8 vagóny 33–34 tis. (0,95 roku). Silnější lokomotiva se vyplatí jen na dostatečně dlouhém nádraží (jinak je limit délky nástupiště).
- **Letiště (0.132, `tools/measure-economy.js 8765 air`, trasa 40 polí, po údržbě obou letišť):** malé letiště s 1 malým letadlem u města 450 obyvatel se zaplatí za 3,5–6 let, ve vesnici se 100 obyvateli nikdy. Velké s 1 letadlem prodělá, se 4 mezi městy 1500 obyvatel se zaplatí za 5–6 let; na 80 polích za 2–3 roky. Meze hlídá `tools/smoke-airbalance.js`.
- Cestující a pošta při plné nabídce vycházejí 5–10× výdělečněji než zboží (návratnost 0,2–0,4 roku). To je jen strop: skutečná nabídka je omezená obyvateli v dosahu (cestující ~obyvatelé/8 měsíčně, pošta ~obyvatelé/20), takže jeden pár zastávek se třemi domy vydělá zhruba jako jedno nákladní auto. Poměr pošta : cestující vychází na ~0,55 výdělku na obyvatele, což je vhodné.
- **Lom a cihelna (měřeno, 1 auto 360 dní při plné nabídce, ceny 1930, bez inflace, vzdálenost zastávek 15 / 30 / 50 polí):** hrubý zisk / návratnost: uhlí 3,6 / 3,1 / 3,0 tis. (1,45 / 1,78 / 1,86 roku), **kámen 3,4 / 2,9 / 2,8 tis. (1,58 / 1,96 / 2,03)**, prkna 4,5 / 3,8 / 3,7 tis. (1,10 / 1,33 / 1,37), **cihly 4,9 / 4,2 / 4,1 tis. (0,98 / 1,18 / 1,22)**. Provoz ~830 Kč ročně. Kámen vychází jako uhlí (o ~6 % hůř), cihly jako prkna (o ~10 % lépe), takže surovina vyplácí méně než hotové zboží, stejně jako u pily. Poměry jsou v pořádku, sazby se nemění. Je to strop při plném skladu u zdroje, skutečný výnos omezí těžba (2 ks/den na 1. úrovni = 40 ks za 20 dní na auto) a odběr města.
- **Farma a mlýn (měřeno stejně, skript měření znovu spuštěn pro všech 6 druhů zboží):** hrubý zisk / návratnost: **obilí 3,4 / 2,9 / 2,8 tis. (1,58 / 1,96 / 2,04 roku)**, **jídlo 4,9 / 4,2 / 4,1 tis. (0,98 / 1,18 / 1,22)**. Vychází prakticky stejně jako kámen a cihly (mají stejné sazby 15 / 22 Kč), proto se sazby **nemění**. Při opakování se uhlí změřilo na 3,4 / 3,1 / 3,0 tis. (1,58 / 1,79 / 1,86), tj. na nejkratší trase o ~7 % míň než dřív (rozdíl je v tom, kudy auto v měření jezdí, ne ve hře); poměry mezi zbožím to nemění. Pořadí vyplácení: jídlo ≈ cihly > prkna > uhlí ≈ obilí ≈ kámen. Surovina vyplácí méně než hotové zboží, tak jako u pily a cihelny.
- **Voda (měřeno, 1 cisternové auto 360 dní studna → vodojem ve městě, ceny 1930, bez inflace, vzdálenost 15 / 30 / 50 polí):** hrubý zisk 3,8 / 3,5 / 3,4 tis. Kč, provoz ~825 Kč ročně, tedy čistě asi 2,9 / 2,6 / 2,5 tis. Je to o ~10 % víc než obilí a uhlí (2,8–3,4 tis.) a míň než jídlo a prkna, což odpovídá ceně 18 Kč (obilí 15, jídlo 22). **Poptávka:** město odebírá obyvatelé ÷ 120 kusů denně; jedno auto uveze asi 300 ks ročně. Město s ~120 obyv. (6 domů) stačí jedno auto (vodojem se plní), s ~350 obyv. jedno auto vodojem vyprázdní a město je zásobeno jen částečně, s ~650 obyv. je poptávka na ~6 aut (zisk na auto klesne z 3,0 na 2,3 tis., protože vodojem je prázdný a nakládka čeká). Vodojem (max 200 ks) tak sám omezuje počet aut podle velikosti města. **Závěr:** sazby jsou v souladu s ostatním zbožím, nic se nemění (ověřeno 11 běhy, bez chyb). Kdyby se ukázalo, že voda je moc výdělečná, stačí snížit `RATE.water` z 18 na 16.
- **Opraveno:** (1) uhelný důl těžil do neomezeného skladu i bez odběru a vyplýtval celé ložisko za ~3 roky (dnes sklad max 300 ks, těží se jen při volné kapacitě); (2) vylepšení dolu na vyšší úroveň jen zrychlí těžbu z téhož ložiska, takže se nevyplácelo – nová šachta nyní přidá 30 000 × úroveň dolu uhlí za 400 000 Kč (ložisko 30 000 ks = 17–40 let podle úrovně, drahá šachta je pozdní cíl hry).
- **Těžba až se zastávkou:** lesní těžba a uhelný důl bez nakládací zastávky nic netěží ani neskladují (ověřeno 5 lety běhu: sklady i ložiska zůstaly nedotčené).
- Dlouhý běh: 5 herních let bez vozidel na mapě 128 s 8 městy trvá ~40 ms (bez chyb), města vyrostla z 1433 na ~2300 obyvatel.
- **Provedeno (schváleno):** sazby cestujících a pošty sníženy asi o třetinu (paxBase 6 → 4, paxTile 0,8 → 0,55, mailBase 9 → 6, mailTile 1,1 → 0,75), zboží beze změny. Odhad při plné nabídce na 30 polích: autobus ~1 230 Kč za okružní jízdu (dříve ~1 800), poštovní auto ~1 140 (dříve ~1 680), nákladní auto s dřevem ~280. Je to výpočet z konfigurace, měřicí skript `bal4` je zastaralý a po změně API nejde spustit. Po zkušenosti z reálné hry případně doladit.

- **Sestava vlaku jako v TTD a smíšený náklad** (hotovo, VERSION 26): každý vagón má svůj náklad, vlak skládáš klepáním na druhy vagónů a odebíráš klepnutím na vagón v proužku; jediný druh nádraží „Nádraží“ (zboží, cestující i pošta podle okolí); příkaz ⏳ plný náklad u obou nádraží trasy. Zbývá: víc než dvě zastávky v trase, rozdělení vagónů (odpojení uprostřed).

### Schválené pořadí dalších kroků (každý jako samostatný pull request)
1. ~~Menší auto v pravém pruhu, širší silnice, víc detailů na autě~~ (hotovo).
2. ~~Nákladní a osobní zastávka, průjezdná i velká~~ (hotovo).
3. ~~Údaje o autě (rychlost, stáří, životnost), provozní náklady a údržba silnic, volba v Nastavení~~ (hotovo). Stav auta v procentech přijde s poruchami v kroku 4.
4. ~~Stav auta, poruchy a servis v depu; výmoly~~ (hotovo).
5. ~~Kopce a úprava krajiny: krok A – kopce, volba krajiny, pravidla stavby; krok B – nástroj ⛰️ Krajina~~ (hotovo).
6. ~~Velikost mapy v Nové hře (64 / 128 / 256), zkrácené ukládání~~ (hotovo).
7. ~~Města: volba počtu v Nové hře, skutečná česká jména, různé velikosti, domy a ulice~~ (hotovo).

8. ~~Cestující na zastávkách (krok 1)~~ (hotovo).
9. ~~Autobus (krok 2)~~ (hotovo):
   - V depu se dá koupit autobus (250 Kč, 30 míst, stejně rychlý jako náklaďák, stejné opotřebení, poruchy, servis, životnost a provozní náklady).
   - Trasa zastávka A ↔ zastávka B. V A nastoupí jen lidé, kteří chtějí do města zastávky B, a naopak (bez přestupů).
   - Cena za cestujícího: (6 Kč + 0,8 Kč × vzdálenost v polích) × koeficient rychlosti (první verze 3 + 0,4). Cesta v očekávaném čase = plná cena, pomalejší méně (nejméně 30 %).
   - Panel autobusu s obsazeností, vzhled autobusu (delší, světlý, okna). Autobus bude v seznamu `state.trucks` s údajem o druhu vozidla.

10. **Růst měst (schváleno, tři kroky):**
    - ~~Krok 1: potřeby města, obsluha cestujícími, nové domy a přestavby, panel, zprávy~~ (hotovo).
    - ~~Krok 2: prkna do měst (auto na prkna z pily do nákladní zastávky u města, potřeba `planks`)~~ (hotovo). První výrobní řetězec.
    - ~~Zvětšování poloměru města (prodlužování ulic) spolu s růstem~~ (hotovo, předsunuto z kroku 3).
    - ~~Krok 3: nové boční ulice~~ (hotovo): město odbočuje novými bočními ulicemi (3–5 polí, odstup aspoň 3 pole od rovnoběžných ulic) nebo prodlužuje stávající.
    - Pravidla: bez obsluhy roste město pomalu (~6 měsíců), s obsluhou středně (~2 měsíce, nejvýš ~10 dní podle množství); domy i podél hráčových silnic v poloměru města.

11. ~~Ceny a inflace~~ (hotovo): nové vyšší ceny, start 25 000 Kč, roční inflace, volba v Nastavení, ceny vozidel v uložené hře (VERSION 15).
12. **Vlak (schváleno, 4 kroky; kroky 1–4 hotovy):** (1) ~~koleje~~ (hotovo: nástroj Koleje, přejezdy se silnicí, bourání, údržba, uložení VERSION 16), (2) ~~železniční depo, nádraží, lokomotiva a vagóny~~ (hotovo) (Přidat vagón = koupit a připojit, Odebrat = prodat poslední za polovinu), (3) ~~nákladní i osobní vlak, bez srážek v první verzi, s přejezdy~~ (hotovo), (4) ~~vyvážení cen~~ (hotovo, viz README Ekonomika). Lokomotiva a vagóny zvlášť. Ceny po vyvážení: lokomotiva 6 500, vagón 1 600 / 1 900 (pro rok 1930).
13. ~~Tunely~~ (hotovo): silniční i železniční, cena 300/450 Kč za pole, bez limitu délky, portály, uložení VERSION 19. Portály přepracované (tmavý otvor ve svahu s rámem; od 0.130 znovu předělané podle OpenTTD). Zbývá: tunel pod vodou, povrchová silnice nad tunelem, rozpoznání spojených tunelů (dva tunely těsně za sebou se boří jako jeden).
14d. ~~Mosty přes souš a příkaz „plný náklad“~~ (hotovo): most přes údolí (`state.fnd` u mostových polí = výška mostovky), `waitFrom`/`waitTo` u vozidel.
14c. ~~Základy na svahu~~ (hotovo): silnice, koleje, zastávky, nádraží a depa jdou postavit napříč rovným svahem (vodorovně po svahu) a na rovném svahu; šikmý svah a rohy jsou povolené do rozdílu rohů 2 výšky; pole se srovná plošinou (`state.fnd`, `tileCorners` ji zohledňuje), opěrná zeď, příplatek 30 Kč za roh, uložení VERSION 25. Neřeší mosty a tunely (ty mají vlastní pravidla), ani stavbu měst.
14a. ~~Uhelný důl + elektrárna~~ (hotovo): obecný seznam podniků `state.inds`, vyčerpatelné ložisko + hloubení nové šachty, uhlí autem i vlakem, elektrárna počítá MWh (bez rozvodu), VERSION 23; ceny z tlačítek odstraněny.
14b. ~~Lom + cihelna + cihly do měst~~ (hotovo): podniky `quarry` (3×3, nevyčerpatelný, sklad 300) a `brick` (4×4, kámen → cihly 1 : 1, sklad 300), zboží `stone` (lom → cihelna) a `bricks` (cihelna → město), nová potřeba měst `bricks` (zapnutá), auta a vagóny na kámen a cihly, panely, tabulka zastávky, minimapa a finance. Nakládka a vykládka v `trucks.js` se zobecnily podle tabulek `SOURCE` a `SINK`, takže další zboží je jen řádek v tabulce. Uložení VERSION 29. Výdělky změřeny (viz Vyvažování níže). Zbývá: cihly jako podmínka větších domů.
14d. ~~Farma + mlýn + jídlo do měst~~ (hotovo): podniky `farm` (3×3, nevyčerpatelná, sklad 300) a `mill` (4×4, obilí → jídlo 1 : 1, sklad 300), zboží `grain` (farma → mlýn) a `food` (mlýn → město), potřeba měst `food` zapnutá (zrychlí růst jako prkna a cihly, bez dalších podmínek), auta a vagóny, panely, tabulka zastávky, minimapa a finance. Stejné tabulky `SOURCE`/`SINK` v `trucks.js`. Uložení VERSION 31. Sazby zatím jako kámen/cihly (nebyly zvlášť měřeny).
14e. ~~Voda: studny + vodojem~~ (hotovo): podniky `well` (2×2, samostatně po mapě, 3 na 64×64 polí, nevyčerpatelné, sklad 300) a `tower` (vodojem 1×1 stavěný hráčem ve městě, sklad 200, jeden na město; nástroj Vodojem v Cestách), zboží `water` (studna → vodojem), město odebírá denně `pop / 120` ks a odebrané se počítá do potřeby `water` (zapnutá, zrychlí růst); činžáky teď vyžadují cihly **i** vodu (`growth.js`). Plný vodojem další vodu nevezme (`sinkRoom` v `trucks.js`). Auta a cisternové vagóny, panely, minimapa, finance. Uložení VERSION 32. Sazba vody 18 Kč, zatím neměřeno. Nápad na později: **vodárna** u jezera/řeky jako podnik s vyšší výrobou.
14f. ~~Železná ruda → huť → ocel → továrna → výrobky~~ (hotovo, VERSION 33): podniky `iron` (3×3, nevyčerpatelný, sklad 300), `smelter` (4×4, ruda + uhlí → ocel 1 : 1 : 1, vstupy omezené na 300 ks) a `factory` (4×4, ocel → výrobky 1 : 1), zboží `ore`, `steel`, `goods`; uhlí má teď dva odběratele (elektrárnu a huť; v `CARGO.coal.to` je pole, v `SINK` seznam), `goods` je nová potřeba měst (zrychluje růst jako prkna a cihly). Měřeno 1 autem 360 dní (15 / 30 / 50 polí, hrubý zisk): ruda 3,6 / 3,1 / 3,0 tis. (= uhlí), ocel 4,5 / 3,8 / 3,7 tis., výrobky 4,9 / 4,2 / 4,1 tis. (= jídlo); původní sazby oceli 24 a výrobků 28 vycházely na 5,4 a 6,3 tis. (návratnost 0,74 roku), proto sníženy na 20 a 22. Řetězec ověřen autem (ruda + uhlí + ocel + výrobky do města, město zásobeno výrobky, ukládání). Zatím jen auta a vlaky přes obecné vagóny, bez zvláštního využití oceli jinde (další zboží přijde případně s dalším řetězcem).
14g+++++++. Oprava tunelů: `railArmsAt` a `roadLink` v `renderer.js` kreslí rameno k vnitřku tunelu (kolej/silnice sahá k otvoru); vjezdy se při stavbě srovnají (`portalLevel` v `buildings.js`: vjezdové pole + pole před ním na výšku nejnižšího rohu vjezdu, přes `planTerra`). Zadní vjezd se nekreslí vůbec, kolej mizí pod svahem (rám ani plná stěna nenavazovaly na svah). Chyba byla nalezena v Testovacím světě; hlášení hráče „tunel graficky nenavazuje“. Zbývá ověřit, jestli vlak v tunelu na telefonu nemizí/neblikne. **Nahrazeno ve verzi 0.130:** terén se nesrovnává a zadní vjezd se kreslí.
14g+++++++++++++. Výhybna (0.71; od 0.73 bez nástroje – stavba z kolejí, uhýbání vlaků zůstává; jednosměrné semafory 0.73): jednokolejka s výhybnou a semafory, uhýbání uvázlých vlaků. Od 0.72 uhýbá vlak hned (po ~1 s, jen couváním do výhybny za sebou) a couvá správně (vagóny před lokomotivou, pak se otočí). Zbývá: uhýbání vpřed (výhybna před vlakem), couvání přes zatáčky a diagonály (netestováno), výhybny podél svahu/diagonál, vlaky různé délky v malé smyčce. Bez semaforů se vlaky dál srazí.
14g++++++++++++. Široká nádraží (0.68): obdélník kolejí × délka, rozjezdy, výběr volné koleje, postupný výjezd z depa. Zbývá: automatické napojení přívodu na střed rozjezdu, vlaky různé délky na jednom nástupišti, výběr koleje podle směru dalšího jízdy, nástupiště pro pěší/cestující mezi kolejemi jen vizuálně. **Opraveno:** lokomotiva „skákala bokem“ na zlomu rovná/šikmá kolej – směr oblouku se bral vždy pro jízdu od rovné části, při jízdě opačně byla lokomotiva čelem vzad (`warpOnBend`).
14g+++++++++++. Překládky (0.67): příkazy „složit / naložit ze skladu“, sklad v zastávce, výdělek rozdělený podle úseků; oprava čekajících cestujících (jen do obsluhovaných měst). Zbývá: překládka cestujících a pošty, strop skladu podle velikosti nádraží, zobrazení skladu na mapě, rozdělení výdělku podle dalších kritérií.
14g++++++++++. Trasa s až 20 zastávkami (0.66): příkazy `k.orders`/`k.oi` místo Odkud/Kam, editor v panelu vozidla, převod uložení (VERSION 35). Zbývá: překládky (zásoba v zastávce, krok 2), široká nádraží 2–8 kolejí (krok 3), příkaz „projet bez zastavení“, platba za zboží přes víc úseků (dnes od zastávky nakládky k vykládce, bez dělení mezi vozidla), automatické „obrátit trasu“.
14g++++++++++++++. Typy semaforů (hotovo, VERSION 41): blokový, vjezdový, výjezdový, kombinovaný, cestový, cestový jednosměrný (`signals.js`, `traffic.js`), výběr s popisem, test `tools/smoke-signaltypes.js`. Opraveno: světlo bylo po vjezdu vlaku zelené, i když byl úsek uzamčený; vlak vyjel z depa do obsazeného úseku; po bourání, změně troleje, odvolání nebo načtení hry mohl projet na červenou. Známé: na dlouhé jednokolejce s málo výhybnami se víc vlaků pořád může zaseknout (v části náhodných tratí stojí déle než dřív, zato se nesrážejí); síť s jediným semaforem je jeden velký úsek, takže vlaky čekají v depu; popis typu se na telefonu posouvá prstem.
14g+++++++++. Semafory a srážky vlaků (0.65): `traffic.js` (bloky mezi semafory, `signalHolds`, `checkCrashes`, vraky), nástroj Semafor, kontrola `tools/smoke-signals.js`. Známé: protisměr na jedné koleji se zablokuje (viz Srážky, krok 3); regresní testy mix1/rb1/coal1/mail1 volají `stepTruck` přímo, srážky v nich neběží (jejich čísla se nezměnila). Hráč hlásí, že testerovi se po načtení hry nenahrály trasy (jízdní řády) vozidel: v kódu ukládání zachovává `from`/`to` (ověřeno testem uložit→načíst), čeká se na upřesnění od hráče (jaká verze hry, jaké uložení).
14g++++++. Větší testovací svět 96×96 (řeka s mosty, 3 města, 2 tratě, řetězec podniků, tunely, svahy) a `tools/smoke-testworld.js` (kontrolní běh po každé změně).
14g+++++. Pohled z kabiny i pro auta (`cabview.js`: kapota, volant, pravý pruh, ostatní vozidla); lokomotivy, které ještě nejsou v prodeji, se v nabídce skrývají; z okna depa zrušeno „Vyslat vše“ a „➖ Vagón“.
14g++++. Sestavovač vlaku (`depotui.js`, `renderBuilder`): sestava vlaku nahoře, záložky Lokomotivy/Vagóny, Hotový vlak, odebrání libovolného vagónu; čitelné články vlaku (`.wg`). Silniční depo zůstalo beze změny. Hotový vlak nehlídá délku nádraží.
14g+++. Testovací svět (Nová hra → 🧪): `testworld.js`, mapa 64×64 s městy, silnicí, zastávkami, depy, uhelným dolem, elektrárnou a kolejí; pro vývoj, ne pro hraní.
14g++. Kratší vagóny: `WAGON_M` 19 → 14 m (`config.js`); na nádraží se jich vejde víc. Regrese beze změny.
14g+. Pohled z kabiny – úprava: plynulá kamera (vyhlazení polohy a směru), LOD pražců/kolejnic/čáry (bez blikání), sloupy, keře, kameny, kytičky, 3 druhy stromů, kouř z komínů. Neověřeno na telefonu (blikání jen odhadem, měřeno nelze spolehlivě). Plynulé 45° oblouky v `renderer.js` (`bendOf`, `bendLayer`, `warpOnBend`) jsou hotové, v kabině se kreslí zlom.
14g. ~~Pohled z kabiny~~ (hotovo, první verze, nápad testera): tlačítko 👁 Z kabiny v panelu jedoucího vlaku, nový modul `cabview.js` (3 vrstvy: obloha, svět v nižším rozlišení, rám kabiny; terén voxel-space po hloubkových krocích s mlhou, ramena kolejí a silnic předpočítaná, předměty jako plochy seřazené od nejvzdálenějších a ořezané bližším terénem; kvalita grafiky mění rozlišení světa, 320 / 560 / 760 bodů na šířku). Změřeno: vykreslení 2–4 ms na snímek v prohlížeči bez GPU. **Zatím chybí:** mosty a tunely (vlak jede po terénu, na mostě přes údolí je kamera pod mostovkou), výška mostovky, ostatní vozidla, zvuk, ovládání (zatím jen pozorování), pohled z autobusu či auta. Kamera zatáčí podle cesty ke dvěma dalším bodům, v ostrých zatáčkách může mírně předbíhat.
14h. ~~Ozvučení~~ (hotovo, první verze, nápad testera): modul `sound.js`, vše syntetizované Web Audio (oscilátory a filtrovaný šum), bez zvukových souborů; události stavby jdou přes `state.sfxQ` (z `spend` v buildings.js), mince se berou z nových plovoucích „+N Kč“, píšťala se hlídá změnou `k.at` vlaku, šum podle nejbližšího jedoucího vlaku a auta; Nastavení Zvuk a Hlasitost. **Zatím chybí:** ruch krajiny a města, hudba, zvuk bourání zvlášť, zvuk na kolejových stycích, houkačka aut, ověření na Androidu (latence, hlasitost, zákaz zvuku bez klepnutí).
14b. ~~Pošta~~ (hotovo): pošta z domů u osobních zastávek (podle obyvatel a cílového města), poštovní auto a vagón, platba podle vzdálenosti a rychlosti, potřeba růstu měst „Pošta“, VERSION 24. Zatím bez poštovních budov.
14. (původní nápad, vyřešeno výše) **pošta** (měla by být po uhlí; dosud neimplementováno), původní nápad: **pošta** jako další náklad měst (nejdřív návrh po vlaku).
15. ~~Vylepšování továren do 3 úrovní~~ (hotovo): lesní těžba a pila mají 3 úrovně (výroba 2/3/5 ks za den, dosah lesa 5/8/11, dosah zastávky 3/4/5, cena 60 000 a 180 000 Kč), tlačítko Vysadit les, vizuální změny a popisek Ú2/Ú3, uložení VERSION 18. Obecná tabulka `INDUSTRY_LEVELS` se použije i u vrtů a dalších podniků. Zbývá: další těžební místa, provozní náklady (zatím žádné), vylepšení měst.

### Města a zboží – dlouhodobé nápady (neschváleno, rozepsat před začátkem)
- **Potřeby měst:** přidat do `NEEDS` jídlo (farmy), vodu (vodárna), elektřinu a zboží z prken; každá splněná potřeba zrychlí růst, případně podmíní větší domy. **Hotovo:** činžák jen s cihlami (`BRICK_HOUSE`); další podmínky (voda, elektřina) zatím ne.
- **Elektřina a elektrárny:** dráty a stožáry (síť, ne zboží ve vozidle) vedou z elektrárny do měst a podniků a zrychlí růst i výrobu. Elektrárny na uhlí, dřevo/prkna, plyn a později jaderné (uran). Bez paliva výpadek. Hodí se s historickými obdobími (elektřina až kolem 1900–1920).
- **Další podniky jako v OpenTTD:** farmy, ropná pole, železná ruda, uhlí (a uran), vše v jedné datové tabulce zboží a podniků.
- **Další nápady:** pošta jako zboží měst, kažení potravin při pomalé dopravě (jako jízdné podle rychlosti), spokojenost a pověst města (podmínka pro bourání domů), ekologická zátěž elektráren, dobře zásobované podniky produkují víc, vlaky a nádraží na dlouhé trasy.
- Bourání domů a silnic města (v OpenTTD za cenu horší pověsti u města).

### Nápady ke krajině (neschváleno)
- **Tunely** do kopcovitého terénu (silnice by šla skrz kopec místo kolem; později i pro koleje). Rozepsat s variantami před začátkem (délka, cena, kreslení vjezdu, pravidla pro svah a vodu).
- Zvednout nebo snížit celé pole najednou (všechny 4 rohy), náhled změny před klepnutím u Zvednout/Snížit.
- Mosty přes suchá údolí, tunely, úprava terénu i pod silnicí (silnice by se přizpůsobila).

### Výrobní řetězce (vstupy a výstupy budov)
- Využít `BUILDING_TYPES.inputs` / `outputs`: pila přijímá dřevo a vydává prkna.
- Nová budova, která prkna odebírá (např. truhlárna); město je už odebírá.
- Zastávka by měla vědět, jaké zboží nakládá a vykládá (dnes jen „dřevo“). Auto by mělo vědět, co veze.
- Výdělek podle druhu zboží a vzdálenosti.

### Multiplayer pro dva hráče (prověřeno, neschváleno, nic z toho zatím neděláme)
Měření a zjištění (skript v Playwrightu, dva prohlížeče na jednom stroji; kód hry se nezměnil):
- **Stav hry je malý:** uložená mapa 128×128 má 38 KB (balení polí už je v `saves.js`), den simulace trvá 0,04 ms, uložení 5 ms. Celý stav jde posílat po síti vcelku.
- **Simulace není deterministická:** `Math.random()` se používá v růstu měst (`growth.js`), cestujících (`passengers.js`) a poruchách (`trucks.js`), takže „oba počítají totéž ze stejných povelů“ (lockstep) by vyžadovalo přepsat náhodu na vlastní generátor se semínkem. Nedoporučeno.
- **Hra nezná vlastníka:** peníze jsou jedny, silnice, nádraží, depa, vozidla i podniky nemají majitele. Dvě soupeřící firmy by vyžadovaly přidat vlastníka všude (stavby, vozidla, peníze, finance, zákazy stavby na cizím); to je stejný předpoklad jako pro AI protihráče.
- **Povely mají jednotné vstupy:** asi 20 exportovaných funkcí (`commitLine`, `confirmGhost`, `buildBridge`, `buyTrain`, `addWagon`, `sellTruck`, `dispatchTruck`, `borrow`, `raiseCorner`…), takže povely hosta jdou poslat jako zprávy.
- **Přímé spojení bez serveru funguje:** WebRTC DataChannel mezi dvěma prohlížeči se spojil za ~2,5 s, kód pro druhého hráče má jen ~590 znaků (jde poslat zprávou), 38 KB stavu přešlo za 7 ms. Ověřeno jen lokálně bez STUN. **Neověřeno přes internet:** vyžaduje veřejný STUN server (např. od Googlu) a za některými mobilními sítěmi (CGNAT) přímé spojení nevznikne, bez předávacího serveru (TURN) to nejde; odhad několik až desítky procent párů.
Varianty:
1. **Spolupráce na jedné firmě (doporučeno jako první krok):** jeden hráč (hostitel) má simulaci, druhý posílá povely a dostává snímky stavu (celý stav zhruba 1× za 1–2 s, polohy vozidel častěji). Žádný vlastník ve hře, jen modul sítě, vrstva povelů a obrazovka „Hrát ve dvou“.
2. **Dvě soupeřící firmy:** vlastní peníze, stavby a vozidla každého hráče; vyžaduje vlastníky všude (viz výše). Dělat spolu s AI protihráčem.
3. **Lockstep (stejná simulace u obou):** nedoporučeno, vyžaduje deterministickou náhodu.
Navržený postup: (a) malý „Test spojení“ v menu (předání kódů, ping), aby se dalo ověřit přes skutečný internet a mobilní sítě bez zásahu do hry; (b) spolupráce na jedné firmě; (c) soupeřící firmy společně s AI protihráčem.

### Záchrana firmy (nápad od hráče, splněno)
- Hotovo (0.77): při bankrotu půjčka v bance, potom nouzový výprodej vozidel.
- Hotovo (0.135): v nouzi jde konkurenci prodat po 10 % nejvýš 40 % firmy a podíl zase odkoupit (viz Konkurence).

### Návrhy na příště (připraveno k rozhodnutí, nic z toho zatím neimplementujeme)
Pořadí zvolené autorem: **1) srážky, 2) elektřina, 3) lodě, 4) letadla, 5) AI protivník.** Každý bod bude samostatný pull request po malých krocích; nejdřív se schválí varianta. Z kódu je ověřeno jen to, co je uvedeno jako „dnes“; zbytek jsou odhady.

**1. Srážky a provoz vozidel**
- *Dnes:* vlaky se nesrážejí (projedou sebou, viz poznámka u vlaků výše); auta jezdí v pravém pruhu a nemají nic, co by je zdržovalo za sebou.
- *Návrh (varianta A, doporučeno):* **blokové zabezpečení bez nehod.** Trať se dělí na úseky (mezi odbočkami/nádražími); vlak smí do úseku jen když je volný, jinak čeká (semafor). Auta zpomalí a čekají za vozidlem před sebou. Žádné havárie, ale vzniká zácpa a hráč musí stavět dvoukolejky a předjížděcí koleje. *Varianta B:* skutečné srážky (nehoda, vrak, pokuta, zbourá se vozidlo): zábavnější, ale pro začátečníka frustrující; šla by zapnout volbou „nehody“. *Varianta C:* zatím nic.
- *Kde to zasáhne:* `trucks.js` (`stepTruck`, hledání cesty), nový modul `traffic.js` (obsazení úseků), kreslení semaforů v `renderer.js`, panel vozidla („čeká na volnou trať“), `saves.js` (VERSION).
- *Kroky:* (1) obsazení polí a čekání aut za sebou **(hotovo, 0.62: `blockedAhead` v `trucks.js`, auto čeká za vozidlem před sebou ve stejném pruhu; po 400 krocích projede, aby nikdy neuvázlo; vlaky zatím ne)**; (2) bloky a semafory pro vlaky **(hotovo, 0.65: `traffic.js`, nástroj Semafor, srážky vlaků s pokutou a vrakem na přání autora místo „bez nehod“)**; (3) **jednokolejná trať:** protijedoucí vlaky se u semaforů zablokují (jeden couvne do depa) a hledání cesty nezná směr, **(vyřešeno typy semaforů: jednosměrné semafory hledání cesty respektuje, dvě koleje vedle sebe jdou použít jako „pravý a levý pruh“ a u vjezdového si vlak vybere volnou kolej)**; (4) srážky aut a přejezdy vlak × auto.
- *Rizika:* uváznutí (dva vlaky čekají na sebe), výkon při mnoha vozidlech, přepočet vyvážení zisků (čekání sníží výdělky: změřit znovu). Regresní testy (mix1, rb1, coal1, mail1) se změní, je třeba je přepočítat a vysvětlit.
- *K rozhodnutí:* varianta A/B/C; mají se auta zdržovat i ve městech?

**2. Rozvod elektřiny**
- *Hotovo (0.89, varianta A z `NAVRH-elektrifikace.md`):* trolej na kolejích, elektrické lokomotivy jezdí jen pod ní, nástroj od roku 1950. Zatím bez napájení: drát buď je, nebo není.
- *Hotovo (0.95, varianta B, napájení):* měnírna u trati (1×1) a vedení na stožárech k elektrárně. Při nedostatku proudu vlaky zpomalí na polovinu a nezastaví; čekají jen vlaky pod trolejí, která k elektrárně připojená není. Změřeno (1990, trať 40 polí, 6 vagónů, 360 dní): zisk motorová 751 = 74 500 Kč, elektrická 363 = 92 700 Kč, elektrická bez uhlí v elektrárně = 48 300 Kč.
- *Známé:* stožáry, měnírna, trolej ani semafory nejsou vidět z kabiny; vlak čekající bez proudu zabírá kolej ostatním. *Nápady:* prodej přebytečného proudu, proud pro města.
- *Známé mezery:* první elektrická lokomotiva ve hře je až ČSD 150 (1978), mezi roky 1950 a 1978 trolej nemá co využít; chybí ověřit a přidat starší řadu 140 (E 499.0). Trolej není vidět v pohledu z kabiny.

- *Hotovo (0.113):* Dukovany a Temelín podle skutečných let a dovoz paliva vlakem (`nuclear.js`); prodej přebytku sousedům je z 0.105. *K doladění:* porovnat kresbu s fotkami, výkon a spotřebu podle hraní, datum připojení 2. bloku Temelína (zatím komerční provoz). Viz `NAVRH-jadro-dovoz-vyvoz.md`.

**3. Lodě** – *první verze hotova (0.138):* přístav 2×2, sedm modelů nákladních a osobních lodí, příkazy a nákup jako u aut, sdílený sklad se zastávkami a nádražími do 3 polí, řeky na nových mapách, kotvení bez trasy, malá údržba přístavu, tvary ve 3D krajině i z kabiny. Podrobnosti v `NAVRH-lode.md` a README.
- *Známé:* údaje modelů lodí jsou odhad (neověřené); na telefonu nezměřeno; staré mapy řeku nedostanou.
- *Plány:* ověřené historické modely, řízení z kabiny, kanály a zdymadla (varianta B návrhu), nízké mosty.

**4. Letadla** – *první verze hotova (0.84):* letiště 4×4 (osobní zastávka + hangár), letadlo létá po přímce, 12 ověřených modelů (0.86, data v `NAVRH-letadla-historie.md`; vyvážení jen hrubé). Zbývá: výběr z více modelů v depu (chybí např. Tu-104, L-410, ATR 72), více velikostí letišť, zboží, řízení provozu na dráze (fronta), vzhled letadel podle typu.
- *Hotovo (0.97):* velké letiště 8×5 od roku 1937, malé 4×4 s travnatou dráhou, řízení provozu (jedno letadlo na dráze, stání, kroužení), vlastní vzhled všech 12 typů. *Hotovo (0.132):* údržba všech letišť, malá letadla až do dneška, výsledek letiště v panelu (`airecon.js`). *Zbývá:* otočení letiště (dráha vede vždy po ose x), ověřit údaje Ae-45, L-200, An-2 a Cessny 208 (Wikipedie odmítala dotazy, jsou to odhady).
- *Návrh:* **letiště** (velká budova, např. 6×4 polí s dráhou) a letadlo, které létá přímo mezi dvěma letišti (nepotřebuje cestu po mapě: let po přímce, stejná pravidla zastávek). Vysoká cena i provoz, velká rychlost; osobní a pošta (zboží později). Od roku ~1945 (po lokomotivách).
- *Kde to zasáhne:* `config.js`, nový `planes.js` (let po přímce s výškou), `buildings.js` (stavba letiště, kontrola plochy), `renderer.js` (letadlo nad terénem, stín), `depotui.js`.
- *Rizika:* velká plocha letiště vs. kopce (nutné vyrovnání terénu, `foundLevel`); kreslení vysoko letícího vozidla nad všemi budovami (pořadí kreslení).
- *K rozhodnutí:* jedna třída letadel, nebo od začátku vrtulové/proudové?

**5. AI protivník** – *varianta A bez vozidel je hotová (0.135, viz Konkurence); dál platí text pro skutečná vozidla:*
- *Dnes:* hra nezná vlastníka budov a vozidel (všechno patří hráči); simulace je oddělená od kreslení, takže AI může volat stejné příkazy jako hráč (~20 funkcí v `buildings.js`/`trucks.js`).
- *Návrh (varianta A, doporučeno):* **jednoduchý AI hráč bez hádání.** Kroky: (1) *vlastnictví* (`state.owner[y][x]`, `k.owner`, vlastní peníze a účty firem; barva firmy na vozidlech a budovách; `chunkSig()`, `saves.js`); (2) *AI staví*: najde dvojici podnik–cíl z `CARGO`, postaví silnici nebo kolej (stejné `commitLine`), zastávky, depo, koupí vozidla a pošle je na trasu; po nějakém čase hledá další trasu; (3) *pravidla fair play*: AI nesmí bourat hráčovy stavby, platí stejné ceny, dělá chyby (zdržení mezi akcemi). *Varianta B:* AI s vlastní „osobností“ (agresivní/opatrná) a konkurencí o stejné podniky (nutné sdílení nakládky). *Varianta C:* jen „přeprava na pozadí“ bez viditelné stavby (levné, ale nezábavné).
- *Rizika:* největší zásah z celého seznamu (vlastnictví se dotkne skoro všeho); výkon (AI plánuje cesty); nutná dobrá hlášení „firma X postavila …“. Základ vlastnictví je společný s multiplayerem (viz výše), dělá se jednou.
- *Kroky navíc:* AI by měla jít až po srážkách (kvůli čekání na cestách) a po elektřině/lodích (ať umí všechny dopravy, nebo jen to, co hráč zná).
- *K rozhodnutí:* varianta A/B/C; hrát jen proti AI, nebo i s „tichým“ obchodem mezi firmami?

**6. Nápady autora (neschváleno, jen poznamenáno)**
- **Ruční řízení:** *hotovo (0.129):* auta, autobusy i vlaky z kabiny (plyn a brzda), úplná kontrola se zatáčením, nehody, volná jízda bez příkazů (`drive.js`, `roamStep`). *Zbývá:* pilotování letadla s havárií (viz `NAVRH-rizeni.md`).
- **Režim Řidič (`NAVRH-ridic.md`, schválené kroky 1 až 3):** *krok 1 hotov (0.185):* náklon a houpání karoserie, ruční brzda, smyk na mokru a sněhu, váha nákladu, otáčky motoru. *Krok 2 hotov (0.186):* vystoupit, chodit a přesednout (`walk.js`). *Krok 3 hotov (0.187):* zakázky (`jobs.js`). *K doladění podle hraní:* `HAND`, `SLIDE` a `HEAVY` v `drive.js`, rychlost chůze `WALK`, odměna zakázek `BONUS` a termín `SLOW`. *Známé:* pěšky se nedá do vlaku, lodi ani letadla a tunelem se neprojde; zakázka jede vždy jen po silnici mezi podniky, které už hráč obsluhuje. *Nápady:* víc zastávek v jedné zakázce, zakázky pro autobus.
- **Maglev:** zvláštní druh trati pro období „Současnost a budoucnost“ (2020 a dál). V Česku nikdy nebyl, takže by šlo o smyšlenou budoucnost; doporučený začátek kolem roku 2035. Vlastní koleje, vlastní vlaky, velmi drahá stavba. Nejdřív elektrické napájení (bod 2B).

### Další dopravní prostředky
- **Vlak je další na řadě** (po dokončení rozdělaných úprav). Před začátkem napsat návrh s variantami (koleje, nádraží, lokomotiva a vagony, signály, náklad a cestující) a nechat schválit.
- Další druhy aut (větší, rychlejší; auto na prkna už je), pak železnice (koleje, nádraží, vlak).
- Panel depa už má „nabídku vozidel“. Bude potřeba seznam vozidel v `config.js` (cena, rychlost, kapacita, náklad).

### Test 3D (0.91)
- *Hotovo:* vlak ČSD 310.0, všechny vagóny, pět druhů domů a les jako 3D modely přímo na mapě, samostatně od hry.
- *Další kroky:* další lokomotivy, auta a autobusy podle fotek (databáze předloh se připravuje), podniky, nádraží, depo, koleje a tráva; vagóny a domy podle konkrétních předloh.
- *Omezení:* rychlost na telefonu není změřená; krátká stopa hned po výjezdu z depa používá jednodušší natočení vozů.

### Rozpracováno na pozadí
- *Hotovo (0.109):* hraniční nádraží, jaderné palivo a vagón, od 0.113 pro Dukovany a Temelín. Vlak s palivem u plného skladu počká.
- Rozpracováno: další 3D lokomotivy (475.1 hotová, dál 556.0 a 751), 3D nádraží, depa a zastávky, historie lodí.
- *Hotovo (0.106):* podniky ve 2D podle fotek, pole a ohrady kolem farem. *Hotovo (0.109):* 3D modely podniků v Testu 3D. *Hotovo (0.114):* 3D depa, nádraží, zastávky, letiště, měnírna a rozvodna v Testu 3D (`view3d.building`). *Zbývá:* 3D hraniční nádraží, otáčení mapy. *Zbývá:* kola, křídla a kouř jako 3D, zkouška výkonu na telefonu; u pily, hájovny, statku a šedové haly chybí česká předloha. *Známé:* pohled z velké dálky na hodně podniků se kreslí asi o 5 ms déle než dřív; dobytek se nehýbe; zbouráním stavby se pole na jejím místě zase objeví.
- *Změřeno (22. 12. 2026, počítač bez grafické karty):* se 40 vlaky trvá kreslení snímku ve 3D asi 20–30 ms, kreslené vlaky 27–90 ms. Víc vlaků tedy 3D nezpomalí, protože hotové obrázky se používají znovu. Přechod na jiný herní engine (Phaser) kvůli tomu není potřeba.
- *Hotovo (0.104):* nápověda k celé hře (❓) s hlídacím testem; stavby na lese si les vykácejí samy.
- *Hotovo (0.103):* 3D vlaky i v běžné hře, s vypínačem v Nastavení. *Známé:* každý nový úhel nebo poloha kol se poprvé kreslí pomaleji, potom je rychlost stejná jako u kreslených; na telefonu nezměřeno.
- *Hotovo (0.100):* domy podle doby ve 2D. *Známé:* první vykreslení po změně přiblížení je pomalejší; fotek předloh bylo prohlédnuto jen 6, u řady podob chybí zdroj (viz `NAVRH-fotky-domu.md`). *Plán:* domy podle doby i v kabině a ve 3D.
- *Hotovo (0.101):* 3D modely ČSD 423.0, 534.0 a 720 v Testu 3D, předlohy všech vozidel v `NAVRH-fotky-modelu.md`. *Známé:* model 534.0 je poválečné provedení (1945), hra ji prodává od roku 1923. *Hotovo (0.119):* 475.1, 556.0, 751, 150, 363 a 380, takže 3D model mají všechny lokomotivy. *Známé:* 556.0 a 150 jsou odhad bez porovnání s fotkou. *Zbývá:* auta a autobusy, sklon trati s novými stroji a víc 3D vlaků najednou na telefonu.
- *Hotovo (0.98):* realističtější tráva, voda a koleje. *Známé:* překreslení podkladu je asi 1,2–1,7× pomalejší než dřív (běžný snímek podobný), ověřit na telefonu. *Plán:* vlak ve výhybce po oblouku, teď jede přes střed pole.
- *Známé po 0.93–0.94:* koleje v šikmých zatáčkách mají v kabině zlom; při velkém přiblížení (nad 3,5×) a vysoké kvalitě trvá snímek s lesem 35–65 ms, na telefonu nezměřeno.

### Noviny (0.92, hotovo)
- Události let 1918–2025 s obrázkem, nové stroje, archiv. Zbývá: některé roky mají jen jednu událost; po roce 2025 jsou jen nové stroje.

### Kolo 3 ověřených modelů (0.85)
Ve hře jen lokomotivy ČSD 363 a řada 380. Zbytek (Avia A20–A31, Škoda 1203, Praga AN/RN/RND/V3S, Škoda 706 RT/MT, LIAZ 100/200/300, Tatra 815-2, Phoenix, 742, 753, 810, 242, 111, Vectron, TRAXX) je v `NAVRH-modely-kolo3.md` a čeká na schválení **výběru z více modelů v depu**. Neověřeno: LIAZ 110, řada 714, ČD 640.

### Skutečné modely vozidel (0.79, hotovo)
- V `eras.js` jsou ověřené modely (Tatra 43/111/138/148/815, Škoda 706 RO/RTO, Karosa ŠM 11/B 731/B 931, Citaro, 6 lokomotiv ČSD) s kartou `info` (výrobce, roky, kusy, popis, zdroj z cs.wikipedia.org). Karta ⓘ je v depu u silničních vozidel a lokomotiv.
- Neověřené (Praga RN, Avia A21/A30/A31, 310, 534.03, M 131.1, E 499.0, Ikarus 280, LIAZ 100, 706 RT, Phoenix, 815-2) zatím nejsou ve hře – viz NAVRH-modely.md. Zástupný „Autobus K1“ do 1946. Před rokem 1930 modely nejsou (start hry je 1930).
- 0.80: přibyly Tatra 27, Tatra 24 (autobus), ČSD 534.0 a 475.1 (předválečné); zástupný autobus K1 jen 1940–1946. Kandidáti na další kolo: Praga L / T / AN, ČSD 310.0, Walter PN.
- 0.81: start hry 1918 (`state.startYear`, VERSION 38). Před 1930: Praga L (1918–1929), zástupný autobus K1, lokomotiva ČSD 310.0 (1918–1925), 423.0 od 1921, 534.0 od 1923. Okna nabídky mohou mít `also`.
- 0.82: devět období (`ERAS` s `tone`); zatím jen hláška 1. ledna a záhlaví Přehledu. Vzhled budov, noviny a obrázky později. Návrh: NAVRH-obdobi.md.
- 0.83: autobus 1940–1946 = Praga NDO (ověřeno); zástupný K1 jen 1918–1929. Další kolo ověřování (dodávky, těžká nákladní, lokomotivy 1990–2025) běží – viz NAVRH-modely-kolo3.md.
- TODO: modely po 2025 (fiktivní), dodávky, těžká nákladní, více modelů najednou v depu, karta ⓘ i v panelu vozidla, vyvážení autobusů, doplnit kusy a popisy.

### Historická období
- **Rozpracováno (0.75, schváleno varianta A):** `src/eras.js` (období, vozidla, budovy jako data), depo nabízí nejnovější model podle roku, `k.model` v uložení (VERSION 36), zprávy 1. ledna. **Na zítřek:** (1) nabídka víc modelů najednou (dnes jen nejnovější, starý N1 se v roce 1950 koupit nedá, i když se prodává do 1955); (2) provozní náklady nezávisí na modelu (všechny 30 Kč/měs.); (3) poštovní auto má pevných 20 ks bez ohledu na model; (4) panel vozidla zatím model neukazuje; (5) obrázky (`art`) a budovy v růstu měst (`growth.js`) se zatím nenapojují; (6) vyvážení cen modelů: změřeno na trase uhlí, N1 0,71 / N2 0,81 / N3 0,71 zisku z ceny za rok (N3 cena snížena na 8000, B3 na 8800), autobusy neměřeny.
- Rok už se počítá (start 1918, `state.startYear`). Podle roku zpřístupňovat vozidla a budovy, měnit ceny a vzhled.
- Případně volba startovního roku v menu.

### Schváleno: další kroky v elektřině (až po Dukovanech a Temelínu, každý samostatně)
1. ~~**Spotřeba:** proud berou i podniky a města. Bez proudu nebo při jeho nedostatku podniky **jen zpomalí, nikdy se nezastaví**.~~ *Hotovo (0.116)*, VERSION 47 (`state.powerFrom` = začátek elektrizace). *K doladění podle hraní:* zpomalení na 70 %, odběry v `POWER_USE`, 1 MW na 100 obyvatel. Měřeno (3 mapy, 3 roky, součet obyvatel): bez obsluhy 9 591, jen proud 13 205, jen málo cestujících 18 549, cestující i proud 20 679. Proud tedy růst podpoří, ale dopravu nenahradí.
2. ~~**Zdroje:** drahé větrné a solární elektrárny s kolísavým výkonem a úložiště, které překlene výpadek.~~ *Hotovo (0.117)*, VERSION 48 (`state.renew`). Ceny zvýšené v 0.118. *K doladění podle hraní:* výkony a kapacita v `RENEW`. *Ověřit:* roky 1993, 1998 a 2017 (Wikipedie odmítala dotazy). *Známé:* Test 3D je kreslí jako obyčejná hra, 3D model zatím nemají.
3. ~~**Vozidla:** elektrobusy a elektrické náklaďáky s nabíjením v depu.~~ *Hotovo (0.123)*, `ebus.js`, čísla `EV`, bez změny VERSION. *K doladění podle hraní:* dojezdy, ceny a příkon (`electric` v `eras.js`), 30 % rychlosti s prázdnou baterií. *Známé:* vlastní elektrické poštovní auto a 3D modely chybí; z vlastní kabiny je pořád vidět kapota; panel vozidla a okno nákupu ukazují sazbu provozu bez inflace (platilo i dřív).

### Nápady hráče (myšlenky do budoucna, neschváleno, před začátkem rozepsat varianty)
- **Růst měst:** tempo podle OpenTTD „Normal“ *hotovo (0.128)*. *Známé:* dorostlá města narazí na strop místa (vesnice asi 30–40 domů, město asi 65); zvážit růst za `TOWN_R_MAX` nebo hustší ulice.
- **Hra na telefonu i na PC:** ~~A) uložení do souboru a nahrání ze souboru~~ (hotovo 0.127, `savefile.js`). B) cloud s přihlášením přes Google (např. Firebase): později, je potřeba cizí služba a účet autora.
- **Další suroviny podle skutečnosti (nápad hráče, před začátkem ověřit roky a místa):** sklářský písek → sklárna → sklo do měst; kaolin → porcelánka; stříbro (Kutná Hora, Příbram, Jáchymov) a zlato (Jílové u Prahy, Kašperské Hory, Zlaté Hory) jako málo kusů s vysokou cenou do mincovny; uran (Jáchymov, Příbram) jako domácí zdroj k jaderným elektrárnám; ropa jen v malém množství na jižní Moravě (Hodonín), jinak dovoz přes hranici a rafinerie. Přidávat po jednom, aby mapa nebyla přeplněná; doporučený začátek: písek a sklo.
- **Roční období a počasí:** modely se kvůli tomu nemusí dělat znovu.
  - *Sníh jako vrstva:* terén zbělá barvou, na hotové obrázky domů, podniků, stromů a vozidel se přes jejich vlastní tvar přidá bílá na střechy a vodorovné plochy; u 3D modelů se zbarví plochy otočené nahoru. Podzim = jiné barvy stromů a trávy. *Rizika:* druhá sada obrázků v mezipaměti (paměť telefonu), postupné překreslení mapy při změně období, `chunkSig()`.
  - *Sníh na cestě* zpomalí auta (vlaky ne nebo méně); možná pluhy nebo údržba silnic. Změní výdělky, proto měřit.
  - *Déšť:* kreslený přes obraz, navázat na počasí v `renew.js` (když prší, svítí méně slunce).
  - *Dlouhý déšť zvedne vodu o stupeň:* nejtěžší část. Rozhodnout, co se stane se zatopenou silnicí, kolejí a domem (jen dočasně neprůjezdné, nic se nezničí?), a jak hráče předem varovat. Doporučeno až po sněhu a dešti.
  - *Hotovo (0.126):* vzhled období, déšť a sněžení, zpomalení aut na sněhu (`weather.js`, `seasons.js`, `weatherart.js`, `SNOW`). *K rozhodnutí:* stoupání vody, varianty v `NAVRH-pocasi.md`, doporučena B (dočasně zaplavená pole u vody, nic se nezničí). *Možné dál:* pluhy a údržba silnic v zimě. *Známé:* při pauze déšť stojí; zpevněné plochy širokých nádraží a letišť jsou bez sněhu; voda nezamrzá.
- **Přání k mapě příběhové verze a skutečné mapě:** přehrady Lipno a Orlík (vznikly až v 50. a 60. letech, před stavbou zjistit přesné roky).
  - **Přehrady, které vzniknou za hry (nápad autora, schválený krok 1 hotový, 0.196, `dams.js`, `zones.js`, `floodzone.js`):** dva roky předem zpráva, hranice v krajině i na mapě, zákaz stavby, pak se údolí během 30 dní napustí. Města a podniky se údolí vyhnou už při založení mapy. Co v údolí hráč nechá, zůstane zatím jako suchý ostrůvek a zaplaví se po zbourání. *Známé:* roky přehrad jsou z obecné znalosti (Wikipedie při ověřování vracela 429), nutno doověřit; hra vždy začíná rokem 1918, takže k Lipnu je to 42 let hry.
  - *Další kroky (neschváleno):* 2. náhrada za včas zbourané stavby, po termínu bez náhrady, vozidla se vrátí do depa a trať se přeruší; 3. vystěhování obcí, článek v novinách, vodní elektrárna u hráze.
- **Tramvaje a trolejbusy:** odloženo hráčem 25. 12. 2026.
- **Příběhová verze:** další volba u Nové hry (od 0.122 už tam je, zatím šedá). Věrná mapa ČSR od roku 1918, města rozmístěná podle skutečnosti a s poměrně zmenšeným počtem obyvatel, historie zapojená do detailu (události, továrny, elektrárny a tratě v pravých letech). Naváže na reálné mapy níže, noviny a období.
- **Vrtulník:** *hotovo (0.132):* heliport 2×2, pět typů, cestující nebo pošta (`heli.js`).
- **Podněty od testera (0.110):** *hotovo* zasypání vody (`COST.fill`, `commitFill`), most není vidět skrz kopec, závory a panely přejezdu v kabině, stejné mosty shora i z kabiny (`bridgeart.js`). *Hotovo (0.115):* úzký sloupec ikon vpravo a název nástroje nad ikonami. Samostatné tlačítko Nákup autor nechce, vozidla se kupují klepnutím na depo. *Další na řadě:* doladit podle ohlasu z telefonu.
- **Opravy ovládání (0.111):** *hotovo* zbouraná zastávka v trase, výkup kolejí v mínusu, zpráva přes panel, trasa a délka nového vlaku, nechtěný oblouk, důvod při málo penězích. *Hotovo (0.112):* výmoly vznikají (22 za 3 roky na 35 polích; s opravami stojí asi 3 % výdělku, bez oprav ho sníží asi o 40 %), hra stojí pod výzvou k otočení, stará uložení jsou poznat. *Známé:* hry verzí 3–26 (20.–21. 12.) nejdou převést.
- **Větší kolejové oblouky:** *hotovo (0.108)* tah za roh a kreslení přes víc polí (varianta A). *Známé:* v pohledu z kabiny má šikmá kolej dál zlomy místo oblouku. *Možný další krok (nerozhodnuto):* v ostré zatáčce vlak zpomalí, ve velkém oblouku jede naplno; změní výdělky, proto zvlášť a s měřením.
- **Celá mapa ve 3D (0.133, `lab/svet.html`, návrh a měření v `NAVRH-3d-krajina.md`):**
  - *Hotovo, 1. etapa:* prohlížení, provoz včetně letadel a vrtulníků, volná kamera, roční období, vlastní uložené hry a kopie běžné hry.
  - *Plány:* změřit na telefonu; stavění ve 3D; tlačítka řízení auta a letadla ve 3D; oddělit rozhraní hry od 2D mapy.
  - *Známé:* na telefonu nezměřeno; na mapě 256 a ve vysoké kvalitě víc než 300 tis. trojúhelníků; chybí déšť, noc, lidé na nástupištích, minimapa a zvuky; vlaky mají jednodušší tvary z pohledu z kabiny; nová stavba ve 2D potřebuje ve 3D vlastní tvar.
  - *Původní úvaha:* možné, až budou mít 3D model domy, podniky, stanice a terén. Mezikrok bez přepisu hry: otáčení po čtvrtinách (4 pohledy). Stejný 3D svět by pak sloužil i pro **ruční řízení vozidel** (dnešní kabina kreslí okolí zvlášť a zjednodušeně).

### Reálné mapy
- Načíst mapu skutečného území (např. kraj v Čechách) místo náhodné: terén, řeky, lesy, města.
- Bude to chtít formát mapy (např. JSON) a úpravu `generation.js`, `saves.js` (pozor na `N` a `VERSION`).

### Grafika z obrázků
- Dnes je vše kreslené kódem v `renderer.js`. Plán: volitelně kreslit dlaždice a budovy z obrázků (sprity).
- Mezipaměť už pracuje s hotovými obrázky (obdélníky mapy, obrázky stromů), takže obrázky ze souborů do ní půjdou zapojit.
- Až to bude potřeba (velké mapy, hodně vozidel), zvážit kreslení přes grafickou kartu (PixiJS nebo Phaser). Rozhodnout podle měření ukazatelem FPS na telefonu.
- Hodí se ponechat kreslení kódem jako zálohu, když se obrázky nenačtou.

### Období (rozhodnuto)
- Hra začíná **rokem 1930** (pokročilá pára jako v TTD), ne dřív: od 1300 do 1900 se doprava skoro neměnila a hra by byla nudná. Lokomotivy: tři parní hned od 1930, motorové 1950 a 1962, elektrická 1975 (tabulka s oznámením nového modelu 1. ledna; elektrifikace tratí zatím chybí, elektrická jezdí po obyčejných kolejích). Koně, koněspřežka a hlubší historie (volba začátku) jsou plán na později; letadla přibudou jako další řádky tabulek vozidel.

### Grafika (rozhodnuto: detailní z kvádrů, bez obrázků; po krocích)
- **Krok 1 – lokomotivy a vagóny (hotovo):** parní s tendrem a uhlím, kabinou se střechou, kotlem s mosaznými pásy, dómem, komínem, ojnicemi a kouřem; tři barvy kabin podle velikosti. Motorová s vysokou kabinou, kapotou, mřížkou a větrákem (dvě barevná provedení), elektrická s kabinami na obou koncích, střechou a pantografem. Vagóny s dvojkolími, spřáhly, okny, dveřmi, bočnicemi s kůly; prázdný nákladní vagón má tmavé dno. Kreslení je přes pomocník `pp` (díl podle osy vozidla), takže je stejné pro všechny směry.
- **Krok 1b – skutečné proporce vlaků (hotovo):** zvolen styl A (kvádry a válce, reálné míry; 1 pole = 12 m). Nový `trainart.js`; vozidla jsou delší (lokomotiva 1,4–1,8 pole, vagón 1,6), mezery a délka nástupiště se počítají z reálných délek (`wagonsFit`). Zbývá vyzkoušet výkon na telefonu.
- **Krok 2 – auta a autobusy (hotovo):** nákladní auto (7,2 m: rám, kapota, kabina s okny, korba s nízkými bočnicemi, kulatiny nebo náklad podle zatížení; poštovní je žluté) a autobus (10 m, světlá karoserie, zelený pruh, řada oken) se kreslí stejnou funkcí `drawCar` v `trainart.js` (nové druhy `truck`, `bus`, šířka `widthM`). Stín, jízda po mostě, porucha a kroužek výběru zůstaly v `renderer.js`.
- **Krok 3 – podniky (hotovo):** lesní těžba (srub se sedlovou střechou, kulatiny s letokruhy), pila (hala z prken, vrata, okna, světlík, komín), uhelný důl (příhradová těžní věž, pás, kuželová hromada uhlí) a elektrárna (hyperboloidní chladicí věže, pruhovaný komín, pás) mají prostorovější tvary (`roof`, `logWall`, `silo`, `heap`, `logEnds` v `renderer.js`). Vlaková kola jsou ocelová s věncem, paprsky a protizávažím.
- **Další kroky (stejným stylem, každý zvlášť):** domy, pila, lesní těžba, důl a elektrárna. Dále: z nabídky staveb odstranit ceny v závorkách (výraznější ikona a malý popisek).
- **Plánováno (schváleno, po autech):** u stavby zastávky/nádraží zobrazit barevný dosah, malou tabulku (co přijímá, cena) a umožnit postavit nádraží i na prázdné trávě bez kolejí.
- **Depa mají vrata a dají se otáčet (hotovo):** silniční i železniční depo má směr vrat (`face`, ukládá se, `VERSION` 28). Do depa a z něj se jezdí jen vraty (`pathfinding.js`, `depotDoor` ve `world.js`); cesta/kolej k vratům se kreslí a navazuje na silnici/kolej. V náhledu stavby je tlačítko ↻ Otočit (vrata samy míří k sousední silnici/koleji), u postaveného depa ↻ Otočit vrata. Vrata na zadních stěnách (−x, −y) nejsou vidět, naznačuje je jen cesta.
- **Buldozer ve všech nabídkách (hotovo):** 🚜 je i v nabídce Silnice a Železnice (vedle Krajiny), aby se chyba dala hned zbourat.
- **Kola s tloušťkou a táhla (hotovo):** kola mají tmavé plátky pneumatiky (hloubka), zapuštěný ráfek a paprsky, které se při jízdě točí; parní lokomotiva má spojovací tyč, ojnici a kliky na kolech (`wheel`, `rod` v `trainart.js`).
- **Plánováno (k odsouhlasení, nic z toho zatím neděláme):** (1) kompaktní stavební lišta jako v TTD – řada ikon bez popisků, vyskakuje z boku, aktivní nástroj zvýrazněný;  
- **Zastávky: dosah, tabulka a nádraží na trávě (hotovo):** při stavbě každé zastávky (i tažení nádraží) se vybarví dosah (modrý u osobních, oranžový u nákladních) a žlutě se orámují podniky, které zastávka obslouží; v hlášce je malá tabulka, co zastávka přijímá (dřevo, prkna, uhlí, cestující, pošta) a kolik stojí (`stationInfo` v `buildings.js`). Nádraží se dá táhnout i po volné trávě bez kolejí – kolej se položí spolu s nádražím (příplatek za kolej). Nově má ghost vrata jen u depa.
- **Ikonová stavební lišta (hotovo):** pravý sloupec má vždy hlavní nabídku; vlevo od něj vyjede lišta samých ikon (`#tb`, `buildBar` v `interface.js`). Zpět je klepnutí na stejné tlačítko. Neověřeno na výšku (portrait) a na skutečném telefonu.
- **Výběr zastávky s obrázky (hotovo):** v liště Silnice jsou jen dvě zastávky (nákladní, osobní). Klepnutí otevře panel (`#stp`) s obrázky variant (průjezdná / u cesty, kreslí `icons.js`), přepínačem Zvýraznění dosahu (`state.reachOn`) a řádky Přijímá / Poskytuje; po výběru varianty se klepne na mapu a v náhledu je tabulka s cenou. Nejsou ověřené na výšku a na telefonu.
- **Ikony nástrojů ve stylu A1 (hotovo):** lišta má nakreslené ikony (`toolIcon` v `icons.js`): most je kamenný obloukový, tunel plná hora s portálem, depo hala s vozidlem, silniční/železniční varianty se liší (koleje, lokomotiva). Hlavní lišta si ponechala drobné popisky.
- **Oblouky kolejí v zatáčkách (hotovo, vzhled):** zatáčka (pole s dvěma kolmými rameny, bez přejezdu, budovy, mostu a svahu) se kreslí jako čtvrtkruh uvnitř pole (`railCurve` v `renderer.js`) a vlaky po něm jedou (`warpOnCurve`: poloha se převede z lomené dráhy na oblouk). Simulace a ukládání se nezměnily. Vozy zůstávají rovné (kvádry po ose), na oblouku se tedy mírně odchylují od kolejí. Zatáčky na svahu, u přejezdu a u mostu zůstávají pravoúhlé. Skutečné úhlopříčné koleje (45°) zatím nejsou.
- **Minimapa (hotovo):** tlačítko 🗺 v dolní liště otevře vlevo nahoře mapku celého světa jako kosočtverec (terén, silnice, koleje, mosty, města, podniky, zastávky, depa, jedoucí vozidla), bílý obdélník je okno hry. Klepnutí nebo tažení po mapce přesune pohled; pod mapkou je legenda barev (`src/minimap.js`). Podklad se přestavuje jednou za vteřinu. Neověřeno na telefonu, ani na velkých mapách.
- **Seznam změn ve hře (hotovo):** Nastavení → „Co je nového“ (`showChangelog` v `menu.js`, data v `changelog.js`, nejnovější nahoře, rolovatelné). Při každé větší změně přidat záznam do `CHANGELOG`.

Kabina 0.74: rozhlížení do stran (±97°), víc detailů v kabině auta a vlaku. Zbývá: boční okna/zrcátka s vlastním výhledem dozadu, zvuk, semafory a nástupiště v pohledu z kabiny, prosvítání domů (nezreprodukováno).
