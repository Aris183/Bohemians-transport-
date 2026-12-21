// Horní lišta, tlačítka dole (hlavní nabídka a podnabídka Cesty), panel náhledu stavby, panely nahoře (budova, auto, banka, výběr mostu).
import { TW, TH, econ, COST, DEMOLISH_COST, START_YEAR, TRAIN_RUN, WAGON_CAP, LOCOS, WAGONS, TRUCK_SPEED, TRUCK_KMH, TRUCK_CAP, TRUCK_LIFE, BUS_CAP, MAIL_CAP, SERVICE_AT, LOAN, RATE, HOLE_DAMAGE, B, bridgeType, INDUSTRY_LEVELS, upgradeCost, REGROW_DAYS, SHAFT_RESERVE, shaftCost, industryOfCode } from './config.js';
import { state } from './state.js';
import { stationIcon, toolIcon } from './icons.js';
import { settings } from './settings.js';
import { buyTruck, buyBus, buyPlankTruck, buyCoalTruck, buyStoneTruck, buyBrickTruck, buyMailTruck, isMail, buyTrain, addWagon, removeWagon, maxWagons, currentYear, locoOf, wagonOf, isTrain, isPax, wagCount, trainLoad, trainStatus, capOf, isBus, isPlanks, townOfStop, vehName, sellPrice, busRouteProblem, stationTown, sellTruck, dispatchTruck, recallTruck, trucksOf, depotAt, resolveOrders, cycleOrder, truckStatus, stationById, truckAge, truckKmh, isOld, sendToService } from './trucks.js';
import { rotateGhost, rotateDepot, moveGhost, confirmGhost, cancelGhost, upgradeIndustry, plantForest, digShaft, buildingInfo, buildBridge, fields, repairHole } from './buildings.js';
import { borrow, repay, monthlyInterest, running, truckMonthCost, roadMonthCost } from './economy.js';
import { cycleSpeed } from './gameLoop.js';
import { cam } from './camera.js';
import { FIN_INCOME, FIN_EXPENSE, sumOf } from './finance.js';
import { townById } from './passengers.js';

const el = id => document.getElementById(id);
const h = (tag, html, cls) => { const e = document.createElement(tag); if (html !== undefined) e.innerHTML = html; if (cls) e.className = cls; return e; };
const btn = (text, fn, cls) => { const b = h('button', text, cls); b.addEventListener('click', fn); return b; };
const IDLE_TEXT = 'Táhni prstem pro posun, dva prsty pro přiblížení.';
// Nástroje (klíč = state.mode) a nabídky dolní lišty. Položka 'menu:xxx' přepne na jinou nabídku.
const TOOLS = {   // [ikona, název, malý popisek]
  road: ['🛣️', 'Silnice', 'rovná čára'], rail: ['🚆', 'Koleje', 'rovná čára'], railDepot: ['🏭', 'Žel. depo', 'u koleje'], railStation: ['🚉', 'Nádraží', 'po koleji'], bridge: ['🌉', 'Most', 'přes vodu'], railBridge: ['🌉', 'Žel. most', 'přes vodu'], tunnel: ['⛰️', 'Tunel', 'pod kopcem'], railTunnel: ['⛰️', 'Žel. tunel', 'pod kopcem'], depot: ['🏠', 'Depo', 'u silnice'], bulldoze: ['🚜', 'Buldozer', 'bourání'], plant: ['🌲', 'Vysadit stromy', 'tažením plochy'],
  raise: ['⬆️', 'Zvednout', 'roh pole'], lower: ['⬇️', 'Snížit', 'roh pole'], level: ['▬', 'Srovnat', 'obdélník'],
  stGoods: ['🚚', 'Nákladní zastávka', ''], stPax: ['🚌', 'Osobní zastávka', ''],
  stop: ['🚚', 'Nákl. průjezdná', 'na silnici'], station: ['🚚', 'Nákl. u cesty', 'vedle silnice'], paxStop: ['🚌', 'Osob. průjezdná', 'na silnici'], paxStation: ['🚌', 'Osob. u cesty', 'vedle silnice'],
};
// Tlačítko lišty: velká ikona, název a malý popisek (ceny jsou v nápovědě po výběru nástroje, ne na tlačítku).
const barLabel = (icon, name, desc) => '<span class="ti">' + icon + '</span><span class="tn">' + name + '</span>' + (desc ? '<span class="td">' + desc + '</span>' : '');
const MENUS = {
  main: [['menu:roads', '🛣️', 'Silnice', 'cesty, mosty, zastávky'], ['menu:rails', '🚆', 'Železnice', 'koleje, nádraží, depo'], ['menu:land', '⛰️', 'Krajina', 'terén a bourání'], ['fleet', '📊', 'Přehled', 'vozidla a finance']],
  land: ['raise', 'lower', 'level', 'plant', 'bulldoze', ['menu:main', '◀', 'Zpět']],
  roads: ['road', 'bridge', 'tunnel', 'stGoods', 'stPax', 'depot', 'bulldoze', ['menu:main', '◀', 'Zpět']],
  rails: ['rail', 'railBridge', 'railTunnel', 'railStation', 'railDepot', 'bulldoze', ['menu:main', '◀', 'Zpět']],
};
const menuHelp = () => ({
  main: IDLE_TEXT, roads: 'Silnice, mosty, tunely, zastávky (všechny 1×1: průjezdná na silnici, nebo vedle cesty) a depo (1×1). 🚜 Buldozer je i tady, když se spleteš. Klepnutím na zapnutý nástroj ho zase vypneš.',
  land: 'Úprava terénu, ' + COST.terra + ' Kč za každý změněný roh (nejde pod budovami, silnicemi, mosty ani u vody), a buldozer na bourání.',
  rails: 'Koleje, železniční depo a nádraží. Nejdřív postav koleje, na nich <b>nádraží</b> (1 pole na rovné koleji) a vedle nich <b>depo</b>, napojené kolejí. 🚜 Buldozer je po ruce i tady.',
});
const modeHelp = () => ({
  stop: 'Klepni na <b>rovnou silnici</b> nejdál 3 pole od lesní těžby nebo pily. Náhled pak šipkami doladíš.',
  station: 'Klepni na <b>volnou trávu vedle silnice</b> (1×1) nejdál 3 pole od lesní těžby nebo pily. Auto do ní zajede z cesty a otočí se. Náhled pak šipkami doladíš.',
  paxStation: 'Klepni na <b>volnou trávu vedle silnice</b> (1×1) ve městě. Cestující chodí z domů do 3 polí (modrá plocha v náhledu). Auto do ní zajede z cesty a otočí se. Náhled pak šipkami doladíš.',
  paxStop: 'Klepni na <b>rovnou silnici</b> ve městě. Cestující chodí z domů do 3 polí (modrá plocha v náhledu). Náhled pak šipkami doladíš.',
  railDepot: 'Klepni na <b>trávu</b> (1×1) vedle koleje, kde má stát železniční depo. Napoj ho kolejí. Náhled pak šipkami doladíš.',
  railStation: 'Táhni jedním prstem <b>po rovné koleji nebo po volné trávě</b> (kolej se tam položí sama): tolik polí, jak dlouhé má být nádraží (' + COST.railStation + ' Kč za pole, aspoň 2). Je <b>společné</b> pro zboží, cestující i poštu: co se naloží, určují vagóny vlaku a to, co je nádraží blízko (les, pila, důl, elektrárna do 3 polí; domy do 3 polí). Vlak se vejde celý: lokomotiva + vagóny = délka nádraží.',
  depot: 'Klepni na <b>trávu</b> (1×1) vedle silnice, kde má stát depo. Náhled pak šipkami doladíš.',
  road: 'Táhni jedním prstem: vytyčíš <b>rovnou čáru</b> silnice (' + COST.road + ' Kč za pole), postaví se po puštění prstu. Mapu posouváš <b>dvěma prsty</b>.',
  rail: 'Táhni jedním prstem: vytyčíš <b>rovnou čáru</b> kolejí (' + COST.rail + ' Kč za pole, les +' + DEMOLISH_COST.forest + ' Kč). Přes <b>rovnou silnici</b> vznikne přejezd (táhni kolmo na silnici). Zatím po nich nic nejezdí, přijdou depo a vlak.',
  railBridge: 'Táhni jedním prstem od <b>trávy</b> (nebo koleje) přes vodu nebo údolí na druhou stranu. Po puštění vybereš typ mostu (stejné jako u silnic); na mostovce jsou koleje. Konce mostu dostanou kousek koleje, napojíš je později.',
  bridge: 'Táhni jedním prstem od <b>trávy</b> přes vodu nebo údolí na <b>trávu</b> na druhé straně (přes souš musí mít konce rovinu ve stejné výšce). Po puštění vybereš typ mostu. Mapu posouváš <b>dvěma prsty</b>.',
  tunnel: 'Táhni jedním prstem <b>rovnou čáru</b> od úpatí kopce přes kopec na druhou stranu (' + COST.tunnel + ' Kč za pole, délka bez omezení). Nad tunelem pak nejde stavět ani upravovat terén. Mapu posouváš <b>dvěma prsty</b>.',
  railTunnel: 'Táhni jedním prstem <b>rovnou čáru</b> od úpatí kopce přes kopec na druhou stranu (' + COST.railTunnel + ' Kč za pole, délka bez omezení). Mapu posouváš <b>dvěma prsty</b>.',
  raise: 'Klepni na pole blízko <b>rohu</b>, který chceš zvednout (' + COST.terra + ' Kč za roh; okolí se dorovná). Mapu posouváš <b>dvěma prsty</b>.',
  lower: 'Klepni na pole blízko <b>rohu</b>, který chceš snížit (' + COST.terra + ' Kč za roh; okolí se dorovná). Mapu posouváš <b>dvěma prsty</b>.',
  level: 'Táhni jedním prstem: vytyčíš <b>obdélník</b>, který se srovná na výšku pole, kde jsi začal (' + COST.terra + ' Kč za roh). Mapu posouváš <b>dvěma prsty</b>.',
  plant: 'Táhni <b>obdélník</b> přes volnou trávu: na každém poli (' + COST.plant + ' Kč) vyroste po ' + REGROW_DAYS + ' dnech les. Nesází se na silnice, koleje, budovy a vodu.',
  bulldoze: 'Klepni na zastávku nebo depo, nebo <b>táhni obdélník</b> přes les (' + DEMOLISH_COST.forest + ' Kč), silnice, koleje a mosty: zbourá se všechno v označené ploše (budovy tahem ne). Mapu posouváš <b>dvěma prsty</b>.',
});
let menu = 'main';
const SPEED_LABELS = ['▶ ×1', '▶▶ ×2', '▶▶▶ ×4', '⏸'];
const btns = {};
let rotBtn, confirmBtn, shownTruck = null, shownInfo = null, shownBridge = null, shownHole = null, truckSig = '', depotSig = '';
const sigOf = k => k.id + ':' + k.out + ':' + k.returning + ':' + !!k.service;

