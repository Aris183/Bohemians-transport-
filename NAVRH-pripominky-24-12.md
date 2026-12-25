# Připomínky z hraní 24. 12. 2026 (autor a tester)

Úplný seznam, aby se nic neztratilo. Stav: ☐ čeká, 🔧 dělá se, ✅ hotovo. Vše se dělá pro 3D svět, pravidla jsou společná s 2D.

## 1. Telefon a rozhraní
- ✅ Dlouhé podržení prstu nesmí vyvolat nabídky telefonu (překlad, výběr textu, mapy).
- ✅ Celá obrazovka sama od sebe, aby zmizela lišta prohlížeče.
- ✅ Obrazovka telefonu při hraní nezhasíná.
- ✅ Seznam vagónů v depu při posouvání skáče zpět nahoru.
- ✅ Náhledy skutečného vzhledu vozidel a vagónů při nákupu v depu, jako v TTD.

## 2. Koleje a vlaky
- ✅ Po šikmém výjezdu do kopce se nedá napojit na hotové koleje, hra nutí pokračovat šikmo.
- ✅ Při otáčení na konečné se vagóny prolínají; otočit celou soupravu najednou.
- ✅ Větší oblouky, aby jízda vlaku působila přirozeně.
- ✅ Zakázat koleje na velmi prudkém a dlouhém svahu.

## 3. Ekonomika, údržba a města
- ✅ Vozidla se kazí a opotřebovávají moc rychle; srovnat s TTD, četnost poruch do nastavení.
- ✅ Výmolů je moc a moc často; automatické opravy zapínané v sídle firmy.
- ✅ Vyřazovat stará vozidla z nabídky depa.
- ✅ Elektrické vedení jde stavět až od roku 1950, i když továrny fungovaly dřív.
- ✅ Letiště zašedlé, dokud není první letadlo.
- ✅ Bourat silnice města (zhorší hodnocení, ale musí to jít).
- ✅ Reklamní kampaně a další volby ve městě, které fungují proti konkurenci.

## 4. Mosty a lodě
- ✅ Loď proplouvá mostem: vyšší most, nebo zvedací most, který zastaví vlak.
- ✅ Loď vypadá nedodělaně, dokončit modely.

## 5. Vzhled
- ✅ Průhlednost staveb a bubliny s výdělky ve 3D.
- ✅ Detailnější stromy, klidně méně kusů.
- ✅ Otáčející se kola všech modelů za jízdy.

## 6. Česká krajina a historie
- ✅ Města a vesnice podle českých předloh: náměstí s kašnou, kostel, radnice.
- ✅ Praha na každé mapě, s kostely a památkami.
- ✅ Políčka, louky a pastviny s dobytkem jako dekorace, ne jako továrna.
- ✅ Několik druhů hradů podle skutečných předloh, ve městě i v přírodě, s turistickou autobusovou linkou.
- 🔧 Seznam podniků, které máme, a které jsou pro Česko typické. **Jen seznam: nové podniky se zatím nepřidávají (rozhodnutí autora).**
- ✅ (až úplně poslední) Pískovna: zvětšující se jáma s vodou, těžební loďka, dokupování pozemků v okolí.

## 7. Létání
- ✅ Řízení letadla.
- ✅ Parašutista: výskok, padák, přistání.
- ✅ Pád letadla rozbije dům, silnici, depo, koleje, vlak, zastávku nebo stromy; továrny vydrží.

## 8. Spuštění hry (25. 12. ráno)
- ✅ Tlačítko „Ukončit hru“ (uloží a zavře).
- ✅ Tlačítko celé obrazovky; po odchodu ze hry a návratu nejde schovat lišta prohlížeče.
- ✅ Místo „Otoč telefon na šířku“ rovnou uvítací obrazovka na šířku s názvem a historickým obrázkem (zatím návrh 1, autor vybírá ze 4).

## 9. Skutečná místa (25. 12.)
- ✅ Nejen Praha: podklady k víc českým městům a vesnicím (`src/places.js`, `NAVRH-mista.md`), hlavně pro budoucí příběhovou část se skutečnou mapou.
- ✅ Suchdol nad Lužnicí a prvních 15 staveb dalších měst.
- ☐ Další stavby z `NAVRH-mista.md`.

## 10. Městská doprava (25. 12.)
- ✅ Autobus vozí lidi i v rámci jednoho města.
- ✅ Zastávky hráče jsou poznat: vlastní označník s názvem.
- ✅ Menší autobusy pro méně lidí s nižšími provozními náklady, které se ve městě vyplatí.

## 11. Hraní verze 0.169 (25. 12. odpoledne)
- ✅ Kamiony se v koloně překrývají (0.170).
- ✅ Bezpečný režim létání nešel podruhé přepnout na bourání (0.171).
- ✅ Předjíždění stojících a pomalejších vozidel (0.172).
