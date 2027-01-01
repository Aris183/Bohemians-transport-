// Podniky a zboží pro přehledovou mapu (mapa.js) a popisky ve 3D (labels.js): co na mapě stojí, co je vybrané filtrem a co kam vozit. Jen čte stav hry.
// Kdo co vyrábí a odebírá je jen v CARGO a INDUSTRY_TYPES (src/config.js); nový podnik nebo zboží se tu objeví samo, ikonu dostane v ICON.
import { SIZE, CARGO, INDUSTRY_TYPES, WAGONS, nearOf } from '../../src/config.js';
import { state } from '../../src/state.js';
import { rectDist, boxOf } from '../../src/world.js';
import { cargoOn, oreAbroad } from '../../src/import.js';
import { takesFuel } from '../../src/nuclear.js';
import { COL } from '../../src/minimap.js';
import { view } from './main.js';
import { isCastle, sightDef } from '../../src/sights.js';
import { yearOf } from '../../src/eras.js';

const ICON = { lumber: '🌲', sawmill: '🪚', coal: '⛏️', power: '⚡', quarry: '🪨', brick: '🧱', farm: '🌾', mill: '🍞', iron: '⚒️', smelter: '🔥', factory: '🏭', well: '💧', tower: '🚰', hopyard: '🌿', brewery: '🍺', vineyard: '🍇', sandpit: '🏖️', border: '🛂', nuclear: '☢️' };
export const FROM = '#ffae2b', TO = '#58b8ff';   // nakládka oranžově (kolečko, šipka nahoru), vykládka modře (čtverec, šipka dolů)
export const kindIcon = k => SPOTS[k] ? SPOTS[k].icon : ICON[k] || '🏭', kindCol = k => SPOTS[k] ? SPOTS[k].col : COL[k] || '#cccccc', kindName = k => SPOTS[k] ? SPOTS[k].name : INDUSTRY_TYPES[k].name;
export const cargoIcon = c => (WAGONS.find(w => w.cargo === c) || { icon: '📦' }).icon, up = s => s[0].toUpperCase() + s.slice(1);
const arr = v => [].concat(v);

// ---------- volba filtru: patří k nastavení zobrazení (view v main.js), ne k uložené hře ----------
// tab = 'kinds' (druhy podniků; off = vypnuté druhy) nebo 'cargo' (zboží; cargo = vybrané), labels = popisky ve 3D krajině.
export function filter() {
  let f = view.map; if (!f || typeof f !== 'object') f = view.map = {}; if (f.tab !== 'cargo') f.tab = 'kinds'; if (!Array.isArray(f.off)) f.off = []; if (!CARGO[f.cargo]) f.cargo = null; if (f.labels !== false) f.labels = true; return f;
}
export const activeCargo = () => { const f = filter(); return f.tab === 'cargo' && f.cargo && cargos().includes(f.cargo) ? f.cargo : null; };
export const filtered = () => !!activeCargo() || (filter().tab === 'kinds' && [...kinds(), ...spotKinds()].some(([k]) => filter().off.includes(k)));

// ---------- co je na mapě ----------
let list = [], towns = [], stamp = -1e9, kindsNow = null, cargosNow = null;   // druhy a zboží se počítají jednou za obnovu seznamu
// Seznam podniků { key, m: záznam ve hře, x, y: střed v polích, s: strana } se obnovuje nejvýš jednou za vteřinu; now = hned (nová hra).
export function plants(now) {
  const t = performance.now(); if (!now && t - stamp < 1000) return list; stamp = t; list = []; kindsNow = cargosNow = null;
  for (const key of Object.keys(INDUSTRY_TYPES)) for (const m of state.inds[key] || []) { const s = SIZE[INDUSTRY_TYPES[key].code]; list.push({ key, m, s, x: m.x + s / 2, y: m.y + s / 2 }); }
  towns = state.towns.map(q => ({ town: true, m: q, s: 1, x: q.x + 0.5, y: q.y + 0.5 })).sort((a, b) => b.m.pop - a.m.pop); return list;
}
export const townList = () => (plants(), towns);
export const kinds = () => { const l = plants(); if (kindsNow) return kindsNow; const n = new Map(); for (const p of l) n.set(p.key, (n.get(p.key) || 0) + 1); return kindsNow = Object.keys(INDUSTRY_TYPES).filter(k => n.has(k)).map(k => [k, n.get(k)]); };   // druhy, které na mapě opravdu jsou, s počtem

