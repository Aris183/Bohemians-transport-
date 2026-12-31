// Provoz vlaků: semafory (blokové zabezpečení) a srážky. Simulace, nezná obrazovku.
// Semafor stojí na rovné koleji a dělí trať na úseky (bloky). Typy semaforů a jejich popisy jsou v signals.js, pravidla (podle OpenTTD) tady:
//  - blokový a výjezdový pustí vlak, jen když v úseku za ním není jiný vlak; vjezdový a kombinovaný navíc jen, když svítí zeleně aspoň jeden výjezdový za ním,
//  - cestový pustí vlak, když si zamluví cestu (k.rsv), která se nekříží s jinými vlaky; z druhé strany se projíždí volně (jednosměrný cestový ne).
// Kde semafor není, nebo když rychlejší vlak dojede pomalejší, vlaky se srazí a oba se zničí (pokuta, vrak).
import { czk } from './currency.js';
import { state, notify } from './state.js';
import { N, NY, B, COST, wagonLen, vehGap, locoLen } from './config.js';
import { bfs } from './pathfinding.js';
import { inMap, isRailPassable, dgLinks, railJoined, tubeAt } from './world.js';
import { apart } from './deep.js';
import { railOwner } from './owner.js';
import { effWagons, locoOf, isTrain, vehName, trainRoute } from './trucks.js';
import { signalType, isPathSignal, isEntry, isExit, controls, wrongWay } from './signals.js';
import { book } from './finance.js';

const CRASH_DIST = 0.6;      // vzdálenost středů vozů (v polích), pod kterou se vlaky srazí
const CRATER_DAYS = 60;   // jak dlouho je vidět ohořelé místo po letadle (crash.js)
const WRECK_DAYS = 30 / 2;   // (den trvá 2 s; vrak hoří jako dřív asi 30 s při ×1)       // jak dlouho vrak hoří
const STUCK_STEPS = 1800;    // po tolika krocích čekání (~90 s při ×1) vlak couvne do depa, aby se uvolnila trať

// Polohy lokomotivy a vagónů jako v kreslení (po stopě lokomotivy), jen bez natočení.
// Stopa vlaku od lokomotivy dozadu (nejbližší bod první). Při couvání (k.rev) jedou vagóny PŘED lokomotivou po trase, kterou teprve pojede (k.path a k.ext).
export function consistTrail(k) {
  if (k.rev) return [{ x: k.x, y: k.y }, ...(k.path || []), ...(k.ext || [])];
  const h = k.hist || [], r = new Array(h.length);
  for (let i = 0; i < h.length; i++) r[i] = h[h.length - 1 - i];
  return r;
}
// Čára, po které vlak leží: od lokomotivy po stopě až k poslednímu vagónu. Po otočení v nádraží vede přes místo obratu, kam vagóny teprve dojedou.
export function bodyLine(k) {
  const n = effWagons(k).length, out = [{ x: k.x, y: k.y }]; if (!n) return out;
  let left = (locoLen(locoOf(k)) + wagonLen) / 2 + vehGap + (n - 1) * (wagonLen + vehGap), a = out[0];
  for (const p of consistTrail(k)) {
    const d = Math.hypot(p.x - a.x, p.y - a.y); if (d < 1e-9) continue;
    if (d >= left) { out.push({ x: a.x + (p.x - a.x) * left / d, y: a.y + (p.y - a.y) * left / d }); break; }
    left -= d; a = { x: p.x, y: p.y }; out.push(a);
  }
  return out;
}
export function trainPoints(k) {
  const pts = [{ x: k.x, y: k.y }], h = consistTrail(k);
  let cur = { x: k.x, y: k.y }, j = 0;
  const nW = effWagons(k).length;
  for (let i = 1; i <= nW; i++) {
    let need = (i === 1 ? locoLen(locoOf(k)) : wagonLen) / 2 + wagonLen / 2 + vehGap;
    while (j < h.length) {
      const p = h[j], dd = Math.hypot(p.x - cur.x, p.y - cur.y);
      if (dd >= need) { const t = need / dd; cur = { x: cur.x + (p.x - cur.x) * t, y: cur.y + (p.y - cur.y) * t }; need = 0; break; }
      need -= dd; cur = { x: p.x, y: p.y }; j++;
    }
    pts.push(cur);
  }
  return pts;
}

