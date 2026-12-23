// Nápověda (tlačítko ❓ dole na liště, v menu i v pauze): popis celé hry po kapitolách.
// Ceny, seznamy zboží, podniků, vozidel, semaforů a období se berou přímo z dat hry, takže nový řádek v config.js nebo eras.js se tu objeví sám.
// Nový nástroj nebo pravidlo popiš v příslušné kapitole níže; tools/smoke-help.js hlídá, že tu žádný nástroj z nabídek nechybí.
import { airportUpkeep } from './airecon.js';
import { DAY_TICKS, AIR, BANKRUPT_MONTHS, BIG_AIRPORT_YEAR, BRICK_HOUSE, BRIDGES, CARGO, COST, DEMOLISH_COST, EXPORT, FREIGHT_DIST, HOLE_DAMAGE, HELI, HOUSE_NAMES, IMPORT, INDUSTRY_LEVELS, INDUSTRY_TYPES, INTEREST, LOAN, LOAD_WAIT_DAYS, LOCOS, MAIL_CAP, EV, MWH_PER_COAL, NEAR, NEEDS, POWER, POWER_USE, RENEW, RATE, RATING, SNOW, SELL_FLOOR, SERVICE_AT, START_YEAR, TILE_M, TRUCK_LIFE, WAGONS, WIRE_YEAR, priceOf } from './config.js';
import { ERAS, VEHICLES } from './eras.js';
import { SIGNAL_TYPES } from './signals.js';
import { BUILDING_TYPES, CURVE_MIN, MAX_TRACKS } from './buildings.js';
import { CS_MAX, MAX_ORDERS } from './trucks.js';
import { SLOTS } from './saves.js';
import { cargoOn, wagonsOn } from './import.js';
import { PLANT_SITES } from './nuclear.js';
import { DEAD_AT } from './drive.js';
import { state } from './state.js';
import { hasMusic } from './music.js';

const kc = n => Math.round(n).toLocaleString('cs-CZ') + ' Kč', pct = n => Math.round(n * 100) + ' %';
const ul = items => '<ul>' + items.map(i => '<li>' + i + '</li>').join('') + '</ul>', ol = items => '<ol>' + items.map(i => '<li>' + i + '</li>').join('') + '</ol>';
const table = (head, rows) => '<div class="tw"><table><tr>' + head.map(x => '<th>' + x + '</th>').join('') + '</tr>' + rows.map(r => '<tr>' + r.map(x => '<td>' + x + '</td>').join('') + '</tr>').join('') + '</table></div>';
const placeName = t => (t === 'town' ? 'město' : INDUSTRY_TYPES[t].name), places = v => [].concat(v).map(placeName).join(', ');
const RATE_KEY = { planks: 'plank', bricks: 'brick' };   // klíče sazeb se u dvou druhů jmenují jinak než náklad
const indsOn = () => Object.keys(INDUSTRY_TYPES).filter(t => !INDUSTRY_TYPES[t].fixed || state.inds[t].length);   // dovoz (hraniční nádraží) až ve hře, kde opravdu je
const icon = c => (WAGONS.find(w => w.cargo === c) || { icon: '' }).icon;
const years = v => v.from + (v.to ? '–' + v.to : ' a dál');