// Datum z čísla dne (rok má 12 měsíců po 30 dnech).
export function formatDate(day) {
  const yr = START_YEAR + Math.floor(day / 360), mo = Math.floor(day % 360 / 30) + 1, dd = day % 30 + 1;
  return dd + '. ' + mo + '. ' + yr;
}

export const say = html => { el('i').innerHTML = html; };
// Nápověda se zobrazí jen když je zapnutá v Nastavení. Důležité hlášky (chyby, výsledky) jdou přes say().
export const sayHint = html => say(settings.hints ? html : '');

let shownFactor = 1;
export function refreshHud() {
  if (econ.factor !== shownFactor) { shownFactor = econ.factor; buildBar(); }   // ceny na tlačítkách se po zdražení přepíšou
  el('m').innerHTML = '<b' + (state.money < 0 ? ' class="neg"' : '') + '>' + state.money + ' Kč</b>' + (state.loan ? ' · dluh ' + state.loan : '') + ' ▾';   // v mínusu červeně
  el('d').textContent = formatDate(state.day);
  if (el('fp').style.display === 'flex' && Date.now() - fleetAt > 1500) showFleet();   // přehled vozidel se průběžně obnovuje
  if (state.truckSel) {
    if (sigOf(state.truckSel) !== truckSig) showTruck(state.truckSel);   // vlaječka se změnila (auto dojelo do depa)
    else { el('ts').innerHTML = truckStatus(state.truckSel); el('td').innerHTML = truckDetails(state.truckSel); }
  }
  if (state.infoSel) {
    const info = buildingInfo(state.infoSel);
    if (!info) { state.infoSel = null; refreshPanels(); }
    else if (isDepotBld(state.bld[state.infoSel.y][state.infoSel.x]) && depotAt(state.infoSel) && trucksOf(depotAt(state.infoSel)).map(sigOf).join() !== depotSig) showInfo();
    else if (el('bl')) el('bl').innerHTML = info.lines.join('<br>');   // u depa seznam vozidel není (panel se obnoví, když se změní vozidla)
  }
}

