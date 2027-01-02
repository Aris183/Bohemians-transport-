// Práce na polích: koňský potah, později traktor, oře, seče, sváží nebo lisuje, od padesátých let sklízí kombajn. Jen ozdoba jako sypač: hra o nich neví, nic nestojí a neukládají se.
// Kdy co: do TRACTOR jen koně, potom traktory koně postupně vytlačují (po BALER už žádní), kombajny od COMBINE, lisy od BALER. Podíly koní a rok lisů jsou odhad.
import { InstancedMesh, DynamicDrawUsage, Object3D } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { Buf } from './buf.js';
import { M, groundY } from './land.js';

export const TRACTOR = 1928, COMBINE = 1956, BALER = 1960;
let info = () => [];
export const fieldWorkInfo = () => info();   // kde právě kdo pracuje (testy)
const MOST = 8, dummy = new Object3D(); dummy.rotation.order = 'YXZ';
const D = '#24272b', G = '#9fb4c0';
const ring = (x, y, r, z, n = 10) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, y + Math.sin(i / n * 6.2832) * r, z]);
function wheel(b, x, z, r, hub = '#c9c2ae', w = 0.2) {
  const A = ring(x, r, r, z - w), B = ring(x, r, r, z + w), s = Math.sign(z) || 1; for (let i = 0; i < 10; i++) { const j = (i + 1) % 10, t = (i + 0.5) / 10 * 6.2832; b.poly([A[i], A[j], B[j], B[i]], [Math.cos(t), Math.sin(t), 0], D); }
  b.poly(s > 0 ? B : A, [0, 0, s], D); b.poly(ring(x, r, r * 0.5, z + s * (w + 0.01)), [0, 0, s], hub);
}
// Traktor: x = dopředu, metry. Do roku 1949 šedozelený bez kabiny, potom červený s kabinou.
function tractor(b, year) {
  const c = year < 1950 ? '#5c6b52' : '#c0322a';
  b.box(0.2, 1.9, 0.85, 1.5, -0.4, 0.4, c, { bottom: true }); b.box(-0.9, 0.3, 0.7, 1.05, -0.55, 0.55, D, { bottom: true }); b.box(1.9, 1.98, 0.9, 1.45, -0.34, 0.34, D);
  for (const z of [-0.85, 0.85]) wheel(b, -0.55, z, 0.85, year < 1950 ? '#b8452f' : '#e8e4d8', 0.22); for (const z of [-0.7, 0.7]) wheel(b, 1.55, z, 0.46);
  b.beam(1.2, 1.5, 0.22, 1.2, 2.25, 0.22, 0.14, D);
  if (year < 1950) { b.box(-0.75, -0.35, 1.05, 1.2, -0.25, 0.25, D); b.box(-0.6, -0.3, 1.2, 2, -0.27, 0.27, '#4a5a73'); b.box(-0.57, -0.33, 2, 2.35, -0.16, 0.16, '#d9b08c'); }   // řidič na sedadle
  else { b.box(-0.85, 0.35, 1.05, 1.5, -0.65, 0.65, c); b.box(-0.8, 0.3, 1.5, 2.35, -0.62, 0.62, G); b.box(-0.9, 0.42, 2.35, 2.5, -0.72, 0.72, '#e8e4d8', { bottom: true }); }
}
// Nářadí za traktorem: pluh, samovaz, žací lišta, lis na balíky.
const TOOL = {
  plow(b) { b.beam(-1, 0.75, 0, -2.9, 0.75, 0.5, 0.16, '#3f6f9e'); for (let i = 0; i < 3; i++) { const x = -1.5 - i * 0.6, z = -0.35 + i * 0.35; b.box(x - 0.06, x + 0.06, 0.15, 0.75, z - 0.05, z + 0.05, '#3f6f9e'); b.box(x - 0.35, x + 0.1, 0, 0.35, z, z + 0.14, '#8a8f94', { bottom: true }); } },
  binder(b) { b.beam(-0.9, 0.7, 0, -2, 0.7, 0.8, 0.14, D); b.box(-2.9, -1.9, 0.5, 0.9, -0.2, 2.2, '#8a6a45', { bottom: true }); for (const z of [0, 1, 2]) { b.beam(-1.7, 1.25, z, -2.4, 1.25, z, 0.1, '#d6b35a'); b.beam(-2.05, 0.7, z, -2.05, 1.6, z, 0.1, '#d6b35a'); } wheel(b, -2.6, -0.45, 0.4); },
  mower(b) { b.beam(-0.9, 0.6, 0.4, -1.2, 0.25, 1, 0.12, D); b.box(-1.35, -1.05, 0.1, 0.22, 0.9, 2.9, '#b8452f', { bottom: true }); },
  baler(b) { b.beam(-1, 0.8, 0, -2, 0.9, 0, 0.14, D); b.box(-4, -2, 0.7, 1.8, -0.6, 0.7, '#c0322a', { bottom: true }); b.box(-3, -2.3, 0.2, 0.7, 0.7, 1.6, D, { bottom: true }); b.box(-4.7, -4, 0.75, 1.25, -0.3, 0.4, '#e2c97e', { bottom: true }); for (const z of [-0.75, 0.85]) wheel(b, -3.2, z, 0.45); },
};
// Kombajn: do roku 1989 zelený, potom červený; vpředu široký žací stůl s přiháněčem, nahoře výsypná roura.
function combine(b, year) {
  const c = year < 1990 ? '#4e7a45' : '#b52a24';
  b.box(-2.6, 1, 0.9, 2.7, -0.95, 0.95, c, { bottom: true }); b.box(-2.3, 0.2, 2.7, 3.1, -0.75, 0.75, c); b.box(0.5, 1.7, 2.1, 3.35, -0.6, 0.6, G); b.box(0.4, 1.8, 3.35, 3.5, -0.7, 0.7, '#e8e4d8', { bottom: true });
  for (const z of [-1.15, 1.15]) wheel(b, 0.5, z, 0.85, '#e8e4d8', 0.25); for (const z of [-0.95, 0.95]) wheel(b, -2.1, z, 0.5);
  b.box(1.3, 2.5, 0.35, 1.15, -0.5, 0.5, c, { bottom: true }); b.box(2.4, 3.4, 0.2, 0.55, -2.1, 2.1, year < 1990 ? '#c9b23a' : '#e0b42a', { bottom: true });
  for (let i = 0; i < 6; i++) { const a = i * 1.047, y = 0.95 + Math.sin(a) * 0.4, x = 3.1 + Math.cos(a) * 0.4; b.box(x - 0.05, x + 0.05, y - 0.05, y + 0.05, -2, 2, '#d8d2c0', { bottom: true }); }
  b.beam(-0.6, 3, 0.6, -1.8, 3.5, 2.4, 0.28, '#c9c2ae');
}
// Koňský potah: dva koně vedle sebe, za nimi nářadí a člověk. Do krajiny patří jen na pole, po silnicích nejezdí.
function horse(b, z, c) {
  const dark = '#2a1d14'; b.box(0.5, 2, 0.85, 1.55, z - 0.27, z + 0.27, c, { bottom: true }); b.beam(1.9, 1.4, z, 2.35, 2.05, z, 0.34, c); b.box(2.15, 2.8, 1.85, 2.2, z - 0.15, z + 0.15, c, { bottom: true });
  b.beam(1.8, 1.62, z, 2.25, 2.25, z, 0.14, dark); b.beam(0.55, 1.45, z, 0.25, 0.75, z, 0.16, dark); for (const x of [0.65, 1.85]) for (const q of [-0.18, 0.18]) { b.beam(x, 0.95, z + q, x + 0.05, 0.02, z + q, 0.15, c); b.box(x - 0.03, x + 0.17, 0, 0.14, z + q - 0.09, z + q + 0.09, dark); }
}
function man(b, x, z, base = 0) { for (const q of [-0.13, 0.13]) b.beam(x, base + 0.8, z + q, x + q * 0.6, base, z + q, 0.17, '#3a3a42'); b.box(x - 0.16, x + 0.16, base + 0.8, base + 1.45, z - 0.23, z + 0.23, '#e6e0d0'); b.box(x - 0.14, x + 0.14, base + 1.48, base + 1.76, z - 0.14, z + 0.14, '#d9b08c'); b.box(x - 0.26, x + 0.26, base + 1.76, base + 1.84, z - 0.26, z + 0.26, '#5a4630', { bottom: true }); }
// Loukoťové kolo: dřevěné loukotě a paprsky se železnou obručí (osa kola je napříč, jako u wheel).
function spoked(b, x, z, r) {
  const n = 12, at = (a, q) => [x + Math.cos(a) * r * q, r + Math.sin(a) * r * q, z];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2; b.beam(...at(a, 0.95), ...at(c, 0.95), 0.07, '#3a3d40'); b.beam(...at(a, 0.84), ...at(c, 0.84), 0.09, '#8a6a45'); if (i % 2 === 0) b.beam(x, r, z, ...at(a, 0.84), 0.06, '#a8825a'); }
  b.box(x - 0.09, x + 0.09, r - 0.09, r + 0.09, z - 0.1, z + 0.1, '#5a4630', { bottom: true });
}
const HORSE = {
  hplow(b) { b.beam(0.4, 0.9, 0, -0.9, 0.55, 0, 0.12, D); b.box(-1.3, -0.7, 0.05, 0.4, -0.06, 0.12, '#8a8f94', { bottom: true }); for (const z of [-0.18, 0.18]) b.beam(-1, 0.5, z, -1.7, 1.05, z, 0.09, '#8a6a45'); spoked(b, -0.4, 0.28, 0.25); man(b, -2, 0); },
  hbinder(b) { b.beam(0.4, 0.9, 0, -1, 0.8, 0, 0.12, '#8a6a45'); b.box(-1.9, -1, 0.35, 0.7, -0.4, 0.4, '#b8452f', { bottom: true }); for (const z of [-0.6, 0.6]) spoked(b, -1.5, z, 0.55); b.box(-2, -1.6, 0.15, 0.3, 0.6, 2.4, '#8a8f94', { bottom: true }); for (const z of [1, 1.6, 2.2]) b.beam(-1.5, 1.15, z, -2.15, 0.35, z, 0.08, '#d6b35a'); man(b, -1.3, 0, 0.35); },
  hmower(b) { b.beam(0.4, 0.9, 0, -1, 0.8, 0, 0.12, '#8a6a45'); b.box(-1.7, -1.1, 0.4, 0.65, -0.35, 0.35, '#3f6f9e', { bottom: true }); for (const z of [-0.55, 0.55]) spoked(b, -1.4, z, 0.5); b.box(-1.55, -1.35, 0.1, 0.2, 0.55, 2.1, '#8a8f94', { bottom: true }); man(b, -1.6, 0, 0.3); },
  hwagon(b) {   // žebřiňák s nákladem obilí
    b.beam(0.4, 0.85, 0, -1, 0.85, 0, 0.12, '#8a6a45'); b.box(-3.8, -1, 0.75, 0.95, -0.6, 0.6, '#8a6a45', { bottom: true }); for (const s of [-1, 1]) { b.beam(-3.8, 1.5, s * 0.95, -1, 1.5, s * 0.95, 0.1, '#8a6a45'); for (let x = -3.6; x < -1; x += 0.65) b.beam(x, 0.95, s * 0.6, x, 1.5, s * 0.95, 0.07, '#8a6a45'); for (const x of [-3.2, -1.5]) spoked(b, x, s * 0.8, 0.5); }
    b.box(-3.6, -1.2, 0.95, 2.1, -0.75, 0.75, '#d6b35a'); b.box(-3.3, -1.5, 2.1, 2.55, -0.55, 0.55, '#e2c97e'); man(b, -2.4, 0, 2.5);
  },
};
const KINDS = ['plow', 'binder', 'mower', 'baler', 'combine', 'hplow', 'hbinder', 'hmower', 'hwagon'];
const geometry = (kind, year) => { const b = new Buf(1024); if (HORSE[kind]) { horse(b, -0.45, '#6a4128'); horse(b, 0.45, '#9a7a58'); HORSE[kind](b); } else if (kind === 'combine') combine(b, year); else { tractor(b, year); TOOL[kind](b); } return b.geometry(); };
// Co se na poli právě dělá, nebo null. kind = plodina, st = podoba (crops.js), h = číslo pole 0–1: rozhoduje, jestli na něm ještě pracují koně.
export function jobOf(year, kind, st, h = 0) {
  const grain = kind === 'wheat' || kind === 'barley', horses = h < (year < TRACTOR ? 1 : year < 1946 ? 0.75 : year < BALER ? 0.3 : 0);
  if (st === 'o') return horses ? 'hplow' : 'plow'; if (st === 'm') return horses ? 'hmower' : 'mower';
  if (st === 'y' && (grain || kind === 'rape')) return year >= COMBINE ? 'combine' : horses ? 'hbinder' : 'binder';
  if (grain && (st === 'p' || st === 't')) return year >= BALER ? 'baler' : horses ? 'hwagon' : null;
  return null;
}

