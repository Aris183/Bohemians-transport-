// Okno Trasa v panelu vozidla (#tp), rozložení po vzoru okna příkazů v OpenTTD: nahoře seznam, ▶ ukazuje, kam vozidlo jede, tlačítka dole patří vybranému řádku. Pravidla jsou v orders.js.
import { state } from './state.js';
import { isPax, ordersOf, stationById, stationTown, vehName } from './trucks.js';
import { buoyName, isBuoy, orderBuoy } from './bojky.js';
import { townById } from './passengers.js';
import { LOADS, MAX_ORDERS, SERVICES, UNLOADS, addDepot, addOrder, canService, clearOrders, copyFrom, cycleOrder, loadOf, mates, moveOrder, orderNote, removeOrder, routeProblem, setLoad, setService, setUnload, shareWith, skipTo, sources, stopSharing, unloadOf } from './orders.js';

let api = null, V = { id: null, sel: null, sub: null, pick: false };   // V = otevřené okno: vozidlo, vybraný řádek (null = konec trasy), podokno (nabídka); pick = zastávka se právě vybírá na mapě
export const initOrdersUI = a => { api = a; };   // { h, btn, say, page, show(k), open(k), close() } z interface.js
export const ordersOpen = k => V.id === k.id;
export const openOrders = k => { V = { id: k.id, sel: null, sub: null, pick: false }; };
// Otevírá se jiný panel (nebo se zavřel): okno trasy se zavře, jen při výběru zastávky na mapě počká.
export function ordersLeft(k) { if (V.pick && !k) return; V.pick = false; if (!k || k.id !== V.id) V = { id: null, sel: null, sub: null, pick: false }; }
// Podle čeho se pozná, že se okno nebo panel vozidla má překreslit.
export const ordersKey = k => (k.oi || 0) + ':' + (k.orders || []).map(o => (o.dep || o.id) + (o.b || '') + (o.act || '') + !!o.full + !!o.nl + !!o.nu).join() + ':' + (k.sh ? mates(k).length : 0);

