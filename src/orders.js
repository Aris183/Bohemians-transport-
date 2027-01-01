// Úpravy trasy vozidla po vzoru OpenTTD (NAVRH-trasy.md): vložit, posunout, smazat, co dělat na zastávce, přeskočit na jiný příkaz, společné trasy. Simulace, nezná obrazovku. Okno je v ordersui.js.
// Společná trasa: vozidla mají stejné číslo k.sh a každé svou kopii seznamu k.orders. Každá úprava proto prochází přes edit(), které ji udělá u všech.
import { buoyName, isBuoy, orderBuoy } from './bojky.js';
import { canYard } from './lodenice.js';
import { CARGO, COST, ORDER_SERVICE, SERVICE_AT } from './config.js';
import { czk } from './currency.js';
import { state } from './state.js';
import { canLand } from './airtraffic.js';
import { portLinks } from './ships.js';
import { tripReady } from './notrip.js';
import { busRouteProblem, curOrder, edited, fitAct, hasRoute, isBus, isHeli, isLoading, isPax, isPlane, isTrain, loadsAt, modelOf, nearType, orderList, ordersOf, placeNames, resolveOrders, stationById, stationsOf, vehName } from './trucks.js';

export const MAX_ORDERS = 20;
const flies = k => isPlane(k) || isHeli(k), copy = l => l.map(o => ({ ...o }));

// ---- společná trasa ----
// Vozidla se stejnou trasou jako k (včetně něj).
export const mates = k => k.sh ? state.trucks.filter(v => v.sh === k.sh) : [k];
// Vozidla, která smějí mít stejnou trasu jako k: stejný druh a náklad, a na všechny zastávky se dostanou.
const kindOf = k => [k.type, !!k.air, !!k.heli, !!k.ship, isTrain(k) ? '' : k.cargo || ''].join();
const suits = (k, orders) => !isPlane(k) || orders.every(o => { const s = stationById(o.id); return s && canLand(k, modelOf(k), s); });
export const sources = k => state.trucks.filter(v => v !== k && !v.co && !v.fun && kindOf(v) === kindOf(k) && hasRoute(v) && !(k.sh && v.sh === k.sh) && suits(k, ordersOf(v)));
function adopt(k, v) {
  const at = curOrder(k); k.orders = copy(ordersOf(v)); edited(k); const o = k.orders, same = at ? o.findIndex(q => q.dep ? q.dep === at.dep && q.b === at.b : q.id === at.id) : -1;
  k.oi = same >= 0 ? same : k.load > 0 && CARGO[k.cargo] && !isTrain(k) ? Math.max(0, o.findIndex((q, i) => !q.dep && !isLoading(k, i))) : 0;   // naložené vozidlo jede nejdřív vyložit
  redirect(k); tripReady(k); state.hudDirty = true;
}
export function copyFrom(k, v) { leave(k); adopt(k, v); return vehName(k) + ' má stejnou trasu jako ' + vehName(v) + '. Každé si ji dál mění samo.'; }
export function shareWith(k, v) {
  if (!v.sh) v.sh = 1 + state.trucks.reduce((m, t) => Math.max(m, t.sh || 0), 0);
  k.sh = v.sh; adopt(k, v); return vehName(k) + ' má společnou trasu s ' + vehName(v) + '. Změna u jednoho platí pro všechna (' + mates(k).length + ').';
}
const leave = k => { const l = mates(k); delete k.sh; if (l.length === 2) l.forEach(v => { delete v.sh; }); };
export function stopSharing(k) { leave(k); state.hudDirty = true; return vehName(k) + ' má teď vlastní trasu. Zastávky zůstaly stejné.'; }

