# Návrh: dlouhý déšť zvedne vodu – K ROZHODNUTÍ, v kódu zatím není

Kroky 1–3 (vzhled období, déšť a sněžení na obrazovce, pomalejší auta na sněhu) jsou hotové. Tady je jen krok 4 z ROADMAP.

## Co je potřeba vědět o dnešním kódu
- Voda je druh pole (`T.WATER`) a leží vždy na výšce 0. „Hladina“ jako číslo ve hře není.
- Déšť je znát dopředu: `rainNow(den)` jde spočítat pro libovolný budoucí den. Předpověď a varování jsou tedy zadarmo a vždy pravdivé.
- Souvislý silný déšť trvá obvykle jen několik dnů. Povodeň by se proto řídila součtem deště za posledních asi 30 dnů, aby přišla jednou za pár let, ne každý měsíc.
- Kdyby se kvůli povodni opravdu měnila mapa (`state.map`), zasáhlo by to cesty, stanice, růst měst, ukládání i vodárny. To je hlavní riziko.

## Varianta A: rozlitá řeka jen na pohled
Po dlouhém dešti se břehy rozšíří a voda zhnědne. Nic se nezastaví.
- Výhody: malá práce, žádné riziko pro uložené hry ani výdělky.
- Nevýhody: na hru to nemá vliv; silnice u řeky by vypadala zatopená a auta by po ní přesto jezdila.

## Varianta B: dočasně zaplavená pole u vody (doporučuji)
Pole s výškou 0 přímo u vody dostanou při povodni příznak „zaplaveno“ (počítá se z počasí, nic se neukládá, mapa se nemění).
- Silnice na zaplaveném poli je pomalá (auta asi na čtvrtinu rychlosti), ne neprůjezdná. Vozidlo tak nikdy neuvázne a nemusí se hledat nová trasa.
- Vlaky projedou krokem. Mosty, náspy (výška 1 a víc) a přehrady jsou v suchu, takže se vyplatí stavět výš.
- Domy a podniky se nebourají. Město po dobu povodně neroste, podnik u vody jede na polovinu.
- Varování: asi 10 dnů předem zpráva „🌊 Řeka stoupá, za 10 dnů zaplaví břehy“ a obrys ohrožených polí. Hráč může trasu odklonit nebo nic nedělat.
- Trvání asi 10–20 dnů, přibližně jednou za 3–5 let. Vypínač „Povodně“ v Nastavení nové hry.
- Práce: střední. Nový soubor pro povodně, háček v rychlosti vozidel vedle `roadGrip()`, příznak v `chunkSig()`, měření ekonomiky.

## Varianta C: skutečná hladina
Hladina je číslo a voda se rozlévá podle výšky terénu, hráč staví hráze.
- Výhody: nejvěrnější, nová herní úloha (protipovodňové hráze).
- Nevýhody: největší práce, změna struktury uložené hry, hledání cest se mění za jízdy, hrozí uvíznutá vozidla. Na velké mapě i výkon telefonu.

## Doporučení
Varianta **B**, a to ve dvou krocích: nejdřív jen vzhled a varování (z toho je poznat, jestli je četnost příjemná), potom zpomalení. Variantu C zvážit, až budou lodě, protože ty budou s hladinou také pracovat.

## Co je potřeba rozhodnout
1. A, B, nebo C?
2. Smí povodeň ubírat peníze (opravy), nebo má jen zdržet? Doporučuji jen zdržet.
3. Má být výchozí zapnutá? Doporučuji ano, s vypínačem u nové hry.
