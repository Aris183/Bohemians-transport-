// Okno depa a okno „Nová vozidla“ podle OpenTTD.
// Depo: seznam vozidel, která jsou právě v depu nebo k němu patří (železniční depo = řádek je vlak z malých obrázků lokomotivy a vagónů).
// Nová vozidla: seznam druhů (lokomotivy a vagóny, nebo auta), podrobnosti vybraného a tlačítko Postavit. Vagón se připojí na konec vybraného vlaku v depu.
import { LOCOS, WAGONS, CARGO, COST, TRUCK_CAP, BUS_CAP, MAIL_CAP, TRUCK_SPEED, TRUCK_KMH, TRUCK_LIFE, TRAIN_RUN } from './config.js';
import { state } from './state.js';
import { running } from './economy.js';
import { buyTruck, buyPlankTruck, buyCoalTruck, buyStoneTruck, buyBrickTruck, buyGrainTruck, buyFoodTruck, buyOreTruck, buySteelTruck, buyGoodsTruck, buyWaterTruck, buyMailTruck, buyBus, buyTrain, addWagon, removeWagon, sellTruck, dispatchTruck, recallTruck,
  trucksOf, vehName, isTrain, isBus, isMail, locoOf, wagCount, maxWagons, capOf, truckStatus, currentYear, sellPrice } from './trucks.js';

let api = null;                       // { h, btn, el, say, refresh, openTruck } (z interface.js)
let selId = null, newIdx = 0, shownMoney = null;
export const initDepotUI = a => { api = a; };

const kmhOf = speed => Math.round(speed / TRUCK_SPEED * TRUCK_KMH);
const LOCO_COL = { steam: '#2f2f33', diesel: '#2f5f8a', electric: '#8a2f2f' };
const LOCO_ICON = { steam: '🚂', diesel: '🚆', electric: '🚄' };
const KIND_NAME = { steam: 'parní', diesel: 'motorová (nafta)', electric: 'elektrická' };
const wagonOfCargo = c => WAGONS.find(w => w.cargo === c) || WAGONS[0];
const cargoCol = c => c === 'mail' ? '#e0b83a' : c === 'pax' ? '#4a7fb5' : (CARGO[c] || CARGO.wood).color;
const mv = (icon, col, extra = '') => '<span class="mv' + extra + '" style="background:' + col + '">' + icon + '</span>';
// Obrázek vozidla v řádku depa: vlak = lokomotiva + vagóny, auto = jeden článek.
function stripOf(k) {
  if (isTrain(k)) return mv(LOCO_ICON[locoOf(k).kind] || '🚂', LOCO_COL[locoOf(k).kind] || '#333', ' loco') + (k.wagons || []).map(w => mv(wagonOfCargo(w.cargo).icon, cargoCol(w.cargo))).join('');
  if (isBus(k)) return mv('🚌', '#4a7fb5');
  if (isMail(k)) return mv('✉️', '#e0b83a');
  return mv(wagonOfCargo(k.cargo).icon, cargoCol(k.cargo));
}
// Podpis stavu depa: když se změní (vozidlo vyjede, vrátí se, přibude vagón), okno se překreslí.
export const depotSigOf = d => trucksOf(d).map(k => k.id + ':' + k.out + ':' + k.returning + ':' + !!k.service + ':' + wagCount(k)).join() + '|' + selId;