export class FieldWork {
  constructor(scene, mat) { this.at = []; info = () => this.at; this.scene = scene; this.mat = mat; this.meshes = {}; this.era = -1; this.list = []; this.time = 0; }
  clear() { this.list.length = 0; for (const k in this.meshes) { this.meshes[k].count = 0; this.meshes[k].visible = false; } }
  // fields = obdélníky polí v dohledu s prací: { job, id, x0, y0, x1, y1 } v polích mapy (x1, y1 včetně).
  set(fields, year, cx, cy) {   // cx, cy = střed pohledu v polích: pracuje se na nejbližších polích
    const era = year < 1950 ? 0 : year < 1990 ? 1 : 2; if (era !== this.era) { this.era = era; for (const k in this.meshes) { const m = this.meshes[k]; this.scene.remove(m); m.geometry.dispose(); m.dispose(); } this.meshes = {}; }
    const many = MOST;
    this.list = fields.filter(f => f.x1 - f.x0 + f.y1 - f.y0 >= 2).sort((a, b) => Math.hypot(a.x0 + a.x1 - 2 * cx, a.y0 + a.y1 - 2 * cy) - Math.hypot(b.x0 + b.x1 - 2 * cx, b.y0 + b.y1 - 2 * cy)).slice(0, many);
    for (const f of this.list) if (!this.meshes[f.job]) { const m = this.meshes[f.job] = new InstancedMesh(geometry(f.job, year), this.mat, MOST); m.frustumCulled = false; m.instanceMatrix.setUsage(DynamicDrawUsage); this.scene.add(m); }
  }
  // Stroj jezdí po poli sem a tam v pruzích podél delší strany a na kraji se otočí do dalšího pruhu.
  move(dt) {
    if (!state.paused) this.time += dt; const n = {}; this.at.length = 0; for (const f of this.list) {
      const m = this.meshes[f.job], w = f.x1 - f.x0 + 1, h = f.y1 - f.y0 + 1, along = w >= h, len = Math.max(1, (along ? w : h) - 0.7), lanes = Math.max(1, Math.floor((along ? h : w) * 2) - 1), total = len * lanes;
      let s = (this.time * (HORSE[f.job] ? 1.1 : 2.2) / M + f.id * 1.7) % (total * 2); const back = s > total; if (back) s = total * 2 - s;
      const lane = Math.min(lanes - 1, Math.floor(s / len)), u = s - lane * len, odd = lane % 2, p = 0.35 + (odd ? len - u : u), q = 0.5 + lane * 0.5, X = f.x0 + (along ? p : q), Y = f.y0 + (along ? q : p);
      const dir = (odd ? -1 : 1) * (back ? -1 : 1), yaw = along ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? -Math.PI / 2 : Math.PI / 2);
      this.at.push({ job: f.job, x: X, y: Y }); dummy.position.set(X * M, groundY(X, Y), Y * M); dummy.rotation.set(0, yaw, 0); dummy.updateMatrix(); m.setMatrixAt(n[f.job] = n[f.job] || 0, dummy.matrix); n[f.job]++;
    }
    for (const k of KINDS) { const m = this.meshes[k]; if (!m) continue; m.count = n[k] || 0; m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; }
  }
}
