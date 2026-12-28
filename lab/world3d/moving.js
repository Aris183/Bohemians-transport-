// Pohyblivé drobnosti: závory, světla návěstidel, vrtule větrníků, kouř z komínů a lokomotiv, trosky po srážce. Vše jako instance, za snímek nevzniká nic nového.
import { onBendRoad } from '../../src/roadbend.js';
import { InstancedMesh, InstancedBufferAttribute, PlaneGeometry, BoxGeometry, ShaderMaterial, Object3D, DynamicDrawUsage, Group, UniformsUtils, UniformsLib, InstancedBufferGeometry, Mesh } from '../vendor/three.min.js';
import { N, NY, SIZE, B } from '../../src/config.js';
import { state } from '../../src/state.js';
import { gateDown, gateBroken } from '../../src/crossing.js';
import { windNow } from '../../src/renew.js';
import { isTrain, locoOf, modelOf } from '../../src/trucks.js';
import { modelOfCar } from '../../src/cabcars.js';
import { gateSpots } from './ways.js';
import { lampParts, lampTick, signalsMoved } from './sigmodel.js';
import { INDS, plantModel, plantLevel, bladeModel } from './objects.js';
import { toGeometry } from './model.js';
import { Buf } from './buf.js';
import { M, groundY, rideY } from './land.js';
import { seeOf } from '../../src/seethrough.js';
import { sightSmoke } from './sights3d.js';
import { bombAt } from '../../src/sabotaz.js';