// Panely nahoře vlevo jsou na stejném místě, proto je otevřený vždy nejvýš jeden:
// kind = 'info' (budova o), 'truck' (auto o), 'bridge' (plán mostu o), 'loan' (banka) nebo null (zavřít vše).
export function openPanel(kind, o) {
  state.infoSel = kind === 'info' ? { x: o.x, y: o.y } : null;
  state.truckSel = kind === 'truck' ? o : null;
  state.bridgePlan = kind === 'bridge' ? o : null;
  state.holeSel = kind === 'hole' ? { x: o.x, y: o.y } : null;
  if (kind !== 'loan') el('lp').style.display = 'none';
  if (kind !== 'fleet') el('fp').style.display = 'none';
  state.redraw = true; refreshPanels();
}
// Otevře panel s informacemi o budově (o = její levý horní roh).
export function openInfo(o) { openPanel('info', o); say(''); }
// Okno „Nový vlak“ v železničním depu (jako v OpenTTD): seznam lokomotiv, seznam vagónů a počet; Postavit vlak koupí vše najednou.
// Seznamy se čtou z tabulek LOCOS a WAGONS, takže nová lokomotiva nebo vagón (třeba s další továrnou) je jen nový řádek v config.js.
const compose = { loco: 1, wagons: ['wood', 'wood', 'wood'] };
const kmhOf = speed => Math.round(speed / TRUCK_SPEED * TRUCK_KMH);
// Proužek vagónů: lokomotiva a za ní vagóny; klepnutím na vagón ho odebereš (onTap(index)).
function consistStrip(ids, onTap) {
  const strip = h('div', '', 'full strip');
  strip.appendChild(h('span', '🚂', 'car'));
  ids.forEach((id, i) => { const w = WAGONS.find(q => q.id === id) || WAGONS[0]; const c = btn(w.icon, () => onTap(i), 'car'); c.title = w.name + ' – klepnutím odebereš'; strip.appendChild(c); });
  if (!ids.length) strip.appendChild(h('small', ' zatím žádný vagón – přidej níže'));
  return strip;
}
// Tabulka „Nový model“: 1. ledna, kdy se začne prodávat nová lokomotiva (zavře se tlačítkem).
const KIND_NAME = { steam: 'parní', diesel: 'motorová (nafta)', electric: 'elektrická' };
export function showNews(locos) {
  const nw = el('nw'); if (!locos.length) return;
  nw.replaceChildren(h('h3', '📰 Rok ' + currentYear() + ': nové lokomotivy'));
  locos.forEach(l => nw.appendChild(h('div', '🚂 <b>' + l.name + '</b> – ' + KIND_NAME[l.kind] + ', ' + kmhOf(l.speed) + ' km/h, utáhne ' + l.power + ' vagónů, ' + l.cost + ' Kč. Koupíš ji v železničním depu.')));
  if (locos.some(l => l.kind === 'electric')) nw.appendChild(h('div', '<small>Elektrifikace tratí zatím není, elektrická lokomotiva jezdí po obyčejných kolejích.</small>'));
  nw.appendChild(btn('OK', () => { nw.style.display = 'none'; }, 'ok'));
  nw.style.display = 'block';
}
function trainShop(depot) {
  const year = currentYear(), run = running();
  if (!LOCOS.some(l => l.id === compose.loco && year >= l.year)) compose.loco = (LOCOS.find(l => year >= l.year) || LOCOS[0]).id;
  const loco = LOCOS.find(l => l.id === compose.loco);
  compose.wagons = compose.wagons.slice(0, loco.power);
  const box = h('div', '', 'full tshop'), redo = () => { refreshHud(); showInfo(); };
  box.appendChild(h('div', '<b>Nový vlak</b> <small>(vyber lokomotivu, pak přidávej vagóny; klepnutím na vagón ho odebereš)</small>', 'full'));
  LOCOS.forEach(l => {
    const b = btn('', () => { compose.loco = l.id; showInfo(); }, l.id === compose.loco ? 'on' : '');
    b.innerHTML = '🚂 <b>' + l.name + '</b> · ' + (year < l.year ? 'od roku ' + l.year : kmhOf(l.speed) + ' km/h · až ' + l.power + ' vag.');
    b.disabled = year < l.year; box.appendChild(b);
  });
  box.appendChild(consistStrip(compose.wagons, i => { compose.wagons.splice(i, 1); showInfo(); }));
  const addRow = h('div', '', 'orow');
  WAGONS.forEach(w => {
    const b = btn('', () => { if (compose.wagons.length < loco.power) compose.wagons.push(w.id); showInfo(); });
    b.innerHTML = '➕ ' + w.icon + ' <b>' + w.name.replace(/^Vagón na |^Osobní vagón$|^Poštovní vagón$/, m => m === 'Osobní vagón' ? 'Osobní' : m === 'Poštovní vagón' ? 'Pošta' : '') + '</b>';
    b.disabled = compose.wagons.length >= loco.power; b.title = w.name + ' · ' + w.cap; addRow.appendChild(b);
  });
  box.appendChild(addRow);
  const n = compose.wagons.length, cost = compose.wagons.reduce((a, id) => a + WAGONS.find(w => w.id === id).cost, 0), total = loco.cost + cost;
  const cap = compose.wagons.reduce((a, id) => a + WAGONS.find(w => w.id === id).cap, 0);
  box.appendChild(h('div', '<small>Vagónů ' + n + '/' + loco.power + ' · kapacita ' + cap + ' · provoz ' + Math.round(run.truck * (TRAIN_RUN.base * loco.run + TRAIN_RUN.perWagon * n)) + ' Kč/měs. · cena: lokomotiva ' + loco.cost + ' + vagóny ' + cost + ' = <b>' + total + ' Kč</b></small>', 'full'));
  const go = btn('Postavit vlak', () => { say(buyTrain(depot, loco.id, compose.wagons)); redo(); }, 'ok');
  go.classList.add('wide'); go.disabled = state.money < total || !n; box.appendChild(go);
  return box;
}