// ---- síť: úseky (bloky) mezi semafory ----
// Úsek = všechny koleje, na které se dá dojet bez projetí semaforu. Pole se semaforem samo v žádném úseku není; vlak čeká na poli před ním.
let net = null, netSig = 0, netFor = null, gen = 0;   // gen = číslo kroku (kvůli mezipaměti světel)
const keyOf = t => t.x + ',' + t.y, tileKey = p => Math.round(p.x) + ',' + Math.round(p.y);
const atTile = k => Math.abs(k.x - Math.round(k.x)) < 1e-6 && Math.abs(k.y - Math.round(k.y)) < 1e-6;   // stojí vlak přesně uprostřed pole?
// Směr jízdy přes semafor na poli a, když vlak pokračuje na pole b (1 / −1, viz signalLinks).
const rank = (dx, dy) => dx + dy + dx / 10, dirOf = (a, b) => { const e = net && net.at.get(keyOf(a)); if (e) { if (b.x === e.plus.x && b.y === e.plus.y) return 1; if (b.x === e.minus.x && b.y === e.minus.y) return -1; } return Math.sign(rank(b.x - a.x, b.y - a.y)); };
const reset = () => { net = null; gen++; };
// Otisk kolejí: úseky se počítají znovu, jen když se koleje, depa nebo semafory změnily. Po stavbě a bourání (railsTouched, volá buildings.js) se projde celá mapa,
// jinak v každém průchodu smyčky jen každý 16. řádek: celá velká mapa pokaždé stála čtvrtinu času simulace a kontrola po částech zachytí i zásah odjinud.
let touched = true, turn = 0, rows = [], grid = null;   // grid = mřížka kolejí při poslední kontrole; po načtení nebo nové hře je to jiný objekt
export const railsTouched = () => { touched = true; };
function rowHash(y) { let h = 0; const r = state.rail[y], b = state.bridge[y], t = state.tunnel[y], d = state.dg[y], c = state.bld[y], u = state.cut[y]; for (let x = 0; x < N; x++) h = Math.imul(h, 31) + r[x] + u[x] * 70001 + b[x] * 5 + t[x] * 41 + d[x] * 331 + c[x] * 5003 | 0; return h; }
function railsChanged() {
  let h = state.depots.length, diff = false; const all = touched || rows.length !== NY || grid !== state.rail; grid = state.rail; if (all) rows.length = NY; touched = false; turn = (turn + 1) % 16;
  for (const o of state.depots) h = Math.imul(h, 31) + (o.face || 0) | 0;
  if (h !== netSig) { netSig = h; diff = true; }
  for (let y = all ? 0 : turn; y < NY; y += all ? 1 : 16) { const v = rowHash(y); if (rows[y] !== v) { rows[y] = v; diff = true; } }
  return diff;
}
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Dá se z koleje (x, y) dojet na sousední pole ve směru d? (Stejná pravidla jako hledání cesty.) Jediné místo, odkud úseky i směr semaforů berou napojení kolejí.
const joined = (x, y, d) => inMap(x + d[0], y + d[1]) && !!(d[0] && d[1] ? isRailPassable(x + d[0], y + d[1]) : railJoined(x, y, d[0], d[1]));   // souběžné tratě, koleje nádraží vedle sebe a depo mimo vrata jsou zvlášť
// Železniční tunel pod jinou kolejí: pro semafory je to jeden úsek jako křížení, takže vlaky na sebe počkají a nic se neplete.
const tubeLink = (x, y, d) => { if (!state.deep || (d[0] && d[1])) return false; const v = tubeAt(x, y); return v > 2 && (v % 2 === 1) === !!d[0] && tubeAt(x + d[0], y + d[1]) === v; };
// Kříží šikmý spoj z pole (x, y) směrem d jiná šikmá kolej?
const crossed = (x, y, d) => inMap(x + d[0], y + d[1]) && dgLinks(x + d[0], y).some(q => q[0] === -d[0] && q[1] === d[1]);
// Kam vede kolej z pole: rovné i šikmé směry [dx, dy].
export const trackLinks = (x, y) => [...SIDES, ...dgLinks(x, y)].filter(d => joined(x, y, d));
// Kolej pod semaforem má dva konce: plus (dir 1) a minus (dir −1). plus = k vyšším souřadnicím, u šikmé koleje napříč (x roste, y klesá) k vyššímu x.
export function signalLinks(s) {
  const l = trackLinks(s.x, s.y); if (l.length === 2) { const [a, b] = l; return rank(...a) > rank(...b) ? { plus: a, minus: b } : { plus: b, minus: a }; }
  return !l.length || l.some(d => d[0] && !d[1]) ? { plus: [1, 0], minus: [-1, 0] } : { plus: [0, 1], minus: [0, -1] };   // odbočka nebo konec koleje postavené až po semaforu
}
function network() {
  if (net && netFor === state.signals) return net;
  const block = new Map(), sig = new Map(state.signals.map(s => [keyOf(s), s])); let id = 0;
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) {
    const key = x + ',' + y;
    if (!isRailPassable(x, y) || block.has(key) || sig.has(key)) continue;
    const q = [[x, y]]; block.set(key, id);
    for (let i = 0; i < q.length; i++) {
      const [cx, cy] = q[i];
      for (const d of [...SIDES, ...dgLinks(cx, cy)]) {
        const nx = cx + d[0], ny = cy + d[1], nk = nx + ',' + ny;
        if (d[0] && d[1] && crossed(cx, cy, d)) for (const [px, py] of [[nx, cy], [cx, ny]]) { const pk = px + ',' + py; if (!block.has(pk) && !sig.has(pk)) { block.set(pk, id); q.push([px, py]); } }   // křížení dvou šikmých kolejí je jeden úsek, i když nemají společné pole
        if (!inMap(nx, ny) || block.has(nk) || sig.has(nk) || !(joined(cx, cy, d) || tubeLink(cx, cy, d))) continue;
        block.set(nk, id); q.push([nx, ny]);
      }
    }
    id++;
  }
  // semafory a úseky po obou stranách; pbs = úseky s cestovým semaforem (vlak v nich jede jen po zamluvené cestě), signed = úseky, u kterých stojí aspoň jeden semafor
  const pbs = new Set(), signed = new Set(), edges = state.signals.map(s => {
    const l = signalLinks(s), minus = { x: s.x + l.minus[0], y: s.y + l.minus[1] }, plus = { x: s.x + l.plus[0], y: s.y + l.plus[1] }, e = { s, minus, plus, bm: block.get(keyOf(minus)), bp: block.get(keyOf(plus)) };
    [e.bm, e.bp].forEach(b => { if (b !== undefined) { signed.add(b); if (isPathSignal(s)) pbs.add(b); } });
    return e;
  });
  net = { block, sig, edges, at: new Map(edges.map(e => [keyOf(e.s), e])), pbs, signed, oneWay: state.signals.some(s => s.dir && s.type !== 'path') }; netFor = state.signals;
  return net;
}
// Osa koleje, na které semafor stojí ('x' / 'y').
export const signalAxis = s => signalLinks(s).plus[0] ? 'x' : 'y';
// Pro hledání cesty (bfs): vlak nesmí proti šipce jednosměrného semaforu. null = žádný takový na mapě není.
export function oneWayGate() {
  if (!state.signals.length || !network().oneWay) return null;
  const { sig } = network();
  return (x, y, dx, dy) => { const s = sig.get(x + ',' + y); return !s || !wrongWay(s, dirOf(s, { x: x + dx, y: y + dy })); };
}
// Vede trasa přes jednosměrný semafor (po šipce)? Takovou tratí jezdí vlaky jen jedním směrem.
export const oneWayRoute = path => { if (!state.signals.length) return false; const { sig } = network(); return path.some((t, i) => { const s = sig.get(keyOf(t)); return s && s.dir && s.type !== 'path' && path[i + 1] && dirOf(t, path[i + 1]) === s.dir; }); };

