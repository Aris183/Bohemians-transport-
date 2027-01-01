// Co okno zastávky, nádraží, přístavu, letiště a podniku ukáže na první pohled: kdo a co čeká (ikona + počet), co se tu přijímá a nabízí a hodnocení. Vysvětlivky jsou pod ⓘ (buildings.js). Jen čte stav.
import { CARGO, INDUSTRY_TYPES, SIZE, WAGONS, nearOf } from './config.js';
import { state } from './state.js';
import { boxOf, rectDist } from './world.js';
import { cargoOn, oreAbroad } from './import.js';
import { takesFuel } from './nuclear.js';
import { townById, townReach } from './passengers.js';
import { ratingOf } from './stoprating.js';
import { nearType, stationById, stockCount } from './trucks.js';
import { bar } from './wins.js';
import { worksCargo } from './staveniste.js';

export const cargoIcon = c => (WAGONS.find(w => w.cargo === c) || { icon: '📦' }).icon;
const nameOfCargo = c => c === 'pax' ? 'cestující' : c === 'mail' ? 'pošta' : CARGO[c] ? CARGO[c].name : c, arr = v => [].concat(v), num = n => Math.floor(n).toLocaleString('cs-CZ');
const ico = c => '<i title="' + nameOfCargo(c) + '">' + cargoIcon(c) + '</i>', chip = (icon, name, n, c) => '<span class="chip"><i title="' + nameOfCargo(c) + '">' + icon + '</i>' + (name ? name + ' ' : '') + '<b>' + num(n) + '</b></span>';
const people = st => st.kind === 'pax' || st.kind === 'rail';
export const stockAt = (key, m, c) => key === 'lumber' ? state.bw[m.y][m.x] : m[c] || 0;
const gives = (key, m, c) => arr(CARGO[c].from).includes(key) && (key !== 'border' || (c === 'fuel' ? cargoOn(c) : oreAbroad())), takes = (key, m, c) => arr(CARGO[c].to).includes(key) && (key !== 'nuclear' || takesFuel(m));
// Co zastávka přijímá a nabízí a kolik toho čeká: { take: [náklad], give: [náklad], wait: { náklad: počet } }.
export function stopCargo(st) {
  const take = new Set(), give = new Set(), wait = {}, b = boxOf(st), add = (c, n) => { if (n > 0) wait[c] = (wait[c] || 0) + n; }, town = townById(townReach(st).town), homes = !!town && !town.castle;
  if (people(st) && town) { give.add('pax'); take.add('pax'); if (homes) { give.add('mail'); take.add('mail'); } }
  if (st.kind !== 'pax') {
    for (const key in state.inds) { const t = INDUSTRY_TYPES[key]; if (t) for (const m of state.inds[key]) { if (rectDist(b.x, b.y, b.w, m.x, m.y, SIZE[t.code], b.h) > nearOf(m)) continue; for (const c in CARGO) { if (gives(key, m, c)) { give.add(c); add(c, stockAt(key, m, c)); } if (takes(key, m, c)) take.add(c); } } }
    if (homes) for (const c in CARGO) if (CARGO[c].to === 'town') take.add(c); if (nearType(st, CARGO.wood.to)) take.add('wood'); worksCargo(b).forEach(c => take.add(c));
    for (const c in st.cs || {}) add(c, stockCount(st, c));
  }
  return { take: [...take], give: [...give], wait };
}
const TOPS = 8;
// Lidé podle cíle: města (a hrady), u městské linky zastávky.
function crowd(st) {
  const l = [...Object.entries(st.pax || {}).map(([id, n]) => [(townById(+id) || { name: '?' }).name, n]), ...Object.entries(st.city || {}).map(([id, n]) => [(stationById(+id) || { name: '?' }).name, n])].filter(q => q[1] > 0).sort((a, b) => b[1] - a[1]), rest = l.slice(TOPS).reduce((s, q) => s + q[1], 0);
  return l.slice(0, TOPS).map(([name, n]) => chip('🧍', name, n, 'pax')).join('') + (rest ? chip('🧍', 'jinam', rest, 'pax') : '');
}
const row = (label, l) => '<div class="crow"><small>' + label + '</small>' + (l.length ? l.map(ico).join('') : '<small>–</small>') + '</div>';
export function stopCard(st) {
  const q = stopCargo(st), mail = Object.values(st.mail || {}).reduce((a, n) => a + n, 0), wait = crowd(st) + (mail ? chip('✉️', '', mail, 'mail') : '') + Object.entries(q.wait).map(([c, n]) => chip(cargoIcon(c), '', n, c)).join('');
  const rates = Object.keys(st.rt || {}).map(c => '<span class="chip">' + ico(c) + bar(ratingOf(st, c), 'hodnocení ' + Math.round(ratingOf(st, c)) + ' %') + '</span>').join('');
  return '<div class="crow">' + (wait || '<small>nikdo a nic nečeká</small>') + '</div>' + (rates ? '<div class="crow">' + rates + '</div>' : '') + (q.take.length || q.give.length ? row('Přijímá', q.take) + row('Nabízí', q.give) : '<div class="crow">⚠️ nic v dosahu</div>');
}
// Podnik m druhu key: co leží ve skladu, co chce a jestli má zastávku.
export function plantCard(key, m) {
  const out = [], need = [], t = INDUSTRY_TYPES[key]; for (const c in CARGO) { if (gives(key, m, c)) out.push(c); if (takes(key, m, c)) need.push(c); }
  const stop = state.stations.some(s => { if (s.co || s.kind === 'pax') return false; const q = boxOf(s); return rectDist(q.x, q.y, q.w, m.x, m.y, SIZE[t.code], q.h) <= nearOf(m); }), part = (label, l) => l.length ? '<div class="crow"><small>' + label + '</small>' + l.map(c => chip(cargoIcon(c), nameOfCargo(c), stockAt(key, m, c), c)).join('') + '</div>' : '';
  return part('Nabízí', out) + part('Přijímá', need) + '<div class="crow"><span class="chip">🚏 ' + (stop ? '✓' : '<b class="neg">bez zastávky</b>') + '</span>' + (m.lv ? '<span class="chip"><small>úroveň</small> <b>' + m.lv + '</b></span>' : '') + (m.reserve !== undefined ? '<span class="chip"><small>ložisko</small> <b' + (m.reserve ? '' : ' class="neg"') + '>' + num(m.reserve) + '</b></span>' : '') + '</div>';
}