// ---------- hrady a rozhledny ----------
// Nejsou to podniky (nic nevozí), proto mají vlastní seznam. Ve filtru se zapínají stejně jako druhy podniků.
const LOOKOUTS = new Set(['klet', 'sneznik', 'libin', 'stepanka', 'diana', 'praded', 'kravihora', 'minaret', 'reistna', 'petrin', 'snezka']);   // odkud je rozhled (rozhled3d.js)
export const SPOTS = { castle: { name: 'Hrady, zámky', icon: '🏰', col: '#d9a6ff', is: isCastle }, tower: { name: 'Rozhledny', icon: '🔭', col: '#8ff0d0', is: s => LOOKOUTS.has(s.k) } };
export const spots = () => (state.sights || []).flatMap(m => { const key = Object.keys(SPOTS).find(k => SPOTS[k].is(m)); return key ? [{ key, spot: true, m, s: m.w, x: m.x + m.w / 2, y: m.y + m.h / 2 }] : []; });
export const spotKinds = () => { const l = spots(); return Object.keys(SPOTS).map(k => [k, l.filter(p => p.key === k).length]).filter(q => q[1]); };
export function spotName(s) { const d = sightDef(s); return d.before && d.from && yearOf(state.day, state.startYear) < d.from ? d.before : d.name; }
export const spotText = s => sightDef(s).text || '';

// ---------- odkud kam ----------
export const gives = (c, p) => !p.town && arr(CARGO[c].from).includes(p.key) && (p.key !== 'border' || (c === 'fuel' ? cargoOn(c) : oreAbroad()));   // hranice dováží jen to, co má právě smysl (import.js)
export const takes = (c, p) => p.town ? CARGO[c].to === 'town' : arr(CARGO[c].to).includes(p.key) && (p.key !== 'nuclear' || takesFuel(p.m));
export const sources = c => plants().filter(p => gives(c, p)), targets = c => CARGO[c].to === 'town' ? townList() : plants().filter(p => takes(c, p));
export const cargos = () => (plants(), cargosNow = cargosNow || Object.keys(CARGO).filter(c => sources(c).length || (CARGO[c].to !== 'town' && targets(c).length)));
export const dist = (a, b) => Math.round(Math.abs(a.x - b.x) + Math.abs(a.y - b.y));   // v polích po osách mapy jako hra, když počítá cestu a výdělek
export function nearest(p, to) { let b = null, bd = Infinity; for (const q of to) { const d = dist(p, q); if (q !== p && d < bd) { bd = d; b = q; } } return b && { a: p, b, d: bd }; }
export const links = c => { const to = targets(c); return sources(c).map(p => nearest(p, to)).filter(Boolean); };
// Co podnik nakládá (out) a potřebuje (need): [{ c, link: nejbližší cíl nebo zdroj }].
export function goods(p) {
  const out = [], need = []; for (const c of Object.keys(CARGO)) { if (!cargoOn(c)) continue; if (gives(c, p)) out.push({ c, link: nearest(p, targets(c)) }); if (!p.town && takes(c, p)) need.push({ c, link: nearest(p, sources(c)) }); } return { out, need };
}
export const stock = (p, c) => p.key === 'lumber' ? state.bw[p.m.y][p.m.x] : p.m[c];   // vytěžené dřevo leží u lesní těžby v mřížce state.bw
export const served = p => state.stations.some(s => { if (s.co || s.kind === 'pax') return false; const q = boxOf(s); return rectDist(q.x, q.y, q.w, p.m.x, p.m.y, p.s, q.h) <= nearOf(p.m); });   // stojí v dosahu nákladní zastávka, nádraží nebo přístav?

// Jak se má podnik nebo město ukázat: 'on' vybraný, 'from' nakládka, 'to' vykládka, 'dim' ztlumený.
export function role(p) { const c = activeCargo(); if (c) return gives(c, p) ? 'from' : takes(c, p) ? 'to' : 'dim'; return p.town || filter().tab !== 'kinds' || !filter().off.includes(p.key) ? 'on' : 'dim'; }