function showInfo() {
  const bp = el('bp'), info = buildingInfo(state.infoSel);
  bp.replaceChildren();
  if (!info) { state.infoSel = null; shownInfo = null; bp.style.display = 'none'; return; }
  bp.appendChild(h('div', '<b>' + info.title + '</b>', 'full'));
  const depot = isDepotBld(state.bld[state.infoSel.y][state.infoSel.x]) ? depotAt(state.infoSel) : null;
  const l = h('div', info.lines.join('<br>'), 'full'); l.id = 'bl'; if (!depot) bp.appendChild(l);   // u depa stačí seznam vozidel níže
  const ib = state.bld[state.infoSel.y][state.infoSel.x];
  const ik = industryOfCode(ib);
  if (ik) {   // vylepšení podniku, výsadba lesa, nová šachta
    const m = state.inds[ik].find(q => q.x === state.infoSel.x && q.y === state.infoSel.y), row = h('div', '', 'full');
    if (m && (m.lv || 1) < INDUSTRY_LEVELS.length) row.appendChild(btn('⬆ Vylepšit na úroveň ' + ((m.lv || 1) + 1), () => { say(upgradeIndustry(state.infoSel) || 'Vylepšeno!'); refreshHud(); showInfo(); }, 'ok'));
    if (ib === B.LUMBER) row.appendChild(btn('🌲 Vysadit les', () => { say(plantForest(state.infoSel) || 'Vysazeno, stromky dospějí za ' + REGROW_DAYS + ' dní.'); refreshHud(); showInfo(); }));
    if (ib === B.COAL) row.appendChild(btn('⛏ Hloubit novou šachtu (+' + SHAFT_RESERVE * ((m && m.lv) || 1) + ' uhlí)', () => { say(digShaft(state.infoSel) || 'Nová šachta hotová, zásoba se doplnila.'); refreshHud(); showInfo(); }));
    bp.appendChild(row);
    const costs = [m && (m.lv || 1) < INDUSTRY_LEVELS.length ? 'vylepšení ' + upgradeCost(m) + ' Kč' : '', ib === B.LUMBER ? 'sázení ' + COST.plant + ' Kč/pole' : '', ib === B.COAL ? 'šachta ' + shaftCost() + ' Kč' : ''].filter(Boolean);
    if (costs.length) bp.appendChild(h('div', '<small>Ceny: ' + costs.join(' · ') + '</small>', 'full'));
  }
  if (depot) {
    const mine = trucksOf(depot); depotSig = mine.map(sigOf).join();
    // nabídka vozidel: jeden řádek tlačítek s cenou, podrobnosti jen jednou drobným písmem
    const r = running();
    const shop = h('div', '', 'shop');
    if (depot.rail) bp.appendChild(trainShop(depot));
    else [['🚚 Dřevo', COST.truck, buyTruck, TRUCK_CAP + ' ks', 'Nákladní auto na dřevo (z lesa do pily)'],
     ['⚫ Uhlí', COST.truck, buyCoalTruck, TRUCK_CAP + ' ks', 'Nákladní auto na uhlí (z dolu do elektrárny)'],
     ['🪨 Kámen', COST.truck, buyStoneTruck, TRUCK_CAP + ' ks', 'Nákladní auto na kámen (z lomu do cihelny)'],
     ['🧱 Cihly', COST.truck, buyBrickTruck, TRUCK_CAP + ' ks', 'Nákladní auto na cihly (z cihelny do města)'],
     ['🚛 Prkna', COST.truck, buyPlankTruck, TRUCK_CAP + ' ks', 'Nákladní auto na prkna (z pily do města)'],
     ['✉️ Pošta', COST.truck, buyMailTruck, MAIL_CAP + ' ks', 'Poštovní auto mezi městy (pošta z osobních zastávek)'],
     ['🚌 Autobus', COST.bus, buyBus, BUS_CAP + ' míst', 'Autobus mezi městy']].forEach(([name, price, buy, cap, tip]) => {
      const b = btn('', () => { say(buy(depot)); refreshHud(); showInfo(); }, 'ok');
      b.innerHTML = name + '<br><small>' + cap + '</small>'; b.title = tip; b.disabled = state.money < price; shop.appendChild(b);
    });
    if (!depot.rail) bp.appendChild(shop);
    bp.appendChild(h('div', '<small>Cena ' + (depot.rail ? 'viz sestava' : 'auta ' + COST.truck + ' Kč, autobusu ' + COST.bus + ' Kč') + ' · provoz ' + (depot.rail ? 'podle lokomotivy (v seznamu), každý vagón +' + r.truck * TRAIN_RUN.perWagon + ' Kč' : r.truck + ' Kč/měs.') + (r.perTile ? ' + ' + r.perTile + ' Kč/pole' : '') + ' · životnost ' + years(TRUCK_LIFE) + '</small>', 'full'));
    if (mine.length) {   // seznam všech vozidel je v tlačítku Vozidla; v depu jen počty a hromadné příkazy
      const inside = mine.filter(k => !k.out).length, head = h('div', '', 'orow small');
      head.appendChild(h('span', '<b>Vozidla tohoto depa: ' + mine.length + '</b> <small>(v depu ' + inside + ') · seznam a zisk v 🚚 Vozidla</small>'));
      bp.appendChild(head);
      const row = h('div', '', 'orow');
      if (inside) row.appendChild(btn('🟢 Vyslat vše', () => { mine.filter(k => !k.out).forEach(dispatchTruck); refreshHud(); showInfo(); }));
      if (mine.some(k => k.out && !k.returning)) row.appendChild(btn('🔴 Vše do depa', () => { mine.filter(k => k.out).forEach(recallTruck); refreshHud(); showInfo(); }));
      bp.appendChild(row);
    }
  }
  if (depot) bp.appendChild(btn('↻ Otočit vrata', () => { say(rotateDepot(state.infoSel)); refreshButtons(); showInfo(); }));
  bp.appendChild(btn('Zavřít', () => { state.infoSel = null; state.redraw = true; refreshPanels(); }));
  bp.style.display = 'flex';
}

export function refreshButtons() { for (const k in btns) btns[k].className = k === state.mode || k === stGroup ? 'on' : ''; for (const k in catBtns) catBtns[k].className = k === menu ? 'on' : ''; }

