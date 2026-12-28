# Návrh: soupeř skutečně na mapě (a potom nálož)

Stav: **schváleno v podobě „jako v TTD“ (27. 12. 2026).** Firma má sídlo a barvu, staví všechno doopravdy a vydělává skutečnými jízdami. Stavby jsou hotové ve verzi 0.247, autobusy v 0.248, nákladní auta v 0.250, vlaky v 0.251, nálož v 0.252. Níže proto neplatí rozhodnutí 1 a 2: autobusy soupeře jezdí ve stejné simulaci jako hráčovy (`state.trucks`), jen s číslem majitele, a měsíční odhad slouží jen k plánování. Navazuje na `NAVRH-ai-konkurence.md` (varianta A je ve hře, tohle je zmenšená varianta B). Střílení se dělat nebude.

## Jak to je dnes
Firmy soupeřů existují jen v číslech (`src/rivals.js`): mají peníze, linky mezi městy a seznam autobusů s cenou a stářím. Na mapě po nich není nic, takže není co potkat ani zničit.

## Co hráč uvidí
- V každém městě na lince soupeře stojí jeho **zastávka** v barvě firmy, u prvního města linky jeho **depo**.
- Mezi městy jezdí jeho **autobusy** v barvě firmy. Jsou to přesně ty, které firma v číslech vlastní.
- Klepnutí ukáže, čí to je, kam jezdí a kolik linka vydělává. Soupeřovy věci nejde přestavět ani zbourat.
- Chybí-li mezi městy silnice, firma ji postaví a zaplatí. Silnice pak slouží všem, jako v TTD.

## Rozhodnutí
1. **Peníze soupeře se dál počítají jako dnes** (měsíčně podle linky), nejezdí se s každým cestujícím zvlášť. Obtížnost se tak nerozhodí. Druhá možnost, počítat každou jízdu, je výrazně větší zásah a víc zatíží telefon.
2. **Autobusy soupeře mají vlastní seznam**, nejsou v `state.trucks`. Nepletou se do přehledu vozidel, údržby, prodeje ani účtů hráče.
3. **Autobusy se navzájem nepřekrývají:** soupeř čeká za hráčem a hráč za ním. Když by někde stál moc dlouho, sám se otočí nebo zmizí do depa, aby hráči neudělal zácpu.
4. **Hráčova stavba má přednost.** Přeruší-li hráč silnici, soupeř hledá objížďku; když není, linku zavře.
5. **Starší uložené hry:** firmám se zastávky, depa a autobusy doplní při načtení. Kam se nevejdou, tam zůstane linka jen v číslech.

## Postup po malých verzích
1. Zastávky a depa soupeře na mapě, klepnutí, uložení (3D).
2. Silnice, které si soupeř postaví.
3. Autobusy na silnicích, čekání za sebou, změření výkonu na mapě 1024 × 512.
4. Nálož.

## Nálož (až po kroku 3)
- Panáček dojde k vozidlu, zastávce nebo depu soupeře a dá **Nastražit**. Běží odpočet 15 sekund, během kterého má utéct. Nálož se kupuje, aby to nebylo zadarmo.
- Autobus je pryč a firma ho musí koupit znovu. Zničená zastávka nebo depo linku na měsíc zastaví a firma platí opravu.
- **Riziko:** čím blíž jsou domy, lidé a provoz, tím spíš hráče někdo uvidí. Pak přijde pokuta a horší hodnocení ve městě. Opakování riziko zvyšuje.
- Lidem se nic nestane: autobus je při výbuchu prázdný. Na vlastní stavby a na města nálož použít nejde.
- V Nové hře půjde sabotáž vypnout. V příběhu vypnutá bude vždy.
- Soupeř zatím sabotáž neoplácí.