// ---- změna cíle za jízdy ----
// Stará cesta se zahodí a vozidlo si hned najde novou, třeba zpátky, kudy přijelo. Auto se otočí na místě, kde to jde (turnSpot), vlak a loď dojedou na nejbližší pole (vlak se pak otočí podle trainturn.js).
// Letadla a vrtulníky si změnu cíle hlídají samy, i ve vzduchu.
function redirect(k) {
  k.at = null; k.ldw = 0; if (flies(k)) return; const p = k.path || [];
  k.path = isTrain(k) || k.ship || !p.length ? p.slice(0, 1) : k.drive ? [] : p.slice(0, turnSpot(k, p)); k.wait = 0; k.queue = 0; k.noRoute = false; if (!isTrain(k)) k.now = 1;   // now: otočí se hned, ne až na křižovatce (turnaround.js)
 
}
// Kolik polí staré cesty auto ještě dojede, než se může otočit: ne na mostě, v tunelu, na svahu, na přejezdu ani v zastávce.
const flat = (x, y) => { const h = state.hgt; return h[y][x] === h[y][x + 1] && h[y][x] === h[y + 1][x] && h[y][x] === h[y + 1][x + 1]; };
const canTurn = (x, y) => state.road[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.rail[y][x] && !state.bld[y][x] && flat(x, y);
function turnSpot(k, p) { const x = Math.round(k.x), y = Math.round(k.y); if (canTurn(x, y) && !k.pass && !k.side) return 0; const i = p.findIndex(q => canTurn(q.x, q.y)); return i < 0 ? p.length : i + 1; }
const keyOf = o => o ? (o.dep || o.id) + (o.b || '') + ':' + (o.act || '') : '';
// Provede fn u vozidla k i u všech se společnou trasou. Kdo tím přišel o svůj cíl, najde si novou cestu; ostatních se změna za jízdy nedotkne.
export function edit(k, fn) {
  let out; for (const v of mates(k)) {
    const was = keyOf(curOrder(v)), res = fn(v); if (v === k) out = res; edited(v);
    if (!((v.oi || 0) < v.orders.length)) v.oi = 0; if (keyOf(curOrder(v)) !== was) redirect(v);
  }
  for (const v of mates(k)) if (v !== k) v.orders = copy(k.orders);   // pojistka: seznamy zůstanou stejné
  mates(k).forEach(tripReady);
  state.hudDirty = true; return out;
}
// „Jet sem teď“: vozidlo hned zamíří k příkazu i (bez i k dalšímu v pořadí). Platí jen pro toto vozidlo. Náklad zůstává na voze.
export function skipTo(k, i = ((k.oi || 0) + 1) % ordersOf(k).length) {
  const o = ordersOf(k), t = o[i]; if (!t) return ''; if (!hasRoute(k)) return 'Trasa potřebuje aspoň dvě různé zastávky.'; const st = stationById(t.id), name = isBuoy(t) ? 'k bójce: <b>' + buoyName(orderBuoy(t)) + '</b>' : t.dep ? 'do depa na servis' : 'sem: <b>' + st.name + '</b>';
  if (k.dead || k.sink) return vehName(k) + ' teď nikam nedojede.';
  if (k.drive && t.dep) return 'Řídíš z kabiny, do depa podle trasy se teď nejezdí.';
  if (i === (k.oi || 0) && k.out && !k.returning && !(k.service && !t.dep)) return vehName(k) + ' má tenhle příkaz právě teď.';
  k.oi = i; state.hudDirty = true;
  if (!k.out || k.returning) return vehName(k) + (k.out ? ' se vrací do depa. Až ho znovu pošleš, pojede nejdřív ' : ' stojí v depu. Až vyjede, pojede nejdřív ') + name + '.';
  if (k.load > 0) k.hop = 1; const must = k.service && (k.swap || k.chg || (k.cond ?? 100) < SERVICE_AT); if (!must) k.service = t.dep && !isBuoy(t) && !k.drive ? true : false; redirect(k);
  return vehName(k) + (must ? ' nejdřív zajede do depa a pak ' : ' teď jede ') + name + '.' + (k.load > 0 && !t.dep ? ' Co veze, to mu zůstane.' : '');
}

// ---- seznam zastávek ----
const loadStops = () => [...stationsOf('load', false), ...stationsOf('unload', false)].sort((a, b) => a.id - b.id), isFreight = k => !isTrain(k) && !isPax(k);
// Zastávky, ze kterých jde vybrat i-tý příkaz; fresh = nový příkaz na tomto místě (smí nakládat i vykládat), jinak se mění hotový a drží svou úlohu.
export function orderStops(k, i, fresh = i >= ordersOf(k).length) {
  const o = ordersOf(k)[i]; if (!isFreight(k)) return orderList(k, 'from'); if (!fresh && o && o.act && !o.via && !k.ship) return loadStops();   // překládací příkaz smí na libovolnou nákladní zastávku
  const c = CARGO[k.cargo], st = !fresh && o && stationById(o.id), role = st && (nearType(st, c.from) || nearType(st, c.to)) ? isLoading(k, i) : loadsAt(k, i), first = orderList(k, role ? 'from' : 'to');
  return fresh ? [...first, ...orderList(k, role ? 'to' : 'from').filter(s => !first.includes(s))] : first;
}
const wrong = (k, i, st, fresh) => { const c = CARGO[k.cargo], from = isFreight(k) && c && (fresh ? null : isLoading(k, i));
  return '<b>' + st.name + '</b> sem nepatří: ' + (isTrain(k) ? 'vlak staví jen na nádražích.' : isPax(k) || !c ? 'vozidlo potřebuje osobní zastávku svého druhu.' : k.ship ? 'loď staví jen v přístavech.' : fresh ? c.name + ' se nakládá u místa: ' + placeNames(c.from) + ', a vykládá u místa: ' + placeNames(c.to) + '. Jinde nejdřív postav přístav nebo zvol překládku.'
    : (from ? 'tady se nakládá ' : 'tady se vykládá ') + c.name + ', zastávka musí stát blízko místa: ' + placeNames(from ? c.from : c.to) + '.'); };
const FULL = 'Víc než ' + MAX_ORDERS + ' příkazů nejde.';
export function put(k, i, o) { return edit(k, v => { const l = ordersOf(v), n = { ...o }; l.splice(i, 0, n); if (l.length > 1 && (v.oi || 0) >= i) v.oi = (v.oi || 0) + 1; if (n.id) fitAct(v, i); }); }
// Změní i-tý příkaz na zastávku st, nebo ji na toto místo vloží (ins, i na konec). Nevhodnou odmítne s vysvětlením.
export function pickOrder(k, i, st, ins = i >= ordersOf(k).length) {
  if (ins && ordersOf(k).length >= MAX_ORDERS) return FULL; if (!orderStops(k, i, ins).some(s => s.id === st.id)) return wrong(k, i, st, ins);
  if (ins) put(k, i, { id: st.id, full: false }); else edit(k, v => { v.orders[i].id = st.id; fitAct(v, i); });
  return (i + 1) + '. zastávka: <b>' + st.name + '</b>.';
}
// Přidá na místo i první vhodnou zastávku, jinou než předchozí (2D mapa, kde se do mapy neklepe).
export function addOrder(k, i = ordersOf(k).length) {
  const o = ordersOf(k); if (o.length >= MAX_ORDERS) return FULL; const list = orderStops(k, i, true), last = o[i - 1], s = list.find(t => !last || t.id !== last.id) || list[0];
  if (!s) return 'Nemáš žádnou vhodnou zastávku.'; put(k, i, { id: s.id, full: false }); return 'Příkaz ' + (i + 1) + ' přidán.';
}
export const canService = canYard;   // letadla do servisu nejezdí, lodě jen do loděnice
export function addDepot(k, i = ordersOf(k).length) { if (ordersOf(k).length >= MAX_ORDERS) return FULL; if (!canService(k)) return ''; put(k, i, { dep: 'need' }); return 'Na ' + (i + 1) + '. místě trasy zajede do svého depa na servis, když jeho stav klesne pod ' + ORDER_SERVICE + ' %.'; }
// Přepne i-tý příkaz na další nebo předchozí zastávku (dir = 1 nebo -1).
export function cycleOrder(k, i, dir) {
  const o = ordersOf(k)[i], list = o && !o.dep ? orderStops(k, i, false) : []; if (!list.length) return; const id = list[(list.findIndex(s => s.id === o.id) + dir + list.length) % list.length].id;
  edit(k, v => { v.orders[i].id = id; fitAct(v, i); });
}
export function removeOrder(k, i) {
  if (!ordersOf(k)[i]) return '';
  edit(k, v => { v.orders.splice(i, 1); if ((v.oi || 0) > i) v.oi--; }); return 'Příkaz odebrán.';
}
// Smaže celou trasu (i společnou): vozidla počkají, až ji hráč naklikne znovu (notrip.js).
export function clearOrders(k) { if (!ordersOf(k).length) return ''; edit(k, v => { v.orders.length = 0; v.oi = 0; }); return 'Trasa je prázdná. Vozidlo počká, až přidáš zastávky.'; }
export function moveOrder(k, i, dir) {
  const j = i + dir, n = ordersOf(k).length; if (j < 0 || j >= n) return i;
  edit(k, v => { const o = v.orders; [o[i], o[j]] = [o[j], o[i]]; if ((v.oi || 0) === i) v.oi = j; else if ((v.oi || 0) === j) v.oi = i; }); return j;   // vozidlo jede dál tam, kam jelo
}

// ---- co se na zastávce dělá ----
// Nabídky [hodnota, název, vysvětlení]; překládka je jen pro zboží.
export const loadOf = o => o.nl || o.act === 'drop' ? 'none' : o.act === 'pick' ? o.full ? 'pickfull' : 'pick' : o.full ? 'full' : 'auto';
export const unloadOf = o => o.nu ? 'none' : o.act === 'drop' ? 'drop' : 'auto';
export const LOADS = k => [['auto', 'Naložit, co je', isPax(k) ? 'Nastoupí, kdo čeká, a jede se dál.' : 'Vezme, co je připravené. Po chvíli odjede i s půlkou.'], ['full', 'Čekat na plno', 'Neodjede, dokud není plné.'],
  ...(isPax(k) ? [] : [['pick', 'Ze skladu, co je', 'Vezme zboží, které sem složilo jiné vozidlo.'], ['pickfull', 'Ze skladu do plna', 'Totéž, ale počká na plný náklad.']]), ['none', 'Nenakládat', isPax(k) ? 'Nikdo nenastoupí.' : 'Nic nenaloží.']];
export const UNLOADS = k => [['auto', 'Vyložit', isPax(k) ? 'Vystoupí, kdo jede sem, a zaplatí.' : 'Vyloží, co tu odeberou, a dostaneš zaplaceno.'], ...(isPax(k) ? [] : [['drop', 'Složit do skladu', 'Překládka: odveze to jiné vozidlo. Platí se až v cíli.']]), ['none', 'Nevykládat', isPax(k) ? 'Všichni zůstanou sedět.' : 'Náklad zůstane na voze.']];
export const SERVICES = () => [['need', 'Jen když je potřeba', 'Zajede tam, když stav klesne pod ' + ORDER_SERVICE + ' %. Jinak pokračuje v trase.'], ['always', 'Pokaždé', 'Zajede tam každé kolo. Oprava stojí ' + COST.service + ' ' + czk() + '.']];
export function setLoad(k, i, v) { edit(k, t => { const o = t.orders[i]; if (o.act === 'drop' && v === 'none') return; o.full = v === 'full' || v === 'pickfull'; delete o.nl; delete o.via; delete o.act; if (v === 'none') o.nl = true; else if (v.startsWith('pick')) o.act = 'pick'; }); }
export function setUnload(k, i, v) { edit(k, t => { const o = t.orders[i]; delete o.nu; delete o.via; if (o.act === 'drop') delete o.act; if (v === 'none') o.nu = true; if (v === 'drop') { o.act = 'drop'; o.full = false; delete o.nl; } }); }
export function setService(k, i, v) { edit(k, t => { t.orders[i].dep = v; }); }
// Co vozidlo u příkazu i udělá, jednou větou do seznamu.
export function orderNote(k, i) {
  const o = ordersOf(k)[i], st = stationById(o.id); if (isBuoy(o)) return 'propluje'; if (o.dep) return '🔧 servis ' + (o.dep === 'always' ? 'pokaždé' : 'jen pod ' + ORDER_SERVICE + ' %'); if (!st) return 'zastávka už nestojí';
  if (o.nl && o.nu) return 'jen projede'; const L = loadOf(o), U = unloadOf(o), wait = o.full ? ', ⏳ čeká na plno' : '';
  if (isPax(k)) { const mail = !isBus(k); return (U === 'none' ? (mail ? 'nevykládá' : 'nikdo nevystupuje') : mail ? 'vyloží' : 'výstup') + ' · ' + (L === 'none' ? (mail ? 'nenakládá' : 'nikdo nenastupuje') : (mail ? 'naloží' : 'nástup') + wait); }
  if (isTrain(k)) return (U === 'drop' ? '📥 složí do skladu' : U === 'none' ? 'nevykládá' : 'vyloží') + ' · ' + (L === 'none' ? 'nenakládá' : (o.act === 'pick' ? '📤 naloží ze skladu' : 'naloží') + wait);
  const c = CARGO[k.cargo], n = c.name; if (U === 'drop') return '📥 složí ' + n + ' do skladu'; if (o.act === 'pick') return '📤 naloží ' + n + ' ze skladu' + wait;
  const a = nearType(st, c.from), b = nearType(st, c.to), l = []; if (b) l.push(U === 'none' ? 'nevykládá' : 'vyloží ' + n); if (a) l.push(L === 'none' ? 'nenakládá' : 'naloží ' + n + wait); return l.join(' · ') || '⚠️ ' + n + ' tu nikdo nedává ani nebere';
}
// Kontrola trasy (jako přehled příkazů v OpenTTD): první chyba, nebo null.
export function routeProblem(k) {
  const l = ordersOf(k).filter(o => !o.dep), n = l.length; if (new Set(l.map(o => o.id)).size < 2) return 'Trasa potřebuje aspoň dvě různé zastávky.';
  if (l.every(o => o.nl || o.act === 'drop')) return 'Na trase se nikde nenakládá.'; if (l.every(o => o.nu)) return 'Na trase se nikde nevykládá.';
  const d = l.findIndex((o, i) => keyOf(o) === keyOf(l[(i + 1) % n])), twice = d < 0 ? null : '<b>' + stationById(l[d].id).name + '</b> je v trase dvakrát za sebou.';
  if (isPax(k)) return busRouteProblem(k) || twice; if (isTrain(k)) return twice;
  const c = CARGO[k.cargo], near = (o, t) => { const s = stationById(o.id); return !!s && nearType(s, t); };
  if (!l.some(o => o.act === 'pick' || !o.nl && o.act !== 'drop' && near(o, c.from))) return 'Na trase se nikde nenakládá ' + c.name + '. Chybí zastávka u místa: ' + placeNames(c.from) + '.';
  return l.some(o => o.act === 'drop' || !o.nu && o.act !== 'pick' && near(o, c.to)) ? twice : 'Na trase se nikde nevykládá ' + c.name + '. Chybí zastávka u místa: ' + placeNames(c.to) + '.';
}