const MAX = 420, dummy = new Object3D(), HUB = 40;
export class Moving {
  constructor(scene, mat) {
    this.group = new Group(); scene.add(this.group); this.mat = mat; this.gates = []; this.mills = []; this.stacks = []; this.time = 0; this.sigKey = '';
    const arm = new Buf(256); for (let i = 0; i < 6; i++) arm.box(i * 1.6, (i + 1) * 1.6, -0.09, 0.09, -0.06, 0.06, i % 2 ? '#f4f2ea' : '#d3302a', { bottom: true }); arm.box(-1.4, 0, -0.16, 0.16, -0.12, 0.12, '#3a3f46', { bottom: true }); this.arm = this.make(arm.geometry(), mat, 8);
    this.rotor = this.make(toGeometry(bladeModel()), mat, 8); lampParts(this);
    const nb = new Buf(256); for (const z of [-0.16, 0, 0.16]) nb.box(-0.4, 0.4, 0, 0.16, z - 0.07, z + 0.07, '#b3282a', { bottom: true }); nb.box(-0.12, 0.12, 0.16, 0.26, -0.12, 0.12, '#24272b'); this.bomb = this.make(nb.geometry(), mat, 1);   // nálož (sabotaz.js)
    const w = new Buf(256); w.box(-4, 3, 0, 1.6, -1.4, 1.4, '#2a2420'); w.box(-1.5, 2, 1, 2.8, -1.2, 1.5, '#3b2b22'); w.box(2.5, 5, 0, 1.1, -2.2, 0.4, '#332a26'); this.wreck = this.make(w.geometry(), mat, 4);
    // kouř: čtverce natočené ke kameře; poloha, velikost a průhlednost v jednom poli čísel
    const g = new InstancedBufferGeometry(), pl = new PlaneGeometry(1, 1); g.index = pl.index; g.attributes.position = pl.attributes.position; g.attributes.uv = pl.attributes.uv; this.pos = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(DynamicDrawUsage); this.tone = new InstancedBufferAttribute(new Float32Array(MAX * 2), 2).setUsage(DynamicDrawUsage); g.setAttribute('at', this.pos); g.setAttribute('tone', this.tone); g.instanceCount = 0;
    this.smoke = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: UniformsUtils.clone(UniformsLib.fog), vertexShader: 'attribute vec4 at; attribute vec2 tone; varying vec2 q; varying vec2 k; \n#include <fog_pars_vertex>\n void main() { q = uv * 2.0 - 1.0; k = tone; vec4 mvPosition = viewMatrix * vec4( at.xyz, 1.0 ); mvPosition.xy += position.xy * at.w; gl_Position = projectionMatrix * mvPosition; \n#include <fog_vertex>\n }',
      fragmentShader: 'varying vec2 q; varying vec2 k; \n#include <fog_pars_fragment>\n void main() { float r = dot( q, q ); if ( r > 1.0 ) discard; float s = k.x * ( 1.0 + 0.12 * q.y ); gl_FragColor = k.x > 2.0 ? vec4( 1.0, 0.55, 0.15, k.y * ( 1.0 - r ) ) : vec4( vec3( s ), k.y * ( 1.0 - r ) * ( 1.0 - r ) ); \n#include <colorspace_fragment>\n#include <fog_fragment>\n }' })); this.smoke.frustumCulled = false; this.smoke.renderOrder = 8; this.group.add(this.smoke);
    this.p = new Float32Array(MAX * 9); this.live = 0; this.acc = 0;   // částice: x, y, z, vx, vy, vz, stáří, délka života, druh (0 pára, 1 šedý kouř, 2 tmavý, 3 plamen)
  }
  make(geo, mat, cap) { const m = new InstancedMesh(geo, mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.matrixAutoUpdate = false; m.instanceMatrix.setUsage(DynamicDrawUsage); this.group.add(m); return m; }
  room(name, n) { const m = this[name]; if (n <= m.instanceMatrix.count) return m; this.group.remove(m); m.dispose(); const k = this[name] = this.make(m.geometry, m.material, n * 2); k.castShadow = m.castShadow; k.visible = m.visible; return k; }
  see(mat, power) { this.rotor.material = mat && power ? mat : this.mat; this.rotor.visible = power < 2; this.rotor.castShadow = !power; }   // průhlednost (see3d.js): vrtule patří k druhu vedení a zdroje proudu
  reset() { this.live = 0; this.gates.length = 0; this.sigKey = ''; this.scan(); }
  // Jednou za průchod mapou: kde jsou přejezdy, větrníky a komíny.
  scan() {
    signalsMoved();
    this.gates.length = 0; for (let y = 0; y < NY; y++) { const r = state.rail[y], o = state.road[y]; for (let x = 0; x < N; x++) if (r[x] === 1 && o[x]) for (const s of gateSpots(x, y)) { s.gx = x; s.gy = y; this.gates.push(s); } } this.gateSig = -1;
    this.mills = state.renew.filter(r => r.kind === 'wind').map(r => ({ x: (r.x + 0.5) * M, y: groundY(r.x + 0.5, r.y + 0.5) + HUB, z: (r.y + 0.5) * M, p: r.x * 1.7 })); this.room('rotor', this.mills.length);
    this.stacks = []; for (const [key, code] of INDS) if (code !== B.BORDER) for (const m of state.inds[key] || []) { const z = SIZE[code] / 2, X = (m.x + z) * M, Z = (m.y + z) * M, g = groundY(m.x + z, m.y + z); for (const s of plantModel(code, plantLevel(code, m)).stacks || []) this.stacks.push({ x: X + s[0], y: g + s[2], z: Z + s[1], big: s[3] || 0, m }); } sightSmoke(q => this.stacks.push(q));
  }
  tick(fleet) {
    let sig = this.gates.length; for (const g of this.gates) sig = sig * 31 + (gateBroken(g.gx, g.gy) ? 99 : Math.round(gateDown(g.gx, g.gy) * 14)) | 0;
    if (sig !== this.gateSig) { this.gateSig = sig; const m = this.room('arm', this.gates.length); this.gates.forEach((g, i) => { const bad = gateBroken(g.gx, g.gy), a = bad ? -0.05 : (1 - gateDown(g.gx, g.gy)) * 1.4; dummy.position.set(g.x + g.nx * 0.35, g.y + (gateBroken(g.gx, g.gy) ? 0.3 : 1.05), g.z + g.nz * 0.35); dummy.rotation.set(0, Math.atan2(-g.tz, g.tx) + (bad ? 1.25 : 0), a, 'YXZ')   /* zničená závora leží vyvrácená */; dummy.scale.set(1, 1, 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.count = this.gates.length; m.instanceMatrix.needsUpdate = true; }
    lampTick(this, this.rig);
    const W = (state.wrecks || []).filter(q => !q.air), w = this.room('wreck', W.length); W.forEach((k, i) => { const y = rideY(k.x + 0.5, k.y + 0.5); dummy.position.set((k.x + 0.5) * M, y, (k.y + 0.5) * M); dummy.rotation.set(0, k.x * 2 + k.y, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); w.setMatrixAt(i, dummy.matrix); if (Math.random() < 0.7) this.emit((k.x + 0.5) * M, y + 2, (k.y + 0.5) * M, Math.random() < 0.5 ? 3 : 2, 2.4); }); w.count = W.length; if (W.length) w.instanceMatrix.needsUpdate = true;
    this.blast(); if (state.paused || state.speedIndex === 3) return; this.acc++;
    for (const r of fleet.list) if (r.n && isTrain(r.k) && (r.k.id + this.acc) % 3 === 0 && this.close(r.x, r.z, 700)) { const k = r.k, l = locoOf(k), md = modelOfCar(k, 0), c = md.chimney || md.exhaust; if (!c || l.kind === 'electric' || !k.v && this.acc % 4) continue; const a = r.b[3]; this.emit(r.b[0] + Math.cos(a) * c[0], r.b[1] + c[2], r.b[2] + Math.sin(a) * c[0], l.kind === 'steam' ? 0 : 2, l.kind === 'steam' ? 1.9 : 0.8); }
    for (const r of fleet.list) { const D = r.k.drive; if (!D || !D.free || !r.n || !(r.k.v > 0) || !this.close(r.x, r.z, 300)) continue; const off = !(state.road[Math.round(r.k.y)] || [])[Math.round(r.k.x)] && !onBendRoad(r.k.x, r.k.y), slide = Math.abs(D.sl || 0) > 0.12 || D.hand; if (!slide && !(off && this.acc % 4 === 0 && r.k.v > 0.008)) continue; const a = r.b[3], c = Math.cos(a), s = Math.sin(a); for (const w of [-0.9, 0.9]) this.emit(r.b[0] - c * 1.8 - s * w, r.b[1] + 0.2, r.b[2] - s * 1.8 + c * w, slide && !off ? 0 : 1, slide ? 0.7 : 0.45); }   // kouř od pneumatik ve smyku, prach v trávě
    for (const r of fleet.list) if (r.n && r.k.ship && r.k.model && modelOf(r.k).steam && (r.k.id + this.acc) % 4 === 0 && this.close(r.x, r.z, 700)) { const q = r.smoke; if (q && (r.k.v || this.acc % 3 === 0)) this.emit(q[0], q[1], q[2], 1, 1.8); }
    if (!seeOf('industry')) this.stacks.forEach((s, i) => { if ((i * 5 + this.acc) % 9 === 0 && this.close(s.x, s.z, 900)) this.emit(s.x, s.y, s.z, s.big ? 0 : 1, s.big ? 3.4 : 2.2); });
  }
  // Nastražená nálož (bliká) a výbuch: záblesk a kouř, nic jiného v okolí se nemění.
  blast() {
    const q = bombAt(), b = this.bomb; b.count = q ? 1 : 0; if (q) { const X = (q.x + 0.5) * M, Z = (q.y + 0.5) * M, y = rideY(q.x + 0.5, q.y + 0.5) + (state.bomb.k ? 0.35 : 0.1), o = state.bomb.k ? 1.5 : 0; dummy.position.set(X + o, y, Z + o); dummy.rotation.set(0, 0.6, 0); dummy.scale.set(1.4, 1.4, 1.4); dummy.updateMatrix(); b.setMatrixAt(0, dummy.matrix); b.instanceMatrix.needsUpdate = true; if (!state.paused && state.bomb.t % 20 < 2) this.emit(X + o, y + 0.5, Z + o, 3, 0.35); }
    for (const w of state.booms || []) { const X = (w.x + 0.5) * M, Z = (w.y + 0.5) * M, y = rideY(w.x + 0.5, w.y + 0.5), r = w.big ? 5 : 3; for (let i = 0; i < 46; i++) this.emit(X + (Math.random() - 0.5) * r, y + 0.5 + Math.random() * r, Z + (Math.random() - 0.5) * r, i < 22 ? 3 : i % 2 ? 2 : 1, (i < 22 ? 2 : 1.6) * (w.big ? 1.3 : 1)); } if ((state.booms || []).length) state.booms = [];
  }
  close(x, z, d) { return Math.abs(x - this.cx) < d && Math.abs(z - this.cz) < d; }
  emit(x, y, z, kind, s) { if (this.live >= MAX) return; const o = this.live++ * 9, p = this.p; p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = 1.2 + Math.random() * 0.8; p[o + 4] = 3 + Math.random() * 1.6; p[o + 5] = s; p[o + 6] = 0; p[o + 7] = kind === 3 ? 0.5 : 2.6 + Math.random() * 1.4; p[o + 8] = kind; }
  frame(dt, rig, run) {
    this.rig = rig; this.cx = rig.x; this.cz = rig.z; const d = dt * run; this.time += d * (0.5 + 3 * windNow());
    const R = this.rotor; for (let i = 0; i < this.mills.length; i++) { const m = this.mills[i]; dummy.position.set(m.x, m.y, m.z); dummy.rotation.set(this.time + m.p, -0.6, 0, 'YXZ'); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); R.setMatrixAt(i, dummy.matrix); } R.count = this.mills.length; if (R.count) R.instanceMatrix.needsUpdate = true;
    const p = this.p, A = this.pos.array, T = this.tone.array; let n = this.live;
    for (let i = 0; i < n; i++) { const o = i * 9; p[o + 6] += d; if (p[o + 6] >= p[o + 7]) { n--; if (i < n) p.copyWithin(o, n * 9, n * 9 + 9); i--; continue; } const t = p[o + 6] / p[o + 7], k = p[o + 8]; p[o] += p[o + 3] * d * (0.5 + t); p[o + 1] += p[o + 4] * d * (1 - t * 0.6); p[o + 2] += p[o + 3] * d * 0.25; A[i * 4] = p[o]; A[i * 4 + 1] = p[o + 1]; A[i * 4 + 2] = p[o + 2]; A[i * 4 + 3] = p[o + 5] * (1 + t * 3.4); T[i * 2] = k === 0 ? 0.95 : k === 1 ? 0.55 : k === 2 ? 0.12 : 3; T[i * 2 + 1] = Math.min(1, t * 8) * (1 - t) * (k === 0 ? 0.62 : 0.55); }
    this.live = n; this.smoke.geometry.instanceCount = n; this.smoke.visible = n > 0; if (n) { this.pos.needsUpdate = true; this.tone.needsUpdate = true; }
  }
}
