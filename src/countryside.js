// Česká krajina kolem měst: úzká políčka (do padesátých let), po kolektivizaci velké lány, od roku 1995 řepka, dále pastviny, remízky a aleje podél silnic.
// Jen vzhled pro 3D svět: rozvržení se počítá z polohy, měst a roku, nic se neukládá a na pravidla to nemá vliv. Na zastavěném poli prostě zmizí.
// Pole a pastviny u farem počítá dál fields.js a mají přednost; landAt() vrací obojí stejně.
import { N, NY, T, B, FIELDS_TO } from './config.js';
import { state } from './state.js';
import { hash } from './generation.js';
import { currentYear } from './trucks.js';
import { roadJoined } from './world.js';
import { nadAt } from './nadrazi.js';
import { bendOver } from './roadbend.js';
import { syncFields, fieldRaw, fieldInfo, freeField, YEAR } from './fields.js';

export const CROPS = ['wheat', 'barley', 'beet', 'potato', 'hay', 'plough', 'rape'];   // pořadí = číslo plodiny v materiálu krajiny (lab/world3d/crops.js)
const TABLE = { ...YEAR, rape: 'ggggRgytsggg' };   // R = kvetoucí řepka (květen, pozdní pole ještě začátkem června)
// Podoba plodiny podle dne v roce; late = pole, které je o deset dní pozadu, ať se krajina nemění celá naráz.
export const stageOf = (kind, day, late = 0) => TABLE[kind][Math.floor(((day - late * 10) % 360 + 360) % 360 / 30)];
export const RAPE_YEAR = 1995, MERGE = [1950, 1960];
const NEAR = 15, STRIP = ['wheat', 'potato', 'barley', 'beet', 'hay', 'wheat', 'plough', 'hay', 'barley', 'wheat'], LAN = ['wheat', 'barley', 'wheat', 'beet', 'wheat', 'hay', 'potato', 'barley', 'plough', 'wheat'];
const inM = (x, y) => x >= 0 && y >= 0 && x < N && y < NY, pick = (l, h) => l[Math.min(l.length - 1, Math.floor(h * l.length))];