// Zapne nástroj key (null = vypne). Klepnutí na už zapnutý nástroj ho vypne (to řeší volající).
function selectTool(key, keep) {
  cancelGhost();
  stGroup = keep ? stGroup : groupOf(key); showStationPanel();   // zruší i náhled stavby a nastaví mode = null
  state.mode = key; state.sel = null; state.infoSel = null; state.bridgePlan = null; state.redraw = true;
  refreshButtons(); refreshPanels();
  if (stGroup) showStationPanel();
  sayHint(key ? modeHelp()[key] : menuHelp()[menu]);
}
// Postaví dolní lištu podle aktuální nabídky (hlavní nebo Cesty).
// Ikona nástroje na stavební liště (bez popisků): [ikona, malý znak v rohu pro rozlišení podobných nástrojů].
const TB_ICON = { stop: ['🚚', '↔'], station: ['🚚', '⌂'], paxStop: ['🚌', '↔'], paxStation: ['🚌', '⌂'], railBridge: ['🌉', '🚆'], railTunnel: ['⛰️', '🚆'], depot: ['🏠', ''], railDepot: ['🏭', ''], level: ['▬', ''] };
const catBtns = {};
// Zastávky: v liště jen dvě položky; po klepnutí vyjede panel s obrázky variant (průjezdná na silnici / u cesty vedle silnice).
const ST_GROUPS = {
  stGoods: { pax: false, variants: [['stop', 'through', 'Průjezdná', 'na rovné silnici'], ['station', 'bay', 'U cesty', 'vedle silnice, auto zajede a otočí se']], sum: ['dřevo, uhlí a prkna podle podniků a domů v dosahu', 'nakládku a vykládku zboží'] },
  stPax: { pax: true, variants: [['paxStop', 'through', 'Průjezdná', 'na rovné silnici'], ['paxStation', 'bay', 'U cesty', 'vedle silnice, auto zajede a otočí se']], sum: ['cestující z domů v dosahu (město)', 'nástup, výstup cestujících a poštu'] },
};
let stGroup = null;
const groupOf = mode => Object.keys(ST_GROUPS).find(k => ST_GROUPS[k].variants.some(v => v[0] === mode)) || null;
function showStationPanel() {
  const p = el('stp'); p.replaceChildren();
  if (!stGroup) { p.style.display = 'none'; return; }
  const G = ST_GROUPS[stGroup];
  p.appendChild(h('div', '<b>' + TOOLS[stGroup][1] + '</b>', 'full'));
  const row = h('div', '', 'sprow');
  G.variants.forEach(([mode, kind, name, desc]) => {
    const b = h('button', '', state.mode === mode ? 'on' : ''); b.appendChild(stationIcon(kind, G.pax)); b.appendChild(h('span', '<b>' + name + '</b><small>' + desc + '</small>', 'splbl'));
    b.addEventListener('click', () => { selectTool(state.mode === mode ? null : mode, true); }); row.appendChild(b);
  });
  p.appendChild(row);
  const tg = h('div', '<span>Zvýraznění dosahu</span>', 'sptg');
  [['Vypnuto', false], ['Zapnuto', true]].forEach(([t, v]) => { const b = btn(t, () => { state.reachOn = v; showStationPanel(); state.redraw = true; }, (state.reachOn !== false) === v ? 'on' : ''); tg.appendChild(b); });
  p.appendChild(tg);
  p.appendChild(h('div', '<b>Přijímá:</b> ' + G.sum[0] + '<br><b>Poskytuje:</b> ' + G.sum[1] + '', 'full small'));
  p.style.display = 'flex';
}
// Pravý sloupec má vždy hlavní nabídku; po klepnutí na Silnice / Železnice / Krajina vyjede vlevo od něj řada ikon nástrojů (bez popisků, název je v nápovědě dole).
function buildBar() {
  const bar = el('bar'), tb = el('tb'); bar.replaceChildren(); tb.replaceChildren();
  for (const k in btns) delete btns[k]; for (const k in catBtns) delete catBtns[k];
  MENUS.main.forEach(item => {
    const [act, icon, name, desc] = item;
    if (act === 'fleet') bar.appendChild(btn(barLabel(icon, name, desc), () => { if (el('fp').style.display === 'flex') openPanel(null); else { selectTool(null); openPanel('fleet'); showFleet(); } }));
    else {
      const cat = act.slice(5), b = btn(barLabel(icon, name, desc), () => { menu = menu === cat ? 'main' : cat; selectTool(null); buildBar(); sayHint(menuHelp()[menu]); });
      catBtns[cat] = b; bar.appendChild(b);
    }
  });
  if (menu !== 'main') MENUS[menu].forEach(item => {
    if (Array.isArray(item)) return;
    const [icon, name] = TOOLS[item], ti = TB_ICON[item] || [icon, ''];
    const ic = toolIcon(item), b = btn(ic ? '' : '<span class="ti">' + ti[0] + '</span>', () => { if (ST_GROUPS[item]) { const open = stGroup === item; selectTool(null); if (!open) { stGroup = item; showStationPanel(); sayHint('Vyber variantu zastávky na panelu.'); } refreshButtons(); } else selectTool(state.mode === item ? null : item); });
    if (ic) b.appendChild(ic);
    b.title = name; b.setAttribute('aria-label', name); btns[item] = b; tb.appendChild(b);
  });
  tb.style.display = menu === 'main' || state.ghost ? 'none' : 'flex';
  refreshButtons();
}

// Přepíná, který panel je vidět: náhled stavby (místo spodních tlačítek) a panel vybraného auta.
export function refreshPanels() {
  const g = state.ghost;
  el('bar').style.display = g ? 'none' : 'flex';
  el('tb').style.display = g || menu === 'main' ? 'none' : 'flex';
  el('gp').style.display = g ? 'flex' : 'none';
  if (g) { confirmBtn.textContent = 'Potvrdit'; rotBtn.style.display = g.face >= 0 ? '' : 'none'; }
  if (state.truckSel !== shownTruck) {
    shownTruck = state.truckSel;
    if (shownTruck) showTruck(shownTruck); else el('tp').style.display = 'none';
  }
  const ik = state.infoSel ? state.infoSel.x + ',' + state.infoSel.y : null;
  if (ik !== shownInfo) { shownInfo = ik; if (ik) showInfo(); else el('bp').style.display = 'none'; }
  const hk = state.holeSel ? state.holeSel.x + ',' + state.holeSel.y : null;
  if (hk !== shownHole) { shownHole = hk; if (hk) showHole(); else el('hp').style.display = 'none'; }
  if (state.bridgePlan !== shownBridge) { shownBridge = state.bridgePlan; if (shownBridge) showBridge(); else el('brp').style.display = 'none'; }
}

