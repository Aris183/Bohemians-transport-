// Příběh, kapitola 2: domy poškozené nálety (1944–1945) a jejich oprava. Jen stav a pravidla, nezná obrazovku (podoba: lab/world3d/ruins3d.js).
// Data náletů mají zdroje v NAVRH-kapitola2.md. Které domy jsou poškozené, vybírá hra: jen obyčejné domy a nejvýš jeden kostel ve městě, nikdy památky ani stavby hráče. Oběti se neukazují.
// Stav: state.firm.story.raids = { město: { a: den náletu, b: cihly dovezené před ním, l: [[pole y * N + x, hodnota domu, rok domu], …], c: [pole kráterů v lese] } }.
import { N, NY, T } from './config.js';
import { state } from './state.js';
import { dayAt, inWar, warGot } from './valka.js';

// [město, datum, kolik domů, krátery v okolních lesích]
export const RAIDS = [
  ['Bratislava', [1944, 6, 16], 12], ['Pardubice', [1944, 8, 24], 14], ['Brno', [1944, 11, 20], 18], ['Hodonín', [1944, 11, 20], 8], ['Zlín', [1944, 11, 20], 5], ['Praha', [1945, 2, 14], 16], ['Nové Zámky', [1945, 3, 14], 10],
  ['České Velenice', [1945, 3, 23], 10, 24], ['České Budějovice', [1945, 3, 23], 8], ['Ústí nad Labem', [1945, 4, 17], 14], ['Plzeň', [1945, 4, 25], 14],
  ['Mladá Boleslav', [1945, 5, 9], 14], ['Mělník', [1945, 5, 9], 8],
];
export const PER_HOUSE = 6, HURT = 1, FIXING = 2;   // cihel na jeden dům; podoby domu: poškozený, v lešení
const CREWS = 3, FROM = [1945, 6, 1], TO = [1949, 6, 1];   // kolik domů naráz má lešení; bez pomoci hráče se opraví za čtyři roky po válce (pravidlo hry)
const recs = () => (inWar() && state.firm.story.raids) || null, rnd = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
function strike([name, , many, holes]) {
  const t = state.towns.find(q => q.name === name && !q.castle), l = [], woods = []; if (!t) return null; const R = Math.ceil(t.r) + 14, near = Math.max(4, Math.min(11, t.r * 0.6)), church = [];
  for (let y = Math.max(0, t.y - R); y < Math.min(NY, t.y + R + 1); y++) for (let x = Math.max(0, t.x - R); x < Math.min(N, t.x + R + 1); x++) {
    const h = state.house[y][x], d = Math.hypot(x - t.x, y - t.y); if (h && Math.floor(h / 8) === t.id) { if (h % 8 === 5) church.push({ x, y, d }); else l.push({ x, y, d: rnd(x, y) * 3 + Math.max(0, d - near) }); }
    else if (holes && state.map[y][x] === T.FOREST && !state.bld[y][x] && d < 16) woods.push({ x, y, d: rnd(x + 9, y) });
  }
  const by = (a, b) => a.d - b.d, some = l.sort(by).slice(0, Math.min(many, Math.ceil(l.length * 0.5))).concat(church.filter(c => state.hyr[c.y][c.x] + 1700 < 1950).sort(by).slice(0, 1));
  return { a: state.day, b: warGot(name, 'bricks'), l: some.map(q => [q.y * N + q.x, state.house[q.y][q.x], state.hyr[q.y][q.x]]), ...(holes ? { c: woods.sort(by).slice(0, holes).map(q => q.y * N + q.x) } : {}) };
}
// Kolik domů je opravených (i zlomek): podle dovezených cihel, nebo podle času, co je víc.
export function repaired(name) {
  const r = (recs() || {})[name]; if (!r) return 0; const a = Math.max(dayAt(...FROM), r.a), t = Math.max(0, (state.day - a) / (dayAt(...TO) - dayAt(...FROM))) * r.l.length;
  return Math.min(r.l.length, Math.max(t, (warGot(name, 'bricks') - r.b) / PER_HOUSE));
}
// Pole → podoba. Přepočítá se, jen když nálet přibude nebo oprava pokročí.
let from = null, key = '', cells = new Map(), pits = new Set();
function fresh() {
  const R = recs(); if (!R) { if (key) { from = null; key = ''; cells = new Map(); pits = new Set(); state.redraw = true; } return; }
  const k = Object.keys(R).map(n => n + Math.floor(repaired(n)) + (repaired(n) > 0 ? '+' : '')).join(); if (R === from && k === key) return; from = R; key = k; cells = new Map(); pits = new Set();
  for (const n of Object.keys(R)) { const p = repaired(n), i0 = Math.floor(p); R[n].l.forEach(([c, h, y], i) => { if (i >= i0) cells.set(c, [p > 0 && i < i0 + CREWS ? FIXING : HURT, h, y, n]); }); (R[n].c || []).forEach(c => pits.add(c)); } state.redraw = true;
}
let seen = null, day = -1; const look = () => { const s = state.firm && state.firm.story; if (s !== seen || state.day !== day) { seen = s; day = state.day; fresh(); } };
export function hurt(x, y) { look(); if (!cells.size) return 0; const q = cells.get(y * N + x); return q && state.house[y][x] === q[1] && state.hyr[y][x] === q[2] ? q[0] : 0; }   // přestavěný nebo nový dům už poškozený není
export const pitAt = (x, y) => { look(); return pits.has(y * N + x) && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x] && state.map[y][x] !== T.WATER; };   // kráter po bombě v lese; zůstane napořád
export const hurtNote = (x, y) => { const h = hurt(x, y); return h === HURT ? 'poškozený náletem, čeká na opravu. Cihly dovezené do města ji zrychlí.' : h === FIXING ? 'opravuje se. Cihly dovezené do města to zrychlí.' : ''; };
// Jednou za den: nálety, jejichž den přišel.
export function raidsDaily() {
  if (!inWar()) return; const s = state.firm.story, R = s.raids || {}; let n = 0;
  if (state.day < dayAt(1948)) for (const q of RAIDS) if (!R[q[0]] && state.day >= dayAt(...q[1])) { const r = strike(q); if (r) { R[q[0]] = r; n++; } }
  if (n) { s.raids = { ...R }; } day = -1; look();
}
