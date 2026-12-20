# Bohemian Transport – stav a plány

Tento soubor říká, **v jaké fázi hra je**. Aktualizuje se po každé větší změně.

Poslední aktualizace: prosinec 2026 (zrychlení kreslení pro telefony, ukazatel FPS).

---

## 1. Hotovo (co hra dnes umí)

### Mapa a svět
- Náhodná mapa 56 × 56 polí ze šumu: tráva, les, voda. Každá mapa má semínko (`seed`).
- Na každé mapě se vytvoří jedna dvojice podniků: **lesní těžba** (3×3, uprostřed lesa) a **pila** (4×4, na trávě, 12–30 polí od těžby). Kolem podniků je vykácený pás na zastávky.
- Les má zásobu dřeva (20 ks na pole). Vytěžené pole se změní na trávu a za 90 dní doroste (12 ks). Les vykácený buldozerem už nedoroste.

### Stavění
- **Zastávka** (2×2, 100 Kč): podle polohy sama pozná, jestli je nakládka (u lesní těžby) nebo vykládka (u pily). Smí stát nejdál 3 pole od podniku.
- **Depo** (2×2, 200 Kč).
- Zastávka i depo se staví přes **náhled**: zelený nebo červený, posun šipkami, Potvrdit nebo Zrušit.
- **Silnice** (10 Kč) a **mosty** (50 Kč, jen přes vodu, musí navazovat na břeh) se stavějí tahem prstu v rovné čáře. Náhled ukazuje cenu a červeně pole, která nejdou.
- **Buldozer:** zastávky, depa (jen bez aut), silnice, mosty, les. Lesní těžbu a pilu zbourat nejde. Nebourá se, když na místě stojí auto.

### Auta a doprava
- Nákladní auto (150 Kč, 20 ks dřeva) se kupuje v depu a patří mu.
- Trasa **odkud → kam** se volí šipkami. Zelená vlaječka auto pošle na cestu, červená zpět do depa.
- Auto samo hledá nejkratší cestu po silnicích, mostech, zastávkách a depech. Když cesta není, hlásí to.
- Na nakládce nabere dřevo (čeká, dokud nějaké není). Na vykládce ho vyloží, hráč dostane 10 Kč za kus a dřevo jde do pily.
- Auto v depu lze prodat za 75 Kč.
- Po zboření silnice si jedoucí auta najdou novou cestu. Po zboření zastávky dostanou jinou.

### Výroba a ekonomika
- Lesní těžba vytěží 1 ks dřeva denně z nejbližšího lesa (dosah 5 polí) a hromadí ho ve skladu.
- Pila zpracuje 1 ks dřeva denně na 1 prkno.
- Start 5 000 Kč, rok 1900. Banka půjčuje po 5 000 Kč, limit 50 000 Kč, úrok 1 % měsíčně.
- Kalendář: 12 měsíců po 30 dnech. Rychlost ×1, ×2, ×4 a pauza.

### Rozhraní a ovládání
- Ovládání pro dotyk: jeden prst posouvá mapu nebo staví, dva prsty vždy posouvají a přibližují, klepnutí otevírá pole, budovu nebo auto. Na počítači myš a kolečko.
- Panely: budova (sklad, výroba, les v okolí), depo (nákup aut, seznam aut), auto (trasa, stav, vlaječky, prodej), banka.
- Hlavní menu, pauza, 3 pozice pro uložení (localStorage, verze formátu 3), Nastavení (nápověda, velká tlačítka, kvalita grafiky, celá obrazovka).
- Rozložení na šířku s výzvou k otočení telefonu. Pokus o celou obrazovku a zamčení orientace (Android).

### Grafika
- Izometrický pohled kreslený kódem: terén s okraji a břehy, animovaná voda, stromy (ubývají s těžbou), silnice a dřevěné mosty, budovy s hromadami dřeva a prken, kouř z komína pily, auta s nákladem.
- Popisky: sklad dřeva u lesní těžby, prkna u pily, čísla zastávek (Z1, Z2…), plovoucí částky (+/− Kč).
- Tři úrovně kvality. Při oddálení se kreslí jednodušeji. Na pomalém zařízení se snímky přeskakují.

### Výkon (technické zázemí)
- **Mezipaměť kreslení:** podklad mapy a stromy se kreslí jednou do skrytých obrázků a pak se jen kopírují. Každý snímek se kreslí jen vlnící se voda, auta, budovy, stromy před nimi a popisky. Popis je v README, část „Jak funguje kreslení“.
- **Ukazatel FPS** v Nastavení (snímky za vteřinu a ms na snímek) pro kontrolu na skutečném telefonu.
- Měření v prohlížeči s procesorem zpomaleným 4× (zhruba běžný telefon), posouvání mapy, střední kvalita: **9 → 30 FPS** při výchozím přiblížení, **13 → 22 FPS** při úplném oddálení, vysoká kvalita **8 → 13 FPS**. Čas JavaScriptu na snímek klesl z ~19 ms na ~2 ms. Na skutečném telefonu zatím neověřeno.

---

## 2. Rozpracováno a známé chyby