// Volá se jednou za průchod herní smyčky (koleje se mohly změnit) a po každém kroku vozidel.
export function trafficFrame() {
  if (state.signals.length && railsChanged()) { if (state.signals.some(lost)) state.signals = state.signals.filter(s => !lost(s)); reset(); }
  trafficStep();
}
const lost = s => !state.rail[s.y][s.x] || !!state.bld[s.y][s.x];   // kolej pod semaforem zmizela (zbytek šikmé trati), nebo na ní vzniklo nádraží
export function trafficStep() {
  gen++; updateYields();
  for (const k of state.trucks) if (k.rsv && !granted(k)) k.rsv = null;   // povolený kus cesty je projetý, nebo se trasa změnila
}

// ---- kde vlak je a co má povolené ----
// k.rsv = poslední pole („x,y“) začátku trasy k.path, který má vlak povolený (zamluvený). Zamluvená pole patří jen jemu, dokud je neprojede.
function granted(k) { return k.rsv && k.path ? k.path.findIndex(t => keyOf(t) === k.rsv) + 1 : 0; }   // kolik polí trasy má povolených
const midKey = (a, b) => a.x !== b.x && a.y !== b.y ? (a.x + b.x) / 2 + ',' + (a.y + b.y) / 2 : null;   // střed šikmého kroku: dvě křížící se šikmé koleje nemají společné pole, jen tento bod
function pathKeys(k, n) {
  const out = []; let a = { x: Math.round(k.x), y: Math.round(k.y) };
  for (const t of [...k.path.slice(0, n), ...(k.rev && k.ext || [])]) { const m = midKey(a, t); if (m) out.push(m); out.push(keyOf(t)); a = t; }
  return out;
}
// Pole, na kterých vlak stojí celou délkou (i pole, na které právě najíždí). Vlak v depu nikde nepřekáží.
const bodies = new WeakMap();
function bodyKeys(t) {
  const g = t.path && t.path[0], n = effWagons(t).length, c = bodies.get(t);
  if (c && c.x === t.x && c.y === t.y && c.g === g && c.n === n && c.rev === t.rev) return c.keys;
  const keys = new Set(), pts = bodyLine(t);
  const add = (x, y) => {
    const rx = Math.round(x), ry = Math.round(y), hx = Math.floor(x) + 0.5, hy = Math.floor(y) + 0.5;
    if (state.bld[ry][rx] !== B.RDEPOT) keys.add(rx + ',' + ry);
    if (Math.abs(x - hx) < 0.3 && Math.abs(y - hy) < 0.3) keys.add(hx + ',' + hy);
  };
  pts.forEach((p, i) => { const q = pts[i - 1] || p, n = Math.max(1, Math.ceil(Math.hypot(p.x - q.x, p.y - q.y) / 0.25)); for (let j = 1; j <= n; j++) add(q.x + (p.x - q.x) * j / n, q.y + (p.y - q.y) * j / n); });
  if (g && !atTile(t)) add(g.x, g.y);
  bodies.set(t, { x: t.x, y: t.y, g, n, rev: t.rev, keys });
  return keys;
}
const otherTrains = k => state.trucks.filter(t => t !== k && t.out && isTrain(t));
const keysOf = t => { const n = granted(t); return n ? [...bodyKeys(t), ...pathKeys(t, n)] : bodyKeys(t); };
// Čeká vlak t (přímo, nebo přes další čekající vlaky) na vlak k? Pak se bez uhnutí nikdo nehne. k.sigBy = číslo vlaku, na který k čeká.
function waitsFor(t, k) { for (let i = 0; t && t.sigWait > 0 && i < 20; i++) { const id = t.sigBy; if (id === k.id) return true; t = state.trucks.find(q => q.id === id); } return false; }
// První vlak, který vlaku k překáží; přednost má ten, který sám čeká na k.
function worst(k, test) { const l = otherTrains(k).filter(test); return (k && l.length > 1 && l.find(t => waitsFor(t, k))) || l[0] || null; }
// Je vlak t v úseku b (nebo na poli tile), nebo tam má zamluvenou cestu? Pole se semaforem patří k oběma sousedním úsekům: dokud na něm stojí poslední vagón, další vlak by na poli před semaforem narazil do něj.
const inBlock = (t, b, tile) => { const { block, at } = network(); for (const key of keysOf(t)) { if (key === tile || (b !== undefined && block.get(key) === b)) return true; const e = b !== undefined && at.get(key); if (e && (e.bm === b || e.bp === b)) return true; } return false; };
// Který jiný vlak než k je v úseku b (nebo na poli tile)? Vlak, který vlaku k uhnul do výhybny a nestojí mu v cestě, nepočítá.
function occupant(b, tile, k) {
  return worst(k, t => {
    if (k && t.yieldTo === k.id && !(t.path && t.path.length)) { const own = bodyKeys(t); if (!k.path.some(q => own.has(keyOf(q)))) return false; }
    return inBlock(t, b, tile);
  });
}