// Kapitoly: id, ikona, název a funkce, která vrátí text (volá se při otevření, takže ceny jsou vždy dnešní).
export const HELP = [
  { id: 'start', icon: '🚀', title: 'První kroky', html: () =>
    '<p>Jsi majitel dopravní firmy. Hra začíná v roce ' + START_YEAR + '. Vozíš suroviny do továren, zboží a lidi do měst a vyděláváš.</p><h3>První nákladní auto</h3>' + ol([
      'Najdi na mapě <b>lesní těžbu</b> a <b>pilu</b>. Pomůže 🗺 minimapa dole.',
      '🛣️ Silnice → <b>Nákladní zastávka</b>: jednu postav u lesní těžby, druhou u pily (nejdál ' + INDUSTRY_LEVELS[0].near + ' pole od podniku).',
      'Spoj je <b>silnicí</b> a vedle ní postav <b>Depo</b>.',
      'Klepni na depo → <b>Nové vozidlo</b> → nákladní auto na dřevo.',
      'V panelu auta nastav <b>odkud a kam</b> a dej <b>🟢 Poslat na cestu</b>.',
      'Až to vydělává, odvážej z pily prkna do města a přidávej další auta.']) +
    '<p><b>Tip:</b> delší trasa vydělá na kusu víc. Velmi krátká trasa se nevyplatí.</p>' },

  { id: 'control', icon: '👆', title: 'Ovládání', html: () =>
    ul(['<b>Posun:</b> jeden prst (bez zapnutého nástroje), nebo dva prsty kdykoli. <b>Přiblížení:</b> dva prsty.',
      '<b>Klepnutí</b> na budovu, vozidlo nebo výmol otevře jeho panel.',
      '<b>Stavba tahem:</b> silnice, koleje, mosty a tunely se táhnou jedním prstem. Zelené pole se postaví, červené ne.',
      '<b>Stavba klepnutím:</b> zastávky, depa a letiště ukážou náhled. Doladíš ho šipkami a dáš Potvrdit.',
      'Klepnutí na zapnutý nástroj ho <b>vypne</b>.']) +
    '<h3>Dolní lišta</h3>' + ul(['<b>Peníze</b> otevřou banku.', '<b>🗺</b> je minimapa.', '<b>▶ ×1</b> přepíná rychlost času až na pauzu.', '<b>❓</b> je tahle nápověda, otevře se rovnou u zapnuté nabídky.', '<b>☰</b> hru zastaví: ukládání, načítání, archiv novin, nastavení.']) +
    '<h3>Ikony vpravo</h3>' + ul(['🛣️ Silnice, 🚆 Železnice, ✈️ Letadla, ⚡ Infrastruktura (elektřina a voda), ⛰️ Krajina. Klepnutím se vedle vysunou nástroje a nad nimi je <b>název</b> toho, co máš zapnuté. Druhým klepnutím je schováš.', '📊 <b>Přehled:</b> seznam vozidel a finance firmy po měsících.']) +
    '<p><b>Na počítači:</b> šipky nebo WASD posouvají mapu, kolečko přibližuje.</p>' },

  { id: 'chains', icon: '🏭', title: 'Výrobní řetězce', html: () =>
    '<p>Těžba, farma a studna pracují, jen když je u nich <b>nakládací zastávka nebo nádraží</b>. Pila, cihelna a další továrny potřebují, abys jim <b>dovezl suroviny</b>.</p>' +
    table(['Zboží', 'Odkud', 'Kam', 'Základ za kus'], Object.keys(CARGO).filter(cargoOn).map(c => [icon(c) + ' ' + CARGO[c].name, places(CARGO[c].from), places(CARGO[c].to), kc(RATE[RATE_KEY[c] || c] || 0)])) +
    '<h3>Podniky</h3>' + table(['Podnik', 'Potřebuje', 'Vyrábí'], indsOn().map(t => { const b = BUILDING_TYPES[t] || { inputs: [], outputs: [] }; return [INDUSTRY_TYPES[t].name, t === 'power' ? 'uhlí' : t === 'nuclear' ? 'jaderné palivo' : b.inputs.join(' + ') || '–', t === 'power' || t === 'nuclear' ? 'elektřinu' : t === 'coal' ? 'uhlí' : t === 'tower' ? 'vodu pro město' : b.outputs.join(', ') || '–']; })) +
    (cargoOn('fuel') ? '<p>☢️ <b>Hraniční nádraží</b> stojí na okraji mapy a dováží <b>jaderné palivo</b>. Postav u něj nádraží a palivo vozí vlak do jaderné elektrárny. Je ho málo, ale dobře se platí. Auta ho nevozí. Když má elektrárna plný sklad, vlak u ní počká, až bude místo.</p>' : '') +
    ul(['<b>Lesní těžba</b> kácí okolní les a ten časem doroste. V jejím panelu nebo v Krajině můžeš stromy vysadit.', '<b>Uhelný důl</b> má omezené ložisko. Až dojde, dá se v panelu vyhloubit nová šachta. Ostatní těžba je nevyčerpatelná.', '<b>Farma</b> má kolem sebe políčka a pastviny s dobytkem. Jsou jen pro krásu a mění se podle měsíce: můžeš přes ně stavět bez příplatku a zastavěný kus prostě zmizí.', '<b>Huť</b> potřebuje rudu i uhlí zároveň: 1 ruda + 1 uhlí = 1 ocel.',
      '<b>Vylepšení:</b> podnik má ' + INDUSTRY_LEVELS.length + ' úrovně (tlačítko ⬆ v panelu). Denní výroba je ' + INDUSTRY_LEVELS.map(l => l.out * DAY_TICKS).join(' / ') + ' ks a zastávka smí stát ' + INDUSTRY_LEVELS.map(l => l.near).join(' / ') + ' polí daleko. Cena: ' + INDUSTRY_LEVELS.slice(1).map(l => kc(priceOf(l.cost))).join(' a ') + '.']) },

  { id: 'towns', icon: '🏘️', title: 'Města a jejich růst', html: () =>
    '<p>Město roste rychleji, když mu vozíš, co potřebuje. Co má splněno, uvidíš po klepnutí na dům.</p>' +
    ul(NEEDS.filter(n => n.on).map(n => n.icon + ' <b>' + n.name + '</b>' + (n.w > 1 ? ' – pomáhá nejvíc' : ''))) +
    '<p><b>' + HOUSE_NAMES[BRICK_HOUSE] + '</b> se postaví, jen když město dostává <b>cihly i vodu</b>.</p>' +
    '<p>Lidé a pošta chodí na zastávku z domů do <b>' + NEAR + ' polí</b>. Čím víc obyvatel v okolí, tím víc jich čeká. Každý cestuje jen do měst, kam odtud něco jezdí.</p><p><b>Autobus mezi vesnicemi zpočátku prodělává.</b> Vyplatí se kvůli růstu: obsluhovaná města se rozrostou a trasa začne vydělávat, většinou od druhého roku.</p><p><b>Jak rychle:</b> bez obsluhy přibude dům jen jednou za několik let. S jedním autobusem jsou to asi dva domy za rok, s plným zásobováním čtyři až osm. Velká města rostou rychleji. Tempo ovlivníš jen tím, co městu vozíš a jak ho obsluhuješ.</p><p>Domy vypadají podle roku, kdy byly postavené. V panelu domu je název podoby a rok stavby.</p>' },

  { id: 'roads', menu: 'roads', icon: '🛣️', title: 'Silnice a zastávky', html: () =>
    ul(['<b>Silnice</b> (' + kc(COST.road) + ' za pole): táhni rovnou čáru.', '<b>Most</b>: táhni od břehu k břehu, pak vyber typ.', '<b>Tunel</b> (' + kc(COST.tunnel) + ' za pole): klepni na rovný svah (hra najde výjezd a ukáže trasu), nebo táhni přes kopec. Terén se nemění; když svah nesedí, uprav ho v Krajině.',
      '<b>Nákladní zastávka</b> a <b>Osobní zastávka</b>: buď průjezdná na rovné silnici (' + kc(COST.stop) + '), nebo u cesty na trávě (' + kc(COST.station) + ').', '<b>Depo</b> (' + kc(COST.depot) + '): vedle silnice. Kupují se tu a opravují auta a autobusy.', '<b>Buldozer</b> bourá klepnutím nebo tahem.', '<b>Les</b> pod silnicí, zastávkou, depem, nádražím nebo letištěm se vykácí sám za ' + kc(DEMOLISH_COST.forest) + ' za pole. Cenu ukáže náhled.']) +
    table(['Most', 'Cena za pole', 'Nejdelší', 'Rychlost'], BRIDGES.map(b => [b.icon + ' ' + b.name, kc(b.cost), b.max >= 99 ? 'bez omezení' : b.max + ' polí', pct(b.speed)])) +
    ul(['Auta na sebe čekají, takže na přetížené silnici vzniká <b>kolona</b>.', 'Na silnici se tvoří <b>výmoly</b>, které auta ničí. Auto, které přes výmol přejede, ztratí ' + HOLE_DAMAGE + ' % stavu a jezdí pak častěji do servisu. Klepni na výmol a dej Opravit (' + kc(COST.holeRepair) + '), nebo Opravit všechny. Ulice ve městech si město opravuje samo.', 'Kde silnice kříží kolej, vznikne <b>přejezd se závorami</b>.']) },

  { id: 'rails', menu: 'rails', icon: '🚆', title: 'Železnice', html: () => {
    const len = m => (m / TILE_M).toLocaleString('cs-CZ', { maximumFractionDigits: 1 });
    return ol(['<b>Koleje</b> (' + kc(COST.rail) + ' za pole): táhni rovně nebo šikmo. Když prstem zatočíš <b>za roh</b>, položí se sám velký <b>oblouk</b> (za rohem táhni aspoň ' + CURVE_MIN + ' pole, na oddálené mapě víc).', '<b>Nádraží</b> (' + kc(COST.railStation) + ' za pole): táhni po koleji, délka podle vlaku. Tahem do šířky vznikne až ' + MAX_TRACKS + ' kolejí vedle sebe. Je společné pro zboží, lidi i poštu.', '<b>Žel. depo</b> (' + kc(COST.railDepot) + '): vedle koleje, napoj ho kolejí.', 'Klepni na depo → <b>Nové vozidlo</b>: vyber lokomotivu a vagóny, nebo ⚡ Hotový vlak.', 'Trasu hra navrhne podle nákladu, když k vhodným nádražím vede z depa kolej. Zkontroluj ji nebo změň a pošli vlak na cestu.']) +
    ul(['<b>Žel. most</b> a <b>Žel. tunel</b> se staví stejně jako silniční.', 'Nádraží musí být dost dlouhé: vagón zabere asi ' + len(15) + ' pole. Jinak vlak uveze jen tolik vagónů, kolik se vejde.', 'Když <b>zbouráš zastávku nebo nádraží</b> na trase, vozidlo bez dvou zastávek se vrátí do depa. Postav zastávku znovu na stejném místě a trasa se obnoví, nebo nastav novou.', 'Vlak do kopce zpomaluje tím víc, čím je těžší.', 'Jezdí-li na trati víc vlaků, postav <b>Semafor</b>, jinak se srazí. Viz kapitola Semafory.', 'Elektrické lokomotivy potřebují <b>Trolej</b> a proud. Viz kapitola Elektřina.', 'Za zbourané koleje dostaneš peníze (' + kc(-DEMOLISH_COST.rail) + ' za pole), i když je firma v mínusu.']) +
    table(['Lokomotiva', 'Prodej', 'Vagónů'], LOCOS.map(l => [l.name, l.year + (l.to ? '–' + l.to : ' a dál'), l.power])) +
    '<p><b>Vagóny:</b> ' + wagonsOn().map(w => w.icon + ' ' + w.name.replace(/^Vagón na /, '') + ' (' + w.cap + ')').join(', ') + '. V závorce je, kolik uvezou.</p>'; } },

  { id: 'signals', icon: '🚦', title: 'Semafory', html: () =>
    '<p>Bez semaforů se vlaky na jedné koleji <b>srazí</b> a platíš pokutu ' + kc(COST.crash) + '. Začni blokovým semaforem, na většinu tratí stačí.</p>' +
    SIGNAL_TYPES.map(t => '<h3>' + t.name + ' (' + t.short + ')</h3><p>' + t.what + '</p>' + ul(['🔴 <b>Červená:</b> ' + t.red, '📍 <b>Kam:</b> ' + t.where, '💡 <b>Příklad:</b> ' + t.example])).join('') +
    '<p>Potkají-li se dva vlaky u semaforů, jeden umí <b>couvnout do výhybny</b> (vedlejší koleje), pokud ji má za sebou.</p>' },

  { id: 'power', menu: 'infra', icon: '⚡', title: 'Elektřina', html: () =>
    '<p>Od roku <b>' + WIRE_YEAR + '</b> můžeš elektrifikovat tratě a zavést proud do podniků a měst.</p>' + ol(['<b>Trolej</b> (' + kc(COST.wire) + ' za pole): táhni po koleji.', '<b>Měnírna</b> (' + kc(COST.subst) + '): hned vedle koleje s trolejí.', '<b>Vedení</b> (' + kc(COST.pline) + ' za pole): táhni od elektrárny k měnírně. Stejně připojíš i podnik, město nebo depo s elektrickými auty.', 'Do elektrárny vozíš <b>uhlí</b>.', 'V železničním depu koupíš elektrickou lokomotivu.']) +
    ul(['<b>Barvy:</b> 🟢 pod proudem, 🟡 málo proudu, 🔴 bez proudu.', 'Uhelná elektrárna dá bez uhlí jen ' + POWER.base + ' MW. S uhlím podle úrovně ' + INDUSTRY_LEVELS.map(l => POWER.base + l.out * MWH_PER_COAL).join(' / ') + ' MW.', 'Jedoucí elektrická lokomotiva odebírá zhruba ' + LOCOS.filter(l => l.kind === 'electric').map(l => (l.power * POWER.loco).toLocaleString('cs-CZ', { maximumFractionDigits: 1 })).join(' / ') + ' MW (' + LOCOS.filter(l => l.kind === 'electric').map(l => l.name).join(', ') + ').', 'Když je proudu málo, vlaky jedou na ' + pct(POWER.weak) + ' rychlosti. Bez spojení s elektrárnou čekají.', 'Na jednu síť můžeš připojit víc elektráren i měníren, výkon se sčítá.']) +
    '<h3>Proud pro podniky a města</h3><p>Od roku ' + WIRE_YEAR + ' přecházejí podniky na elektřinu. Bez proudu během ' + POWER.bareYears + ' let zpomalí až na <b>' + pct(POWER.bare) + '</b>, ale nikdy se nezastaví. S proudem pracují naplno.</p>' +
    ul(['<b>Připojení:</b> ⚡ Infrastruktura → Vedení, táhni od elektrárny k podniku nebo ke kterémukoli domu. Jeden dům připojí celé město.', '<b>Města</b> za proud platí jednou za měsíc stejnou cenu jako sousedé a rychleji rostou. Na každých ' + POWER.popPerMW + ' obyvatel chtějí 1 MW.', '<b>Podniky</b> neplatí, zato víc vyrobí. Odběr na úrovni 1: ' + Object.keys(POWER_USE).map(k => INDUSTRY_TYPES[k].name.toLowerCase() + ' ' + POWER_USE[k].toLocaleString('cs-CZ')).join(', ') + ' MW. Podnik, který stojí, nebere nic. Lesní těžba proud nepotřebuje.', '<b>Pořadí:</b> nejdřív vlaky, potom podniky, města, nabíjení aut a autobusů v depech, úložiště a nakonec prodej sousedům. Připojené město tedy vlaky nezpomalí.']) +
    '<h3>Jaderné elektrárny</h3><p>' + Object.values(PLANT_SITES).map(s => '<b>' + s.name + '</b>: stavba od roku ' + s.start + ', první proud ' + s.units[0][0] + ', až ' + s.mw + ' MW').join('. ') + '. Staví je hra sama na volném místě, tvoje stavby nikdy nezbourá. Když místo není, zkusí to za rok.</p>' +
    ul(['Rok před spuštěním vznikne na okraji mapy <b>hraniční nádraží</b>. Dováží jaderné palivo a do elektrárny ho vozí tvoje vlaky.', 'Bloky se spouštějí postupně. Se všemi bloky elektrárna spotřebuje ' + IMPORT.useYear + ' ks paliva za rok, do skladu se vejde ' + IMPORT.storeMax + ' ks.', 'Bez paliva reaktor <b>bezpečně stojí</b> a dává 0 MW. Nehody ve hře nejsou.', 'Vedení a měnírny se připojují stejně jako u uhelné elektrárny.']) +
    '<h3>Prodej sousedům</h3><p>Od roku ' + EXPORT.year + ' je v Infrastruktuře <b>Hraniční rozvodna</b> (' + kc(COST.exportSub) + '). Postav ji na okraj mapy a spoj vedením s elektrárnou. Prodá jen přebytek, který nespotřebují vlaky, podniky a města, nejvýš ' + EXPORT.cap + ' MW na jednu rozvodnu. Bez uhlí nebo jaderného paliva se neprodává nic. Velké elektrárně postav rozvoden víc. Peníze přijdou jednou za měsíc.</p>' +
    '<h3>Vítr, slunce a úložiště</h3><p>Palivo nepotřebují, ale jsou drahé a jejich výkon kolísá podle počasí. Najdeš je v Infrastruktuře.</p>' +
    ul(['<b>Větrná elektrárna</b> (' + kc(COST.wind) + ', od roku ' + RENEW.wind.year + '): nejvýš ' + RENEW.wind.mw + ' MW, na kopci víc než v údolí. V zimě fouká silněji. Mezi větrníky nech ' + RENEW.wind.gap + ' volná pole.', '<b>Solární elektrárna</b> (' + kc(COST.solar) + ', od roku ' + RENEW.solar.year + '): rovných 3×3 pole, nejvýš ' + RENEW.solar.mw + ' MW. V létě dává několikrát víc než v zimě.', '<b>Bateriové úložiště</b> (' + kc(COST.store) + ', od roku ' + RENEW.store.year + '): pojme ' + RENEW.store.mwh + ' MWh, dává a bere nejvýš ' + RENEW.store.mw + ' MW. Při nabíjení se ' + pct(1 - RENEW.store.eff) + ' proudu ztratí.', '<b>Propojení:</b> co stojí nejvýš ' + RENEW.near + ' pole od sebe, spojí se samo kabelem v zemi. K odběratelům a ke vzdálenější elektrárně táhni vedení.', 'Úložiště bere přebytek a vrací ho, když elektrárny nestačí. Teprve co se do něj nevejde, prodá se sousedům.', 'Když nefouká ani nesvítí a úložiště je prázdné, elektrické vlaky zpomalí. Nech v síti i uhelnou nebo jadernou elektrárnu.']) },

  { id: 'water', icon: '🚰', title: 'Voda', html: () =>
    ol(['Najdi na mapě <b>studnu</b> a postav u ní nákladní zastávku nebo nádraží.', '⚡ Infrastruktura → <b>Vodojem</b> (' + kc(COST.tower) + '): na trávu ve městě. Každé město smí mít jeden.', 'U vodojemu postav zastávku a voz do něj vodu.']) + '<p>Město si vodu odebírá podle počtu obyvatel. Dokud ji má, roste rychleji a s cihlami staví činžovní domy.</p>' },

  { id: 'air', menu: 'air', icon: '✈️', title: 'Letadla', html: () => {
    const helis = VEHICLES.filter(v => v.kind === 'heli'), planes = VEHICLES.filter(v => v.kind === 'plane');
    return ol(['✈️ Letadla → <b>Letiště</b> (' + kc(COST.airport) + ', travnatá dráha, 2 stání), nebo <b>Velké letiště</b> (' + kc(COST.airportBig) + ', od roku ' + BIG_AIRPORT_YEAR + ', 5 stání).', 'Postav druhé letiště v <b>jiném městě</b>.', 'Klepni na letiště → <b>Nové vozidlo</b>. Letadlo se kupuje přímo tady.', 'Nastav trasu a dej Vyslat.']) +
    '<p>Letadla vozí cestující. Za nástup se platí ' + AIR.fareBase + '× a za vzdálenost ' + AIR.fareTile.toLocaleString('cs-CZ') + '× víc než v autobuse. Na dráze je vždy jen jedno, ostatní krouží. Letiště s hodně letadly potřebuje víc stání.</p>' +
    '<h3>Aby letiště neprodělávalo</h3>' + ul(['Každé letiště stojí <b>měsíční údržbu</b>, i když z něj nic nelétá: malé ' + kc(airportUpkeep({})) + ', velké ' + kc(airportUpkeep({ big: true })) + ', heliport ' + kc(airportUpkeep({ heli: true })) + '. Platí na ni Provozní náklady a inflace, ve Financích má vlastní řádek.', '<b>Malé letiště a malé letadlo</b> uživí město asi od 300 lidí. Ve vesnici prodělá. Mezi městy nech aspoň 30 polí.', '<b>Velké letiště</b> s jedním letadlem prodělá skoro vždy. Vyplatí se mezi velkými městy s několika letadly.', 'Lidé chodí na malé letiště ze ' + AIR.reach.small + ' polí, na velké z ' + AIR.reach.big + '.', 'Už při stavbě vidíš údržbu a varování, když je kolem málo lidí. Po stavbě klepni na letiště: ukáže výdělek proti údržbě a poradí.', 'Na velkém letišti koupíš malá i velká letadla.']) +
    table(['Letadlo', 'Prodej', 'Míst', 'Letiště'], planes.map(v => [v.name, years(v), v.cap, v.big ? 'jen velké' : 'malé i velké'])) +
    '<h3>🚁 Heliport a vrtulníky</h3>' + ul(['<b>Heliport</b> (' + kc(COST.heliport) + ', od roku ' + HELI.year + ') zabere jen 2×2 pole trávy, vejde se i do města. Má 2 plochy a hangár. Vrtulníky se kupují klepnutím na něj.', 'Potřebuješ <b>dva heliporty v různých městech</b>. Na letiště vrtulník nelétá a letadlo nesedne na heliport.', 'Každý model je na výběr pro <b>cestující</b>, nebo pro <b>poštu</b>. Uveze málo, ale za cestujícího se platí ' + HELI.fare + '× víc než v autobuse a za poštu ' + HELI.mailFare.toLocaleString('cs-CZ') + '× víc než v autě.', 'Hodí se přes hory a řeky, kde by silnice byla dlouhá nebo drahá. Provoz velkých typů je drahý, poloprázdný vrtulník snadno prodělá.', 'Když jsou obě plochy plné, vrtulník krouží opodál a počká.']) +
    table(['Vrtulník', 'Prodej', 'Uveze'], helis.map(v => [v.name, years(v), v.cap])); } },

  { id: 'orders', icon: '🔁', title: 'Trasy a překládání', html: () =>
    ul(['<b>Rozjezd a brzdění:</b> těžký náklad a slabá lokomotiva znamenají pomalý rozjezd. Časté zastávky a semafory proto vozidlo zdrží.', '<b>Bez trasy</b> jezdí vozidlo náhodně po silnicích nebo kolejích, které vedou od depa, vlak i bez vagónů. Nic neveze a nevydělává, jen stojí provoz. Letadlo bez trasy vyjede na stání a nevzlétne.', 'Vozidlo má seznam až <b>' + MAX_ORDERS + ' zastávek</b> a objíždí je dokola.', '<b>⏳ plno</b> znamená, že čeká na plný náklad. Bez toho nákladní vozidlo odjede nejpozději po ' + LOAD_WAIT_DAYS / DAY_TICKS + ' dnech s tím, co má.', '<b>Překládání:</b> na zastávce dej „📥 složit do skladu“ a jinému vozidlu „📤 naložit ze skladu“. Třeba auto sveze dřevo k nádraží a vlak ho odveze dál. Sklad pojme ' + CS_MAX + ' kusů od každého zboží.', 'Zaplatí se až v cíli podle celé vzdálenosti a výdělek se mezi vozidla rozdělí.', 'Lidé a pošta se nepřekládají.']) },

  { id: 'vehicles', icon: '🚚', title: 'Auta, autobusy, údržba', html: () => {
    const row = v => [(v.electric ? '⚡ ' : '') + v.name, years(v), v.cap], ev = VEHICLES.filter(v => v.electric), num = v => v.toLocaleString('cs-CZ');
    return ul(['Depo nabízí vždy <b>nejnovější model</b> daného roku, od roku ' + ev[0].from + ' vedle naftového i elektrický. Koupená starší vozidla jezdí dál.', 'Vozidlo se opotřebovává. Pod <b>' + SERVICE_AT + ' %</b> samo zajede do depa na servis (' + kc(COST.service) + ').', 'Životnost je <b>' + TRUCK_LIFE + ' let</b>. Potom se vozidlo častěji porouchá, je lepší ho vyměnit.', 'Prodejní cena klesá s věkem až na ' + pct(SELL_FLOOR) + '. Nepoužité vozidlo vrátíš za plnou cenu.', '<b>👁 Z kabiny</b> v panelu jedoucího vozidla ukáže pohled řidiče. Odtud ho můžeš i řídit (viz Řízení z kabiny).', 'Poštovní auto uveze ' + MAIL_CAP + ' kusů pošty.']) +
    '<h3>Nákladní auta</h3>' + table(['Model', 'Prodej', 'Uveze'], VEHICLES.filter(v => v.kind === 'truck').map(row)) + '<h3>Autobusy</h3>' + table(['Model', 'Prodej', 'Míst'], VEHICLES.filter(v => v.kind === 'bus').map(row)) +
    '<h3>⚡ Elektrobusy a elektrická auta</h3><p>V okně Nové vozidlo přepni na <b>⚡ Elektřina</b>. Stojí víc, ale mají levnější provoz (měsíčně ' + pct(EV.fix) + ' a za pole ' + pct(EV.tile) + ' naftového) a rychlejší rozjezd.</p>' +
    ul(['<b>Depo potřebuje proud:</b> ⚡ Infrastruktura → Vedení, táhni od elektrárny k depu. U depa pak stojí nabíjecí sloupek.', '<b>Baterie</b> ubývá jízdou. Plné vozidlo spotřebuje o ' + pct(EV.load) + ' víc a do kopce ' + EV.hill + '× tolik.', 'Se slabou baterií zajede vozidlo samo do <b>svého depa</b>, nabije se a pokračuje v trase. Depo proto stav blízko trasy.', 'Bez proudu v depu se nenabije. S prázdnou baterií jede jen na <b>' + pct(EV.empty) + '</b> rychlosti a zdržuje ostatní.', 'Když elektrárna nic nedává, počká na nabíječce nejvýš ' + EV.patience + ' dní.']) +
    table(['Model', 'Dojezd', 'Nabití', 'Příkon'], ev.map(v => [v.name, v.electric.range + ' polí', Math.ceil(v.electric.mwh / v.electric.mw / DAY_TICKS) + ' dny', num(v.electric.mw) + ' MW'])); } },

  { id: 'drive', icon: '🎮', title: 'Řízení z kabiny', html: () =>
    ul(['Klepni na jedoucí vozidlo a dej <b>👁 Z kabiny</b>. Řídí se vždy při rychlosti hry ×1.', '<b>🎮 Řídit</b> (auta, autobusy i vlaky): máš plyn a brzdu, vozidlo samo drží trasu. V zastávce zastav a počkej, až se naloží. Před závorami, kolonou a červenou pomůže záchranná brzda.', '<b>🕹 Úplná kontrola</b> (jen auta a autobusy): zatáčíš sám a smíš i mimo silnici. V trávě a na kolejích jedeš pomaleji. Couváš druhým sešlápnutím brzdy. Zastávky své trasy obsloužíš v libovolném pořadí.', '<b>↩ Vrátit na trasu</b> nebo zavření kabiny: řidič dojede na nejbližší silnici a pokračuje v trase. Když odtud cesta nevede, jde auto odtáhnout do depa (' + kc(COST.service) + ').', 'Na počítači: W a S (nebo ↑ ↓) plyn a brzda, A a D (nebo ← →) zatáčení.']) +
    '<h3>Co se může stát</h3>' + ul(['<b>Náraz</b> do domu, stromů, zábradlí nebo auta sníží stav vozidla podle rychlosti. Pod ' + SERVICE_AT + ' % potřebuje servis, pod ' + DEAD_AT + ' % je nepojízdné a musí se odtáhnout.', '<b>Voda:</b> auto se potopí. Přijdeš o něj i o náklad.', '<b>Vlak</b> auto na kolejích zničí, sám se jen odře.', '<b>Závory</b> jde prorazit. Dokud je neopravíš (klepni na přejezd, ' + kc(COST.gateRepair) + '), auta tam zastavují a rozhlížejí se.', 'Vozidla, která řídí hra, tohle nikdy neudělají.']) },

  { id: 'money', icon: '💰', title: 'Peníze', html: () =>
    ul(['<b>Zboží</b> se platí za kus podle vzdálenosti: na 10 polí ' + pct(FREIGHT_DIST(10)) + ' základu, na 30 polí ' + pct(FREIGHT_DIST(30)) + ', na 60 polí ' + pct(FREIGHT_DIST(60)) + '.', '<b>Cestující a pošta</b> platí podle vzdálenosti a rychlosti. Když cesta trvá dlouho, dostaneš míň.', '<b>Provoz:</b> platí se jednou za měsíc za vozidla, silnice a elektrické vedení. Výši zvolíš v Nastavení.', '<b>Banka</b> (klepni na peníze): půjčka po ' + kc(LOAN.step) + ', nejvýš ' + kc(LOAN.max) + '. Úrok je ' + pct(INTEREST) + ' měsíčně.', '<b>Bankrot</b> přijde, když je firma ' + BANKRUPT_MONTHS + ' měsíce po sobě v mínusu. Hra nabídne půjčku nebo nouzový prodej vozidel.', '<b>Inflace:</b> ceny i výdělky každý rok rostou. Vypnout ji jde v Nastavení.', 'Kolik co vydělává, ukáže 📊 Přehled → Finance.']) },

  { id: 'weather', icon: '🌦️', title: 'Roční období a počasí', html: () =>
    ul(['Krajina se mění podle data: na <b>jaře</b> svěže zelená, v <b>létě</b> tmavší, na <b>podzim</b> se barví listí a v <b>zimě</b> (zhruba od prosince do února) leží sníh.', 'Znak u data dole ukazuje dnešní počasí: ☀️ jasno, ⛅ polojasno, 🌦️ mrholí, 🌧️ prší, 🌨️ sněží, ❄️ leží sníh.', '<b>Sníh zpomalí auta a autobusy.</b> Na uježděném sněhu jedou asi o ' + pct(SNOW.packed) + ' pomaleji, v čerstvém až o ' + pct(SNOW.packed + SNOW.fresh) + '. Když přestane sněžit, za pár dní ho rozjezdí. O kolik je vozidlo právě zpomalené, vidíš v jeho panelu.', 'Cestující se na zdržení kvůli sněhu nezlobí, zaplatí stejně. <b>Vlakům a letadlům sníh nevadí.</b>', 'Když prší nebo sněží, je zataženo a <b>solární elektrárny</b> dávají méně proudu. Déšť sám nikoho nezpomalí.', 'V Nastavení jde vypnout <b>Roční období</b> (pořád léto) i <b>Počasí na obrazovce</b> (kapky a vločky). Je to jen vzhled, pravidla hry zůstanou stejná.', 'V Testovacím světě jsou v Nastavení navíc tlačítka 🧪, která přeskočí na další období, na déšť nebo na sněžení.']) },

  { id: 'land', menu: 'land', icon: '⛰️', title: 'Krajina a bourání', html: () =>
    ul(['<b>Zvednout</b> a <b>Snížit</b> (' + kc(COST.terra) + ' za roh): klepni blízko rohu pole.', '<b>Srovnat</b>: táhni obdélník, srovná se na výšku prvního pole.', '<b>Zasypat vodu</b> (' + kc(COST.fill) + ' za pole): táhni obdélník přes řeku nebo jezero, vznikne rovná tráva ke stavění. Pod mostem to nejde.', '<b>Vysadit stromy</b> (' + kc(COST.plant) + ' za pole): táhni obdélník, les časem vyroste.', '<b>Buldozer</b>: táhni obdélník přes silnice, koleje a les. Budovy se bourají klepnutím.', 'Terén nejde měnit pod stavbami a u vody.']) },

  { id: 'history', icon: '📰', title: 'Historie a noviny', html: () =>
    '<p>Rok trvá při rychlosti ×1 asi 12 minut. Vozidla, domy i možnosti stavby se mění podle skutečných let. Na Nový rok vyjdou <b>noviny</b>, starší čísla jsou v ☰ → Archiv novin. U vozidel v depu je karta ⓘ s historií.</p>' +
    ERAS.map(e => '<p><b>' + e.from + ' – ' + e.name + '.</b> ' + e.tone + '</p>').join('') },

  { id: 'settings', icon: '⚙️', title: 'Ukládání a nastavení', html: () =>
    ul(['<b>Ukládání:</b> ☰ → Uložit hru, ' + SLOTS + ' pozice. Hra se navíc <b>sama uloží každý Nový rok</b> do zvláštní pozice Automaticky (vypneš to v Nastavení; nová hra ji po prvním roce přepíše). Uložené hry zůstávají jen v tomto prohlížeči.', '<b>Hra na jiném zařízení:</b> Uložit hru → Uložit do souboru (v telefonu i Poslat jinam) a na druhém zařízení Nahrát hru → Nahrát ze souboru.', '<b>Průhlednost:</b> tlačítko 🏠 na dolní liště nebo klávesa X. Horní řada zprůhlední popisky, stromy, domy, podniky, nádraží, mosty nebo vedení, spodní řada „skrýt“ je úplně schová. Ve městě pak vidíš silnice za domy a snadno postavíš zastávku.', '<b>Hodnocení od města</b> (klepni na dům): zlepšuje ho vožení lidí a zboží a sázení stromů u města, zhoršuje kácení lesa a bourání domů. Od hodnocení ' + RATING.demolish + ' (Dobré) můžeš nástrojem Zbourat domy vykoupit; čím větší dům, tím dražší a tím víc hodnocení klesne. Kostel zbourat nejde.', '<b>Tlačítka u města</b> (klepni na dům): <b>🌳 Vysadit stromy</b> pomůže jen do hodnocení ' + (RATING.demolish + 50) + '. <b>🤝 Podplatit město</b> přidá ' + RATING.bribe + ', ale s pravděpodobností ' + pct(RATING.caught) + ' to praskne a hodnocení spadne na −200 (další pokus až za ' + RATING.bribeWait + ' dní). <b>⚖️ Vyvlastnit</b> jde dům i se špatným hodnocením, za ' + RATING.seize + 'násobek ceny výkupu.', 'Kde něco zbouráš, tam město <b>rok nic nepostaví</b>.', '<b>Když se hra trhá:</b> v Nastavení sniž Kvalitu grafiky, přepni Vlaky na kreslené a vypni Počasí na obrazovce.', '<b>Vlaky:</b> 3D model mají všechny lokomotivy a vagóny. Když telefon 3D nezvládá, přepni je v Nastavení na kreslené.', '<b>Zvuky:</b> v Nastavení je vypneš, změníš hlasitost nebo přepneš z nahrávek na jednoduché (počítačem vytvořené; hodí se na pomalé připojení). Slyšíš to, co je poblízku středu obrazovky: vlaky, auta, letadla, závory, podniky, les, vodu i město. Čím blíž si mapu přiblížíš, tím hlasitěji.', ...(hasMusic() ? ['<b>Hudba:</b> v Nastavení ji zapneš nebo vypneš, má vlastní hlasitost a tlačítko Další skladba.'] : []), '<b>Testovací svět</b> (Nová hra) má postavené skoro všechno, hodí se na vyzkoušení. Rok si vybereš.', '<b>3D svět (beta)</b> ukazuje 3D modely vlaků, domů a stromů.', 'Co se změnilo v poslední verzi, je v Nastavení → Co je nového.']) },
];

