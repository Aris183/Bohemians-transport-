// Okno depa a okno „Nová vozidla“ podle OpenTTD.
// Depo: seznam vozidel, která v depu právě stojí (železniční depo = řádek je vlak z malých obrázků lokomotivy a vagónů).
// Nová vozidla: seznam druhů (lokomotivy a vagóny, nebo auta), podrobnosti vybraného a tlačítko Postavit. Vagón se připojí na konec vybraného vlaku v depu.
import { czk } from './currency.js';
import { VEHICLES, inSellout } from './eras.js';
import { planesIn } from './airtraffic.js';
import { buyHeli, helisIn } from './heli.js';
import { DAY_TICKS, HELI, LOCOS, WAGONS, CARGO, COST, TRUCK_CAP, BUS_CAP, MAIL_CAP, TRUCK_SPEED, TRUCK_KMH, TRUCK_LIFE, TRAIN_RUN } from './config.js';
import { state } from './state.js';
import { th, keyOf } from './thumbs.js';
import { keep, touching } from './keepscroll.js';
import { infoOpen } from './wins.js';
import { noTrip } from './notrip.js';
import { runningOf } from './economy.js';
import { cloneModel, cloneOther, clonePrice, cloneProblem, cloneTruck } from './clone.js';
import { evModel, isEv, depotLines, depotPower, depotFix, batIcon } from './ebus.js';
import { wagonsOn } from './import.js';
import { NO_SALE, gasNote, saleStop } from './valka.js';
import { buyShip, shipModel, buyEv, buyPlane, buyTruck, buyPlankTruck, buyCoalTruck, buyStoneTruck, buySandTruck, buyBrickTruck, buyGrainTruck, buyFoodTruck, buyOreTruck, buySteelTruck, buyGoodsTruck, buyWaterTruck, buyHopTruck, buyBeerTruck, buyWineTruck, buyMailTruck, buyBus, buyMinibus, buyTrain, addWagon, removeWagon, sellTruck, dispatchTruck,
  trucksOf, hasRoute, suggestRoute, wagonsForRoute, vehName, isTrain, isBus, isMail, locoFits, wagonFits, locoOf, wagCount, maxWagons, capOf, currentYear, sellPrice, roadModel, modelPrice, locoSold } from './trucks.js';

let api = null;                       // { h, btn, el, say, refresh, openTruck } (z interface.js)
let selId = null, newIdx = 0, shownMoney = null;
export const initDepotUI = a => { api = a; };

const kmhOf = speed => Math.round(speed / TRUCK_SPEED * TRUCK_KMH);
const LOCO_COL = { steam: '#2f2f33', diesel: '#2f5f8a', electric: '#8a2f2f', maglev: '#1c4e9c' };
const LOCO_ICON = { steam: '🚂', diesel: '🚆', electric: '🚄', maglev: '🚅' };
const KIND_NAME = { steam: 'parní', diesel: 'motorová (nafta)', electric: 'elektrická', maglev: 'maglev (vznáší se nad žlabem)' };
const wagonOfCargo = c => WAGONS.find(w => w.cargo === c) || WAGONS[0];
const cargoCol = c => c === 'mail' ? '#e0b83a' : c === 'pax' ? '#4a7fb5' : (CARGO[c] || CARGO.wood).color;
const cargoName = c => c === 'mail' ? 'pošta' : c === 'pax' ? 'osobní' : (CARGO[c] || {}).name || c;
// Jeden článek vlaku: vagón = světlá karta s ikonou a názvem nákladu pod barevným pruhem, lokomotiva = tmavá karta.
const mv = (icon, col, extra = '', label = '', pic = '') => '<span class="wg' + extra + (pic ? ' pic' : '') + '" style="--c:' + col + '"><b>' + (pic ? th(pic, icon) : icon) + '</b><small>' + label + '</small></span>';
const wagChip = (cargo, extra = '') => mv(wagonOfCargo(cargo).icon, cargoCol(cargo), extra, cargoName(cargo), 'W' + cargo);
// Obrázek vozidla v řádku depa: vlak = lokomotiva + vagóny, auto = jeden článek.
function stripOf(k) {
  const pic = keyOf(k);
  if (isTrain(k)) return mv(LOCO_ICON[locoOf(k).kind] || '🚂', LOCO_COL[locoOf(k).kind] || '#333', ' loco sm', 'loko', pic) + (k.wagons || []).map(w => wagChip(w.cargo, ' sm')).join('');
  if (k.heli) return mv('🚁', '#7a8ea8', ' sm', isMail(k) ? 'pošta' : 'vrtul.', pic);
  if (k.ship) return mv('🚢', '#2f6f9a', ' sm', isBus(k) ? 'osobní' : cargoName(k.cargo), pic);
  if (k.air) return mv('✈️', '#7a8ea8', ' sm', 'letadlo', pic);
  if (isBus(k)) return mv('🚌', '#4a7fb5', ' sm', isEv(k) ? '⚡ bus' : 'bus', pic);
  if (isMail(k)) return mv('✉️', '#e0b83a', ' sm', isEv(k) ? '⚡ pošta' : 'pošta', pic);
  return mv(wagonOfCargo(k.cargo).icon, cargoCol(k.cargo), ' sm', (isEv(k) ? '⚡ ' : '') + cargoName(k.cargo), pic);
}
// Podpis stavu depa: když se změní (vozidlo vyjede, vrátí se, přibude vagón), okno se překreslí.
export const depotSigOf = d => trucksOf(d).map(k => k.id + ':' + k.out + ':' + k.returning + ':' + !!k.service + ':' + wagCount(k) + (isEv(k) ? ':' + Math.round(k.bat * 20) + !!k.recharge : '')).join() + (d.rail || d.air || d.heli ? '' : depotPower(d)) + '|' + selId;