// ---- barva semaforu ----
// Výjezdové (a kombinované) semafory, kterými se z úseku b odjíždí, kromě semaforu s.
function exitsOf(b, s) {
  const out = [];
  if (b !== undefined) for (const e of network().edges) if (e.s !== s && isExit(e.s)) {
    if (e.bm === b && controls(e.s, 1)) out.push({ s: e.s, mv: 1 });
    if (e.bp === b && controls(e.s, -1)) out.push({ s: e.s, mv: -1 });
  }
  return out;
}
// Blokový, vjezdový, výjezdový a kombinovaný: co brání vlaku k (nebo komukoli) projet směrem mv? null = zelená, jinak { by: vlak, why }.
function closed(s, mv, k, seen = []) {
  const e = network().edges.find(q => q.s === s), tile = mv > 0 ? e.plus : e.minus, b = mv > 0 ? e.bp : e.bm, by = occupant(b, keyOf(tile), k);
  if (by) return { by, why: 'block' };
  if (!isEntry(s) || seen.includes(s)) return null;
  const ex = exitsOf(b, s); if (!ex.length) return null;   // bez výjezdových semaforů jako blokový
  let first = null;
  for (const x of ex) { const c = closed(x.s, x.mv, k, [...seen, s]); if (!c) return null; first = first || c; }
  return { by: first.by, why: 'entry' };
}
// Světla semaforu: pro každý směr, pro který platí, { mv, green }. Obousměrný má dvě, každé hlídá úsek na druhé straně.
const lights = new WeakMap();
export function signalLights(s) {
  const c = lights.get(s); if (c && c.gen === gen && c.type === s.type && c.dir === s.dir && netFor === state.signals) return c.list;
  network();
  const list = [1, -1].filter(mv => controls(s, mv)).map(mv => {
    const near = state.trucks.find(t => t.out && isTrain(t) && t.path && t.path.some((p, i) => i < (isPathSignal(s) ? granted(t) : 3) && p.x === s.x && p.y === s.y && t.path[i + 1] && dirOf(p, t.path[i + 1]) === mv));   // vlak, který se k semaforu právě blíží
    return { mv, green: isPathSignal(s) ? !!near : !closed(s, mv, near) };   // cestový svítí zeleně, jen když přes něj má některý vlak zamluvenou cestu
  });
  lights.set(s, { gen, type: s.type, dir: s.dir, list });
  return list;
}
export const signalGreen = (s, mv) => signalLights(s).some(l => l.mv === mv && l.green);