let cell = new Int32Array(0), info = [null], key = [], salt = 0; export let sigs = new Int32Array(0);   // sigs = otisk rozvržení každého bloku 16 × 16 (chunks.js)
export const townDist = (x, y) => { let d = 1e9; for (const t of state.towns) d = Math.min(d, Math.hypot(t.x - x, t.y - y)); return d; };
// Krajina je rozdělená na čtverce 8 × 8 polí posunuté po řadách jako cihly. Každý čtverec je buď orná půda (pruhy nebo lány), pastvina, nebo zůstane loukou.
const row = y => Math.floor((y + salt % 8) / 8), shift = r => Math.floor(hash(r + 5, salt) * 8), late = (a, b) => hash(a * 3 + 1, b * 7 + 2) < 0.5 ? 1 : 0;
function block(bx, by, year, put) {
  const x0 = bx * 8 - shift(by), y0 = by * 8 - salt % 8, h = (i, j = 0) => hash(bx * 131 + i, by * 197 + j + salt), q = h(1), arable = townDist(x0 + 4, y0 + 4) < NEAR ? 0.55 : 0.27;
  if (q > arable + 0.24) return; const field = (kind, ax, a, b, w, d, i) => put({ kind, ax, late: late(x0 + a, y0 + b), v: h(i, 50), big: w * d > 11 }, x0 + a, y0 + b, w, d);
  if (q > arable) { const kind = h(2) < 0.75 ? 'cow' : 'sheep', w = h(3) < 0.6 ? 3 : 2; put({ kind, ax: 0, late: 0, v: h(4), past: true }, x0 + 1 + Math.floor(h(5) * 4), y0 + 1 + Math.floor(h(6) * 4), w, 3); return; }
  const lane = year >= MERGE[0] + Math.floor(h(7) * (MERGE[1] - MERGE[0] + 1)), ax = h(8) < 0.5 ? 0 : 1;
  if (!lane) {   // úzké pásy 1 × 3 až 1 × 5, sousedé mají různé plodiny
    const k0 = Math.floor(h(9) * 10); for (let i = 0; i < 8; i++) { const c = 3 + Math.floor(h(20 + (i >> 1)) * 3); for (const [s, a, b] of [[0, 0, c], [1, c, 8]]) { if (h(30 + i, s) < 0.07) continue; const kind = STRIP[(k0 + i * 3 + s * 4 + Math.floor(h(40 + i, s) * 2)) % 10]; if (ax) field(kind, 1, i, a, 1, b - a, 60 + i + s * 9); else field(kind, 0, a, i, b - a, 1, 60 + i + s * 9); } }
    return;
  }
  const cut = h(10), list = cut < 0.45 ? [[0, 0, 8, 8]] : cut < 0.8 ? (ax ? [[0, 0, 4, 8], [4, 0, 4, 8]] : [[0, 0, 8, 4], [0, 4, 8, 4]]) : ax ? [[0, 0, 4, 8], [4, 0, 4, 4], [4, 4, 4, 4]] : [[0, 0, 8, 4], [0, 4, 4, 4], [4, 4, 4, 4]];
  list.forEach((r, i) => field(year >= RAPE_YEAR && h(70 + i) < 0.17 ? 'rape' : pick(LAN, h(80 + i)), ax, ...r, 90 + i)); if (cut < 0.62) { const a = 2 + Math.floor(h(11) * 4), b = 2 + Math.floor(h(12) * 4); put({ kind: 'copse', ax: 0, late: 0, v: h(13), copse: true }, x0 + a, y0 + b, 1, 1); }   // remízek uprostřed lánu
}
// Volá se jednou za průchod mapou; přepočítá se jen pro jinou mapu, města, farmy nebo první den roku, ve kterém se krajina mění.
export function syncLand() {
  syncFields(); const y = currentYear(), farms = state.inds.farm || [], epoch = Math.max(MERGE[0] - 1, Math.min(MERGE[1], y)) + (y >= RAPE_YEAR ? 100 : 0), k = [state.map, state.towns.length, farms, farms.length, epoch]; if (key.length && k.every((v, i) => v === key[i])) return false; key = k;
  const t = state.towns[0]; salt = t ? (t.x * 31 + t.y * 17) % 997 : 11; cell = new Int32Array(N * NY); info = [null];
  const put = (f, x, y, w, d) => { const id = info.length; info.push(f); f.id = id; f.sg = codeOf(f) + f.ax * 64 + (x & 127) * 128 + (y & 127) * 16384 + (w + d * 9) * 2097152; for (let j = Math.max(0, y); j < Math.min(NY, y + d); j++) for (let i = Math.max(0, x); i < Math.min(N, x + w); i++) cell[j * N + i] = id; };
  for (let by = 0; by <= row(NY - 1); by++) for (let bx = 0; bx * 8 - shift(by) < N; bx++) block(bx, by, y, put);
  const n = Math.ceil(N / 16); sigs = new Int32Array(n * Math.ceil(NY / 16)); for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) { const i = (y >> 4) * n + (x >> 4), f = fieldRaw(x, y); sigs[i] = Math.imul(sigs[i], 31) + (f ? 7000000 + f * 9 : cell[y * N + x] ? info[cell[y * N + x]].sg : 0) | 0; } return true;
}
const codeOf = f => (CROPS.indexOf(f.kind) + 1) * 2 + f.late, raw = (x, y) => { if (!inM(x, y)) return 0; const f = fieldRaw(x, y); return f ? -f : cell[y * N + x]; };
const open = (x, y) => freeField(x, y) && !bendOver(x, y) && !nadAt(x, y) && state.hgt[y][x] <= FIELDS_TO;   // vozovka velkého oblouku do pole nesmí
const same = (x, y, id) => raw(x, y) === id && open(x, y);
const yard = (x, y) => { for (let j = Math.max(0, y - 1); j <= Math.min(NY - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(N - 1, x + 1); i++) if (state.bld[j][i] === B.HOUSE) return true; return false; };
// Co na poli roste, nebo null: { id, kind, ax = směr řádků, late, v, past = pastvina, copse = remízek }. Osamocený zbytek po stavbě už pole není.
export function landAt(x, y) {
  const id = raw(x, y); if (!id || !open(x, y)) return null; const f = id < 0 ? farm(-id) : info[id]; if (id > 0 && yard(x, y)) return null;   // hned u domu je zahrada, ne pole
  return f.copse || same(x - 1, y, id) || same(x + 1, y, id) || same(x, y - 1, id) || same(x, y + 1, id) ? f : null;
}
const farm = id => { const f = fieldInfo(id); if (f.past === undefined) { f.past = f.kind === 'cow' || f.kind === 'sheep'; f.late = 0; f.big = true; f.farm = true; } return f; };
// Kde má pastvina plot: strany, za kterými už není stejná pastvina [x−, x+, y−, y+].
export const edges = (x, y) => { const id = raw(x, y); return [!same(x - 1, y, id), !same(x + 1, y, id), !same(x, y - 1, id), !same(x, y + 1, id)]; };

// ---------- aleje a rozcestí ----------
const built = (x, y) => !inM(x, y) || state.bld[y][x] || state.rail[y][x] || state.road[y][x] || state.bridge[y][x] || state.tunnel[y][x], homes = (x, y, any) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (inM(x + i, y + j)) { const b = state.bld[y + j][x + i]; if (b === B.HOUSE || any && b) return true; } return false; };
const straight = (x, y) => { if (!inM(x, y) || !state.road[y][x] || state.rail[y][x] || state.bridge[y][x] || state.tunnel[y][x] || state.bld[y][x]) return 0; const e = roadJoined(x, y, 1, 0) + roadJoined(x, y, -1, 0) * 1, s = roadJoined(x, y, 0, 1) + roadJoined(x, y, 0, -1) * 1; return e === 2 && !s ? 1 : s === 2 && !e ? 2 : 0; };
// Alej na poli silnice: 0 = žádná, jinak bity 1 = směr x, 2 = směr y, 4 a 8 = strana (vlevo nebo nahoře, vpravo nebo dole). Rovný úsek mimo město dlouhý aspoň 6 polí, třetina úseků.
export function alleyAt(x, y) {
  const d = straight(x, y); if (!d) return 0; const dx = d === 1 ? 1 : 0, dy = 1 - dx, along = dx ? x : y, lane = dx ? y : x; if (hash(lane * 5 + d + salt, Math.floor((along + lane * 3) / 14)) > 0.45) return 0;
  let n = 1; for (const s of [-1, 1]) for (let i = 1; i < 6 && straight(x + dx * i * s, y + dy * i * s) === d; i++) n++; if (n < 6 || homes(x, y)) return 0;
  return d + (built(x - dy, y - dx) || wet(x - dy, y - dx) ? 0 : 4) + (built(x + dy, y + dx) || wet(x + dy, y + dx) ? 0 : 8);
}
const wet = (x, y) => state.map[y][x] === T.WATER;
// Boží muka nebo kříž u rozcestí nebo zatáčky mimo město: 0 = nic, 1 = sloupek, 2 = kříž; roh = kvadrant podle hash.
export function shrineAt(x, y) {
  if (!state.road[y][x] || state.rail[y][x] || state.bridge[y][x] || state.bld[y][x] || hash(x * 7 + salt, y * 11 + 3) > 0.34) return 0; let n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (roadJoined(x, y, a, b)) n++;
  if (n < 2 || n === 2 && straight(x, y) || homes(x, y)) return 0; const [i, j] = shrineCorner(x, y); return built(x + i, y + j) || wet(x + i, y + j) ? 0 : 1 + Math.floor(hash(x + 3, y + 9) * 2);
}
export const shrineCorner = (x, y) => { const h = Math.floor(hash(x * 3, y * 5 + 1) * 4); return [h & 1 ? 1 : -1, h & 2 ? 1 : -1]; };
// Drobnosti u lesa a na louce: 1 = posed, 2 = seník, 3 = včelín; asi jedna na 20 × 20 polí.
export function hutAt(x, y) {
  if (hash(x * 13 + 7, y * 17 + salt) > 0.0045 || !freeField(x, y) || nadAt(x, y) || raw(x, y) || state.pline[y][x]) return 0; const wood = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inM(x + a, y + b) && state.map[y + b][x + a] === T.FOREST); return wood ? 1 : 2 + Math.floor(hash(x, y * 3) * 2);
}