// Panel výmolu: oprava za peníze.
function showHole() {
  const p = el('hp'), t = state.holeSel;
  p.replaceChildren();
  p.appendChild(h('div', '🕳️ <b>Výmol na silnici</b><br><small>Každé auto, které přes něj přejede, se poškodí o ' + HOLE_DAMAGE + ' %.</small>', 'full'));
  const b = btn('Opravit', () => { say(repairHole(t)); openPanel(null); refreshHud(); }, 'ok');
  b.disabled = state.money < COST.holeRepair;
  p.appendChild(b);
  p.appendChild(btn('Zavřít', () => openPanel(null)));
  p.style.display = 'flex';
}
// Výběr typu mostu po natažení přes vodu: každý typ s cenou; příliš dlouhý nebo drahý nejde vybrat.
function showBridge() {
  const p = el('brp'), bp = state.bridgePlan;
  p.replaceChildren();
  p.appendChild(h('div', '<b>' + (bp.rail ? 'Železniční most' : 'Most') + ' přes ' + fields(bp.len) + ' vody</b>' + (bp.ends.length ? '<br><small>v ceně je i ' + (bp.rail ? 'kolej' : 'silnice') + ' na ' + (bp.ends.length === 1 ? 'konci' : 'obou koncích') + '</small>' : ''), 'full'));
  bp.options.forEach(o => {
    const br = bridgeType(o.id), row = h('div', '', 'orow');
    const len = br.max >= 99 ? 'libovolně dlouhý' : 'nejvýš ' + fields(br.max);
    const why = !o.fits ? ' · <b>sem je krátký</b>' : state.money < o.total ? ' · <b>nemáš dost peněz</b>' : '';
    row.appendChild(h('span', br.icon + ' <b>' + br.name + '</b> · ' + o.total + ' Kč<br><small>' + len + ', ' + (br.speed < 1 ? (bp.rail ? 'vlaky jedou pomaleji' : 'auta jedou pomaleji') : 'plná rychlost') + why + '</small>'));
    const b = btn('Postavit', () => { say(buildBridge(bp, o.id)); openPanel(null); refreshHud(); }, 'ok');
    b.disabled = !o.fits || state.money < o.total;
    row.appendChild(b); p.appendChild(row);
  });
  p.appendChild(btn('Zrušit', () => { openPanel(null); sayHint(modeHelp()[bp.rail ? 'railBridge' : 'bridge']); }));
  p.style.display = 'flex';
}

// Po spuštění nové nebo načtené hry srovná celé rozhraní se stavem hry.
export function syncUI() {
  state.ghost = null; state.mode = null; state.sel = null;
  openPanel(null); menu = 'main'; buildBar();
  el('sp').textContent = SPEED_LABELS[state.speedIndex];
  refreshHud(); refreshButtons(); refreshPanels(); sayHint(IDLE_TEXT);
}

const isDepotBld = b => b === B.DEPOT || b === B.RDEPOT;
const years = n => n + (n === 1 ? ' rok' : n >= 2 && n <= 4 ? ' roky' : ' let');
// Stav auta jako barevný proužek a procenta (zelená, žlutá, červená).
function condBar(c) {
  const col = c >= 70 ? '#7ddc6f' : c >= SERVICE_AT ? '#f0d35a' : '#ff8d8d', w = Math.round(c * 0.6);
  return '<span style="display:inline-block;width:60px;height:8px;background:rgba(255,255,255,.15);border-radius:4px;vertical-align:middle">' +
    '<span style="display:block;width:' + w + 'px;height:8px;background:' + col + ';border-radius:4px"></span></span> <b>' + Math.round(c) + ' %</b>';
}
// Údaje o autě: rychlost, náklad, stáří, ujeto, provoz a výdělek (obnovuje se každou chvíli).
function truckDetails(k) {
  const r = running(), age = truckAge(k), old = isOld(k);
  return [
    (isTrain(k) ? '🚂 <b>' + truckKmh(k) + ' km/h</b> · ' + locoOf(k).name + ' · vagónů ' + wagCount(k) + '/' + maxWagons(k) + ' · naloženo ' + trainLoad(k) + '/' + capOf(k): isBus(k) ? '🚌 <b>' + truckKmh(k) + ' km/h</b> · cestujících ' + (k.load || 0) + '/' + BUS_CAP : (isMail(k) ? '✉️' : isPlanks(k) ? '🚛' : '🚚') + ' <b>' + truckKmh(k) + ' km/h</b> · náklad ' + (isMail(k) ? 'pošty ' : isPlanks(k) ? 'prken ' : '') + (k.load || 0) + '/' + TRUCK_CAP) + ' · stav ' + condBar(k.cond ?? 100),
    (old ? '⚠️ <b class="neg">' : '') + 'Stáří ' + years(age) + ' z ' + TRUCK_LIFE + (old ? ' – dosloužilé</b>' : '') + ' · poruch ' + (k.breaks || 0) +
      ' · <small>servis sám pod ' + SERVICE_AT + ' % (' + COST.service + ' Kč)</small>',
    'Ujeto ' + (k.odo || 0) + ' polí · provoz ' + r.truck + ' Kč/měs.' + (r.perTile ? ' + ' + r.perTile + ' Kč/pole' : '') + ' (tento měsíc ' + truckMonthCost(k) + ' Kč)',
    (isBus(k) || isTrain(k) ? 'Vydělal' : 'Vydělalo') + ' <b>' + (k.earned || 0) + ' Kč</b> · provoz a servis celkem ' + (k.costs || 0) + ' Kč' +
      (isPax(k) ? '<br>Převezl ' + (k.carried || 0) + (isMail(k) ? ' ks pošty' : ' lidí') + (k.lastTrip ? ' · poslední jízda: ' + k.lastTrip.n + (isMail(k) ? ' ks, ' : ' lidí, ') + k.lastTrip.days + ' d., ' + k.lastTrip.gain + ' Kč (' + k.lastTrip.pct + ' % ceny)' : '') : ''),
  ].join('<br>');
}
function showTruck(k) {
  truckSig = sigOf(k);
  const tp = el('tp'); tp.replaceChildren(); resolveOrders(k);
  tp.appendChild(h('div', '<b>' + vehName(k) + '</b> · <span id="ts"></span>', 'full'));
  const det = h('div', truckDetails(k), 'full'); det.id = 'td'; tp.appendChild(det);
  [['from', 'Odkud'], ['to', 'Kam']].forEach(([field, label]) => {
    const st = stationById(k[field]), row = h('div', '', 'orow'), t = st && isPax(k) ? townById(stationTown(st)) : st && isPlanks(k) && field === 'to' ? townOfStop(st) : null;
    row.appendChild(h('span', label + ': <b>' + (st ? st.name : 'žádná zastávka') + '</b>' + (t ? ' (' + t.name + ')' : '')));
    row.appendChild(btn('◀', () => { cycleOrder(k, field, -1); showTruck(k); }));
    row.appendChild(btn('▶', () => { cycleOrder(k, field, 1); showTruck(k); }));
    if (isPax(k) || isTrain(k) || field === 'from') {   // příkaz „plný náklad“ jako v TTD: vozidlo na zastávce čeká, dokud se nenaplní (nejezdí poloprázdné)
      const key = field === 'from' ? 'waitFrom' : 'waitTo';
      row.appendChild(btn(k[key] ? '⏳ plný náklad: ANO' : '⏳ plný náklad: NE', () => { k[key] = !k[key]; showTruck(k); }, k[key] ? 'on' : ''));
    }
    tp.appendChild(row);
  });
  if (isTrain(k)) {   // vlak: vagóny se přidávají a odebírají jen v depu
    const ws = (k.wagons || []).map(w => (WAGONS.find(q => q.cargo === w.cargo) || WAGONS[0]).id);
    tp.appendChild(h('div', '<b>Vagóny ' + wagCount(k) + '/' + maxWagons(k) + '</b> · kapacita ' + capOf(k) + (maxWagons(k) < locoOf(k).power ? ' <small>(nástupiště na trase vejde jen ' + maxWagons(k) + ')</small>' : ''), 'full'));
    tp.appendChild(consistStrip(ws, i => { say(removeWagon(k, i)); refreshHud(); showTruck(k); }));
    const addRow = h('div', '', 'orow');
    WAGONS.forEach(w => { const b = btn('➕ ' + w.icon, () => { say(addWagon(k, w.id)); refreshHud(); showTruck(k); }); b.title = w.name; b.disabled = k.out || wagCount(k) >= Math.min(maxWagons(k), locoOf(k).power); addRow.appendChild(b); });
    tp.appendChild(addRow);
    if (k.out) tp.appendChild(h('div', '<small>Vagóny jdou přidat nebo odebrat jen ve vlaku stojícím v depu. ' + (trainStatus(k) || '') + '</small>', 'full'));
  }
  if (isPax(k)) {   // autobus nebo osobní vlak: kontrola trasy a jízdné
    const bad = busRouteProblem(k), a = stationById(k.from), b = stationById(k.to);
    const dist = a && b ? Math.abs(a.x - b.x) + Math.abs(a.y - b.y) : 0;
    tp.appendChild(h('div', bad ? '⚠️ <b class="neg">' + bad + '</b>' :
      '<small>Vzdálenost ' + dist + ' polí · ' + (isMail(k) ? 'platba' : 'jízdné') + ' až ' + Math.round(isMail(k) ? RATE.mailBase + RATE.mailTile * dist : RATE.paxBase + RATE.paxTile * dist) + ' Kč za ' + (isMail(k) ? 'kus pošty' : 'člověka') + ' (při pomalé jízdě méně)</small>', 'full'));
  }
  // vlaječka: zelená = jede podle trasy, červená = stojí v depu (jedoucí auto se pošle zpět)
  if (k.out) {
    tp.appendChild(btn(k.returning ? '🔴 Vrací se do depa' : '🔴 Poslat do depa', () => { say(recallTruck(k)); showTruck(k); }, 'wide'));
    if (!k.returning && !k.service && (k.cond ?? 100) < 100) tp.appendChild(btn('🔧 Do servisu', () => { say(sendToService(k)); showTruck(k); }, 'wide'));
  }
  else {
    tp.appendChild(btn('🟢 Poslat na cestu', () => { say(dispatchTruck(k)); showTruck(k); }, 'wide ok'));
    tp.appendChild(btn((isTrain(k) ? 'Prodat vlak (+' : isBus(k) ? 'Prodat autobus (+' : 'Prodat auto (+') + sellPrice(k) + ' Kč)', () => { say(sellTruck(k)); state.truckSel = null; refreshHud(); refreshPanels(); }, 'wide'));
  }
  tp.appendChild(btn('Zavřít', () => { state.truckSel = null; state.redraw = true; refreshPanels(); }));
  tp.style.display = 'flex'; el('ts').innerHTML = truckStatus(k);
}