// ---- smí vlak dál? ----
// Kolik polí trasy vede k dalšímu bezpečnému místu: před další semafor, který pro vlak platí, jinak do cíle (nádraží, depo).
function safeCount(k) {
  const { sig } = network();
  for (let i = 1; i < k.path.length - 1; i++) { const s = sig.get(keyOf(k.path[i])), mv = s && dirOf(k.path[i], k.path[i + 1]); if (s && (controls(s, mv) || wrongWay(s, mv))) return i; }
  return k.path.length;
}
// Zamluví cestu k dalšímu bezpečnému místu. Vrací vlak, který překáží, nebo null (povedlo se).
function tryReserve(k) {
  const n = safeCount(k), want = new Set(pathKeys(k, n));
  const end = n < k.path.length ? keyOf(k.path[n]) : null;   // semafor, před kterým vlak zastaví: nesmí na něm ještě stát konec vlaku před ním
  const by = worst(k, t => { if (end && bodyKeys(t).has(end)) return true; for (const key of keysOf(t)) if (want.has(key)) return true; return false; });
  if (by) return by;
  k.rsv = keyOf(k.path[n - 1]); return null;
}
// Jiná trasa do stejného cíle, která se vyhne polím avoid. Nesmí být o moc delší a u semaforu (sameStart) musí začínat stejně.
const DETOUR = 20;
function detour(k, avoid, sameStart) {
  if (k.rev || (!atTile(k) && k.v > 0)) return false;   // po otočení (trainturn.js) stojí vlak i mezi poli: střed svého pole má pak v trase první a nová trasa začíná taky jím
  const here = tileKey(k), lead = !atTile(k) && keyOf(k.path[0]) === here ? [k.path[0]] : [], g = k.path[lead.length], own = bodyKeys(k), ban = new Set(avoid);
  if (g && !own.has(keyOf(g))) own.forEach(q => { if (q !== here) ban.add(q); });   // vlak se neotočí přes vlastní vagóny (jen když by se vracel tak jako tak)
  if (!g) return false; if (!atTile(k) && !lead.length) sameStart = true;
  const r = trainRoute(k, ban), p = r && r.path;
  if (!p || p.length < 2 || p.length > k.path.length + DETOUR || (sameStart && keyOf(p[0]) !== keyOf(g))) return false;
  k.path = [...lead, ...p]; k.rsv = null; if (r.resv) k.resv = r.resv; return true;
}
// Zamluví cestu; když překáží jiný vlak, zkusí (občas) i cestu jinudy, třeba na vedlejší kolej.
function reserveOrDetour(k, sameStart) {
  const by = tryReserve(k); if (!by) return null;
  if ((k.sigWait || 0) % 15) return by;
  const old = k.path, resv = k.resv, taken = new Set(); otherTrains(k).forEach(t => keysOf(t).forEach(q => taken.add(q)));
  if (detour(k, taken, sameStart) && !tryReserve(k)) return null;
  k.path = old; k.resv = resv; return by;
}
// Vlak musí počkat před semaforem, v nádraží na volnou cestu nebo v depu. Volá se před každým krokem vlaku.
export function signalHolds(k) {
  if (!state.signals.length || !k.path.length) return pass(k);
  if (granted(k)) return pass(k);
  const { sig, block, pbs, signed } = network(), here = { x: Math.round(k.x), y: Math.round(k.y) }, g = k.path[0];
  if (g.x === here.x && g.y === here.y) {   // dojíždí na střed pole; vlak, který se právě otočil a stojí mezi poli, si nejdřív zamluví cestu jako při odjezdu ze středu
    if (k.v > 0 || !pbs.has(block.get(keyOf(here))) || state.bld[here.y][here.x] === B.RDEPOT) return pass(k);
    const by = reserveOrDetour(k); return by ? hold(k, by, 'path') : pass(k);
  }
  let s = sig.get(keyOf(g)), at = g, n = k.path[1];
  if (s && !n) { if (atTile(k)) { k.path = []; return true; } return pass(k); }   // zkrácená trasa (návrat do depa, nová trolej) končí na semaforu: najde se nová, na červenou se nejede
  if (!s) { s = sig.get(keyOf(here)); at = here; n = g; }   // vlak stojí přímo na semaforu
  const mv = s ? dirOf(at, n) : 0;
  if (s && wrongWay(s, mv)) return hold(k, null, 'oneway');
  if (s && controls(s, mv)) {
    if (isPathSignal(s)) { const by = reserveOrDetour(k, true); return by ? hold(k, by, 'path') : pass(k); }
    const c = closed(s, mv, k); if (c) return hold(k, c.by, c.why);
    pickGreen(k, s, mv);
    if (pbs.has(block.get(keyOf(n)))) { const by = reserveOrDetour(k, true); return by ? hold(k, by, 'path') : pass(k); }
    k.rsv = keyOf(sig.has(keyOf(n)) ? at : n);   // úsek za semaforem je od teď jeho
    return pass(k);
  }
  const depot = state.bld[here.y][here.x] === B.RDEPOT, b = block.get(depot ? keyOf(g) : keyOf(here));
  // Dva vlaky v jednom úseku bez cestových semaforů (po uhnutí do výhybny, nebo byl semafor postavený až za nimi): i tady jen po volné cestě, aby se nesrazily.
  const shared = !depot && signed.has(b) && atTile(k) && otherTrains(k).some(t => inBlock(t, b));
  if (pbs.has(b) || shared || (s && isPathSignal(s))) { const by = reserveOrDetour(k); return by ? hold(k, by, depot ? 'depot' : 'path') : pass(k); }   // v úseku s cestovým semaforem se jezdí jen po zamluvené cestě
  if (depot && signed.has(b)) {   // výjezd z depa hlídá úsek před vraty stejně jako semafor
    const by = occupant(b, keyOf(g), k); if (by) return hold(k, by, 'depot');
    k.rsv = keyOf(g);
  }
  return pass(k);
}
// Brzdění (motion.js): jak daleko je místo, kde vlak zastaví před nejbližším červeným semaforem na trase (Infinity = nejbližších reach polí je volných). d = vzdálenost do prvního pole trasy.
// Jen se dívá, nic nezamlouvá. Semafor se kontroluje jednou za 4 kroky.
const reds = new WeakMap();
export function redAhead(k, d, reach) {
  if (!state.signals.length || k.path.length < 3 || k.rev) return Infinity;
  const dist = []; let s = d; for (let i = 0; i < k.path.length && s <= reach; i++) { dist.push(s); const n = k.path[i + 1]; if (n) s += Math.hypot(n.x - k.path[i].x, n.y - k.path[i].y); }
  let c = reds.get(k); if (!c || c.path !== k.path || ++c.n > 4) reds.set(k, c = { path: k.path, n: 0, at: null });
  if (c.n) { const i = c.at ? k.path.indexOf(c.at) : -1; return i >= 0 && i < dist.length ? dist[i] : Infinity; }
  const { sig, block, pbs } = network(), ok = granted(k);
  for (let i = Math.max(1, ok); i <= dist.length && i < k.path.length - 1; i++) {
    const t = k.path[i], q = sig.get(keyOf(t)), mv = q && dirOf(t, k.path[i + 1]); if (!q || !(controls(q, mv) || wrongWay(q, mv))) continue;
    let red = wrongWay(q, mv) || (!isPathSignal(q) && !!closed(q, mv, k));
    if (!red && (isPathSignal(q) || pbs.has(block.get(keyOf(k.path[i + 1]))))) {   // cestový: je volná celá cesta k dalšímu semaforu?
      const want = new Set(); for (let j = i; j < k.path.length; j++) { const p = k.path[j], z = j > i && k.path[j + 1] && sig.get(keyOf(p)), zm = z && dirOf(p, k.path[j + 1]); if (z && (controls(z, zm) || wrongWay(z, zm))) { want.add(keyOf(p)); break; } const m = midKey(k.path[j - 1], p); if (m) want.add(m); want.add(keyOf(p)); }
      red = otherTrains(k).some(o => { for (const key of keysOf(o)) if (want.has(key)) return true; return false; });
    }
    if (red) { c.at = k.path[i - 1]; return dist[i - 1]; }
  }
  return Infinity;
}
// Přístroje v kabině: nejbližší semafor na trase, který pro vlak platí: { s, mv, d: vzdálenost v polích }, nebo null. Jen čte.
export function nextSignal(k, reach = 12) {
  if (!state.signals.length || !k.path || !k.path.length || k.rev) return null; const { sig } = network(); let d = Math.hypot(k.path[0].x - k.x, k.path[0].y - k.y);
  for (let i = 0; i < k.path.length - 1 && d <= reach; i++) { const t = k.path[i], n = k.path[i + 1], s = sig.get(keyOf(t)), mv = s && dirOf(t, n); if (s && controls(s, mv)) return { s, mv, d }; d += Math.hypot(n.x - t.x, n.y - t.y); }
  return null;
}
const pass = k => { k.sigWait = 0; k.hold = null; return false; };
// Za semaforem se trať větví a další semafor na trase svítí červeně: vlak zkusí kolej, kde svítí zelená.
function pickGreen(k, s, mv) {
  const { sig, edges } = network(), e = edges.find(q => q.s === s), b = mv > 0 ? e.bp : e.bm;
  const j = k.path.findIndex((t, i) => { const q = sig.get(keyOf(t)); return q && q !== s && !isPathSignal(q) && k.path[i + 1] && controls(q, dirOf(t, k.path[i + 1])); });
  if (j < 0 || !closed(sig.get(keyOf(k.path[j])), dirOf(k.path[j], k.path[j + 1]), k)) return;
  const red = edges.filter(q => q.s !== s && !isPathSignal(q.s) && ((q.bm === b && controls(q.s, 1) && closed(q.s, 1, k)) || (q.bp === b && controls(q.s, -1) && closed(q.s, -1, k)))).map(q => keyOf(q.s));
  if (red.includes(keyOf(k.path[j]))) detour(k, red, true);
}
// Vlak čeká. by = vlak, který mu překáží; why = proč (block, entry, path, oneway, depot), viz holdText.
function hold(k, by, why) {
  k.sigWait = (k.sigWait || 0) + 1; k.hold = why; k.sigBy = by ? by.id : null;
  if (why === 'depot') return true;   // v depu nikomu nepřekáží, čeká, jak dlouho je potřeba
  const stuck = why === 'oneway' || (by && waitsFor(by, k));
  if (by && stuck && k.sigWait > 15 && k.sigWait % 15 === 0 && tryYield(k, by)) return true;   // protijedoucí vlaky: jeden uhne do výhybny (vedlejší koleje)
  if (stuck && k.sigWait > 2 * STUCK_STEPS) {   // uváznutí (oba vlaky čekají jeden na druhého) nebo protisměr jednosměrného semaforu: vlak se vrátí do depa
    for (let t = by; t && t !== k && t.sigWait > 1; t = state.trucks.find(q => q.id === t.sigBy)) t.sigWait = 1;   // ostatní z kruhu dostanou čas, ať neodjedou do depa všechny
    k.sigWait = 0; k.returning = true; k.service = false; k.path = []; state.hudDirty = true;
    state.pops.push({ x: k.x, y: k.y, t: 0, text: why === 'oneway' ? '↩ jednosměrný semafor' : '↩ couvá (uváznutí)', color: '#ffd37a' });
  }
  return true;
}
const HOLD_TEXT = {
  block: '🚦 čeká před semaforem (úsek za ním je obsazený)', entry: '🚦 čeká před vjezdovým semaforem (všechny koleje za ním jsou obsazené)',
  path: '🚦 čeká na volnou cestu (překáží jí jiný vlak)', oneway: '⛔ stojí v protisměru jednosměrného semaforu, jiná cesta nevede',
  depot: '🚦 čeká v depu, trať před vraty je obsazená' };
