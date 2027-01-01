// Názvy podle nejbližšího města jako v OpenTTD: podniky („Pila Křivoklát“, „Lesy Křivoklát“), nákladní zastávky („Křivoklát, pila“), nádraží, přístavy a letiště („Nádraží Kladno“, „Letiště Praha“). Žádné se neopakuje.
// Pro ostatní moduly: industryName(o) = název podniku; o je záznam ze state.inds, nebo kterékoli jeho pole { x, y }. Simulace, nezná obrazovku.
import { INDUSTRY_TYPES, SIZE, nearOf } from './config.js';
import { state } from './state.js';
import { castles } from './sights.js';
import { asPlace } from './castles.js';
import { boxOf, rectDist } from './world.js';
import { townById, townReach } from './passengers.js';
import { STOP_MAX, partOf } from './stopname.js';

const NOUN = { lumber: 'Lesy', coal: 'Důl' }, LOW = { lumber: 'lesy', coal: 'důl', iron: 'železný důl', nuclear: 'jaderná elektrárna', border: 'hranice' };   // ostatní podle INDUSTRY_TYPES
const noun = key => NOUN[key] || INDUSTRY_TYPES[key].name, low = key => LOW[key] || INDUSTRY_TYPES[key].name.toLowerCase();
// Nejbližší město nebo hrad k místu; hrad jen když je o hodně blíž.
export function nearestPlace(x, y) {
  let best = null, m = Infinity; const see = (t, d) => { if (d < m) { m = d; best = t; } };
  for (const t of state.towns) see(t, Math.hypot(t.x - x, t.y - y)); for (const c of castles()) { const t = asPlace(c); see(t, Math.hypot(t.x - x, t.y - y) * 1.5 + 2); } return best;
}
const free = (list, name) => { if (!list.has(name)) return name; for (let n = 2; ; n++) if (!list.has(name + ' ' + n)) return name + ' ' + n; };
function find(o) {
  const at = state.org[o.y] && state.org[o.y][o.x], x = at ? at.x : o.x, y = at ? at.y : o.y; for (const key in state.inds) { const m = state.inds[key].find(q => q === o || q.x === x && q.y === y); if (m) return { key, m }; } return null;
}
// Název se určí jednou a uloží se k podniku (m.nm), aby se s novým městem ani podnikem neměnil.
// Všechny najednou (založení mapy, načtení hry, nový podnik), ať číslo nezáleží na tom, co si hráč prohlédl dřív.
export function nameAll() {
  for (const key in state.inds) { const T = INDUSTRY_TYPES[key], l = state.inds[key]; if (!T || T.fixed || !l.some(m => !m.nm)) continue; const used = new Set(l.map(q => q.nm).filter(Boolean));
    for (const m of l) if (!m.nm) { const t = key === 'tower' && townById(m.town) || nearestPlace(m.x + 1, m.y + 1); if (t) used.add(m.nm = free(used, noun(key) + ' ' + t.name)); } }
}
export function industryName(o) {
  const f = o && find(o); if (!f) return ''; const { key, m } = f; if (!m.nm) nameAll(); return m.nm || noun(key);
}
export const kindOfIndustry = o => { const f = find(o); return f ? f.key : null; };
// Který podnik zastávka st obsluhuje (nejbližší, elektrárna a důl dřív než vodojem).
function plantNear(st) {
  const b = boxOf(st); let best = null, m = Infinity; for (const key in state.inds) for (const q of state.inds[key]) { const t = INDUSTRY_TYPES[key]; if (!t) continue; const d = rectDist(b.x, b.y, b.w, q.x, q.y, SIZE[t.code], b.h); if (d <= nearOf(q) && d + (key === 'tower' ? 5 : 0) < m) { m = d + (key === 'tower' ? 5 : 0); best = key; } } return best;
}
const fit = s => s.slice(0, STOP_MAX).trim(), KINDS = st => st.heli ? 'Heliport' : st.air ? 'Letiště' : st.port ? 'Přístav' : st.rail ? 'Nádraží' : '';
// Výchozí název stavby st (už je v state.stations). town = město v dosahu osobní zastávky, jinak nejbližší.
export function stopNameFor(st, town) {
  const b = boxOf(st), kind = KINDS(st), used = new Set(state.stations.filter(q => q !== st).map(q => q.name)); let t = town || null, reach = false;
  if (!t || t.castle) { const c = townById(townReach(st).town); reach = !!c && !c.castle; t = t || c || nearestPlace(b.x + b.w / 2, b.y + b.h / 2); } else reach = true;
  if (!t) return (st.big ? 'Velké letiště' : kind || 'Zastávka') + ' ' + st.id;
  const plant = !kind || st.rail || st.port ? plantNear(st) : null;
  if (kind) {
    const base = kind + ' ' + t.name; if (st.rail && plant && !reach) return fit(free(used, base + ', ' + low(plant))); if (!used.has(base)) return fit(base);
    return fit(st.rail && plant && !used.has(base + ', ' + low(plant)) ? base + ', ' + low(plant) : t.castle ? free(used, base) : free(used, kind + ' ' + t.name + ', ' + partOf(st, t, kind + ' ')));
  }
  if (st.kind !== 'pax' && plant) return fit(free(used, t.name + ', ' + low(plant)));
  if (st.kind !== 'pax') return used.has(t.name + ', nákladní') ? fit(free(used, t.name + ', nákladní ' + 2).replace(/ 2 (\d+)$/, ' $1')) : fit(t.name + ', nákladní');
  return t.castle ? fit(free(used, t.name + ', hrad')) : fit(t.name + ', ' + partOf(st, t));
}
// Rozehraná hra: jen názvy, které dala hra sama („Zastávka 9“); co si hráč pojmenoval, zůstane.
export function renameOld() {
  for (const s of state.stations) { const m = /^(Zastávka|Nádraží|Přístav|Letiště|Velké letiště|Heliport) (\d+)$/.exec(s.name || ''); if (m && +m[2] === s.id) { s.name = stopNameFor(s, null); } }
}
