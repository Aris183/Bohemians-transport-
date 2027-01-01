// Vozidla: po každém kroku simulace (20× za sekundu) se spočítá poloha každého vozu na silnici, na kolejích nebo ve vzduchu a mezi dvěma kroky se plynule dopočítává.
// Vozy stejné podoby kreslí jedno volání (instance). Za snímek se nevytváří žádné nové objekty, jen se přepisují připravená pole čísel.
import { InstancedMesh, Group, DynamicDrawUsage, Frustum, Matrix4, Sphere } from '../vendor/three.min.js';
import { WAGON_M, COUPLE_M, TILE_M } from '../../src/config.js';
import { state } from '../../src/state.js';
import { modelOf, effWagons, isTrain, isPlane, isHeli, lenOf, laneOf } from '../../src/trucks.js';
import { slopeAxis, isRamp, rampLevel } from '../../src/world.js';
import { curvePoint } from '../../src/curves.js';
import { offRoad, headingOf, SINK_STEPS } from '../../src/drive.js';
import { modelOfCar } from '../../src/cabcars.js';
import { airModel, Spinners } from './aircraft.js';
import { towerLift } from './sights3d.js';
import { compile, toGeometry } from './model.js';
import { roadSpec, roadReady, roadGeometry } from './roadcars.js';
import { thinShadow } from './buf.js';
import { M, LEV, inM, rideLow, rideY, surfaceY, WATER_Y } from './land.js';
import { carPose } from './cartrack.js';
import { onBend } from '../../src/roadbend.js';
import { rollAttribute, rolled, Lean, WHEEL_FAR } from './wheels3d.js';
import { gateAttribute, gateCut, gateOf, seatInGate, bayStop } from './gates.js';
import { hitVehicle } from './hittest.js';
import { boatPoses, boatPart } from './boats3d.js';

const STRIDE = 6, FACE = [0, Math.PI / 2, Math.PI, -Math.PI / 2], RAIL_TOP = 0.3, ROAD_TOP = 0.1, KEEP = 64;   // na vůz: x, y, z, směr, sklon, náklon; ujetou dráhu kvůli kolům drží zvlášť r.run (před tikem, po tiku)
const partLen = (k, i) => isTrain(k) ? i ? WAGON_M : modelOfCar(k, 0).len * M : lenOf(k) * M, cut = [0, 0];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), WL = WAGON_M / TILE_M, GAP = COUPLE_M / TILE_M;

const frus = new Frustum(), pv = new Matrix4(), ball = new Sphere(), plain = g => { const p = g.userData.part; return p ? [p[0], p[1]] : null; };
const high = (x, y, q) => { const r = rampLevel(x + 0.5, y + 0.5); return r !== null ? r * LEV : rideY(q.x + 0.5, q.y + 0.5); };   // výška koleje pod bodem trasy (x, y); na náspu podle osy trati, q = bod posunutý na oblouk
const P = { x: 0, y: 0, a: 0, turn: false };   // výsledek warp()
// Bod na lomené dráze (středy polí) převedený na oblouk. seq = navštívená pole za sebou [x, y, x, y, …], i = které z nich obsahuje bod.
function warp(px, py, seq, i, n) {
  P.x = px; P.y = py; P.turn = false; const c = curvePoint(px, py); if (c) { P.x = c.x; P.y = c.y; P.a = c.a; P.turn = true; return P; }
  if (i < 1 || i + 1 >= n) return P; const tx = seq[i * 2], ty = seq[i * 2 + 1], ax = seq[i * 2 - 2] - tx, ay = seq[i * 2 - 1] - ty, bx = seq[i * 2 + 2] - tx, by = seq[i * 2 + 3] - ty;
  if (ax * bx + ay * by !== 0 || Math.abs(ax) + Math.abs(ay) !== 1 || Math.abs(bx) + Math.abs(by) !== 1 || !inM(tx, ty) || state.bridge[ty][tx] || state.tunnel[ty][tx] || (slopeAxis(tx, ty) && !isRamp(tx, ty))) return P;
  const lx = px - tx, ly = py - ty, a = lx * ax + ly * ay, b = lx * bx + ly * by, th = (a > 0 ? 0.5 - Math.min(0.5, a) : 0.5 + Math.min(0.5, Math.max(0, b))) * Math.PI / 2, C = Math.cos(th), S = Math.sin(th);
  P.x = tx + 0.5 * (ax + bx) - 0.5 * bx * C - 0.5 * ax * S; P.y = ty + 0.5 * (ay + by) - 0.5 * by * C - 0.5 * ay * S; P.a = Math.atan2(by * S - ay * C, bx * S - ax * C); P.turn = true; return P;
}