export const holdText = k => HOLD_TEXT[k.hold] || HOLD_TEXT.block;
// ---- výhybna: vlak, který uvázl proti jinému vlaku, couvne na nejbližší kolej mimo trasu protijedoucího (vedlejší kolej výhybny) a počká, až ho minou ----
function tryYield(k, other) {
  if (k.drive) return false;   // vlak, který řídí hráč, sám necouvá
  const body = new Set(trainPoints(other).map(tileKey)), route = new Set((other.path || []).map(t => t.x + ',' + t.y));   // body = kde protijedoucí vlak stojí (tudy se nejede), route = kudy pojede (tam se nečeká)
  if (!atTile(k) && k.v > 0) return false;
  const sx = Math.round(k.x), sy = Math.round(k.y), mine = new Set(trainPoints(k).map(tileKey));
  const near = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (route.has((x + dx) + ',' + (y + dy)) || body.has((x + dx) + ',' + (y + dy))) return true; return false; };   // vedlejší kolej: aspoň o pole dál od trasy protijedoucího vlaku
  const spot = (x, y) => !near(x, y) && !mine.has(x + ',' + y) && state.bld[y][x] !== B.RDEPOT, elec = locoOf(k).kind === 'electric';
  // couvá se nejdřív po vlastní stopě až za poslední vagón, teprve odtud se hledá kam: vagóny tak nikdy neodbočí pod sebou
  const own = bodyLine(k).map(q => ({ x: Math.round(q.x), y: Math.round(q.y) })).filter((q, i, l) => !i || q.x !== l[i - 1].x || q.y !== l[i - 1].y), tail = own[own.length - 1], ban = new Set([...body, ...own.slice(0, -1).map(keyOf)]);
  const on = own.length > 1 && own.every((q, i) => !body.has(keyOf(q)) && (!i || Math.max(Math.abs(q.x - own[i - 1].x), Math.abs(q.y - own[i - 1].y)) === 1)) && bfs(tail.x, tail.y, spot, true, ban, elec, oneWayGate()), p = on ? [...own.slice(1), ...on] : bfs(sx, sy, spot, true, body, elec, oneWayGate());
  if (!p || !p.length || (k.path && k.path[0] && p[0].x === k.path[0].x && p[0].y === k.path[0].y)) return false;   // jen couváním (výhybna je ZA vlakem); dopředu by vlak projel semaforem
  // dojede se dál do vedlejší koleje, aby celý vlak (i vagóny) stál mimo trasu protijedoucího
  const len = Math.ceil((locoLen(locoOf(k)) + wagonLen) / 2 + vehGap + (effWagons(k).length - 1) * (wagonLen + vehGap) - 1e-6), seen = new Set(p.map(t => t.x + ',' + t.y)), ext = [];
  for (let i = 0; i < len; i++) {
    const l = ext[i - 1] || p[p.length - 1], nbs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(d => railJoined(l.x, l.y, ...d)).concat(dgLinks(l.x, l.y)).map(d => ({ x: l.x + d[0], y: l.y + d[1] })).filter(t => t.x >= 0 && t.y >= 0 && t.x < N && t.y < NY && state.bld[t.y][t.x] !== B.RDEPOT && !seen.has(t.x + ',' + t.y) && !route.has(t.x + ',' + t.y) && !body.has(t.x + ',' + t.y)), nb = nbs.find(t => !near(t.x, t.y)) || nbs[0];   // konec vlaku smí stát i těsně vedle trasy, jen ne na ní
    if (!nb) break; ext.push(nb); seen.add(nb.x + ',' + nb.y);
  }
  // couvá se jen do volného: v jiném úseku nesmí být nikdo, ve vlastním nesmí nikdo stát v cestě
  const { block } = network(), home = new Set([...mine].map(q => block.get(q))), back = [...p, ...ext].map(keyOf);
  if (back.some(q => !home.has(block.get(q)) && occupant(block.get(q), q, k)) || otherTrains(k).some(t => { const o = new Set(keysOf(t)); return back.some(q => o.has(q)); })) return false;
  k.rsv = keyOf(p[p.length - 1]);
  k.yieldTo = other.id; k.yieldN = 0; k.yieldSeen = false; k.path = atTile(k) ? p : [{ x: sx, y: sy }, ...p]; k.ext = ext; k.rev = true; k.sigWait = 0; k.wait = 0; state.hudDirty = true;
  state.pops.push({ x: k.x, y: k.y, t: 0, text: '↩ uhýbá do výhybny', color: '#ffd37a' });
  return true;
}
// Vlak v odstavné koleji čeká, až protijedoucí vlak projede a vzdálí se; pak pokračuje v trase.
// Konec couvání: vlak stojí v odstavné koleji; vagóny jsou před ním, takže se otočí směr (lokomotiva pojede zpět k hlavní trati, vagóny za ní).
function endRev(k) {
  const here = { x: k.x, y: k.y };
  k.hist = [...(k.ext || []).slice().reverse(), here];
  k.rev = false; k.ext = null; k.face = ((k.face || 0) + 2) % 4;
}
function updateYields() {
  for (const k of state.trucks) {
    if (k.rev && (!k.out || !k.path || !k.path.length || k.yieldTo == null)) { if (k.out) endRev(k); else { k.rev = false; k.ext = null; } }
    if (k.yieldTo === undefined || k.yieldTo === null) continue;
    const o = state.trucks.find(t => t.id === k.yieldTo);
    if (!k.out || !o || !o.out || ++k.yieldN > 12000) { k.yieldTo = null; k.wait = 0; continue; }
    const d = Math.hypot(o.x - k.x, o.y - k.y);
    if (!k.path || !k.path.length) {   // už stojí v odstavné koleji: počká, až protijedoucí vlak přijede, projede a vzdálí se
      k.yieldHit = o.sigBy === k.id && o.sigWait > 0 ? (k.yieldHit || 0) + 1 : 0;
      if (k.yieldHit > 60) { k.yieldTo = null; k.wait = 0; continue; }   // překáží mu i tady: uhýbání skončí
      if (d < 3) k.yieldSeen = true; k.wait = Math.max(k.wait || 0, 5); if (k.yieldSeen && d >= 3.5 && !trainPoints(o).some(p => Math.hypot(p.x - k.x, p.y - k.y) < 3)) { k.yieldTo = null; k.wait = 0; } }
  }
}
// Vlak stojí v depu a těsně před vraty je jiný vlak (nebo jeho konec): počká, ať se nesrazí hned při výjezdu.
export function depotBlocked(k) {
  if (!k.path || !k.path.length || state.bld[Math.round(k.y)][Math.round(k.x)] !== B.RDEPOT) return false;
  const g = k.path[0];
  return state.trucks.some(t => t !== k && t.out && isTrain(t) && trainPoints(t).some(p => state.bld[Math.round(p.y)][Math.round(p.x)] !== B.RDEPOT && Math.hypot(p.x - g.x, p.y - g.y) < 1.3));   // vlaky, které ještě stojí v depu, nepočítají
}