// Přehled všech vozidel (jako seznam vozidel v OpenTTD): filtr podle druhu, řazení, stav, stáří a zisk; „Najít“ přesune mapu k vozidlu.
let fleetFilter = 'all', fleetSort = 'id', fleetAt = 0, fleetView = 'cars';
const FLEET_KINDS = { all: ['Vše', () => true], truck: ['🚚 Nákladní', k => !isTrain(k) && !isBus(k) && !isMail(k)], bus: ['🚌 Autobusy', isBus], mail: ['✉️ Pošta', isMail], train: ['🚂 Vlaky', isTrain] };
const vehIcon = k => isTrain(k) ? '🚂' : isBus(k) ? '🚌' : isMail(k) ? '✉️' : isPlanks(k) ? '🚛' : '🚚';
const profitOf = k => (k.earned || 0) - (k.costs || 0);
function viewTabs(p) {
  const t = h('div', '', 'tabs');
  [['cars', '🚚 Vozidla'], ['money', '💶 Finance']].forEach(([key, name]) => { const b = btn(name, () => { fleetView = key; showFleet(); }); if (key === fleetView) b.className = 'on'; t.appendChild(b); });
  p.appendChild(t);
}
// Finance (jako v OpenTTD): příjmy podle druhu nákladu, výdaje podle druhu; sloupce = běžný a dva uzavřené měsíce a celkem od začátku.
function showMoney(p) {
  const f = state.fin || { cur: {}, hist: [], total: {} }, cols = [['Tento měs.', f.cur], ['Minulý', f.hist[0] || {}], ['Před 2', f.hist[1] || {}], ['Celkem', f.total]];
  const num = v => v ? (v > 0 ? '+' : '') + v : '–';
  const row = (name, vals, cls) => '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + name + '</td>' + vals.map(v => '<td class="' + (v < 0 ? 'neg' : '') + '">' + num(v) + '</td>').join('') + '</tr>';
  let t = '<table class="ft"><tr><th></th>' + cols.map(c => '<th>' + c[0] + '</th>').join('') + '</tr>';
  t += '<tr class="sec"><td colspan="5">Příjmy</td></tr>';
  FIN_INCOME.forEach(([k, n]) => { if (cols.some(c => c[1][k])) t += row(n, cols.map(c => c[1][k] || 0)); });
  t += row('<b>Příjmy celkem</b>', cols.map(c => sumOf(c[1], FIN_INCOME)), 'sum');
  t += '<tr class="sec"><td colspan="5">Výdaje</td></tr>';
  FIN_EXPENSE.forEach(([k, n]) => { if (cols.some(c => c[1][k])) t += row(n, cols.map(c => c[1][k] || 0)); });
  t += row('<b>Výdaje celkem</b>', cols.map(c => sumOf(c[1], FIN_EXPENSE)), 'sum');
  t += row('<b>Zisk</b>', cols.map(c => sumOf(c[1], FIN_INCOME) + sumOf(c[1], FIN_EXPENSE)), 'sum big') + '</table>';
  const cars = state.trucks.reduce((s, k) => s + sellPrice(k), 0), worth = state.money - state.loan + cars;
  p.appendChild(h('div', t, 'full'));
  p.appendChild(h('div', '<small>Peníze ' + state.money + ' Kč − dluh ' + state.loan + ' Kč + vozidla (prodejní cena) ' + cars + ' Kč</small><br><b>Hodnota firmy: <span class="' + (worth < 0 ? 'neg' : '') + '">' + worth + ' Kč</span></b>', 'full'));
}
function showFleet() {
  const p = el('fp'), keep = p.scrollTop; fleetAt = Date.now();
  p.replaceChildren(); viewTabs(p);
  if (fleetView === 'money') { showMoney(p); p.appendChild(btn('Zavřít', () => openPanel(null))); p.style.display = 'flex'; p.scrollTop = keep; return; }
  const all = state.trucks, list = all.filter(FLEET_KINDS[fleetFilter][1]);
  list.sort(fleetSort === 'profit' ? (a, b) => profitOf(b) - profitOf(a) : fleetSort === 'age' ? (a, b) => (a.built || 0) - (b.built || 0) : (a, b) => a.id - b.id);
  const total = all.reduce((s, k) => s + profitOf(k), 0), run = all.filter(k => k.out).length, old = all.filter(isOld).length;
  p.appendChild(h('div', '<b>🚚 Vozidla ' + all.length + '</b> <small>(na cestě ' + run + (old ? ', dosloužilých ' + old : '') + ')</small><br><small>Zisk všech celkem: <b' + (total < 0 ? ' class="neg"' : '') + '>' + total + ' Kč</b> (výdělky − provoz a opravy)</small>', 'full'));
  const tabs = h('div', '', 'tabs');
  Object.keys(FLEET_KINDS).forEach(key => { const n = all.filter(FLEET_KINDS[key][1]).length; if (key !== 'all' && !n) return; const b = btn(FLEET_KINDS[key][0] + ' ' + n, () => { fleetFilter = key; showFleet(); }); if (key === fleetFilter) b.className = 'on'; tabs.appendChild(b); });
  p.appendChild(tabs);
  const sorts = h('div', '', 'tabs'); sorts.appendChild(h('small', 'Řadit: '));
  [['id', 'číslo'], ['profit', 'zisk'], ['age', 'stáří']].forEach(([key, name]) => { const b = btn(name, () => { fleetSort = key; showFleet(); }); if (key === fleetSort) b.className = 'on'; sorts.appendChild(b); });
  p.appendChild(sorts);
  const box = h('div', '', 'fl');
  if (!list.length) box.appendChild(h('small', all.length ? 'V tomto filtru nic není.' : 'Zatím nemáš žádné vozidlo. Kup ho v depu.'));
  list.forEach(k => {
    const pr = profitOf(k), row = h('div', '', 'fr');
    row.appendChild(h('span', '<b>' + vehIcon(k) + ' ' + vehName(k) + '</b> ' + (k.out ? '🟢' : '🔴') + (k.broken > 0 ? ' 🔧' : '') + (isOld(k) ? ' ⚠️' : '') + '<br><small>' + truckStatus(k).replace(/<[^>]+>/g, '') + '</small><small>stáří ' + years(truckAge(k)) + ' · zisk <b' + (pr < 0 ? ' class="neg"' : '') + '>' + pr + ' Kč</b></small>', 'fi'));
    if (k.out) row.appendChild(btn('Najít', () => { cam.x = innerWidth / 2 - (k.x - k.y) * TW / 2 * cam.z; cam.y = innerHeight / 2 - ((k.x + k.y) * TH / 2 + TH / 2) * cam.z; state.redraw = true; openPanel('truck', k); }));
    row.appendChild(btn('Nastavit', () => openPanel('truck', k)));
    box.appendChild(row);
  });
  p.appendChild(box);
  p.appendChild(btn('Zavřít', () => openPanel(null)));
  p.style.display = 'flex'; p.scrollTop = keep;
}
function showLoan() {
  const lp = el('lp');
  lp.innerHTML = '<div style="width:100%;margin-bottom:6px">Dluh: <b>' + state.loan + ' Kč</b> · úrok 1 % měsíčně' +
    (state.loan ? ' (≈ ' + monthlyInterest() + ' Kč)' : '') + '<br>Limit půjčky: ' + LOAN.max + ' Kč' +
    '<br><small>Provoz (' + running().name + ', změníš v Nastavení): auta ' + state.trucks.reduce((a, k) => a + truckMonthCost(k), 0) + ' Kč a silnice ' + roadMonthCost() + ' Kč tento měsíc' +
    (state.lastCosts ? '; minulý měsíc auta ' + state.lastCosts.trucks + ' Kč, silnice ' + state.lastCosts.roads + ' Kč' : '') + '<br>Ceny: ' + (econ.factor >= 1.005 ? '+' + Math.round((econ.factor - 1) * 100) + ' % oproti roku ' + START_YEAR : 'jako v roce ' + START_YEAR) + ' (inflaci změníš v Nastavení)</small></div>' +
    '<button id="lb">Půjčit ' + LOAN.step + '</button><button id="lr">Splatit ' + LOAN.step + '</button><button id="lc">Zavřít</button>';
  el('lb').onclick = () => { const msg = borrow(); if (msg) say(msg); refreshHud(); showLoan(); };
  el('lr').onclick = () => { repay(); refreshHud(); showLoan(); };
  el('lc').onclick = () => { lp.style.display = 'none'; };
}