const roadPoint = k => { const p = onBend(k.x, k.y, FACE[k.face || 0]); if (p) p.turn = p.big = true; return p; };   // auto na velkém silničním oblouku
export class Fleet {
  constructor(scene, material) { this.mat = material; this.group = new Group(); scene.add(this.group); this.spin = new Spinners(this.group, material); this.rec = new Map(); this.kinds = new Map(); this.list = []; this.tickNo = 0; this.t1 = 0; this.seq = new Int16Array(2 * (KEEP + 130)); this.shown = 0; this.cx = 0; this.cz = 0; this.ask = 0; this.hide = null; this.per = 50; }   // hide = vozidlo, z jehož kabiny se kouká (jeho první vůz se nekreslí)
  reset() { this.rec.clear(); this.list.length = 0; for (const q of this.kinds.values()) { this.group.remove(q.mesh); q.mesh.geometry.dispose(); q.mesh.dispose(); } this.kinds.clear(); }
  kind(model, train) {
    let q = this.kinds.get(model); if (q) return q; const t = compile(model, { kind: 'car', gauge: train }); q = { t, n: 0, near: 1e9, used: this.tickNo, mesh: null, cap: 0, spin: model.spin }; this.grow(q, 8, toGeometry(t)); this.kinds.set(model, q); return q;
  }
  // Podrobný model auta nebo autobusu (roadcars.js), nebo null. Jeho síť má i jednoduchou část ve stejných barvách pro dálku (q.lo). Žádá se jen o auta v okolí kamery a za jeden krok se zařadí nejvýš jeden nový; do té doby jede jednoduchý nebo minulá podoba (jiný náklad).
  detail(r) {
    const k = r.k, spec = roadSpec(k); if (!spec) return null; let q = this.kinds.get(spec); if (q) return q; const old = r.det && r.det.id === spec.id && this.kinds.has(r.det.spec) ? r.det : null;
    if (Math.hypot(r.b[0] - this.cx, r.b[2] - this.cz) > this.ask || this.built === this.tickNo || !roadReady(spec, r.kinds[0].geo)) return old;
    this.built = this.tickNo; const make = geo => { const o = { t: { n: 0 }, n: 0, near: 1e9, used: this.tickNo, mesh: null, cap: 0, fixed: true }; this.grow(o, 8, geo); return o; }; q = make(roadGeometry(spec, r.kinds[0].geo)); q.id = spec.id; q.spec = spec; q.lo = make(q.geo.userData.lo); this.kinds.set(spec, q); this.kinds.set(q.lo, q.lo); return q;
  }
  grow(q, cap, geo) { if (q.mesh) { this.group.remove(q.mesh); q.mesh.dispose(); } const m = q.mesh = new InstancedMesh(geo || q.geo, this.mat, cap); q.geo = m.geometry; q.roll = rollAttribute(q.geo, cap); q.gate = gateAttribute(q.geo, cap); q.r = q.geo.boundingSphere.radius + q.geo.boundingSphere.center.length(); thinShadow(m, plain); q.cap = cap; m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = true; m.count = 0; this.group.add(m); }
  // Po kroku simulace. now = čas v ms.
  tick(now) {
    // Kroky nechodí přesně po 50 ms (prohlížeč je zdrží o snímek). Hodiny vozidel se proto srovnávají pozvolna, jinak by se obraz z kabiny cukal.
    const gap = now - this.t1; if (gap > 25 && gap < 130) { this.per += (gap - this.per) * 0.08; const e = gap - this.per; this.t1 = Math.abs(e) < this.per * 0.7 ? this.t1 + this.per + e * 0.12 : now; } else this.t1 = now;
    this.tickNo++; this.list.length = 0;
    for (const k of state.trucks) {
      let r = this.rec.get(k); if (!r) this.rec.set(k, r = { k, n: 0, a: new Float32Array(STRIDE), b: new Float32Array(STRIDE), run: new Float32Array(2), kinds: [], det: null, tiles: new Int16Array(KEEP * 2), nt: 0, yaw: null, seen: 0, fresh: true, x: 0, y: 0, z: 0 }); r.seen = this.tickNo;
      if (!k.out) { r.n = 0; r.fresh = true; r.nt = 0; r.yaw = null; r.way = null; continue; }
      const parts = isTrain(k) ? 1 + effWagons(k).length : k.ship ? 4 : k.boat ? 3 : 1; if (r.b.length < parts * STRIDE) { const a = new Float32Array(parts * STRIDE), b = new Float32Array(parts * STRIDE); b.set(r.b); r.a = a; r.b = b; const run = new Float32Array(parts * 2); run.set(r.run); r.run = run; }
      if (r.hist !== k.hist) { if (r.hist) { r.nt = 0; r.fresh = true; r.turned = (r.turned || 0) + 1; } r.hist = k.hist; }   // vlak se otočil (trainturn.js): souprava stojí na místě, lokomotiva je na druhém konci
      const old = r.n; r.a.set(r.b); this.track(r); rideLow(k); r.n = isPlane(k) || isHeli(k) ? this.plane(r) : k.ship ? this.boat(r) : isTrain(k) ? this.train(r) : this.car(r); rideLow(null);
      r.gate = offRoad(k) ? null : gateOf(k); if (r.gate) for (let i = 0; i < r.n; i++) seatInGate(r.gate, r.b, i * STRIDE, partLen(k, i), !isTrain(k)); if ((k.type === 'bus' || k.type === 'truck') && !offRoad(k)) bayStop(k, r.b, partLen(k, 0));   // výjezd z depa (gates.js)
      for (let i = 0; i < r.n; i++) { const o = i * STRIDE; if (r.fresh || i >= old || Math.abs(r.b[o] - r.a[o]) + Math.abs(r.b[o + 2] - r.a[o + 2]) > 60) for (let j = 0; j < STRIDE; j++) r.a[o + j] = r.b[o + j]; const w = r.run, w0 = w[i * 2] = w[i * 2 + 1] % 5000; w[i * 2 + 1] = w0 + (k.z > 0.02 ? 0 : rolled(r.a, r.b, o)); r.kinds[i] = isPlane(k) || isHeli(k) ? this.kind(airModel(k), false) : k.ship ? this.kind(boatPart(r, i), false) : isTrain(k) ? this.kind(modelOfCar(k, i), true) : this.kind(modelOfCar(k, k.boat ? i : 0), false); r.kinds[i].used = this.tickNo; }
      if (k.drive && !k.air && !k.heli && !k.boat && (k.type === 'bus' || k.type === 'truck') || r.lean && r.lean.live) { const D = k.drive || k.back || k.sink || {}, x = Math.round(k.x), y = Math.round(k.y); (r.lean = r.lean || new Lean()).step(D.sv ?? (k.v || 0), D.sl ? D.hd - D.sl : r.b[3], offRoad(k) && inM(x, y) && !state.road[y][x] && !state.bld[y][x]); }   // pérování auta, které řídí hráč
      r.det = r.n && (k.type === 'bus' || k.type === 'truck') ? this.detail(r) : null; if (r.det) r.det.used = r.det.lo.used = this.tickNo;
      r.fresh = false; this.list.push(r);
    }
    if (this.tickNo % 100 === 0) { for (const [k, r] of this.rec) if (r.seen !== this.tickNo) this.rec.delete(k); for (const [m, q] of this.kinds) if (this.tickNo - q.used > 1200) { this.group.remove(q.mesh); q.geo.dispose(); q.mesh.dispose(); this.kinds.delete(m); } }
  }
  // Pamatuje si posledních pár polí, přes která vozidlo jelo (nejnovější první): podle nich se pozná, kudy vede zatáčka. Návrat na minulé pole stopu zkrátí jen u couvajícího vlaku;
  // auto otočené v zastávce přijíždí do křižovatky odjinud než poprvé, stopa se zkrátit nesmí (jinak by jelo obloukem z původního směru).
  track(r) {
    const k = r.k, x = Math.round(k.x), y = Math.round(k.y), t = r.tiles;
    if (!r.nt) { t[0] = x; t[1] = y; r.nt = 1; const h = k.hist; if (h) for (let i = h.length - 1; i >= 0 && r.nt < KEEP; i--) this.pushBack(r, Math.round(h[i].x), Math.round(h[i].y)); return; }
    if (t[0] === x && t[1] === y) return; if (k.rev && r.nt > 1 && t[2] === x && t[3] === y) { t.copyWithin(0, 2); r.nt--; r.back = 1; return; }
    if (Math.abs(t[0] - x) > 1 || Math.abs(t[1] - y) > 1) { r.nt = 0; return this.track(r); } t.copyWithin(2, 0, KEEP * 2 - 2); t[0] = x; t[1] = y; r.nt = Math.min(KEEP, r.nt + 1);
  }
  pushBack(r, x, y) { const n = r.nt, t = r.tiles; if (t[n * 2 - 2] === x && t[n * 2 - 1] === y || Math.abs(t[n * 2 - 2] - x) > 1 || Math.abs(t[n * 2 - 1] - y) > 1) return; t[n * 2] = x; t[n * 2 + 1] = y; r.nt++; }
  // Pole v pořadí „odkud se přijíždí → kde je vůz → kam pojede“ do this.seq; vrací počet, this.at = místo současného pole. Trasa se bere z k.path.
  sequence(r, ahead) {
    const s = this.seq, t = r.tiles; let n = 0; const back = Math.min(r.nt, KEEP); for (let i = back - 1; i >= 0; i--) { s[n * 2] = t[i * 2]; s[n * 2 + 1] = t[i * 2 + 1]; n++; } this.at = n - 1;
    const add = p => { if (n < KEEP + 128 && p.x === Math.round(p.x) && p.y === Math.round(p.y)) { const dx = p.x - s[n * 2 - 2], dy = p.y - s[n * 2 - 1]; if ((dx || dy) && Math.abs(dx) < 2 && Math.abs(dy) < 2) { s[n * 2] = p.x; s[n * 2 + 1] = p.y; n++; } } };
    const p = r.k.path, e = r.k.ext; if (p) for (let i = 0; i < p.length && i < ahead; i++) add(p[i]); if (e && ahead > 20) for (let i = 0; i < e.length; i++) add(e[i]);
    if (n > 1 && this.at > 0 && n === this.at + 1 && r.back) r.back = 0; return n;
  }
  put(r, i, x, y, h, yaw, pitch, roll) { const o = i * STRIDE, b = r.b; b[o] = (x + 0.5) * M; b[o + 1] = h; b[o + 2] = (y + 0.5) * M; b[o + 3] = yaw; b[o + 4] = pitch; b[o + 5] = roll; }
  // Auto mimo trasu (ruční řízení, drive.js): poloha a směr jsou skutečné, ve vodě se zanoří přídí napřed.
  freeCar(r) {
    const k = r.k, a = headingOf(k) || 0, c = Math.cos(a), s = Math.sin(a), L = 0.3, f = rideY(k.x + 0.5 + c * L, k.y + 0.5 + s * L), b = rideY(k.x + 0.5 - c * L, k.y + 0.5 - s * L), z = k.sink ? k.sink.n / SINK_STEPS : 0; r.yaw = a; r.nt = 0; r.way = null;
    const D = k.drive || {}, up = (D.up || 0) * LEV - (D.land > 0 ? Math.sin(D.land / 8 * Math.PI) * 0.18 : 0);   // skok a zhoupnutí po dopadu (drive.js)
    const pitch = D.up > 0 ? Math.atan2(D.vz * LEV, Math.max(0.05, k.v) * M) : Math.atan2(f - b, L * 2 * M);
    this.put(r, 0, k.x, k.y, (f + b) / 2 + ROAD_TOP + up - (k.sink ? 0.7 + z * 3 : 0), a, pitch - z * 0.35, 0); return 1;
  }
  // Lodička z garáže (src/lodka.js): sedí na hladině svého pole, lehce se houpe a s plynem zvedá příď. Vesla jsou díly 1 a 2 a zabírají, když hráč vesluje.
  raft(r) {
    const k = r.k, D = k.drive, a = headingOf(k) || 0, c = Math.cos(a), s = Math.sin(a), m = modelOf(k), u = Math.min(1, (k.v || 0) / m.speed), t = this.tickNo, y = surfaceY(Math.round(k.x), Math.round(k.y)) + Math.sin(t * 0.09) * 0.03; r.yaw = a; r.nt = 0; r.way = null; r.hump = (r.hump || 0) * 0.9 + (m.oars ? 0.01 : 0.11 * u * (1.3 - u * 0.6)) * 0.1; r.roll = (r.roll || 0) * 0.85 + (D ? -(D.wh || 0) * u * (m.oars ? 0.04 : 0.2) : 0) * 0.15;
    this.put(r, 0, k.x, k.y, y, a, r.hump + Math.sin(t * 0.07) * 0.008, r.roll + Math.sin(t * 0.11) * 0.012); if (!m.oars) return 1;
    const back = D && D.brake && D.sv <= 0, go = D && (D.gas || back || D.steer); r.stroke = (r.stroke || 0) + (go ? 0.17 * (back ? -1 : 1) : 0); for (const i of [1, 2]) { const q = i === 1 ? -1 : 1, w = 0.56 / M, f = 0.35 / M, on = go ? 1 : 0; this.put(r, i, k.x + c * f - s * w * q, k.y + s * f + c * w * q, y + 0.52, a + q * (go ? Math.cos(r.stroke) * 0.55 : 0.5), 0, q * (on ? 0.1 + Math.sin(r.stroke) * 0.17 : 0.02)); }
    return 3;
  }
  car(r) {
    if (r.k.boat) return this.raft(r); if (offRoad(r.k)) return this.freeCar(r);
    const k = r.k, n = this.sequence(r, 3), L = lenOf(k) / 2, { X, Y } = carPose(r, k, FACE[k.face || 0], roadPoint(k) || warp(k.x, k.y, this.seq, this.at, n));   // cartrack.js
    const lane = laneOf(k), go = Math.hypot(k.x - (r.lx ?? k.x), k.y - (r.ly ?? k.y)), tilt = go > 1e-4 && go < 1 && r.lane !== undefined ? Math.max(-0.4, Math.min(0.4, Math.atan2(lane - r.lane, go))) : 0; r.skew = go > 1e-4 ? (r.skew || 0) * 0.7 + tilt * 0.3 : r.skew || 0; if (Math.abs(r.skew) < 1e-3) r.skew = 0; r.lane = lane; r.lx = k.x; r.ly = k.y;   // při vybočení do druhého pruhu je natočené po dráze
    const yaw = r.yaw + r.skew, c = Math.cos(r.yaw), s = Math.sin(r.yaw), f = rideY(X + 0.5 + c * L * 0.7, Y + 0.5 + s * L * 0.7), b = rideY(X + 0.5 - c * L * 0.7, Y + 0.5 - s * L * 0.7); this.put(r, 0, X, Y, (f + b) / 2 + ROAD_TOP, yaw, Math.atan2(f - b, L * 1.4 * M), 0); return 1;
  }
  // Letadlo i vrtulník: poloha, výška nad hladinou k.g, směr, sklon a náklon rovnou ze simulace. V hangáru se nekreslí. Ostruhová letadla stojí na zemi se zdviženou přídí.
  plane(r) {
    const k = r.k, z = k.z || 0, up = Math.min(1, z / 0.25); if (k.ph === 'hangar') { r.fresh = true; r.x = (k.x + 0.5) * M; r.y = (k.g || 0) * LEV; r.z = (k.y + 0.5) * M; return 0; }   // kamera, která ho sleduje, čeká u hangáru
   
    const h = (k.g || 0) * LEV + 0.15 + z * M; this.put(r, 0, k.x, k.y, h + towerLift(k.x, k.y, h, z), k.hd || 0, k.heli ? k.pt || 0 : (z > 0.05 ? k.pt || 0 : 0) + (airModel(k).pitch || 0) * (1 - up), k.bk || 0); return 1;
  }
  boat(r) { return boatPoses(this, r); }   // boats3d.js
  // Vlak: každý vůz sedí na kolejích dvěma body (podvozky). Lokomotiva kolem k.x, k.y, vagóny po její stopě (k.hist), při couvání po trase před ní.
  train(r) {
    const k = r.k, n = this.sequence(r, k.rev ? 128 : 4), wag = effWagons(k).length, L0 = modelOfCar(k, 0).len, b = 0.32 * L0, W = this; let cx = k.x, cy = k.y, done = 0, j = 0, cur = this.at, ok = true;
    const h = k.hist, list = k.rev ? k.path : h, len = list ? list.length : 0, ext = k.rev && k.ext ? k.ext : null, all = len + (ext ? ext.length : 0), step = k.rev ? 1 : -1;
    const pt = i => k.rev ? (i < len ? list[i] : ext[i - len]) : list[len - 1 - i];
    const go = s => { for (; j < all; j++) { const q = pt(j), dx = q.x - cx, dy = q.y - cy, d = Math.hypot(dx, dy); if (done + d >= s) { const t = d ? (s - done) / d : 0; cx += dx * t; cy += dy * t; done = s; return true; } done += d; cx = q.x; cy = q.y; } return false; };
    const seat = o => { const tx = Math.round(cx), ty = Math.round(cy); for (let i = cur, m = 0; i >= 0 && i < n && m < KEEP; i += step, m++) if (W.seq[i * 2] === tx && W.seq[i * 2 + 1] === ty) { cur = i; break; } const q = warp(cx, cy, W.seq, W.seq[cur * 2] === tx && W.seq[cur * 2 + 1] === ty ? cur : -1, n); o.x = q.x; o.y = q.y; o.h = high(cx, cy, q); };
    const place = i => { const dx = F.x - R.x, dy = F.y - R.y, d = Math.hypot(dx, dy) || 1; this.put(r, i, (F.x + R.x) / 2, (F.y + R.y) / 2, (F.h + R.h) / 2 + RAIL_TOP, Math.atan2(dy, dx), Math.atan2(F.h - R.h, d * M), 0); };
    // lokomotiva: zadní bod po stopě, přední po trase; když chybí, dopočítá se podle směru jízdy
    const face = FACE[k.face || 0] + (k.rot || 0) * Math.PI / 180, fwd = k.rev ? h : k.path; let hasR = go(b) && Math.hypot(cx - k.x, cy - k.y) > 0.05; if (hasR) seat(R); const kx = cx, ky = cy, kd = done, kj = j, kc = cur; let hasF = false;
    if (fwd && fwd.length) { let x = k.x, y = k.y, s = 0; for (let i = 0; i < fwd.length; i++) { const q = k.rev ? fwd[fwd.length - 1 - i] : fwd[i], d = Math.hypot(q.x - x, q.y - y); if (s + d >= b) { const t = d ? (b - s) / d : 0; cx = x + (q.x - x) * t; cy = y + (q.y - y) * t; hasF = true; break; } s += d; x = q.x; y = q.y; } if (hasF) { cur = this.at; const tx = Math.round(cx), ty = Math.round(cy); let best = -1; for (let i = Math.max(0, cur - 3); i < Math.min(n, cur + 4); i++) if (this.seq[i * 2] === tx && this.seq[i * 2 + 1] === ty) best = i; const q = warp(cx, cy, this.seq, best, n); F.x = q.x; F.y = q.y; F.h = high(cx, cy, q); } }
    if (!hasF || !hasR) { const q = warp(k.x, k.y, this.seq, this.at, n), x = q.x, y = q.y; if (!hasF && !hasR) { F.x = x + Math.cos(face) * b; F.y = y + Math.sin(face) * b; R.x = x - Math.cos(face) * b; R.y = y - Math.sin(face) * b; F.h = rideY(F.x + 0.5, F.y + 0.5); R.h = rideY(R.x + 0.5, R.y + 0.5); } else if (hasR) { F.x = 2 * x - R.x; F.y = 2 * y - R.y; F.h = rideY(F.x + 0.5, F.y + 0.5); } else { R.x = 2 * x - F.x; R.y = 2 * y - F.y; R.h = rideY(R.x + 0.5, R.y + 0.5); } }
    if (k.rev && hasF && hasR) { /* couvá: přední bod leží na stopě, zadní na trase */ } place(0); cx = kx; cy = ky; done = kd; j = kj; cur = kc;
    let s = L0 / 2 + GAP, m = 1; for (let i = 0; i < wag; i++, s += WL + GAP) { ok = go(s + WL * 0.18); if (!ok) break; seat(F); if (!go(s + WL * 0.82)) break; seat(R); place(m++); } return m;
  }
  part(now) { const t = (now - this.t1) / this.per; return t < -0.3 ? -0.3 : t > 1.35 ? 1.35 : t; }   // kde mezi minulým a posledním krokem (malý přesah vyrovná zdržený krok)
  // Poloha prvního vozu v čase now do o (x, y, z, yaw, pit, rol); false = není venku. Stejný výpočet jako ve frame(), aby kamera a vozidlo seděly.
  pose(r, now, o) { if (!r || !r.n) return false; const a = r.a, b = r.b, t = this.part(now), f = i => a[i] + (b[i] - a[i]) * t; o.x = f(0); o.y = f(1); o.z = f(2); o.yaw = a[3] + wrap(b[3] - a[3]) * t; o.pit = f(4); o.rol = f(5); o.lean = r.lean && r.lean.live ? r.lean.at(0, t) : 0; o.dive = r.lean && r.lean.live ? r.lean.at(1, t) : 0; return true; }
  // Každý snímek: dopočítá polohy mezi kroky a zapíše je do instancí; vozy mimo záběr vynechá. camera = kamera, far = dohled vozidel, near = odkud jsou auta podrobná.
  frame(now, camera, far, fine, shadow, near) {
    const cam = camera.position, edge = shadow ? 14 : 1; this.cx = cam.x; this.cz = cam.z; this.ask = Math.min(far, fine * 2.5); frus.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));   // edge = o kolik metrů za okrajem ještě vůz vrhá stín do záběru
    const t = this.part(now); this.shown = 0; this.spin.begin(); const dt = Math.min(0.1, Math.max(0, (now - (this.t0 || now)) / 1000)); this.t0 = now; for (const q of this.kinds.values()) { q.n = 0; q.near = 1e9; }
    for (let e = 0; e < this.list.length; e++) {
      const r = this.list[e], a = r.a, b = r.b;
      for (let i = 0; i < r.n; i++) {
        const o = i * STRIDE, x = a[o] + (b[o] - a[o]) * t, y = a[o + 1] + (b[o + 1] - a[o + 1]) * t, z = a[o + 2] + (b[o + 2] - a[o + 2]) * t; if (!i) { r.x = x; r.y = y; r.z = z; }
        const d = Math.hypot(x - cam.x, y - cam.y, z - cam.z); if (d > far) continue; const q = r.det ? d < near ? r.det : r.det.lo : r.kinds[i];
        let dy = b[o + 3] - a[o + 3]; if (dy > Math.PI) dy -= 2 * Math.PI; else if (dy < -Math.PI) dy += 2 * Math.PI; const yaw = a[o + 3] + dy * t, pit = a[o + 4] + (b[o + 4] - a[o + 4]) * t, rol = a[o + 5] + (b[o + 5] - a[o + 5]) * t; if (!i) { r.dir = yaw; if (r.k === this.hide) continue; }
        if (r.gate) { if (!gateCut(r.gate, x, z, yaw, partLen(r.k, i), cut)) continue; } else cut[0] = 0;
        ball.center.set(x, y, z); ball.radius = q.r + edge + (shadow ? (r.k.z || 0) * M * 2 : 0); if (!frus.intersectsSphere(ball)) continue; if (q.n >= q.cap) { this.grow(q, q.cap * 2); return this.frame(now, camera, far, fine, shadow, near); }
        { const w = q.gate.array, e = q.n * 2; if (cut[0] || w[e]) { w[e] = cut[0]; w[e + 1] = cut[1]; q.cut = true; } }
        const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit), cr = Math.cos(rol), sr = Math.sin(rol), m = q.mesh.instanceMatrix.array, g = q.n * 16;   // osy modelu: X dopředu, Y nahoru, Z doprava
        m[g] = c * cp; m[g + 1] = sp; m[g + 2] = s * cp; m[g + 3] = 0; const ux = -c * sp, uy = cp, uz = -s * sp, wx = -s, wz = c; m[g + 4] = ux * cr + wx * sr; m[g + 5] = uy * cr; m[g + 6] = uz * cr + wz * sr; m[g + 7] = 0; m[g + 8] = wx * cr - ux * sr; m[g + 9] = -uy * sr; m[g + 10] = wz * cr - uz * sr; m[g + 11] = 0; m[g + 12] = x; m[g + 13] = y; m[g + 14] = z; m[g + 15] = 1; if (q.roll) { const l = r.lean && r.lean.live ? r.lean : null, w = q.roll.lean.array; w[q.n * 2] = l ? l.at(0, t) : 0; w[q.n * 2 + 1] = l ? l.at(1, t) : 0; } if (q.roll) q.roll.array[q.n] = r.run[i * 2] + (r.run[i * 2 + 1] - r.run[i * 2]) * t;
        if (q.spin) { const w = r.k.heli ? r.k.rpm || 0 : r.k.z > 0.02 || r.k.v ? 1 : 0; if (state.speedIndex !== 3 && !state.paused) r.ang = ((r.ang || 0.5) + dt * w * 26) % 6.2832; this.spin.add(m, g, q.spin, w, r.ang || 0.5); }
        q.n++; this.shown++; if (d < q.near) q.near = d;
      }
    }
    this.spin.end();
    for (const q of this.kinds.values()) { const m = q.mesh, p = q.geo.userData.part; m.visible = q.n > 0; if (!q.n) continue; m.count = q.n; m.instanceMatrix.needsUpdate = true; if (q.cut) { q.gate.needsUpdate = true; q.cut = false; } if (q.roll && q.near < WHEEL_FAR) q.roll.needsUpdate = q.roll.lean.needsUpdate = true; m.castShadow = q.near < shadow; if (!q.fixed) q.geo.setDrawRange(0, q.near < fine ? p[1] + p[2] : p[1]); }
  }
  // Vozidlo pod bodem obrazovky (hittest.js). r = kolik bodů smí být prst od středu, edge = kolik od obrysu. project(x, y, z, out) → out.x, out.y, out.z (hloubka).
  hit(px, py, r, project, edge = r * 0.55) { return hitVehicle(this, px, py, r, edge, project); }
}
const F = { x: 0, y: 0, h: 0 }, R = { x: 0, y: 0, h: 0 };