// ---- stavba semaforu (typ podle state.sigType) ----
const ARROW = ' Šipka ukazuje směr, pro který platí.';
// Proč na poli semafor stát nemůže (null = může): jen obyčejná kolej, která má právě dva konce – rovná, šikmá i oblouk.
export function signalSpot(x, y) {
  if (!inMap(x, y) || !state.rail[y][x] || state.bld[y][x] || state.bridge[y][x] || state.tunnel[y][x] || state.road[y][x]) return 'Semafor jde jen na obyčejnou kolej (ne na nádraží, depo, most, tunel ani přejezd).';
  if (railOwner(x, y)) return 'Tahle kolej patří jiné firmě, semafor na ni dát nemůžeš.';
  const l = trackLinks(x, y);
  if (l.length !== 2 || l[0][0] * l[1][0] + l[0][1] * l[1][1] > 0) return 'Semafor nejde na výhybku, křížení ani na konec koleje. Dej ho aspoň o pole dál.';
  return l.some(d => d[0] && d[1] && crossed(x, y, d)) ? 'Tady se kříží dvě šikmé koleje. Dej semafor aspoň o pole dál.' : null;
}
// Co se stane po klepnutí na pole t: nový semafor, výměna za jiný typ, nebo další poloha. Pořadí jako v OpenTTD: oba směry → po šipce → proti → oba směry; cestové mají směr vždy, jen se otáčejí. Odstraní ho buldozer.
export function planSignal(t) {
  const { x, y } = t, T = signalType(state.sigType), name = '<b>' + T.name + ' semafor</b>', path = isPathSignal({ type: T.id });
  const ex = state.signals.find(q => q.x === x && q.y === y);
  if (ex && ex.type !== T.id) return { ok: true, act: 'change', type: T.id, dir: ex.dir || (path ? 1 : 0), cost: 0, msg: 'Semafor se zdarma změní na ' + name + '. Pusť prst.' };
  if (ex) {
    const dir = path ? (ex.dir > 0 ? -1 : 1) : !ex.dir ? 1 : ex.dir > 0 ? -1 : 0;
    return { ok: true, act: !dir ? 'both' : ex.dir ? 'turn' : 'one', type: T.id, dir, cost: 0, msg: name + ': pusť prst a ' + (!dir ? 'bude platit pro oba směry' : ex.dir ? 'otočí se' : 'bude jednosměrný') + '.' };
  }
  const no = signalSpot(x, y); if (no) return { ok: false, msg: no };
  if (state.money < COST.signal) return { ok: false, msg: 'Na semafor chybí peníze (' + COST.signal + ' ' + czk() + ').' };
  return { ok: true, act: 'build', type: T.id, dir: path ? 1 : 0, cost: COST.signal, msg: name + ': ' + COST.signal + ' ' + czk() + '. Pusť prst a postaví se.' };
}
// Postaví nebo přenastaví semafory [{ x, y, type, dir }]; stojící zdarma. Vrací { n: nových, cost }. Vlak, kterému se tím zavřela cesta, si hned hledá jinou.
export function placeSignals(list) {
  let n = 0, last = null;
  for (const t of list) {
    const ex = state.signals.find(s => s.x === t.x && s.y === t.y); if (!ex && (signalSpot(t.x, t.y) || state.money < COST.signal)) continue;
    const s = ex || { x: t.x, y: t.y }; s.type = t.type; if (t.dir) s.dir = t.dir; else delete s.dir;
    if (!ex) { state.signals.push(s); state.money -= COST.signal; n++; last = s; }
  }
  reset(); state.redraw = true; const { sig } = network();
  for (const k of state.trucks) if (k.out && !k.rev && isTrain(k) && k.path && k.path.some((p, i) => { const s = i && sig.get(keyOf(p)), q = k.path[i + 1]; return s && q && wrongWay(s, dirOf(p, q)); })) k.path = k.path.slice(0, 1);
  if (n) { book('build', -n * COST.signal); state.pops.push({ x: last.x, y: last.y, t: 0, text: '-' + n * COST.signal + ' ' + czk(), color: '#ff8d8d' }); state.hudDirty = true; }
  return { n, cost: n * COST.signal };
}
export function toggleSignal(t) {
  const p = planSignal(t); if (!p.ok) return p.msg;
  const name = '<b>' + signalType(p.type).name + ' semafor</b>', both = p.type === 'path' ? ' Z druhé strany ho vlaky projíždějí volně.' : ''; placeSignals([{ x: t.x, y: t.y, type: p.type, dir: p.dir }]);
  if (p.act === 'one') return name + ' je teď <b>jednosměrný</b>.' + ARROW + ' V protisměru za něj vlak nesmí. Dalším klepnutím ho otočíš.';
  if (p.act === 'turn') return name + ' otočen.' + ARROW + both + (isPathSignal(p) ? '' : ' Dalším klepnutím bude platit pro oba směry.');
  if (p.act === 'both') return name + ' platí zase pro <b>oba směry</b>. Odstraníš ho buldozerem.';
  if (p.act === 'change') return 'Semafor změněn na ' + name + '.' + (p.dir ? ARROW : '');
  return name + ' postaven za ' + p.cost + ' ' + czk() + '.' + (p.dir ? ARROW + ' Klepnutím na něj ho otočíš.' : ' Platí pro oba směry. Klepnutím na něj ho změníš na jednosměrný, dalším ho otočíš.');
}
export const removeSignalAt = (x, y) => { if (state.signals.some(s => s.x === x && s.y === y)) { state.signals = state.signals.filter(s => !(s.x === x && s.y === y)); reset(); } };