// Seznam druhů v okně Nová vozidla. Železniční depo: lokomotivy a vagóny; silniční: auta a autobus.
const ROAD = [
  { id: 'wood',   icon: '🪵', name: 'Nákladní auto – dřevo',  buy: buyTruck,      price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z lesní těžby do pily' },
  { id: 'coal',   icon: '⚫', name: 'Nákladní auto – uhlí',   buy: buyCoalTruck,  price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z dolu do elektrárny' },
  { id: 'stone',  icon: '🪨', name: 'Nákladní auto – kámen',  buy: buyStoneTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z lomu do cihelny' },
  { id: 'sand',   icon: '🏖️', name: 'Nákladní auto – písek',  buy: buySandTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z pískovny do cihelny' },
  { id: 'bricks', icon: '🧱', name: 'Nákladní auto – cihly',  buy: buyBrickTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z cihelny do města' },
  { id: 'grain',  icon: '🌾', name: 'Nákladní auto – obilí',  buy: buyGrainTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z farmy do mlýna nebo pivovaru' },
  { id: 'hops',   icon: '🌿', name: 'Nákladní auto – chmel',  buy: buyHopTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z chmelnice do pivovaru' },
  { id: 'beer',   icon: '🍺', name: 'Nákladní auto – pivo',   buy: buyBeerTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z pivovaru do města' },
  { id: 'wine',   icon: '🍷', name: 'Nákladní auto – víno',   buy: buyWineTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z vinohradu do města' },
  { id: 'water',  icon: '💧', name: 'Nákladní auto – voda',   buy: buyWaterTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'ze studny do vodojemu nebo chmelnice' },
  { id: 'food',   icon: '🍞', name: 'Nákladní auto – jídlo',  buy: buyFoodTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z mlýna do města' },
  { id: 'ore',    icon: '🟤', name: 'Nákladní auto – ruda',   buy: buyOreTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'ze železného dolu do hutě' },
  { id: 'steel',  icon: '🔩', name: 'Nákladní auto – ocel',   buy: buySteelTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z hutě do továrny' },
  { id: 'goods',  icon: '📦', name: 'Nákladní auto – výrobky', buy: buyGoodsTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z továrny do města' },
  { id: 'planks', icon: '📦', name: 'Nákladní auto – prkna',  buy: buyPlankTruck, price: () => COST.truck, cap: TRUCK_CAP + ' ks', route: 'z pily do města' },
  { id: 'mail',   icon: '✉️', name: 'Poštovní auto',          buy: buyMailTruck,  price: () => COST.truck, cap: MAIL_CAP + ' ks pošty', route: 'mezi městy (pošta z osobních zastávek)' },
  { id: 'bus',    icon: '🚌', name: 'Autobus',                buy: buyBus,        price: () => COST.bus,   cap: BUS_CAP + ' míst', route: 'mezi městy nebo po velkém městě (cestující)' },
  { id: 'minibus', icon: '🚐', name: 'Malý autobus',          buy: buyMinibus,    price: () => COST.bus,   cap: 'míň míst', route: 'po městě nebo na slabé lince (cestující)' },
];
const seats = id => id === 'bus' || id === 'minibus', soldAs = id => (seats(id) ? id : 'truck');   // autobusy mají místa, ostatní auta vozí náklad
// Karta ⓘ „Historie“: skutečné údaje o modelu (výrobce, roky výroby, vyrobené kusy, popis, zdroj). Rozklikává se.
function histCard(v, more = '') {   // more = další údaje před historií
  const i = v && v.info; if (!i) return more ? '<details class="hist"><summary>ⓘ</summary><small>' + more + '</small></details>' : '';
  return '<details class="hist"><summary>ⓘ Historie modelu</summary><small>' + more + 'Výrobce: <b>' + i.maker + '</b> (' + i.country + ')<br>Vyráběno: <b>' + i.made + '</b><br>Vyrobeno kusů: <b>' + (i.units == null ? 'neznámo' : (i.more ? 'přes ' : '') + i.units.toLocaleString('cs-CZ')) + '</b><br>' + i.text + '<br><i>' + (i.verified ? 'Ověřeno: ' : 'Pozor: ') + i.source + '</i></small></details>';
}
const locoOn = (l, year) => locoSold(l, year), saleNote = l => (inSellout(l, currentYear()) ? ' · <b>doprodej</b>' : '');   // lokomotiva je v prodeji; poslední dva roky označená jako doprodej
function noPlaneText() { const f = VEHICLES.filter(v => v.kind === 'plane').sort((x, y) => x.from - y.from)[0]; return '✈️ Je rok ' + currentYear() + ' a letadla se ještě neprodávají. První bude ' + f.name + ' od roku ' + f.from + '.'; }
// Přístav: nákladní loď pro každé zboží a osobní loď, vždy nejnovější model roku.
function shipsFor() {
  const row = (id, icon, name, route) => { const m = shipModel(id === 'pax'); return m && { kind: 'road', r: { id: id === 'pax' ? 'shipPax' : 'ship', cargo: id, buy: d => buyShip(d, id), route }, m, name: name + ' (' + m.name + ')', icon, price: modelPrice(m), ok: true }; };
  return [{ head: 'Nákladní lodě' }, ...ROAD.filter(r => CARGO[r.id]).map(r => row(r.id, r.icon, 'Loď – ' + CARGO[r.id].name, 'mezi přístavy: ' + r.route)), { head: 'Osobní' }, row('pax', '⛴️', 'Osobní loď', 'mezi přístavy v různých městech (cestující)')].filter(Boolean);
}
let evTab = false;   // okno Nová vozidla: záložka elektrických aut a autobusů
const evSold = () => !!(evModel('bus') || evModel('truck'));
function listFor(depot) {
  if (depot.port) return shipsFor();
  if (depot.air && window.BT_LAB === true) return [{ head: 'Test 3D: letadla zatím nemají 3D model. Zkus železniční depo.' }];
  if (depot.air) { const l = planesIn(depot, currentYear()); return l.length ? l.map(m => ({ kind: 'road', r: { id: 'plane', buy: d => buyPlane(d, m), cap: m.cap + ' míst', route: m.big ? 'mezi velkými letišti v různých městech' : 'mezi letišti v různých městech (malými i velkými)' }, m, name: m.name + (m.big ? ' – velké' : ' – malé'), icon: m.big ? '✈️' : '🛩️', price: modelPrice(m), ok: true })) : [{ head: noPlaneText() }]; }
  if (depot.heli) { const l = helisIn(currentYear()); return l.length ? l.flatMap(m => [0, 1].map(mail => ({ kind: 'road', r: { id: 'plane', buy: d => buyHeli(d, m, mail), cap: m.cap + (mail ? ' ks pošty' : ' míst'), route: 'mezi heliporty v různých městech' }, m, name: m.name + (mail ? ' – pošta' : ' – cestující'), icon: mail ? '✉️' : '🚁', price: modelPrice(m), ok: true })))
    : [{ head: '🚁 Je rok ' + currentYear() + ' a vrtulníky se neprodávají. První přijde v roce ' + HELI.year + '.' }]; }
  if (!depot.rail && saleStop()) return [{ head: '⛔ ' + NO_SALE }];
  if (!depot.rail && evTab && evSold()) return ROAD.map(r => ({ r, m: evModel(soldAs(r.id)) })).filter(q => q.m).map(({ r, m }) => ({ kind: 'road', r, m, name: '⚡ ' + r.name + ' (' + m.name + ')', icon: r.icon, price: modelPrice(m), ok: true }));
  if (!depot.rail) return ROAD.map(r => { const m = roadModel(soldAs(r.id)); return { kind: 'road', r, m, name: r.name + ' (' + m.name + ')', icon: r.icon, price: modelPrice(m), ok: true }; });   // nabízí se nejnovější model, který se v tomto roce prodává (eras.js)
  const year = currentYear();
  return [{ head: 'Lokomotivy' }, ...LOCOS.filter(l => locoOn(l, year) && locoFits(l, depot)).map(l => ({ kind: 'loco', l, name: l.name, icon: LOCO_ICON[l.kind], price: l.cost, ok: year >= l.year, note: year < l.year ? 'od roku ' + l.year : kmhOf(l.speed) + ' km/h' })),
    { head: 'Vagóny' }, ...wagonsOn().filter(w => !state.mag[depot.y][depot.x] || w.cargo === 'pax' || w.cargo === 'mail').map(w => ({ kind: 'wagon', w, name: w.name, icon: w.icon, price: w.cost, ok: true, note: w.cap + ' ' + (w.cargo === 'pax' ? 'míst' : 'ks') }))];
}
const isItem = e => !e.head;
// Klíč obrázku (thumbs.js) položky v okně Nová vozidla.
const picOf = (e, depot) => (depot.air ? 'A' + e.m.id : depot.heli ? 'H' + e.m.id : depot.port ? 'S' + e.m.id + '.' + (e.r.cargo || 'pax') : seats(e.r.id) ? 'B' + e.m.id : 'T' + e.m.id + '.' + e.r.id);

// Který vlak dostane nový vagón: vybraný v depu, jinak poslední koupený v depu.
function wagonTarget(depot) {
  const inside = trucksOf(depot).filter(k => isTrain(k) && !k.out);
  return inside.find(k => k.id === selId) || inside[inside.length - 1] || null;
}

// ---- okno depa (obsah do panelu bp) ----
export function buildDepot(depot, bp) {   // ukazují se jen vozidla, která v depu právě stojí; ta na cestě jsou v Přehledu
  const { h, btn } = api, mine = trucksOf(depot).filter(k => !k.out), say = t => bp.appendChild(h('div', '<small>' + t + '</small>', 'full'));
  if (selId !== null && !mine.some(k => k.id === selId)) selId = null;
  if (infoOpen('win')) { if (!depot.rail && !depot.air && !depot.heli && !depot.port && gasNote()) say(gasNote()); depotLines(depot).forEach(say); }   // dřevoplyn a nabíjení elektrických vozidel
  const list = h('div', '', 'full dlist'); list.dataset.s = 'dlist'; if (!mine.length) list.appendChild(h('div', '<small>nikdo tu nestojí</small>', 'dempty'));
  mine.forEach(k => {
    const row = h('div', '', 'drow' + (k.id === selId ? ' sel' : ''));
    row.innerHTML = '<span class="dstrip">' + stripOf(k) + '</span><span class="dname"><b>' + vehName(k) + '</b>' + (isTrain(k) || k.recharge || isEv(k) || noTrip(k) ? '<small>' + [noTrip(k) ? '🕓 nemá trasu' : '', isTrain(k) ? '🚃 ' + wagCount(k) + '/' + maxWagons(k) : '', isEv(k) ? batIcon(k) + ' ' + Math.round(k.bat * 100) + ' %' + (k.recharge ? ', nabíjí se' : '') : ''].filter(Boolean).join(' · ') + '</small>' : '') + '</span>';
    row.addEventListener('click', () => { selId = k.id === selId ? null : k.id; api.refresh(); });
    const go = btn('▶ Vyslat', () => { api.say(dispatchTruck(k)); api.refresh(); }, 'ok'); go.classList.add('dgo'); go.addEventListener('click', e => e.stopPropagation()); row.appendChild(go); list.appendChild(row);   // vyslání vždy jen u jednotlivého vozidla
  });
  bp.appendChild(list);
  const sel = mine.find(k => k.id === selId), row = h('div', '', 'full vbar');
  if (sel) {
    row.appendChild(btn('📋 Trasa', () => { api.openTruck(sel, true); })); row.appendChild(btn('💰 Prodat (' + sellPrice(sel) + ')', () => { api.say(sellTruck(sel)); selId = null; api.refresh(); }));
    cloneRow(sel, bp, api.refresh, row);
  }
  row.appendChild(btn('➕ Nové vozidlo', () => { openNew(depot); }, 'ok')); bp.appendChild(row);
  if (newOpen()) renderNew(depot); return row;   // okno Nová vozidla ukazuje aktuální cíl vagónu a peníze
}

// ---- klonování (clone.js) ----
// Tlačítko „Klonovat“ v depu i v panelu vozidla. Po klepnutí se rozbalí volba trasy a zůstane otevřená, aby šlo koupit víc kusů za sebou.
let cloneId = null;
// Čtyři čísla, podle kterých se kupuje: cena, rychlost, kapacita, provoz.
const four = (price, kmh, cap, run) => '<div class="n4">' + [['Cena', price.toLocaleString('cs-CZ') + ' ' + czk()], ['Rychlost', kmh + ' km/h'], ['Kapacita', cap], ['Provoz/měs.', run]].map(([a, b]) => '<span><small>' + a + '</small><b>' + b + '</b></span>').join('') + '</div>';
export function cloneRow(k, box, redraw, into) {   // into = řádek tlačítek, do kterého zavřené Klonovat patří
  if (k.fun) return; const { h, btn, say } = api, bad = cloneProblem(k), price = clonePrice(k), row = h('div', '', 'orow dbtn clone'), open = cloneId === k.id && !bad;
  if (!open) { const b = btn('⧉ Klonovat' + (bad ? '' : ' (' + price + ' ' + czk() + ')'), () => { if (bad) return say(bad); cloneId = k.id; redraw(); }); if (into) return void into.appendChild(b); row.appendChild(b); box.appendChild(row); return; }
  const m = cloneModel(k), other = cloneOther(k), route = hasRoute(k), buy = share => { say(cloneTruck(k, share).text); redraw(); }, poor = state.money < price;
  box.appendChild(h('div', '<b>⧉ Další stejné vozidlo za ' + price + ' ' + czk() + '</b>' + (other ? '<br><small>Původní model se už neprodává, koupí se <b>' + m.name + '</b>.</small>' : '') + (poor ? '<br><small class="neg">Nemáš dost peněz.</small>' : route ? '<br><small>Společnou trasu změníš u všech vozidel naráz.</small>' : ''), 'full clonetext'));
  const opts = route ? [['⧉ Vlastní trasa', false], ['🔗 Společná trasa', true]] : [['⧉ Koupit', false]];
  opts.forEach(([t, s]) => { const b = btn(t, () => buy(s), 'ok'); b.disabled = poor; row.appendChild(b); }); row.appendChild(btn('✕', () => { cloneId = null; redraw(); })); row.lastChild.setAttribute('aria-label', 'Zavřít klonování'); box.appendChild(row);
}

// ---- okno Nová vozidla ----
export function closeNew() { const nv = api && api.el('nv'); if (nv) nv.style.display = 'none'; }
export const newOpen = () => api && api.el('nv').style.display === 'flex';
export function openNew(depot) { const nv = api.el('nv'); if (nv.style.display === 'flex' && nv.dataset.d === depot.x + ',' + depot.y) { closeNew(); return; } nv.dataset.d = depot.x + ',' + depot.y; renderNew(depot); }
// Obnoví okno, když se změnily peníze (tlačítko Postavit se zapne nebo vypne).
export function refreshNew(depot) { if (newOpen() && shopKey() !== shownMoney && !touching()) renderNew(depot); }   // dokud je na panelu prst, počká (interface.js zkusí znovu)
const shopKey = () => state.money + '|' + currentYear();   // nový rok může přinést nebo ukončit prodej modelu
function renderNew(depot) { keep(api.el('nv'), depot.x + ',' + depot.y, () => { if (depot.rail) renderBuilder(depot); else renderRoadNew(depot); }); }

// ---- Sestavovač vlaku (železniční depo): nahoře sestava vlaku, pod ní záložky Lokomotivy / Vagóny, detail a tlačítka ----
let tab = 'loco', selLoco = 1, selWag = 'coal', chip = -1;
function renderBuilder(depot) {
  const { h, btn, el } = api, nv = el('nv'); shownMoney = shopKey(); nv.replaceChildren(); nv.classList.add('build');
  const year = currentYear(), tg = wagonTarget(depot), rr = runningOf(false);
  const top = h('div', '', 'orow dbtn'); top.appendChild(h('span', '<b>Sestavovač</b>'));
  top.appendChild(btn('🚂 Lokomotivy', () => { tab = 'loco'; renderNew(depot); }, tab === 'loco' ? 'ok' : '')); top.appendChild(btn('🚃 Vagóny', () => { tab = 'wagon'; renderNew(depot); }, tab === 'wagon' ? 'ok' : ''));
  top.appendChild(btn('✕', closeNew)); top.classList.add('nvtop'); nv.appendChild(top);
  // sestava cílového vlaku
  const strip = h('div', '', 'full tbstrip' + (tg ? '' : ' none'));
  if (!tg) strip.innerHTML = '<small>V depu nestojí žádný vlak. Kup lokomotivu, nebo rovnou „Hotový vlak“.</small>';
  else {
    const lc = locoOf(tg); strip.insertAdjacentHTML('beforeend', mv(LOCO_ICON[lc.kind] || '🚂', LOCO_COL[lc.kind] || '#333', ' loco', 'loko', 'L' + lc.id));
    (tg.wagons || []).forEach((w, i) => { const c = h('span', wagChip(w.cargo, i === chip ? ' sel' : '')); c.addEventListener('click', () => { chip = i === chip ? -1 : i; renderNew(depot); }); strip.appendChild(c); });
    for (let i = wagCount(tg); i < lc.power; i++) strip.insertAdjacentHTML('beforeend', i < maxWagons(tg) ? '<span class="wg empty"><b>＋</b><small>volné</small></span>' : '<span class="wg empty" style="opacity:.45"><b>✕</b><small>krátké nádraží</small></span>');
  }
  nv.appendChild(strip);
  if (tg) {
    const lc = locoOf(tg), lim = maxWagons(tg);
    if (chip >= wagCount(tg)) chip = -1;
    const row = h('div', '', 'orow dbtn');
    row.classList.add('nvinfo'); row.appendChild(h('small', '<b>Vlak ' + tg.id + '</b> · ' + lc.name + ' · vagónů ' + wagCount(tg) + ' · ' + limitText(tg) + ' · kap. ' + capOf(tg)));
    const rm = btn(chip >= 0 ? '➖ Vagón ' + (chip + 1) : '➖ Odebrat', () => { api.say(removeWagon(tg, chip)); chip = -1; api.refresh(); });
    rm.disabled = chip < 0; rm.title = 'Klepni na vagón v sestavě a odeberou se (vrátí se část ceny)'; row.appendChild(rm); nv.appendChild(row);
  }
  const list = h('div', '', 'full nvlist nvs'); list.dataset.s = tab;   // každá záložka má svůj posun
  const sells = q => locoOn(q, year) && locoFits(q, depot);
  // vagóny podle vlaku, ke kterému se budou věšet: na záložce vagónů cílový vlak v depu, jinak vybraná lokomotiva
  const pulls = (tab === 'wagon' && tg ? locoOf(tg) : LOCOS.find(q => q.id === selLoco && sells(q))) || LOCOS.find(sells), wags = wagonsOn().filter(w => wagonFits(w, pulls));
  if (tab === 'loco') LOCOS.filter(sells).forEach(l => {   // lokomotivy, které ještě nejsou v prodeji, se vůbec neukazují
    const ok = true, r = h('div', '<span class="nvic">' + th('L' + l.id, LOCO_ICON[l.kind]) + '</span><span class="nvn">' + l.name + '</span><small>' + (ok ? kmhOf(l.speed) + ' km/h · ' + l.power + ' vag. · ' + l.cost + ' ' + czk() + saleNote(l) : 'od roku ' + l.year) + '</small>', 'nvrow' + (l.id === selLoco ? ' sel' : '') + (ok ? '' : ' off'));
    r.addEventListener('click', () => { selLoco = l.id; renderNew(depot); }); list.appendChild(r);
  });
  else wags.forEach(w => {
    const r = h('div', '<span class="nvic">' + th('W' + w.cargo, w.icon) + '</span><span class="nvn">' + w.name + '</span><small>' + w.cap + (w.cargo === 'pax' ? ' míst' : ' ks') + ' · ' + w.cost + ' ' + czk() + '</small>', 'nvrow' + (w.id === selWag ? ' sel' : ''));
    r.addEventListener('click', () => { selWag = w.id; renderNew(depot); }); list.appendChild(r);
  });
  nv.appendChild(list);
  if (!wags.some(q => q.id === selWag)) selWag = wags.some(q => q.id === 'coal') ? 'coal' : wags[0].id;
  if (!LOCOS.some(q => q.id === selLoco && sells(q))) selLoco = (LOCOS.find(sells) || LOCOS[0]).id;
  const l = LOCOS.find(q => q.id === selLoco), w = WAGONS.find(q => q.id === selWag), lOk = locoOn(l, year);
  if (tab === 'loco') { const hc = h('div', histCard(VEHICLES.find(v => v.legacyId === l.id)), 'full nvdet'); nv.appendChild(hc); }
  const act = h('div', '', 'full nvact'); nv.appendChild(act);
  const go = (label, fn, can) => { const b = btn(label, () => { const m = fn(); api.say(m); if (/koupen|koupena|připojen/.test(m)) { const t = trucksOf(depot).filter(isTrain); if (t.length && !/připojen/.test(m)) selId = t[t.length - 1].id; } api.refresh(); }); b.classList.add('wide'); b.disabled = !can; act.appendChild(b); };
  if (tab === 'loco') {
    go('Postavit lokomotivu (' + l.cost + ' ' + czk() + ')', () => buyTrain(depot, l.id, []), lOk && state.money >= l.cost);
  } else {
    go('➕ Připojit vagón (' + w.cost + ' ' + czk() + ')', () => { const t = wagonTarget(depot); if (!t) return 'Nejdřív postav lokomotivu v depu.'; selId = t.id; return addWagon(t, w.id); }, !!tg && state.money >= w.cost && wagCount(tg) < maxWagons(tg));
  }
  // hotový vlak: vybraná lokomotiva + vagóny vybraného nákladu
  // na známé trase jen tolik vagónů, kolik se vejde na kratší nástupiště
  const route = suggestRoute(depot, [w.cargo]), n = Math.min(wagonsForRoute(l, route), 5), pr = l.cost + n * w.cost;
  go(n ? '⚡ Hotový vlak: ' + l.name + ' + ' + n + '× ' + cargoName(w.cargo) + ' (' + pr + ' ' + czk() + ')' : '⚡ Hotový vlak: nástupiště je krátké', () => buyTrain(depot, l.id, Array(n).fill(w.id)), lOk && n > 0 && state.money >= pr);
  act.appendChild(h('small', !route ? 'Trasa zatím není: pro ' + cargoName(w.cargo) + ' chybí dvě vhodná spojená nádraží.' : !n ? route.a.name + ' → ' + route.b.name + ': nevejde se ani jeden vagón.' : 'Pojede ' + route.a.name + ' → ' + route.b.name + (n < Math.min(l.power, 5) ? ' (víc vagónů se tam nevejde).' : '.'), 'nvroute'));
  nv.style.display = 'flex';
}
const limitText = k => { const m = maxWagons(k), p = locoOf(k).power; return m < p ? 'na nástupiště se vejde ' + m : 'utáhne ' + p; };
const wagChipName = (k, i) => cargoName(k.wagons[i].cargo);

function renderRoadNew(depot) {
  const { h, btn, el } = api, nv = el('nv'), items = listFor(depot); shownMoney = shopKey();
  if (!items[newIdx] || !isItem(items[newIdx])) newIdx = items.findIndex(isItem);
  nv.replaceChildren(); nv.classList.remove('build');
  const top = h('div', '', 'orow'); top.appendChild(h('span', '<b>Nová vozidla</b> <small>· ' + (depot.rail ? 'železniční depo' : depot.air || depot.heli ? 'hangár' : depot.yard ? 'loděnice' : depot.port ? 'přístav' : 'depo') + '</small>')); if (!depot.rail && !depot.air && !depot.heli && evSold()) { top.replaceChildren(); top.classList.add('dbtn'); [[false, '⛽ Nafta'], [true, '⚡ Elektřina']].forEach(([v, t]) => top.appendChild(btn(t, () => { evTab = v; newIdx = 0; renderNew(depot); }, evTab === v ? 'ok' : ''))); }   // přepínač místo nadpisu, ať se vejde i na malý telefon
  top.appendChild(btn('✕', closeNew)); nv.appendChild(top);
  const list = h('div', '', 'full nvlist'); list.dataset.s = evTab ? 'ev' : 'road';
  items.forEach((e, i) => {
    if (e.head) { list.appendChild(h('div', e.head, 'nvhead')); return; }
    const r = h('div', '<span class="nvic">' + th(picOf(e, depot), e.icon) + '</span><span class="nvn">' + e.name + '</span><small>' + (e.note || '') + '</small>', 'nvrow' + (i === newIdx ? ' sel' : '') + (e.ok ? '' : ' off'));
    r.addEventListener('click', () => { newIdx = i; renderNew(depot); }); list.appendChild(r);
  });
  nv.appendChild(list);
  if (newIdx < 0) { nv.style.display = 'flex'; return; }   // není co koupit: zůstane jen vysvětlení proč (např. letadla v roce 1918)
  const e = items[newIdx], el2 = e.m && e.m.electric, r = runningOf(!!el2), det = h('div', '', 'full nvdet');
  nv.appendChild(det);
  let label = 'Postavit', msg = '', can = state.money >= e.price && e.ok, act;
  if (e.kind === 'road') {
    det.innerHTML = th(picOf(e, depot), e.icon, ' big') + '<b>' + e.name + '</b>' + four(e.price, kmhOf(e.m.speed), e.r.id === 'mail' || e.r.id === 'plane' ? e.r.cap : e.m.cap + (seats(e.r.id) || e.r.id === 'shipPax' ? ' míst' : ' ks'), Math.round(r.truck * (e.m.run || 1)) + ' ' + czk()) + (el2 && depotPower(depot) !== 'ok' ? '🔴 <b class="neg">Tady se nenabije:</b> ' + depotFix(depot) + '.' : '');
    const more = (r.perTile ? 'Provoz navíc: ' + (Math.round(r.perTile * (e.m.tile || 1) * 10) / 10).toLocaleString('cs-CZ') + ' ' + czk() + ' za pole<br>' : '') + 'Životnost: ' + TRUCK_LIFE + ' let<br>' + (el2 ? 'Dojezd: <b>' + el2.range + ' polí</b>, nabití ' + Math.ceil(el2.mwh / el2.mw / DAY_TICKS) + ' dny v depu' + (depotPower(depot) === 'ok' ? ' (tady se nabije)' : '') + ', bere ' + el2.mw.toLocaleString('cs-CZ') + ' MW<br>' : '') + (depot.port ? 'Pluje ' : 'Jezdí ') + e.r.route + '.<br>';
    det.insertAdjacentHTML('beforeend', histCard(e.m, more));
    act = () => el2 ? buyEv(depot, e.r.id) : e.r.buy(depot);
  } else if (e.kind === 'loco') {
    const l = e.l;
    det.innerHTML = '<b>' + l.name + '</b> (' + KIND_NAME[l.kind] + ')<br>Cena: <b>' + l.cost + ' ' + czk() + '</b> · Rychlost: ' + kmhOf(l.speed) + ' km/h<br>Tažná síla: až ' + l.power + ' vagónů<br>Provoz: ' + Math.round(r.truck * TRAIN_RUN.base * l.run) + ' ' + czk() + '/měs. (+ ' + (r.truck * TRAIN_RUN.perWagon) + ' za vagón)<br><small>' + (e.ok ? 'Lokomotiva se objeví v depu; vagóny pak přidáš vedle.' : 'Prodává se od roku ' + l.year + '.') + '</small>';
    det.insertAdjacentHTML('beforeend', histCard(VEHICLES.find(v => v.legacyId === l.id)));
    label = 'Postavit lokomotivu'; act = () => buyTrain(depot, l.id, []);
  } else {
    const w = e.w, tg = wagonTarget(depot);
    det.innerHTML = '<b>' + w.name + '</b><br>Cena: <b>' + w.cost + ' ' + czk() + '</b> · Kapacita: ' + w.cap + (w.cargo === 'pax' ? ' míst' : ' ks') + '<br><small>' + (tg ? 'Připojí se na konec vlaku <b>' + tg.id + '</b> (' + wagCount(tg) + '/' + locoOf(tg).power + ').' : 'Nejdřív postav lokomotivu, vagón se připojí k ní.') + '</small>';
    label = 'Postavit vagón'; can = can && !!tg; act = () => { const t = wagonTarget(depot); if (!t) return 'Nejdřív postav lokomotivu v depu.'; selId = t.id; return addWagon(t, w.id); };
  }
  const go = btn(label + ' (' + e.price + ' ' + czk() + ')', () => { const m = act(); api.say(m); if (e.kind === 'loco' && /koupen/.test(m)) { const t = trucksOf(depot).filter(isTrain); if (t.length) selId = t[t.length - 1].id; } api.refresh(); }, 'ok');
  go.classList.add('wide'); go.disabled = !can; nv.appendChild(go);
  nv.style.display = 'flex';
}
