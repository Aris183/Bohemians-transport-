// Hrady a turisté. Umístění na nové mapě (2 až 4 hrady podle velikosti, jeden u města, ostatní osaměle na kopcích) a turistická linka:
// osobní zastávka u hradu má jako cíl záporné číslo hradu, turisté čekají na zastávkách měst, odkud k němu něco jezdí, a po 3 dnech se vracejí.
import { mapSide, N, NY, T, DAY_TICKS } from './config.js';
import { state, notify } from './state.js';
import { freeArea, inMap } from './world.js';
import { floorAt } from './hraze.js';
import { yearOf } from './eras.js';
import { cityOf } from './cities.js';
import { isReal, onCzechia, onSlovakia, tileAt } from './cesko.js';
import { SLOVAK_CASTLES } from './slovensko.js';
import { REAL_CASTLES } from './hrady.js';
import { CASTLES, bareTile, castles, levelled, midLevel, placeSight, spanOf, terrace } from './sights.js';

export const castleCount = () => mapSide() < 100 ? 2 : mapSide() < 200 ? 3 : 4;
const TOWN_GAP = 6, BACK_DAYS = 3;   // odstup od okraje města a za kolik dní se návštěvník vrací
const clearRect = (x, y, w, h) => { for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (!bareTile(a, b)) return false; return true; };
// Kde by u hradu stála zastávka: volná rovina 2 × 2 do 3 polí.
// Místo ve výšce hladiny těsně u vody se po zvednutí krajiny (raiseLand v generation.js) změní na svažitý břeh.
const sinks = (x, y) => { if (state.hgt[y][x] !== floorAt(x, y)) return false; for (let b = y - 1; b < y + 3; b++) for (let a = x - 1; a < x + 3; a++) if (inMap(a, b) && state.map[b][a] === T.WATER) return true; return false; };
export function stopRoom(s) { for (let y = s.y - 4; y < s.y + s.h + 3; y++) for (let x = s.x - 4; x < s.x + s.w + 3; x++) if (x > 0 && y > 0 && x < N - 2 && y < NY - 2 && (x + 2 <= s.x || x >= s.x + s.w || y + 2 <= s.y || y >= s.y + s.h) && freeArea(x, y, 2) && !sinks(x, y)) return true; return false; }
function toward(x, y, w, h) { let t = null, m = Infinity; for (const q of state.towns) { const d = Math.hypot(q.x - x, q.y - y); if (d < m) { m = d; t = q; } } if (!t) return 1; const vx = t.x - x - w / 2, vy = t.y - y - h / 2; return Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 0 : 2) : vy > 0 ? 1 : 3; }
function around(x, y, w, h, R) { let forest = 0, water = 0, sum = 0, n = 0; for (let b = y - R; b < y + h + R; b++) for (let a = x - R; a < x + w + R; a++) { if (!inMap(a, b)) continue; n++; sum += state.hgt[b][a]; if (state.map[b][a] === T.FOREST) forest++; else if (state.map[b][a] === T.WATER) water++; } return { forest: forest / n, water: water / n, low: sum / n }; }
const WANT = { karlstejn: [1, 2, 1], krivoklat: [0.8, 3, 1], bezdez: [2, 2, 0], trosky: [1.6, 0.5, 0], kost: [0.2, 1.5, 6], hluboka: [0.7, 0.5, 4] };   // na čem druhu záleží: výška, les, voda

