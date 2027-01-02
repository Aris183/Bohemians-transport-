// Návěstidla ve 3D světě: kde stojí, tvar podle typu (zapíše se do bloku krajiny) a světla (instance, mění se hned podle hry). Místo a směr jsou ze src/sigpose.js, barva ze simulace (signalLights).
import { CircleGeometry, MeshBasicMaterial, Object3D, Color } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { signalLights } from '../../src/traffic.js';
import { signalPose } from '../../src/sigpose.js';
import { controls, isPathSignal } from '../../src/signals.js';
import { BASE, FINE, Buf } from './buf.js';
import { toGeometry } from './model.js';
import { yearOf } from '../../src/eras.js';
import { rampLevel } from '../../src/world.js';
import { M, LEV, groundY } from './land.js';

export const LIGHT_SIGNAL_YEAR = 1960;   // do té doby stojí u trati mechanická ramenová návěstidla, pravidla jsou stejná
export const armSignals = () => yearOf(state.day, state.startYear) < LIGHT_SIGNAL_YEAR;
const PIVOT = 6.4, LANTERN = 5.2;   // ramenové návěstidlo: osa ramene a lucerna (m)
const SIDE = 0.36, HEAD = 5, ROUND = 6.1;   // odstup od osy koleje v polích (vpravo od koleje po směru jízdy jako na skutečné trati); spodek hranaté hlavy a střed kulaté v metrech
// Místa návěstidel semaforu (po jednom pro každý směr, pro který platí): x, y, z v metrech a směr jízdy dx, dz. Svítí proti směru jízdy, tedy vlaku, který přijíždí.
let rev = 0; const spots = new WeakMap(); export const signalsMoved = () => { rev++; };   // koleje se mohly změnit (oblouky, odbočky)
export function signalSpots(s) {
  let c = spots.get(s); if (c && c.rev === rev && c.dir === s.dir && c.type === s.type) return c.list;
  const list = [1, -1].filter(mv => controls(s, mv)).map(mv => { const p = signalPose(s, mv), X = p.x - p.ty * SIDE, Y = p.y + p.tx * SIDE, g = groundY(X, Y), up = p.lv !== null ? Math.max(0, p.lv * LEV - g) : 0; return { mv, x: X * M, y: g + up, up, high: p.lv !== null, z: Y * M, dx: p.tx, dz: p.ty, cx: p.x * M, cz: p.y * M }; });
  spots.set(s, { rev, dir: s.dir, type: s.type, list }); return list;
}
// Šipka na zemi: k = velikost, side = posun doprava od osy koleje v metrech, f = o kolik metrů dál po směru jízdy.
export function arrow(b, p, k, f, side, up, c, edge) {
  const px = -p.dz, pz = p.dx, put = (w, u, col) => { for (const P of [[[-1.5, -0.55], [0.7, -0.55], [0.7, 0.55], [-1.5, 0.55]], [[0.7, -1.35], [2.8, 0], [0.7, 1.35]]]) b.poly(P.map(([a, v]) => { const l = f + (a + (w ? (a > 2 ? 0.6 : -0.3) : 0)) * k, r = side + v * k * (w ? 1.35 : 1), X = p.cx + p.dx * l + px * r, Z = p.cz + p.dz * l + pz * r; return [X, (p.high ? rampLevel((p.cx + p.dx * l) / M, (p.cz + p.dz * l) / M) ?? p.y / LEV : groundY(X / M, Z / M) / LEV) * LEV + u, Z]; }), [0, 1, 0], col); };
  if (edge) put(true, up, edge); put(false, up + 0.05, c);
}
const DIR_C = s => !s.dir ? null : s.type === 'path1' ? '#3f8dff' : s.type === 'path' ? '#e8eef6' : '#ffd21f';   // barva šipky: modrá a žlutá = z druhé strany zavřeno, bílá = z druhé strany se smí
// Tvar podle typu jako na 2D mapě: hranatá hlava se dvěma světly; vjezdový má nad ní žlutý trojúhelník dolů, výjezdový bílý nahoru, kombinovaný oba; cestové mají kulatou modrou hlavu.
export function signalModel(b, p, s, still = false) {
  if (armSignals()) { armMast(b, p, s, still); const c = DIR_C(s); if (c) arrow(b, p, 1, 3.6, SIDE * M, 0.12, c, '#22262a'); return; }
  b.sec = BASE; const px = -p.dz, pz = p.dx, F = [-p.dx, 0, -p.dz], R = [p.dx, 0, p.dz], q = (r, h, o) => [p.x + px * r - p.dx * o, p.y + h, p.z + pz * r - p.dz * o], path = isPathSignal(s), one = !!s.dir && s.type !== 'path';
  const plate = (P, o, c) => b.poly(P.map(([r, h]) => q(r, h, o)), o > 0 ? F : R, c), disc = (h, r, o, c, n = 14) => plate(Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.2832) * r, h + Math.sin(i / n * 6.2832) * r]), o, c), rect = (w, a, c, o, col) => plate([[-w, a], [w, a], [w, c], [-w, c]], o, col);
  b.box(p.x - 0.45, p.x + 0.45, p.y - 0.4 - (p.up || 0), p.y + 0.4, p.z - 0.45, p.z + 0.45, '#b4b4ae'); b.beam(p.x, p.y, p.z, p.x, p.y + (path ? ROUND : HEAD + 0.2), p.z, 0.24, '#e4e4de');
  b.sec = FINE; for (const h of [1.4, 2.8]) b.beam(p.x, p.y + h, p.z, p.x, p.y + h + 0.7, p.z, 0.27, '#c8352b'); b.sec = BASE;   // červenobílý stožár
  if (path) { for (const o of [0.2, -0.2]) { disc(ROUND, 1.12, o, '#f2f6fc'); disc(ROUND, 0.96, o * 1.15, one ? '#1f5fd0' : '#4a5f86'); } disc(ROUND, 0.62, 0.26, '#0d1220'); }
  else {
    const w = 0.72, t = HEAD + 2.7; b.poly([q(-w, t, 0.2), q(w, t, 0.2), q(w, t, -0.2), q(-w, t, -0.2)], [0, 1, 0], '#e4e4de'); for (const e of [-w, w]) b.poly([q(e, HEAD, 0.2), q(e, HEAD, -0.2), q(e, t, -0.2), q(e, t, 0.2)], [px * e, 0, pz * e], '#d8d8d2');
    for (const o of [0.2, -0.2]) { rect(w, HEAD, t, o, o > 0 ? '#e4e4de' : '#8d949b'); if (o > 0) rect(w - 0.12, HEAD + 0.12, t - 0.12, o * 1.12, '#181b1f'); }   // černé čelo jen vpředu, zezadu holý plech
    disc(HEAD + 1.95, 0.42, 0.25, '#4a1512', 10); disc(HEAD + 0.75, 0.42, 0.25, '#143d1b', 10);   // zhasnutá světla
    const tri = (h0, h1, c) => { for (const o of [0.12, -0.12]) plate([[-0.95, h0], [0.95, h0], [0, h1]], o, c); }; if (s.type === 'exit' || s.type === 'combo') tri(t + 0.15, t + 1.55, '#ffffff'); if (s.type === 'entry') tri(t + 1.55, t + 0.15, '#ffd21f'); if (s.type === 'combo') tri(t + 3.15, t + 1.75, '#ffd21f');
  }
  const c = DIR_C(s); if (c) arrow(b, p, 1, 3.6, SIDE * M, 0.12, c, '#22262a');
}
export function signal(b, s) { for (const p of signalSpots(s)) signalModel(b, p, s); }
// Stožár ramenového návěstidla (do krajiny). Rameno je zvlášť (armModel), protože se hýbe; still = náhled při stavbě, rameno rovnou vodorovně.
function armMast(b, p, s, still) {
  const px = -p.dz, pz = p.dx, F = [-p.dx, 0, -p.dz], q = (r, h, o) => [p.x + px * r - p.dx * o, p.y + h, p.z + pz * r - p.dz * o], path = isPathSignal(s);
  const plate = (P, o, c) => b.poly(P.map(([r, h]) => q(r, h, o)), o > 0 ? F : [p.dx, 0, p.dz], c);
  b.box(p.x - 0.45, p.x + 0.45, p.y - 0.4 - (p.up || 0), p.y + 0.4, p.z - 0.45, p.z + 0.45, '#b4b4ae'); b.beam(p.x, p.y, p.z, p.x, p.y + PIVOT + 0.5, p.z, 0.26, '#e4e4de');
  b.sec = FINE; for (const h of [1.2, 2.5]) b.beam(p.x, p.y + h, p.z, p.x, p.y + h + 0.65, p.z, 0.29, '#c8352b'); b.sec = BASE;
  b.box(p.x - 0.28, p.x + 0.28, p.y + LANTERN - 0.34, p.y + LANTERN + 0.34, p.z - 0.28, p.z + 0.28, '#1c1f23'); b.beam(p.x, p.y + PIVOT + 0.5, p.z, p.x, p.y + PIVOT + 0.9, p.z, 0.12, '#1c1f23');
  const tri = (h0, h1, c) => { for (const o of [0.16, -0.16]) plate([[-0.8, h0], [0.8, h0], [0, h1]], o, c); };   // typ semaforu pod lucernou, stejné značky jako u světelných
  if (s.type === 'exit' || s.type === 'combo') tri(3.5, 4.6, '#ffffff'); if (s.type === 'entry') tri(4.6, 3.5, '#ffd21f'); if (s.type === 'combo') tri(3.4, 2.3, '#ffd21f');
  if (path) for (const o of [0.17, -0.17]) plate(Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * 6.2832) * 0.62, 4 + Math.sin(i / 12 * 6.2832) * 0.62]), o, '#1f5fd0');
  if (still) for (const o of [0.2, -0.2]) { plate([[-0.3, PIVOT - 0.22], [2.5, PIVOT - 0.22], [2.5, PIVOT + 0.22], [-0.3, PIVOT + 0.22]], o, '#d3302a'); }
}
// Rameno: od osy otáčení vodorovně po ose x; červené s bílým pruhem a kolečkem na konci.
function armModel() {
  const b = new Buf(256); b.box(-0.5, 2.2, -0.21, 0.21, -0.07, 0.07, '#d3302a', { bottom: true }); b.box(0.9, 1.45, -0.215, 0.215, -0.075, 0.075, '#f4f2ea', { bottom: true });
  for (const [r, c] of [[0.55, '#d3302a'], [0.26, '#f4f2ea']]) for (const o of [1, -1]) { const z = o * (c === '#d3302a' ? 0.08 : 0.09); b.poly(Array.from({ length: 14 }, (_, i) => { const a = o * i / 14 * 6.2832; return [2.5 + Math.cos(a) * r, Math.sin(a) * r, z]; }), [0, 0, o], c); }
  b.box(-0.9, -0.45, -0.14, 0.14, -0.1, 0.1, '#1c1f23', { bottom: true }); return toGeometry(b);
}