const el = id => document.getElementById(id);
let current = 'start', wasPaused = false;
export const helpOpen = () => el('hl').style.display === 'flex';
// Otevře nápovědu; topic = id kapitoly nebo klíč nabídky (roads, rails, …), bez něj naposledy čtená kapitola. Hra po dobu čtení stojí.
export function openHelp(topic) {
  if (!helpOpen()) { wasPaused = state.paused; state.paused = true; }
  const t = topic && HELP.find(q => q.menu === topic || q.id === topic); if (t) current = t.id;
  el('hl').style.display = 'flex'; render();
}
export function closeHelp() { if (!helpOpen()) return; el('hl').style.display = 'none'; state.paused = wasPaused; }
function render() {
  const box = el('hl'), nav = document.createElement('div'), body = document.createElement('div'), t = HELP.find(q => q.id === current), old = box.querySelector('.hnav'), keep = old ? [old.scrollLeft, old.scrollTop] : [0, 0];
  nav.className = 'hnav'; body.className = 'hbody'; box.replaceChildren(nav, body);
  const add = (html, fn, cls) => { const b = document.createElement('button'); b.innerHTML = html; if (cls) b.className = cls; b.addEventListener('click', fn); nav.appendChild(b); return b; };
  add('✕ Zavřít', closeHelp, 'hx');
  HELP.forEach(q => add('<span>' + q.icon + '</span> ' + q.title, () => { current = q.id; render(); }, q.id === current ? 'on' : ''));
  body.innerHTML = '<h2>' + t.icon + ' ' + t.title + '</h2>' + t.html();
  [nav.scrollLeft, nav.scrollTop] = keep; const on = nav.querySelector('.on'); on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeHelp(); });