### Rozpracováno (začaté, ale nedokončené)
- **Prkna nemají využití.** Pila vyrábí prkna a hromadí je (popisek nad pilou roste), ale nedají se odvézt ani prodat. Tady má navázat výrobní řetězec.
- **`BUILDING_TYPES`** v `buildings.js` má připravené `inputs` a `outputs` pro výrobní řetězce, ale zatím ho žádná část hry nepoužívá.
- **`src/iso.js`** (funkce `tileTop`, `blockCenter`) se nikde neimportuje. `renderer.js` má vlastní přepočet `P()`. Soubor zůstal z dřívější verze. Lze ho smazat, nebo začít používat.
- **Jediný druh vozidla** (nákladní auto na dřevo). Panel depa má „nabídku vozidel“ připravenou na další.

### Známé chyby a nedostatky
Seřazeno od nejdůležitějších. Zatím nic z toho není opravené.

1. **Panely se překrývají.** Banka (klepnutí na peníze), panel budovy a panel auta mají v CSS stejné místo (vlevo nahoře). Když je otevřený panel budovy a klepneš na peníze, banka se ukáže pod ním a texty se překrývají. *Ověřeno v prohlížeči.* Možná oprava: při otevření jednoho panelu ostatní zavřít.
2. **Peníze mohou jít do mínusu bez následků.** Měsíční úrok se strhává i bez peněz (`economy.js` → `chargeInterest`). Hra nemá bankrot ani konec hry, takže dluh roste bez omezení.
3. **Čísla napsaná přímo v textech:** když se změní `config.js`, tyto texty budou lhát:
   - `interface.js`: „veze 20 ks“ (místo `TRUCK_CAP`), „Půjčit 5 000“ / „Splatit 5 000“ (místo `LOAN_STEP`), „úrok 1 % měsíčně“ (místo `INTEREST`), v `MODE_HELP` „10 Kč za pole“, „50 Kč za pole“, „15 Kč“, „3 dlaždice“;
   - `buildings.js`: „Silnici lze stavět jen na volnou trávu (10 Kč)“, „(50 Kč za pole)“, „nejdál 3 dlaždice“, „1 ks za den“ u těžby a pily (místo `PLANK_RATE`), v `buildingInfo` pevné `<= 3` místo `NEAR`;
   - `config.js`: komentář u `TRUCK_SELL` říká „polovina ceny“, ale je to pevné číslo 75. Při změně ceny auta se nepřepočítá.
4. **Sklad lesní těžby nemá limit.** Dřevo se hromadí bez omezení. Jedno auto odveze méně, než se vytěží (v testu za ~3 roky 381 ks odvezeno, 800 ks zůstalo ve skladu). Není to chyba programu, ale nevyvážená hratelnost.
5. **Voda vedle lesa a pod mosty se nevlní** (od zrychlení kreslení). Je uložená v mezipaměti, aby vlny nepřekreslovaly koruny stromů. Záměrné zjednodušení, na pohled drobnost.
6. **Při oddálení nebo přiblížení** se mapa může na pár snímků ukázat lehce rozmazaně nebo ve zjednodušené podobě, než se mezipaměť dokreslí. Záměr, aby se hra při zoomu nezasekla.
7. **Auta jezdí skrz sebe.** Nemají kolize ani fronty na zastávce. U prototypu je to záměr, jen zatím chybí.
8. **Uložená hra nepamatuje kameru.** Po nahrání se mapa vycentruje.
9. **Zbytky v repozitáři:** `src/Ttt.txt` (prázdný soubor) a tři kopie starého prototypu `hra-prototyp.html`, `hra-prototyp (1).html`, `hra-prototyp (2).html`. Hra je nepoužívá. Doporučuji je smazat (zatím se nemazaly).

---

## 3. Plány (zatím neimplementovat bez schválení)

Pořadí je jen návrh. Každý bod před začátkem rozepsat a schválit.

### Výrobní řetězce (vstupy a výstupy budov)
- Využít `BUILDING_TYPES.inputs` / `outputs`: pila přijímá dřevo a vydává prkna.
- Nová budova, která prkna odebírá (např. truhlárna nebo město), a zastávka, která na pile prkna nakládá.
- Zastávka by měla vědět, jaké zboží nakládá a vykládá (dnes jen „dřevo“). Auto by mělo vědět, co veze.
- Výdělek podle druhu zboží a vzdálenosti.

### Další dopravní prostředky
- Další druhy aut (na prkna, větší, rychlejší), pak železnice (koleje, nádraží, vlak), případně lodě.
- Panel depa už má „nabídku vozidel“. Bude potřeba seznam vozidel v `config.js` (cena, rychlost, kapacita, náklad).

### Historická období
- Rok už se počítá (start 1900). Podle roku zpřístupňovat vozidla a budovy, měnit ceny a vzhled.
- Případně volba startovního roku v menu.

### Reálné mapy
- Načíst mapu skutečného území (např. kraj v Čechách) místo náhodné: terén, řeky, lesy, města.
- Bude to chtít formát mapy (např. JSON) a úpravu `generation.js`, `saves.js` (pozor na `N` a `VERSION`).

### Grafika z obrázků
- Dnes je vše kreslené kódem v `renderer.js`. Plán: volitelně kreslit dlaždice a budovy z obrázků (sprity).
- Mezipaměť už pracuje s hotovými obrázky (obdélníky mapy, obrázky stromů), takže obrázky ze souborů do ní půjdou zapojit.
- Až to bude potřeba (velké mapy, hodně vozidel), zvážit kreslení přes grafickou kartu (PixiJS nebo Phaser). Rozhodnout podle měření ukazatelem FPS na telefonu.
- Hodí se ponechat kreslení kódem jako zálohu, když se obrázky nenačtou.