const GEO = { karlstejn: [49.939, 14.188], krivoklat: [50.038, 13.872], bezdez: [50.539, 14.720], trosky: [50.516, 15.231], kost: [50.490, 15.135], hluboka: [49.051, 14.441] };   // skutečná poloha (cesko.js)
const glade = s => { for (let b = s.y - 1; b <= s.y + s.h; b++) for (let a = s.x - 1; a <= s.x + s.w; a++) if (inMap(a, b) && state.map[b][a] === T.FOREST) { state.map[b][a] = T.GRASS; state.stock[b][a] = 0; } return s; };   // les těsně u hradu ustoupí, ať je vidět
function wild(k, rng, gap, at, R = 11) {   // at = [x, y]: jen poblíž skutečného místa, nejvýš R polí daleko   // osamocený hrad v přírodě
  const list = [], [ph, pf, pw] = CASTLES[k].want || WANT[k];
  for (let i = 0; i < 400; i++) {
    const x = at ? at[0] - R + Math.floor(rng() * R * 2) : 4 + Math.floor(rng() * (N - 12)), y = at ? at[1] - R + Math.floor(rng() * R * 2) : 4 + Math.floor(rng() * (NY - 12)), d = toward(x, y, 3, 3), [w, h] = spanOf(k, d); if (!clearRect(x, y, w, h)) continue;
    if (state.towns.some(t => Math.hypot(t.x - x - 1, t.y - y - 1) < t.r + TOWN_GAP) || castles().some(c => Math.hypot(c.x - x, c.y - y) < gap)) continue;
    if (Object.values(state.inds).some(l => l.some(m => Math.abs(m.x - x) < 7 && Math.abs(m.y - y) < 7))) continue;
    const a = around(x, y, w, h, 6); list.push({ x, y, w, h, d, s: (midLevel(x, y, w, h) - a.low) * ph + a.forest * pf + Math.min(0.25, a.water) * pw + rng() * 0.4 - (at ? Math.hypot(x - at[0], y - at[1]) * (CASTLES[k].geo ? 0.3 : 0.15) : 0) });
  }
  list.sort((a, b) => b.s - a.s);
  for (const r of list) { const L = midLevel(r.x, r.y, r.w, r.h), run = (k !== 'kost' && terrace(r.x, r.y, r.w, r.h, L + 1, 110)) || levelled(r.x, r.y, r.w, r.h, 110); if (!run) continue; const old = state.hgt.map(q => q.slice()); run(); if (!stopRoom(r)) { state.hgt = old; continue; } return glade(placeSight(k, r.x, r.y, r.d)); }
  return null;
}
function atTown(k, t, out = 2, most = 60) {   // zámek nad městem: na kraji zástavby, spíš výš; out = o kolik polí za městem se hledá, most = kolik rohů se smí srovnat
  const list = [], R = t.r + out;
  for (let y = t.y - R; y <= t.y + R; y++) for (let x = t.x - R; x <= t.x + R; x++) { const d = toward(x, y, 2, 1), [w, h] = spanOf(k, d); if (!clearRect(x, y, w, h)) continue; const q = Math.hypot(x + w / 2 - t.x, y + h / 2 - t.y); if (q < 4 || q > R + 1) continue; list.push({ x, y, w, h, d, s: midLevel(x, y, w, h) - q * 0.15 }); }
  list.sort((a, b) => b.s - a.s);
  for (const r of list.slice(0, 120)) { const run = levelled(r.x, r.y, r.w, r.h, most); if (!run) continue; const old = state.hgt.map(q => q.slice()); run(); if (!stopRoom(r)) { state.hgt = old; continue; } return placeSight(k, r.x, r.y, r.d, t.id); }
  return null;
}
// Slovenský hrad co nejblíž skutečnému místu (smí i těsně k městu), přednost má výška a u Děvína a Bratislavy voda. Kopec pod hradem se zvedne nejvýš o dvě hladiny.
const ROCK = { blava: [0.5, 5], devin: [0.8, 6], bojnice: [0.3, 0], orava: [0.8, 2], spis: [1.2, 0] };   // na čem záleží: výška, voda
function atReal(k, X, Y) {
  const R = 13, list = [], [ph, pw] = ROCK[k];
  for (let y = Y - R; y <= Y + R; y++) for (let x = X - R; x <= X + R; x++) {
    const d = toward(x, y, 3, 3), [w, h] = spanOf(k, d); if (!clearRect(x, y, w, h)) continue; const far = Math.hypot(x + w / 2 - X - 0.5, y + h / 2 - Y - 0.5); if (far > R) continue;
    if (castles().some(c => Math.hypot(c.x - x, c.y - y) < 6) || Object.values(state.inds).some(l => l.some(m => Math.abs(m.x - x) < 6 && Math.abs(m.y - y) < 6))) continue;
    const a = around(x, y, w, h, 4); list.push({ x, y, w, h, d, s: (midLevel(x, y, w, h) - a.low) * ph + Math.min(0.25, a.water) * pw - far * 0.45 });
  }
  list.sort((a, b) => b.s - a.s);
  for (const n of [60, 999]) for (const up of k === 'bojnice' ? [1, 0] : [2, 1, 0]) for (const r of list.slice(n > 60 ? 60 : 0, n)) {
    const run = terrace(r.x, r.y, r.w, r.h, midLevel(r.x, r.y, r.w, r.h) + up, 160); if (!run) continue; const old = state.hgt.map(q => q.slice()); run(); if (!stopRoom(r)) { state.hgt = old; continue; }
    let t = 0, m = 4; for (const q of state.towns) { const e = Math.hypot(q.x - r.x - r.w / 2, q.y - r.y - r.h / 2) - q.r; if (e < m) { m = e; t = q.id; } } return glade(placeSight(k, r.x, r.y, r.d, t));
  }
  return null;
}
export function generateCastles(rng) {
  if (!state.towns.length) return;   // prázdná mapa bez měst zůstane prázdná
  const kinds = Object.keys(CASTLES).filter(k => k !== 'krumlov' && !CASTLES[k].sk && !CASTLES[k].geo), want = castleCount(); for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  const list = state.towns.filter(t => t.name !== 'Praha' && t.kind >= 1 && !cityOf(t) && !t.free).sort((a, b) => (b.name === 'Český Krumlov') - (a.name === 'Český Krumlov') || b.kind - a.kind);
  if (isReal()) { const t = list.find(q => q.name === 'Český Krumlov'); if (t) atTown('krumlov', t) || atTown('krumlov', t, 8, 200); }   // skutečné město si jméno nemění
  else for (const t of list) if (atTown('krumlov', t)) { if (t.name !== 'Český Krumlov') { const o = state.towns.find(q => q.name === 'Český Krumlov'); if (o) o.name = t.name; t.name = 'Český Krumlov'; } break; }
  if (isReal()) { if (onCzechia()) for (const k of kinds) wild(k, rng, 4, tileAt(...GEO[k])); if (onSlovakia()) for (const k in SLOVAK_CASTLES) atReal(k, ...tileAt(...SLOVAK_CASTLES[k])); if (onCzechia()) for (const k in REAL_CASTLES) { if (N < (REAL_CASTLES[k].resort || REAL_CASTLES[k].min || 0)) continue; const at = tileAt(...REAL_CASTLES[k].geo); wild(k, rng, 4, at) || wild(k, rng, 4, at, 18); } return; }   // všechny hrady na svých místech, další české (hrady.js) až po nich
  for (const gap of [25, 16, 9]) for (const k of kinds) { if (castles().length >= want) return; if (!castles().some(c => c.k === k)) wild(k, rng, Math.min(gap, mapSide() / 4)); }
}

