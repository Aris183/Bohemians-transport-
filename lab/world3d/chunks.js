// Krajina rozdělená na bloky 16 × 16 polí. Každý blok je jedna síť (terén, cesty, stavby) a dvě sady stromů; mimo záběr se nekreslí a podle vzdálenosti ubírá podrobností.
// Otisk bloku (signature) hlídá, na čem jeho vzhled závisí: po stavbě, růstu města nebo kácení se přestaví jen dotčené bloky, a to po kouscích, aby se obraz nezasekl.
import { laneAt } from '../../src/locks.js';
import { BufferGeometry, BufferAttribute, Mesh, InstancedMesh, InstancedBufferAttribute, Color, Group } from '../vendor/three.min.js';
import { N, NY, B, isStationBld } from '../../src/config.js';
import { cutSign } from '../../src/hory.js';
import { state } from '../../src/state.js';
import { bridgeAxis, bridgeRun, deepAt, inTube } from '../../src/world.js';
import { bridgeKind } from '../../src/lift.js';
import { barrier, shutSign } from './shut3d.js';
import { oldPits, pit } from './ruins3d.js';
import { pitAt } from '../../src/raids.js';
import { towers } from './lifts3d.js';
import { syncCurves, curveSig, arcEdge } from '../../src/curves.js';
import { bendSig, clearBends } from '../../src/roadbend.js';
import { syncLand, sigs, alleyAt, shrineAt } from '../../src/countryside.js';
import { powerNet } from '../../src/power.js';
import { Buf, thinShadow } from './buf.js';
import { TAG } from './gridview.js';
import { ground, canopy, outside } from './ground.js';
import { pavedAt } from '../../src/sidewalk.js';
import { oneway } from './oneway3d.js';
import { damAt, damsIn } from './dam3d.js';
import { damPart, damStage } from '../../src/hraze.js';
import { pavement } from './pavement.js';
import { apron } from './apron.js';
import { roadEra } from './roadera.js';
import { builtUp } from '../../src/sidewalk.js';
import { road, rail, bridge, portal, wire, power, gate } from './ways.js';
import { signal, armSignals } from './sigmodel.js';
import { KIND, hiddenMark } from './seekind.js';
import { seeOf } from '../../src/seethrough.js';
import { hqKey } from '../../src/hqart.js';
import { firmColor } from '../../src/hq.js';
import { landSign } from '../../src/land.js';
import { rivalHqs, coColor } from '../../src/rivalbuild.js';
import { signKey } from '../../src/stopsign.js';
import { isStopWord } from '../../src/stopname.js';
import { yearOf } from '../../src/eras.js';
import { syncNad, nadAt } from '../../src/nadrazi.js';
import { objects, INDS, plantLevel } from './objects.js';
import { pitSig } from './sandpit3d.js';
import { treeSpots, youngStage, ITEM } from './treespots.js';
import { treeShapes, shade, CONIFERS } from './trees.js';
import { Grove, write, REC, BUSH } from './grove.js';
import { rural } from './rural.js';
import { lawnAt, syncLawns } from '../../src/estates.js';
import { lawn } from './panels3d.js';
import { garden, gardenSig } from './yard3d.js';
import { M, deckY, railArmsAt } from './land.js';
import { houseSig } from './houses3d.js';
import { sightSig } from './sights3d.js';
import { Lamps, lampList } from './lamps3d.js';

export const SIZE_C = 16;
const FAN = [0, 4, 2, 2, 4, 8, 8, 4, 6, 6, 4, 0], buf = new Buf(65536), spots = [], col = new Color();
const solid = g => { const p = g.userData.part; return [p[0], p[1]]; };   // stín vrhá jen základ bloku; okna, kolejnice a ploty (oddíl FINE) ne
export const stats = { builds: 0, ms: 0, max: 0, last: 0, treeBuilds: 0 };   // přestavby bloků (měření výkonu)