const cars = n => n + (n < 5 ? ' vozidla' : ' vozidel'), two = (a, b) => '<small>' + a + '</small>' + b;
export function drawOrders(tp, k) {
  const { h, btn, say, page } = api, o = ordersOf(k), all = mates(k), redo = () => { api.show(k); const e = tp.querySelector('.olist .on'); if (e) e.scrollIntoView({ block: 'nearest' }); };
  const tell = m => { if (m) say(m); redo(); }, sub = v => () => { V.sub = v; redo(); }; if (V.sel !== null && V.sel >= o.length) V.sel = null; const i = V.sel, q = i === null ? null : o[i], at = i === null ? o.length : i;
  const head = h('div', '', 'ohead'), back = btn('←', () => { if (V.sub) V.sub = null; else V.id = null; api.show(k); }); back.setAttribute('aria-label', 'Zpět'); head.append(back, h('span', '<b>' + (V.sub ? TITLE[V.sub] : 'Trasa · ' + o.length + '/' + MAX_ORDERS) + '</b> · ' + vehName(k) + '<br><small id="ts"></small>')); if (!page.pickStop) head.append(btn('✕', () => api.close())); tp.appendChild(head);   // ve 3D má křížek každý panel
  if (V.sub) return drawSub(tp, k, i, at, tell);
  const bad = o.length ? routeProblem(k) : null; if (bad) tp.appendChild(h('div', '⚠️ ' + bad, 'owarn'));
  // seznam
  const list = h('div', '', 'olist'), row = (html, on, fn) => { const b = btn(html, fn, 'ord' + (on ? ' on' : '')); b.setAttribute('aria-pressed', on); list.appendChild(b); };
  o.forEach((e, n) => { const st = stationById(e.id), t = st && isPax(k) && townById(stationTown(st)), name = isBuoy(e) ? '🔴 ' + buoyName(orderBuoy(e)) : e.dep ? k.ship ? 'Do loděnice' : 'Do svého depa' : st ? st.name : 'žádná zastávka', now = (k.oi || 0) === n;
    row('<i>' + (now ? '▶' : '') + '</i><span><b>' + (n + 1) + '. ' + name + '</b>' + (t && !name.includes(t.name) ? ' (' + t.name + ')' : '') + '<small>' + orderNote(k, n) + '</small></span>', i === n, () => { V.sel = i === n ? null : n; redo(); }); });
  row('<i></i><span>' + (o.length ? '— konec ' + (all.length > 1 ? 'společné trasy (' + cars(all.length) + ')' : 'trasy, jede se znovu od začátku') + ' —' : 'Prázdná trasa, vozidlo čeká') + '</span>', i === null, () => { V.sel = null; redo(); });
  tp.appendChild(list);
  // tlačítka
  const a = h('div', '', 'obar'), b = h('div', '', 'obar'), add = (r, t, fn, cls, off, label) => { const e = btn(t, fn, cls); e.disabled = !!off; if (label) e.setAttribute('aria-label', label); r.appendChild(e); };
  if (q) {
    add(a, '▶ Jet sem teď', () => tell(skipTo(k, i)), 'ok');
    if (isBuoy(q)) { /* loď bójkou jen propluje, není co nastavit */ } else if (q.dep) add(a, two('Servis ▾', SERVICES().find(e => e[0] === q.dep)[1]), sub('service'));
    else { add(a, two('Nakládka ▾', LOADS(k).find(e => e[0] === loadOf(q))[1]), sub('load')); add(a, two('Vykládka ▾', UNLOADS(k).find(e => e[0] === unloadOf(q))[1]), sub('unload')); }
    add(b, '↑', () => { V.sel = moveOrder(k, i, -1); redo(); }, 'tiny', i === 0, 'Posunout nahoru'); add(b, '↓', () => { V.sel = moveOrder(k, i, 1); redo(); }, 'tiny', i === o.length - 1, 'Posunout dolů');
    add(b, '🗑', () => tell(removeOrder(k, i)), 'tiny del', false, 'Smazat příkaz');
    if (!q.dep) { if (page.pickStop) add(b, '📍 Jiná', () => { V.pick = true; page.pickStop(k, i, false); }); else { add(b, '◀', () => { cycleOrder(k, i, -1); redo(); }, 'tiny', false, 'Předchozí zastávka'); add(b, '▶', () => { cycleOrder(k, i, 1); redo(); }, 'tiny', false, 'Další zastávka'); } }
    add(b, '＋ Vložit před', sub('add'), 'ok', o.length >= MAX_ORDERS);
  } else {
    add(a, '⏭ Přeskočit na další', () => tell(skipTo(k)), '', o.length < 2); add(a, all.length > 1 ? '🔗 Společná (' + all.length + ')' : '🔗 Sdílet s…', sub(all.length > 1 ? 'mates' : 'share'));
    add(b, '＋ Přidat na konec', sub('add'), 'ok', o.length >= MAX_ORDERS); if (o.length) add(b, '🗑 Smazat vše', wipe, 'del', false, 'Smazat celou trasu');
  }
  tp.append(a, b);
}
// Smazání celé trasy: až druhé klepnutí, první tlačítko jen přejmenuje.
function wipe(e) { const { say, show } = api, k = state.trucks.find(t => t.id === V.id), b = e && e.currentTarget; if (!k) return; if (b && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = '🗑 Opravdu smazat?'; return; } V.sel = null; say(clearOrders(k)); show(k); }
const TITLE = { load: 'Nakládka', unload: 'Vykládka', service: 'Servis v depu', add: 'Co přidat', copy: 'Zkopírovat trasu od', share: 'Sdílet trasu s', mates: 'Společná trasa' };
// Podokno: velké řádky s vysvětlením místo rozbalovací nabídky (na telefonu se lépe trefí).
function drawSub(tp, k, i, at, tell) {
  const { h, btn, page } = api, list = h('div', '', 'olist'), o = ordersOf(k)[i], what = V.sub, done = m => { V.sub = null; tell(m); };
  const item = (title, note, fn, on) => list.appendChild(btn('<i></i><span><b>' + title + '</b><small>' + note + '</small></span>', fn, 'ord' + (on ? ' on' : '')));
  const pick = (opts, cur, set) => opts.forEach(([v, t, n]) => item(t, n, () => done(set(k, i, v)), v === cur));
  if (what === 'load') pick(LOADS(k), loadOf(o), setLoad); else if (what === 'unload') pick(UNLOADS(k), unloadOf(o), setUnload); else if (what === 'service') pick(SERVICES(), o.dep, setService);
  else if (what === 'add') {
    item('📍 Zastávku', page.pickStop ? 'Klepneš na ni na mapě. Jde jich přidat víc za sebou.' : 'Pak ji šipkami ◀ ▶ změníš.', () => { V.sub = null; if (page.pickStop) { V.pick = true; page.pickStop(k, at, true); } else { const m = addOrder(k, at); V.sel = at; tell(m); } });
    if (k.ship && state.buoys.length && page.pickStop) item('🔴 Bójku', 'Loď jí jen propluje. Klepneš na ni na mapě.', () => { V.sub = null; V.pick = true; page.pickStop(k, at, true); });
    if (canService(k)) item(k.ship ? '🔧 Zajet do loděnice na servis' : '🔧 Zajet do depa na servis', 'Oprava po cestě, dřív než se vozidlo porouchá.', () => { const m = addDepot(k, at); V.sel = at; done(m); });
    if (sources(k).length) { item('📋 Zkopírovat trasu od…', 'Nahradí tuhle trasu. Každé vozidlo si ji pak mění samo.', () => { V.sub = 'copy'; tell(); }); item('🔗 Sdílet trasu s…', 'Nahradí tuhle trasu. Změna pak platí pro všechna vozidla.', () => { V.sub = 'share'; tell(); }); }
  } else if (what === 'mates') {
    item('✂️ Zrušit sdílení', vehName(k) + ' bude mít vlastní trasu, zastávky zůstanou.', () => done(stopSharing(k)));
    for (const v of mates(k)) if (v !== k) item(vehName(v), v.out ? 'na cestě, otevřít' : 'v depu, otevřít', () => { openOrders(v); api.open(v); });
  } else {
    const seen = new Set(), l = sources(k).filter(v => { const key = what === 'share' && v.sh ? 's' + v.sh : what === 'copy' ? ordersKey({ orders: v.orders }) : v.id; return seen.has(key) ? false : seen.add(key); });   // stejnou trasu stačí nabídnout jednou
    if (!l.length) list.appendChild(h('div', 'Zatím žádné jiné vozidlo stejného druhu a se stejným nákladem trasu nemá.', 'owarn'));
    for (const v of l.slice(0, 40)) item(vehName(v) + (v.sh ? ' · 🔗 ' + cars(mates(v).length) : ''), ordersOf(v).map(e => isBuoy(e) ? 'bójka' : e.dep ? 'servis' : (stationById(e.id) || { name: '?' }).name).join(' → '), () => { V.sel = null; done(what === 'share' ? shareWith(k, v) : copyFrom(k, v)); });
  }
  tp.appendChild(list);
}