// ---- srážky ----
// Volá se po každém kroku vozidel: když se dva vlaky dotknou, oba zmizí, na místě zůstane vrak a hráč zaplatí pokutu.
export function checkCrashes() {
  const trains = state.trucks.filter(k => k.out && isTrain(k));
  if (trains.length < 2) return;
  const pts = trains.map(k => trainPoints(k).filter(p => state.bld[Math.round(p.y)][Math.round(p.x)] !== B.RDEPOT));   // v depu se vlaky nesrážejí
  const box = pts.map(l => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of l) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); } return [x0 - CRASH_DIST, y0 - CRASH_DIST, x1 + CRASH_DIST, y1 + CRASH_DIST]; });
  for (let a = 0; a < trains.length; a++) for (let b = a + 1; b < trains.length; b++) {
    if (box[a][0] > box[b][2] || box[b][0] > box[a][2] || box[a][1] > box[b][3] || box[b][1] > box[a][3]) continue;   // vlaky daleko od sebe
    let hit = null;
    for (const p of pts[a]) { for (const q of pts[b]) if (Math.hypot(p.x - q.x, p.y - q.y) < CRASH_DIST && !apart(trains[a], trains[b], p, q)) { hit = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; break; } if (hit) break; }
    if (!hit) continue;
    crash(trains[a], trains[b], hit); return;   // jedna srážka za krok (seznamy se změnily)
  }
}
function crash(a, b, at) {
  const x = Math.round(at.x), y = Math.round(at.y), fine = COST.crash;
  state.trucks = state.trucks.filter(k => k !== a && k !== b);
  if (state.truckSel === a || state.truckSel === b) state.truckSel = null;
  state.money -= fine; book('crash', -fine);
  state.wrecks.push({ x, y, day: state.day });
  state.pops.push({ x, y, t: 0, text: '💥 -' + fine + ' ' + czk(), color: '#ff6b5c' });
  notify('💥 <b>Srážka!</b> ' + vehName(a) + ' a ' + vehName(b) + ' se srazily (' + x + ', ' + y + '). Oba vlaky jsou zničené i s nákladem, pokuta ' + fine + ' ' + czk() + '. Stav <b>semafory</b> (Železnice → Semafor), ať vlaky jezdí v odstupu.');
  (state.sfxQ || (state.sfxQ = [])).push('crash');
  state.hudDirty = true; state.redraw = true;
}
// Jednou za den: vraky dohoří.
export function dailyTraffic() {
  if (state.wrecks.length) { state.wrecks = state.wrecks.filter(w => state.day - w.day < (w.air ? CRATER_DAYS : WRECK_DAYS)); state.redraw = true; }
}