// ---------- světla ----------
const dummy = new Object3D(), col = new Color(), RED = '#ff2a1a', GREEN = '#2dff5e', LEAN = 0.26;   // LEAN = o kolik se čočka dívá vzhůru (15°), aby byla zpředu vidět i shora
dummy.rotation.order = 'YXZ';
export function lampParts(mv) {   // mv = Moving: přidá síť světel a záře kolem nich; kruh se kreslí jen z přední strany, zezadu semafor nesvítí
  mv.sema = mv.make(armModel(), mv.mat, 16);
  mv.lamp = mv.make(new CircleGeometry(0.5, 16), new MeshBasicMaterial({ fog: false }), 16); mv.halo = mv.make(new CircleGeometry(0.95, 18), new MeshBasicMaterial({ fog: false, transparent: true, opacity: 0.28, depthWrite: false }), 16); mv.lamp.castShadow = mv.halo.castShadow = false;
}
// Nad 40 semaforů se barvy počítají jen 5× za vteřinu (počet semaforů × vlaků je znát), po stavbě, přepnutí semaforu nebo změně přiblížení hned.
export function lampTick(mv, rig) {
  const arms = armSignals(); let key = (arms ? 1 : 0) + state.signals.length * 2 + Math.round(Math.log2(rig ? rig.d : 75) * 12) * 7919; for (const s of state.signals) key = Math.imul(key, 31) + s.x * 7 + s.y * 1009 + s.type.length * 64 + (s.dir || 0) | 0;
  if (key === mv.lampKey && ++mv.lampN % 4 && state.signals.length > 40) return; if (key !== mv.lampKey) { mv.lampKey = key; mv.lampN = 0; }
  let n = 0, na = 0; if (state.signals.length) { const sema = arms ? mv.room('sema', state.signals.length * 2) : null;
    const far = Math.max(1, Math.min(4.5, (rig ? rig.d : 75) / 95)), out = 0.24 + 0.27 * far, m = mv.room('lamp', state.signals.length * 2), h = mv.room('halo', state.signals.length * 2); dummy.scale.setScalar(far);   // z dálky větší, aby šla barva poznat
    for (const s of state.signals) { const L = signalLights(s), path = isPathSignal(s); for (const p of signalSpots(s)) { const l = L.find(q => q.mv === p.mv), g = !!l && l.green; const yaw = Math.atan2(-p.dx, -p.dz); if (sema) { dummy.rotation.set(0, yaw, g ? 0.8 : 0); dummy.position.set(p.x - p.dx * 0.22, p.y + PIVOT, p.z - p.dz * 0.22); dummy.scale.setScalar(Math.min(1.7, far)); dummy.updateMatrix(); sema.setMatrixAt(na++, dummy.matrix); }
      const o = sema ? 0.3 + 0.1 * far : out; dummy.scale.setScalar(sema ? far * 0.6 : far); dummy.rotation.set(-LEAN, yaw, 0); dummy.position.set(p.x - p.dx * o, p.y + (sema ? LANTERN : path ? ROUND : HEAD + (g ? 0.75 : 1.95)), p.z - p.dz * o); dummy.updateMatrix(); col.set(g ? GREEN : RED); m.setMatrixAt(n, dummy.matrix); m.setColorAt(n, col); h.setMatrixAt(n, dummy.matrix); h.setColorAt(n++, col); } }
    m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = h.instanceMatrix.needsUpdate = h.instanceColor.needsUpdate = true;
  } mv.lamp.count = mv.halo.count = n; mv.sema.count = na; mv.sema.instanceMatrix.needsUpdate = true;
}