// ---------- turisté ----------
export const TOUR_FULL = 400, CASTLE_COUNTS = '2 až 4';   // tolik obyvatel v dosahu městské zastávky dá hradu plný počet turistů
const SEASON = [0.2, 0.2, 0.2, 0.6, 0.9, 1.3, 1.3, 1.3, 0.9, 0.6, 0.2, 0.2];
export const seasonNow = () => SEASON[Math.floor((state.day % 360) / 30)];
export const castleEra = y => y < 1930 ? 0.6 : y < 1939 ? 0.8 : y < 1946 ? 0.3 : y < 1960 ? 0.8 : y < 1990 ? 1 : 1.3;
const yearNow = () => yearOf(state.day, state.startYear);
export const touristsPerMonth = c => CASTLES[c.k].base * DAY_TICKS / 2 * seasonNow() * castleEra(yearNow());
export const castleOf = (x, y, w, h, R) => { let best = null, m = Infinity; for (const c of castles()) { const d = Math.max(Math.max(0, x - (c.x + c.w - 1), c.x - (x + w - 1)), Math.max(0, y - (c.y + c.h - 1), c.y - (y + h - 1))); if (d <= R && d < m) { m = d; best = c; } } return best && { c: best, d: m }; };
// Záznam hradu tam, kde kód čeká město (jméno, poloha); pop = 0, takže nikde nepřidá obyvatele.
export const asPlace = c => ({ id: -c.id, name: CASTLES[c.k].name, x: c.x + (c.w >> 1), y: c.y + (c.h >> 1), pop: 0, houses: 0, castle: c });
function visits(c) { const y = yearNow(); if (c.y1 !== y) { c.last = c.y1 === y - 1 ? c.visit || 0 : 0; c.visit = 0; c.y1 = y; } return c; }
export const visitsOf = c => { visits(c); return { now: c.visit, last: c.last || 0 }; };
// Vozidlo přivezlo k hradu n lidí (volá trucks.js při výstupu).
export function castleArrived(id, n) {
  const c = castles().find(q => q.id === -id); if (!c || !(n > 0)) return; visits(c);
  if (!c.total) notify((CASTLES[c.k].resort ? '⛰️ Do střediska <b>' : '🏰 K hradu <b>') + CASTLES[c.k].name + '</b> přijeli první turisté. Za ' + BACK_DAYS + ' dny se budou chtít vrátit.');
  c.total = (c.total || 0) + n; c.visit += n; (c.back = c.back || []).push([Math.floor(state.day) + BACK_DAYS, n]);
}
// Příběh: kdo vystoupí ve vsi nebo městě do WALK polí od hradu, dojde na hrad pěšky a úkolu se počítá (c.walk). Turistickou linku ani počty návštěv to nemění.
export const WALK = 10;
export function castleWalk(st, n) { if (!state.firm || !state.firm.story || state.asCo || !(n > 0)) return; const c = castleOf(st.x, st.y, 1, 1, WALK); if (c) c.c.walk = (c.c.walk || 0) + n; }
export const guests = c => (c.total || 0) + (c.walk || 0);
// Zastávka u hradu: kdo přijel, chce po 3 dnech domů, do měst, kam odsud něco jezdí.
export function castleHome(st, c, served, max) {
  st.pax = st.pax || {}; const to = [...served].filter(id => id > 0); for (const id of Object.keys(st.pax)) if (!served.has(+id)) delete st.pax[id]; if (!c.back || !to.length) return;
  c.back = c.back.filter(q => { if (q[0] > state.day) return true; let room = max - Object.values(st.pax).reduce((s, n) => s + n, 0); while (q[1] > 0 && room > 0) { const id = to[Math.floor(Math.random() * to.length)]; st.pax[id] = (st.pax[id] || 0) + 1; q[1]--; room--; } return q[1] > 0 && q[0] > state.day - 30; });
}
// Jeden krok (DAY_TICKS× za den): do měst, odkud k hradu něco jezdí, přijdou turisté navíc. stops(c) = [{ st, pop }] zastávky, které hrad obsluhují.
export function touristStep(stops, max) {
  for (const c of castles()) {
    const list = stops(c); if (!list.length) continue; const n = touristsPerMonth(c) / 30 / DAY_TICKS / list.length;
    for (const { st, pop } of list) { st.tur = (st.tur || 0) + n * Math.min(1, pop / TOUR_FULL); let k = Math.floor(st.tur); if (!k) continue; st.tur -= k; st.pax = st.pax || {}; k = Math.min(k, max(st) - Object.values(st.pax).reduce((s, q) => s + q, 0)); if (k > 0) st.pax[-c.id] = (st.pax[-c.id] || 0) + k; }
  }
}
const f1 = n => Math.round(n).toLocaleString('cs-CZ');
export const castleRows = c => { const v = visitsOf(c), s = seasonNow(); return ['<b>Turisté:</b> teď asi ' + f1(touristsPerMonth(c)) + ' za měsíc (' + (s > 1 ? 'hlavní sezóna' : s > 0.5 ? 'sezóna' : 'mimo sezónu, ta je od dubna do října') + ')', '<b>Letos navštívilo:</b> ' + f1(v.now) + (v.last ? ' · loni ' + f1(v.last) : '')]; };