// Seznam druhů v okně Nová vozidla. Železniční depo: lokomotivy a vagóny; silniční: auta a autobus.
const ROAD = [
  { id: 'wood',   icon: '🪵', name: 'Nákladní auto – dřevo',  buy: buyTruck,      price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z lesní těžby do pily' },
  { id: 'coal',   icon: '⚫', name: 'Nákladní auto – uhlí',   buy: buyCoalTruck,  price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z dolu do elektrárny' },
  { id: 'stone',  icon: '🪨', name: 'Nákladní auto – kámen',  buy: buyStoneTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z lomu do cihelny' },
  { id: 'bricks', icon: '🧱', name: 'Nákladní auto – cihly',  buy: buyBrickTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z cihelny do města' },
  { id: 'grain',  icon: '🌾', name: 'Nákladní auto – obilí',  buy: buyGrainTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z farmy do mlýna' },
  { id: 'water',  icon: '💧', name: 'Nákladní auto – voda',   buy: buyWaterTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'ze studny do vodojemu' },
  { id: 'food',   icon: '🍞', name: 'Nákladní auto – jídlo',  buy: buyFoodTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z mlýna do města' },
  { id: 'ore',    icon: '🟤', name: 'Nákladní auto – ruda',   buy: buyOreTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'ze železného dolu do hutě' },
  { id: 'steel',  icon: '🔩', name: 'Nákladní auto – ocel',   buy: buySteelTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z hutě do továrny' },
  { id: 'goods',  icon: '📦', name: 'Nákladní auto – výrobky', buy: buyGoodsTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z továrny do města' },
  { id: 'planks', icon: '📦', name: 'Nákladní auto – prkna',  buy: buyPlankTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z pily do města' },
  { id: 'mail',   icon: '✉️', name: 'Poštovní auto',          buy: buyMailTruck,  price: () => COST.truck, cap: MAIL_CAP + ' ks pošty', route: 'mezi městy (pošta z osobních zastávek)' },
  { id: 'bus',    icon: '🚌', name: 'Autobus',                buy: buyBus,        price: () => COST.bus,   cap: BUS_CAP + ' míst', route: 'mezi městy (cestující)' },
];
function listFor(depot) {
  if (!depot.rail) return ROAD.map(r => ({ kind: 'road', r, name: r.name, icon: r.icon, price: r.price(), ok: true }));
  const year = currentYear();
  return [{ head: 'Lokomotivy' }, ...LOCOS.map(l => ({ kind: 'loco', l, name: l.name, icon: LOCO_ICON[l.kind], price: l.cost, ok: year >= l.year, note: year < l.year ? 'od roku ' + l.year : kmhOf(l.speed) + ' km/h' })),
    { head: 'Vagóny' }, ...WAGONS.map(w => ({ kind: 'wagon', w, name: w.name, icon: w.icon, price: w.cost, ok: true, note: w.cap + ' ' + (w.cargo === 'pax' ? 'míst' : 'ks') }))];
}
const isItem = e => !e.head;

// Který vlak dostane nový vagón: vybraný v depu, jinak poslední koupený v depu.
function wagonTarget(depot) {
  const inside = trucksOf(depot).filter(k => isTrain(k) && !k.out);
  return inside.find(k => k.id === selId) || inside[inside.length - 1] || null;
}

// ---- okno depa (obsah do panelu bp) ----
export function buildDepot(depot, bp, title) {
  const { h, btn } = api, mine = trucksOf(depot), inside = mine.filter(k => !k.out);
  if (selId !== null && !mine.some(k => k.id === selId)) selId = null;
  bp.appendChild(h('div', '<small>Vozidel: ' + mine.length + ' · v depu ' + inside.length + '</small>', 'full'));
  const list = h('div', '', 'full dlist');
  if (!mine.length) list.appendChild(h('div', '<small>Depo je prázdné. Klepni na <b>Nové vozidlo</b> a kup ' + (depot.rail ? 'lokomotivu a vagóny.' : 'první auto.') + '</small>', 'dempty'));
  mine.forEach(k => {
    const row = h('div', '', 'drow' + (k.id === selId ? ' sel' : '') + (k.out ? ' away' : ''));
    row.innerHTML = '<span class="dstrip">' + stripOf(k) + '</span><span class="dname"><b>' + vehName(k) + '</b><small>' + (k.out ? (k.returning ? 'vrací se' : 'na cestě') : isTrain(k) ? 'v depu · vagónů ' + wagCount(k) + '/' + locoOf(k).power : 'v depu') + '</small></span>';
    row.addEventListener('click', () => { selId = k.id === selId ? null : k.id; api.refresh(); });
    list.appendChild(row);
  });
  bp.appendChild(list);
  const sel = mine.find(k => k.id === selId), row1 = h('div', '', 'orow dbtn');
  row1.appendChild(btn('➕ Nové vozidlo', () => { openNew(depot); }, 'ok'));
  if (inside.length) row1.appendChild(btn('🟢 Vyslat vše', () => { inside.forEach(dispatchTruck); api.refresh(); }));
  if (mine.some(k => k.out && !k.returning)) row1.appendChild(btn('🔴 Vše do depa', () => { mine.filter(k => k.out).forEach(recallTruck); api.refresh(); }));
  bp.appendChild(row1);
  if (sel) {
    const r = h('div', '', 'orow dbtn');
    r.appendChild(h('small', '<b>' + vehName(sel) + '</b> · ' + truckStatus(sel), 'dsel'));
    bp.appendChild(r);
    const r2 = h('div', '', 'orow dbtn');
    if (!sel.out) r2.appendChild(btn('▶ Vyslat', () => { api.say(dispatchTruck(sel)); api.refresh(); }));
    else if (!sel.returning) r2.appendChild(btn('⏹ Do depa', () => { recallTruck(sel); api.refresh(); }));
    r2.appendChild(btn('⚙ Trasa', () => { api.openTruck(sel); }));
    if (!sel.out && isTrain(sel) && wagCount(sel)) r2.appendChild(btn('➖ Vagón', () => { api.say(removeWagon(sel)); api.refresh(); }));
    if (!sel.out) r2.appendChild(btn('💰 Prodat (' + sellPrice(sel) + ')', () => { api.say(sellTruck(sel)); selId = null; api.refresh(); }));
    bp.appendChild(r2);
  }
  if (newOpen()) renderNew(depot);   // okno Nová vozidla ukazuje aktuální cíl vagónu a peníze
}

// ---- okno Nová vozidla ----
export function closeNew() { const nv = api && api.el('nv'); if (nv) nv.style.display = 'none'; }
export const newOpen = () => api && api.el('nv').style.display === 'flex';
export function openNew(depot) { const nv = api.el('nv'); if (nv.style.display === 'flex' && nv.dataset.d === depot.x + ',' + depot.y) { closeNew(); return; } nv.dataset.d = depot.x + ',' + depot.y; renderNew(depot); }
// Obnoví okno, když se změnily peníze (tlačítko Postavit se zapne nebo vypne).
export function refreshNew(depot) { if (newOpen() && state.money !== shownMoney) renderNew(depot); }
function renderNew(depot) {
  const { h, btn, el } = api, nv = el('nv'), items = listFor(depot); shownMoney = state.money;
  if (!items[newIdx] || !isItem(items[newIdx])) newIdx = items.findIndex(isItem);
  nv.replaceChildren();
  const top = h('div', '', 'orow'); top.appendChild(h('span', '<b>Nová vozidla</b> <small>· ' + (depot.rail ? 'železniční depo' : 'depo') + '</small>')); top.appendChild(btn('✕', closeNew)); nv.appendChild(top);
  const list = h('div', '', 'full nvlist');
  items.forEach((e, i) => {
    if (e.head) { list.appendChild(h('div', e.head, 'nvhead')); return; }
    const r = h('div', '<span class="nvic">' + e.icon + '</span><span class="nvn">' + e.name + '</span><small>' + (e.note || '') + '</small>', 'nvrow' + (i === newIdx ? ' sel' : '') + (e.ok ? '' : ' off'));
    r.addEventListener('click', () => { newIdx = i; renderNew(depot); }); list.appendChild(r);
  });
  nv.appendChild(list);
  const e = items[newIdx], r = running(), det = h('div', '', 'full nvdet');
  nv.appendChild(det);
  let label = 'Postavit', msg = '', can = state.money >= e.price && e.ok, act;
  if (e.kind === 'road') {
    det.innerHTML = '<b>' + e.name + '</b><br>Cena: <b>' + e.price + ' Kč</b> · Rychlost: ' + TRUCK_KMH + ' km/h<br>Kapacita: ' + e.r.cap + '<br>Provoz: ' + r.truck + ' Kč/měs.' + (r.perTile ? ' + ' + r.perTile + ' Kč/pole' : '') + ' · životnost ' + TRUCK_LIFE + ' let<br><small>Jezdí ' + e.r.route + '.</small>';
    act = () => e.r.buy(depot);
  } else if (e.kind === 'loco') {
    const l = e.l;
    det.innerHTML = '<b>' + l.name + '</b> (' + KIND_NAME[l.kind] + ')<br>Cena: <b>' + l.cost + ' Kč</b> · Rychlost: ' + kmhOf(l.speed) + ' km/h<br>Tažná síla: až ' + l.power + ' vagónů<br>Provoz: ' + Math.round(r.truck * TRAIN_RUN.base * l.run) + ' Kč/měs. (+ ' + (r.truck * TRAIN_RUN.perWagon) + ' za vagón)<br><small>' + (e.ok ? 'Lokomotiva se objeví v depu; vagóny pak přidáš vedle.' : 'Prodává se od roku ' + l.year + '.') + '</small>';
    label = 'Postavit lokomotivu'; act = () => buyTrain(depot, l.id, []);
  } else {
    const w = e.w, tg = wagonTarget(depot);
    det.innerHTML = '<b>' + w.name + '</b><br>Cena: <b>' + w.cost + ' Kč</b> · Kapacita: ' + w.cap + (w.cargo === 'pax' ? ' míst' : ' ks') + '<br><small>' + (tg ? 'Připojí se na konec vlaku <b>' + tg.id + '</b> (' + wagCount(tg) + '/' + locoOf(tg).power + ').' : 'Nejdřív postav lokomotivu, vagón se připojí k ní.') + '</small>';
    label = 'Postavit vagón'; can = can && !!tg; act = () => { const t = wagonTarget(depot); if (!t) return 'Nejdřív postav lokomotivu v depu.'; selId = t.id; return addWagon(t, w.id); };
  }
  const go = btn(label + ' (' + e.price + ' Kč)', () => { const m = act(); api.say(m); if (e.kind === 'loco' && /koupen/.test(m)) { const t = trucksOf(depot).filter(isTrain); if (t.length) selId = t[t.length - 1].id; } api.refresh(); }, 'ok');
  go.classList.add('wide'); go.disabled = !can; nv.appendChild(go);
  nv.style.display = 'flex';
}