export class World3 {
  constructor(scene, material, con = material, leaf = material) {
    this.treeMat = { con, leaf };
    this.group = new Group(); scene.add(this.group); this.mat = material; this.shapes = treeShapes(); this.rich = false; this.grove = new Grove(this.group, this.shapes, this.treeMat); this.lamps = new Lamps(this.group, con); this.close = []; this.list = []; this.cursor = 0; this.queue = []; this.objSig = new Int32Array(0); this.poleSig = new Int32Array(0); this.net = null;
  }
  // Nová nebo nahraná hra: bloky se zahodí a postaví znovu.
  reset() {
    for (const c of this.list) this.drop(c); for (const g of this.supers || []) this.split(g); this.supers = []; this.list = []; this.n = Math.ceil(N / SIZE_C); this.rows = Math.ceil(NY / SIZE_C); this.cursor = 0; this.net = null; this.objSig = new Int32Array(this.n * this.rows); this.poleSig = new Int32Array(this.n * this.rows);
    if (this.out) { this.group.remove(this.out); this.out.geometry.dispose(); } this.sync(); this.out = new Mesh(outside(), this.mat); this.out.receiveShadow = false; this.group.add(this.out);
    for (let j = 0; j < this.rows; j++) for (let i = 0; i < this.n; i++) this.list.push({ i, j, x0: i * SIZE_C, y0: j * SIZE_C, x1: Math.min(N, (i + 1) * SIZE_C), y1: Math.min(NY, (j + 1) * SIZE_C), sig: null, tsig: null, dirty: true, tdirty: true, mesh: null, con: null, leaf: null, trees: new Float32Array(0), tver: 0, lamps: null, lver: 0, cx: (i + 0.5) * SIZE_C * M, cz: (j + 0.5) * SIZE_C * M, d: 0 });
    if (Math.max(this.n, this.rows) > 8) for (let j = 0; j < this.rows; j += 2) for (let i = 0; i < this.n; i += 2) { const g = { mesh: null, list: this.list.filter(c => c.i >> 1 === i >> 1 && c.j >> 1 === j >> 1) }; g.list.forEach(c => { c.g = g; }); this.supers.push(g); }
  }
  // Čtyři vzdálené bloky (jen hrubá podrobnost) se na velkých mapách kreslí jako jeden: čtvrtina volání při pohledu na celou krajinu.
  // Koruny lesa mají na pole 8 trojúhelníků, na tuhle dálku stačí 4 (FAN: rohy a střed mřížky 3 × 3 z canopy()).
  join(g) {
    const parts = g.list.map(c => ({ a: c.mesh.geometry.attributes, i: c.mesh.geometry.index.array, far: c.mesh.geometry.userData.part[0], n: c.mesh.geometry.userData.part[0] + c.mesh.geometry.userData.part[1] })), nv = parts.reduce((s, p) => s + p.a.position.count, 0), ni = parts.reduce((s, p) => s + p.n - p.far / 2, 0), geo = new BufferGeometry(), idx = new Uint32Array(ni); let at = 0;
    for (const [k, w, T, norm] of [['position', 3, Float32Array, false], ['normal', 4, Int8Array, true], ['color', 4, Uint8Array, true], ['uvl', 3, Float32Array, false]]) { const o = new T(nv * w); at = 0; for (const p of parts) { o.set(p.a[k].array, at); at += p.a[k].array.length; } geo.setAttribute(k, new BufferAttribute(o, w, norm)); }
    at = 0; let v0 = 0; for (const p of parts) { for (let i = 0; i < p.far; i += 24) { const o = p.i[i] + v0; for (const k of FAN) idx[at++] = o + k; } for (let i = p.far; i < p.n; i++) idx[at++] = p.i[i] + v0; v0 += p.a.position.count; } geo.setIndex(new BufferAttribute(idx, 1)); geo.computeBoundingSphere(); g.mesh = new Mesh(geo, this.mat); g.mesh.matrixAutoUpdate = false; this.group.add(g.mesh); stats.joins = (stats.joins || 0) + 1;
  }
  split(g) { if (!g.mesh) return; this.group.remove(g.mesh); g.mesh.geometry.dispose(); g.mesh = null; }
  // Jiná sada materiálů { land, con, leaf } (průhlednost staveb), depth = materiál mapy stínů. Bloky se nepřestavují.
  setMaterials(q, depth) {
    if (this.mat === q.land && this.depth === depth) return; this.mat = q.land; this.treeMat = q; this.depth = depth; this.see = !!depth || q.land.alphaToCoverage;
    for (const c of this.list) { if (c.mesh) { c.mesh.material = q.land; c.mesh.customDepthMaterial = depth; } for (const k of ['con', 'leaf']) if (c[k]) c[k].material = q[k]; } for (const g of this.supers || []) if (g.mesh) g.mesh.material = q.land; if (this.out) this.out.material = q.land; this.grove.setMaterials(q);
  }
  drop(c) { for (const k of ['mesh', 'con', 'leaf']) if (c[k]) { this.group.remove(c[k]); if (k === 'mesh') c[k].geometry.dispose(); else c[k].dispose(); c[k] = null; } }
  // Údaje společné pro celou mapu, jednou za průchod: oblouky kolejí, pole, otisky seznamů staveb a vedení.
  sync() {
    syncNad(); syncLawns(); syncCurves(railArmsAt); clearBends(); syncLand(); const o = this.objSig, n = this.n, rows = this.rows, add = (x, y, v) => { const i = Math.min(rows - 1, y >> 4) * n + Math.min(n - 1, x >> 4); o[i] = Math.imul(o[i], 31) + v + x * 7 + y * 131 | 0; }; o.fill(7);
    const hi = hiddenMark('industry'), hs = hiddenMark('stations'), hp = hiddenMark('power'); for (const [key, code] of INDS) for (const m of state.inds[key] || []) add(m.x, m.y, code * 100 + plantLevel(code, m) + hi); for (const m of state.inds.sandpit || []) { const q = pitSig(m) + hi; for (const c of m.cells) for (const [i, j] of [[0, 0], [2, 0], [0, 2], [2, 2]]) add(c.x + i, c.y + j, q); } sightSig(add, hiddenMark('houses')); for (const q of [state.firm.hq, ...rivalHqs()]) if (q) add(q.x, q.y, 5300 + hqKey(q) + hs); const coHex = o => Number('0x' + (coColor(o.co) || firmColor()).slice(1)); const own = Number('0x' + signKey(yearOf(state.day, state.startYear)).replace('#', '')); for (const s of state.stations) add(s.x, s.y, (isStopWord(s) ? own + (s.co ? coHex(s) : 0) : 0) + (s.len || 1) * 7 + (s.tracks || 1) * 77 + (s.big ? 5 : 0) + (s.axis === 'y' ? 3 : 0) + (s.size || 0) * 1000 + s.kind.length * 9 + (s.port ? 50000 + s.face * 10000 : 0) + hs);
    for (const d of state.depots) add(d.x, d.y, 4000 + (d.face || 0) + (d.yard ? 500 + (d.dock.x - d.x) * 3 + d.dock.y - d.y : 0) + coHex(d) * 8 + hs); for (const r of state.regrow) add(r.x, r.y, 9000); for (const s of state.subs) add(s.x, s.y, 5000 + hp); for (const s of state.exports) add(s.x, s.y, 5001 + hp); for (const r of state.renew) add(r.x, r.y, 6000 + r.kind.length + hp); for (const s of state.signals) add(s.x, s.y, 7000 + (s.dir || 0) * 10 + s.type.length + s.type.charCodeAt(0));
    const lift = q => (state.hgt[q.y][q.x] + state.hgt[q.y + 1][q.x + 1] * 3) * 9001, net = powerNet(); if (net !== this.net || state.hgt !== this.hgt0 || this.land) { this.land = false; this.hgt0 = state.hgt; this.net = net; const p = this.poleSig; p.fill(3); const at = (x, y, v) => { const i = Math.min(rows - 1, y >> 4) * n + Math.min(n - 1, x >> 4); p[i] = Math.imul(p[i], 31) + v | 0; }; net.poles.forEach((q, k) => at(q.x, q.y, k * 3 + (q.arm[0] * 10 | 0) + q.term + lift(q))); net.spans.forEach(s => at(s.a.x, s.a.y, s.b.x * 77 + s.b.y + lift(s.b))); }
  }
  sign(c) {
    let h = 17; const mixIn = v => { h = Math.imul(h, 31) + v | 0; }, x0 = Math.max(0, c.x0 - 1), x1 = Math.min(N, c.x1 + 1);
    for (let y = Math.max(0, c.y0 - 1), ye = Math.min(NY, c.y1 + 1); y < ye; y++) {
      const m = state.map[y], b = state.bld[y], r = state.road[y], l = state.rail[y], g = state.dg[y], u = state.cut[y], w = state.wire[y], mg = state.mag[y], br = state.bridge[y], t = state.tunnel[y], f = state.fnd[y], hs = state.house[y], hl = state.hole[y], h0 = state.hgt[y], h1 = state.hgt[y + 1];
      for (let x = x0; x < x1; x++) {
        h = Math.imul(h, 31) + m[x] + (m[x] === 2 && (state.stock[y][x] || laneAt(x, y)) ? 90001 * (1 + (laneAt(x, y) ? 2 + laneAt(x, y).i : 0)) : 0) + b[x] * 5 + (r[x] ? 211 + (r[x] === 2 ? 1009 : 0) : 0) + l[x] * 431 + g[x] * 863 + u[x] * 70001 | 0; h = Math.imul(h, 31) + (w[x] ? 3 : 0) + (mg[x] ? 5003 : 0) + br[x] * 7 + t[x] * 61 + f[x] * 307 + hs[x] * 4099 + (hl[x] ? 13 : 0) | 0; h = Math.imul(h, 31) + h0[x] + h1[x + 1] * 17 | 0;
        if (br[x] && shutSign(x, y)) mixIn(77); if (state.deep) mixIn(deepAt(x, y)); if (hs[x]) mixIn(houseSig(x, y)); else if (m[x] === 1 && pitAt(x, y)) mixIn(oldPits() ? 79 : 78); else if (lawnAt(x, y) && !nadAt(x, y)) mixIn(8807); else if (m[x] === 0) { const q = nadAt(x, y); mixIn(q ? q.sig + q.x0 * 7 + q.y0 * 61 : gardenSig(x, y)); } if (l[x]) mixIn(curveSig(x, y)); if (br[x]) { const ax = bridgeAxis(x, y) === 'x' ? 1 : 0, q = bridgeRun(x, y, ax, 1 - ax); mixIn(q.i * 64 + q.len + ax * 5000 + (bridgeKind(x, y) === 'lift' ? 9000 : 0)); } if (state.way[y][x]) mixIn(600 + state.way[y][x]); if (state.land && landSign(x, y)) mixIn(4513 + Number('0x' + firmColor().slice(1))); if (r[x]) mixIn(shrineAt(x, y) + (pavedAt(x, y) ? 401 : 0) + (builtUp(x, y) ? 977 : 0)); else if ((b[x] === B.LOAD || b[x] === B.UNLOAD || b[x] === B.PAX) && builtUp(x, y)) mixIn(977); if (r[x] || m[x] === 0) mixIn(bendSig(x, y));
      }
    }
    const i = c.j * this.n + c.i; mixIn(roadEra()); mixIn(armSignals() ? 1 : 0); mixIn(sigs[i] || 0); mixIn(this.objSig[i]); mixIn(this.poleSig[i]); for (const w of damsIn(c.x0, c.y0, c.x1, c.y1)) mixIn(7001 + w.lo * 40 + w.hi + damStage(w) * 997 + Math.round(damPart(w) * 12) * 7919); return h;
  }
  // Okolí za hranicí mapy navazuje na okraj: po úpravě terénu nebo vody na kraji se postaví znovu.
  edge() { this.out.geometry.dispose(); this.out.geometry = outside(); }
  treeSign(c) { let h = 5 + (sigs[c.j * this.n + c.i] || 0) + cutSign(c.x0, c.y0, c.x1, c.y1) | 0; for (let y = c.y0; y < c.y1; y++) { const m = state.map[y], s = state.stock[y], b = state.bld[y], r = state.road[y], l = state.rail[y]; for (let x = c.x0; x < c.x1; x++) h = Math.imul(h, 31) + m[x] * 11 + (m[x] === 1 ? Math.min(5, Math.ceil(s[x] / 4)) : 0) + (b[x] ? 97 : 0) + (r[x] || l[x] || state.bridge[y][x] ? 193 : 0) + state.hgt[y][x] * 389 + state.hgt[y][x + 1] * 7919 + state.hgt[y + 1][x] * 104729 + state.hgt[y + 1][x + 1] * 1299709 + (state.pline[y][x] ? 7 : 0) + (nadAt(x, y) ? 49157 : lawnAt(x, y) ? 40961 : gardenSig(x, y)) + (arcEdge(x, y) ? 3 : 0) + (r[x] || m[x] === 0 ? bendSig(x, y) * 12289 : 0) + (state.regrow.length ? youngStage(x, y) + 1 : 0) * 1543 + (r[x] ? alleyAt(x, y) * 3083 + shrineAt(x, y) * 6151 : 0) + (m[x] === 1 && pitAt(x, y) ? 24593 : 0) | 0; } return h; }
  // Hráč právě stavěl v obdélníku polí: změněné bloky se postaví hned (nejvýš ms), zbytek má přednost v příštích snímcích. Okraj 4 pole: oblouk koleje mění i sousedy.
  rebuildNow(x0, y0, x1, y1, ms) {
    this.sync(); const t0 = performance.now(), hot = this.list.filter(c => c.mesh && c.x0 <= x1 + 4 && c.x1 > x0 - 4 && c.y0 <= y1 + 4 && c.y1 > y0 - 4).sort((a, b) => a.d - b.d);
    for (const c of hot) { if (this.sign(c) !== c.sig) c.dirty = true; if (this.treeSign(c) !== c.tsig) c.tdirty = true; c.hot = c.dirty || c.tdirty; if (!c.hot || performance.now() - t0 > ms) continue; if (c.dirty) this.build(c); if (c.tdirty) this.buildTrees(c); c.hot = false; }
  }
  // Projde další bloky a najde ty, které se změnily. Vrací true po dokončení celého průchodu.
  check(ms) {
    const t0 = performance.now(); do { if (!this.cursor) this.sync(); const c = this.list[this.cursor]; if (c.mesh) { if (!c.dirty && this.sign(c) !== c.sig) c.dirty = true; if (!c.tdirty && this.treeSign(c) !== c.tsig) c.tdirty = true; } this.cursor = (this.cursor + 1) % this.list.length; } while (this.cursor && performance.now() - t0 < ms); return !this.cursor;
  }
  build(c) {
    const t0 = performance.now(), b = buf.reset(); if (c.g) this.split(c.g); c.sig = this.sign(c); b.tag = TAG; ground(b, c.x0, c.y0, c.x1, c.y1);
    for (let y = c.y0; y < c.y1; y++) for (let x = c.x0; x < c.x1; x++) { if (state.road[y][x]) { road(b, x, y); if (state.way[y][x]) oneway(b, x, y); if (pavedAt(x, y)) pavement(b, x, y); } else if (isStationBld(state.bld[y][x]) && state.bld[y][x] !== B.STOP) apron(b, x, y); if (state.rail[y][x]) rail(b, x, y); const lift = state.bridge[y][x] && bridgeKind(x, y) === 'lift'; if (lift) towers(b, x, y, KIND.bridges); else if (state.bridge[y][x]) bridge(b, x, y, KIND.bridges); if (pitAt(x, y)) pit(b, x, y); if (state.bridge[y][x]) { b.kind = 0; barrier(b, x, y, deckY); } if ((state.tunnel[y][x] || state.deep) && inTube(x, y)) portal(b, x, y); if (state.wire[y][x] && !lift) { b.kind = KIND.power; wire(b, x, y); b.kind = 0; } if (state.rail[y][x] && state.road[y][x]) gate(b, x, y); if (state.map[y][x] === 1 && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x]) { b.kind = KIND.trees; canopy(b, x, y); b.kind = 0; } }
    b.tag = 0; for (const w of damsIn(c.x0, c.y0, c.x1, c.y1)) damAt(b, w);
    objects(b, c.x0, c.y0, c.x1, c.y1); b.kind = KIND.power; power(b, c.x0, c.y0, c.x1, c.y1); b.kind = 0; for (const s of state.signals) if (s.x >= c.x0 && s.y >= c.y0 && s.x < c.x1 && s.y < c.y1) signal(b, s); rural(b, c.x0, c.y0, c.x1, c.y1); for (let y = c.y0; y < c.y1; y++) for (let x = c.x0; x < c.x1; x++) if (nadAt(x, y)) continue; else if (lawnAt(x, y)) lawn(b, x, y); else garden(b, x, y);
    c.lamps = lampList(c.x0, c.y0, c.x1, c.y1); c.lver++;
    const g = b.geometry(); if (c.mesh) { c.mesh.geometry.dispose(); c.mesh.geometry = g; } else { c.mesh = new Mesh(g, this.mat); c.mesh.customDepthMaterial = this.depth; c.mesh.matrixAutoUpdate = false; c.mesh.receiveShadow = true; c.mesh.userData.c = c; thinShadow(c.mesh, solid); this.group.add(c.mesh); } c.dirty = false; c.lod = -1; c.sphere = g.boundingSphere;
    const ms = performance.now() - t0; stats.builds++; stats.ms += ms; stats.last = ms; stats.max = Math.max(stats.max, ms);
  }
  buildTrees(c) {
    c.tsig = this.treeSign(c); treeSpots(spots, c.x0, c.y0, c.x1, c.y1); stats.treeBuilds++; const n = spots.length / ITEM, d = c.trees = new Float32Array(n * REC), num = { con: 0, leaf: 0 };
    for (let i = 0, q = 0, o = 0; i < n; i++, q += ITEM, o += REC) { const k = spots[q + 6], z = spots[q + 3], a = spots[q + 4]; shade(k, spots[q + 5], col); d[o] = spots[q]; d[o + 1] = spots[q + 1]; d[o + 2] = spots[q + 2]; d[o + 3] = Math.cos(a) * z; d[o + 4] = Math.sin(a) * z; d[o + 5] = z * (0.92 + (spots[q + 5] * 7 % 1) * 0.2); d[o + 6] = col.r; d[o + 7] = col.g; d[o + 8] = col.b; d[o + 9] = k; if (k !== BUSH) num[k < CONIFERS ? 'con' : 'leaf']++; }
    for (const k of ['con', 'leaf']) {   // vzdálená podoba: jeden zjednodušený tvar na jehličnany a jeden na listnáče
      const n = num[k]; let m = c[k]; if (m && (n > m.instanceMatrix.count || !n)) { this.group.remove(m); m.dispose(); m = c[k] = null; } if (!n) continue;
      if (!m) { m = c[k] = new InstancedMesh(this.shapes.far[k === 'con' ? 0 : 1], this.treeMat[k], n + 4); m.instanceColor = new InstancedBufferAttribute(new Float32Array((n + 4) * 3), 3); m.matrixAutoUpdate = false; m.receiveShadow = false; this.group.add(m); } m.count = 0;
      for (let o = 0; o < d.length; o += REC) if (d[o + 9] !== BUSH && d[o + 9] < CONIFERS === (k === 'con')) write(m, m.count++, d, o, true); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; m.boundingSphere = c.sphere;
    }
    c.tver++; c.tdirty = false; c.lod = -1;
  }
  // Postaví bloky, které chybějí nebo se změnily: nejdřív ty nejblíž kameře. Vrací počet zbývajících.
  work(ms, maxD) {
    const t0 = performance.now(); let left = 0; for (;;) { let best = null, bd = maxD; left = 0; for (const c of this.list) if ((c.dirty || c.tdirty) && c.d < maxD) { left++; const d = c.hot ? -1 : c.d; if (d < bd) { bd = d; best = c; } } if (!best || performance.now() - t0 >= ms) return left; if (best.dirty) this.build(best); if (best.tdirty) this.buildTrees(best); best.hot = false; }
  }
  // Stromy a pouliční lampy kolem kamery, po lod(). q = kvalita { hero, mid, shadow }
  // Ultra kvalita: bohatší stromy poblíž kamery.
  treeDetail(rich) { if (rich === this.rich) return; this.rich = rich; this.grove.reshape(treeShapes(rich).hero); }
  trees(camera, q) { const tr = seeOf('trees'); this.grove.frame(tr === 2 ? [] : this.close, camera, q.hero, q.mid, q.shadow > 0 && !tr); this.lamps.frame(this.list, camera, q.tree * 0.4, q.shadow > 0); }
  // Podrobnost podle vzdálenosti od kamery. q = kvalita { fine, tree, mid } v metrech.
  lod(cam, q, shadow) {
    const tr = seeOf('trees');
    this.close.length = 0;
    for (const c of this.list) {
      const r = c.sphere ? c.sphere.radius : SIZE_C * M * 0.7, dx = cam.x - c.cx, dz = cam.z - c.cz, dy = cam.y - (c.sphere ? c.sphere.center.y : 0); c.d = Math.max(0, Math.sqrt(dx * dx + dy * dy + dz * dz) - r * 0.75); if (!c.mesh) continue;
      const on = c.d < q.far, lod = !on ? 3 : c.d < q.fine ? 0 : c.d < q.tree ? 1 : 2, near = c.d < q.mid && !c.tdirty; if (near && c.trees.length) this.close.push(c); c.mesh.visible = on; const sh = shadow > 0 && c.d < shadow; c.mesh.castShadow = sh;
      if (lod !== c.lod) { c.lod = lod; const [a, b, f] = c.mesh.geometry.userData.part, m = c.mesh.geometry.userData.mid || 0; if (lod === 0) c.mesh.geometry.setDrawRange(a, b + f); else if (lod === 1) c.mesh.geometry.setDrawRange(a, b + m); else c.mesh.geometry.setDrawRange(0, a + b); }
      for (let i = 0; i < 2; i++) { const m = i ? c.leaf : c.con; if (m) { m.visible = lod < 2 && tr < 2 && !near && (m.count > 8 || c.d < q.tree * 0.5); m.castShadow = sh && !tr; } }   // pár stromů daleko nestojí za volání navíc; blízké stromy skládá grove.js
    }
    let budget = 3; for (const g of this.supers) { let on = true; for (const c of g.list) if (!c.mesh || c.dirty || c.lod !== 2 || c.d >= q.far) { on = false; break; } if (!on) { this.split(g); continue; } if (!g.mesh && budget-- > 0) this.join(g); if (g.mesh) for (const c of g.list) c.mesh.visible = false; }
  }
}