export function initUI() {
  buildBar();
  // panel náhledu: šipky (po směru os izometrické mapy) + potvrdit/zrušit
  const gp = el('gp');
  [['↖', -1, 0], ['↗', 0, -1], ['↙', 0, 1], ['↘', 1, 0]].forEach(([sym, dx, dy]) => gp.appendChild(btn(sym, () => say(moveGhost(dx, dy)), 'arrow')));
  rotBtn = btn('↻ Otočit', () => say(rotateGhost()), 'wide');
  gp.appendChild(rotBtn);
  confirmBtn = btn('Potvrdit', () => { say(confirmGhost()); refreshButtons(); refreshPanels(); }, 'wide ok');
  gp.appendChild(confirmBtn);
  gp.appendChild(btn('Zrušit', () => { cancelGhost(); refreshButtons(); refreshPanels(); sayHint(IDLE_TEXT); }, 'wide'));

  el('sp').addEventListener('click', () => { cycleSpeed(); el('sp').textContent = SPEED_LABELS[state.speedIndex]; });
  el('m').addEventListener('click', () => {
    const lp = el('lp');
    if (lp.style.display === 'flex') lp.style.display = 'none'; else { openPanel('loan'); lp.style.display = 'flex'; showLoan(); }
  });
  refreshHud();
}
