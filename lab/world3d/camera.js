// Volná kamera nad krajinou: obíhá kolem bodu na zemi (cíl). Jeden prst posouvá, dva prsty přibližují, otáčejí a (společným tahem nahoru a dolů) naklánějí.
// Myš: levé tlačítko posun, pravé otáčení a náklon, kolečko přiblížení. Klávesy: šipky nebo WASD posun, Q a E otáčení, R a F náklon, + a − přiblížení, Home výchozí pohled.
// Se zapnutým nástrojem stavby (this.tool, viz build.js) patří jeden prst a levé tlačítko nástroji; dva prsty posouvají, přibližují a otáčejí, na PC pravé tlačítko otáčí a prostřední posouvá.
// Také převádí bod obrazovky na místo na mapě (paprsek do terénu, pick): na tom stojí stavění.
import { PerspectiveCamera, Vector3 } from '../vendor/three.min.js';
import { N, NY } from '../../src/config.js';
import { M, groundY } from './land.js';

const RAD = Math.PI / 180, FOV = 32, ZERO = [0, 0];
export const HOME = { az: 45 * RAD, tilt: 30 * RAD };      // směr a sklon dnešní izometrické mapy (kosočtverec 2 : 1 = pohled 30° shora)
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Rig {
  constructor(el, on = {}) {
    this.cam = new PerspectiveCamera(FOV, 1, 1, 5000); this.el = el; this.on = on; this.w = 1; this.h = 1; this.follow = null; this.tool = null; this.auto = null; this.lens = 0; this.moved = 0; this.off = null; this.sx = this.sy = 0;   // auto(dt) = kameru vede jízda s vozidlem (ride.js), lens = její zorný úhel; off = o kolik bodů má být cíl vedle středu obrazovky (otevřený panel), sx a sy = kde právě je
   
    this.x = this.gx = N * M / 2; this.z = this.gz = NY * M / 2; this.d = this.gd = 420; this.az = this.gaz = HOME.az; this.tilt = this.gtilt = HOME.tilt; this.y = 0; this.dir = new Vector3(); this.p0 = { x: 0, y: 0, z: 0 }; this.p1 = { x: 0, y: 0, z: 0 }; this.keys = new Set(); this.ptr = new Map(); this.under = 0; this.bind();
  }
  get maxD() { return Math.max(900, Math.max(N, NY) * M * 1.25); }
  size(w, h) { this.w = w; this.h = h; this.cam.aspect = w / h; this.cam.fov = this.lens ? (h > w ? Math.min(80, this.lens * 1.5) : this.lens) : h > w ? FOV * 1.35 : FOV; this.cam.updateProjectionMatrix(); this.shift(1); }
  shift(a) {
    const [x, y] = this.off || ZERO; if (x === this.sx && y === this.sy && a < 1) return; this.sx = Math.abs(x - this.sx) < 0.5 ? x : this.sx + (x - this.sx) * a; this.sy = Math.abs(y - this.sy) < 0.5 ? y : this.sy + (y - this.sy) * a; this.moved++;
    if (this.sx || this.sy) this.cam.setViewOffset(this.w, this.h, -this.sx, -this.sy, this.w, this.h); else this.cam.clearViewOffset();
  }
  look(fx, fy, d, az = this.gaz, tilt = this.gtilt, now) { this.gx = fx * M; this.gz = fy * M; if (d) this.gd = d; this.gaz = az; this.gtilt = tilt; this.limit(); if (now) { this.x = this.gx; this.z = this.gz; this.d = this.gd; this.az = this.gaz; this.tilt = this.gtilt; this.y = groundY(this.x / M, this.z / M); } this.moved++; }
  home() { this.gaz = this.az + wrap(HOME.az - this.az); this.gtilt = HOME.tilt; this.moved++; }
  turn(da) { this.gaz += da; this.moved++; }
  limit() {
    this.gx = clamp(this.gx, 0, N * M); this.gz = clamp(this.gz, 0, NY * M); this.gd = clamp(this.gd, 22, this.maxD);
    this.gtilt = clamp(this.gtilt, (this.gd > 500 ? 14 + Math.min(12, (this.gd - 500) / 120) : 5) * RAD, 88 * RAD);   // zdálky ne moc nízko, jinak by v záběru byla celá mapa až k obzoru
  }
  // Každý snímek: plynulé dojetí k cíli, výška nad terénem, blízká a vzdálená rovina.
  step(dt) {
    if (this.auto && this.auto(dt)) return; this.shift(1 - Math.exp(-dt * 8));
    const k = this.keys; if (k.size) { const v = this.gd * 0.9 * dt, c = Math.cos(this.az), s = Math.sin(this.az), f = (k.has('w') ? 1 : 0) - (k.has('s') ? 1 : 0), r = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0); if (f || r) { this.follow = null; this.gx += (-c * f + s * r) * v; this.gz += (-s * f - c * r) * v; } this.gaz += ((k.has('q') ? 1 : 0) - (k.has('e') ? 1 : 0)) * 1.4 * dt; this.gtilt += ((k.has('r') ? 1 : 0) - (k.has('f') ? 1 : 0)) * 0.9 * dt; this.gd *= Math.exp(((k.has('-') ? 1 : 0) - (k.has('+') ? 1 : 0)) * 1.4 * dt); this.moved++; this.limit(); }
    if (this.follow) { const p = this.follow; this.gx = p.x; this.gz = p.z; }
    const a = 1 - Math.exp(-dt * (this.follow ? 18 : 14)); this.x += (this.gx - this.x) * a; this.z += (this.gz - this.z) * a; this.d *= Math.exp(Math.log(this.gd / this.d) * a); this.az += (this.gaz - this.az) * a; this.tilt += (this.gtilt - this.tilt) * a;
    const ty = this.follow ? this.follow.y : groundY(this.x / M, this.z / M); this.y += (ty - this.y) * (1 - Math.exp(-dt * 7));
    const ce = Math.cos(this.tilt), px = this.x + this.d * ce * Math.cos(this.az), pz = this.z + this.d * ce * Math.sin(this.az), inside = px > 0 && pz > 0 && px < N * M && pz < NY * M, g = inside ? Math.max(groundY(px / M, pz / M), groundY(px / M + 0.4, pz / M), groundY(px / M - 0.4, pz / M), groundY(px / M, pz / M + 0.4), groundY(px / M, pz / M - 0.4)) : 0; let py = this.y + this.d * Math.sin(this.tilt);
    const low = g + Math.min(6, 2 + this.d * 0.02); this.under += ((py < low ? low - py : 0) - this.under) * (py < low - this.under - 1 ? 1 : a); py = Math.max(py + this.under, low);   // kamera nikdy nezajede pod kopec: jen se nad ním zvedne
    this.cam.position.set(px, py, pz); this.cam.lookAt(this.x, this.y + Math.min(4, this.d * 0.03), this.z);
    const near = clamp(Math.min(this.d * 0.08, (py - g) * 0.45), 0.5, 80), far = this.d * 2.2 + 5200; if (Math.abs(near / this.cam.near - 1) > 0.05 || Math.abs(far / this.cam.far - 1) > 0.05) { this.cam.near = near; this.cam.far = far; this.cam.updateProjectionMatrix(); } this.cam.updateMatrixWorld();
  }
  get still() { return Math.abs(this.gx - this.x) + Math.abs(this.gz - this.z) < this.d * 2e-4 && Math.abs(this.gd / this.d - 1) < 5e-4 && Math.abs(this.gaz - this.az) + Math.abs(this.gtilt - this.tilt) < 3e-4; }
  ray(px, py) { this.dir.set(px / this.w * 2 - 1, 1 - py / this.h * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); return this.dir; }
  // Bod vodorovné roviny ve výšce cíle pod prstem (posun mapy); vrací false, když paprsek míří nad obzor.
  plane(px, py, o) { const d = this.ray(px, py), p = this.cam.position; if (d.y > -0.03) return false; const t = (this.y - p.y) / d.y; if (t > this.d * 6) return false; o.x = p.x + d.x * t; o.z = p.z + d.z * t; return true; }
  // Paprsek do terénu: { x, y } pole, { fx, fy } přesné místo v polích, h výška, tall = narazil do stavby. height(x, y) = výška stavby na poli v metrech (0 = nic). null = mimo mapu.
  pick(px, py, height) {
    const d = this.ray(px, py).clone(), p = this.cam.position; let t = 0; const top = 90; if (p.y > top) { if (d.y >= 0) return null; t = (top - p.y) / d.y; }
    for (let i = 0, step = Math.max(1.5, this.d * 0.006); i < 1500; i++, t += step) {
      const x = p.x + d.x * t, y = p.y + d.y * t, z = p.z + d.z * t, fx = x / M, fy = z / M; if (y < -6) return null; if (fx < 0 || fy < 0 || fx >= N || fy >= NY) { if (d.y > 0 && y > top) return null; continue; }
      const g = groundY(fx, fy), h = height ? height(Math.floor(fx), Math.floor(fy)) : 0; if (y > g + h) continue;
      if (h > 0.5 && y > g) return { x: Math.floor(fx), y: Math.floor(fy), fx, fy, h: g, tall: true };
      let a = t - step, b = t; for (let q = 0; q < 14; q++) { const m = (a + b) / 2, X = (p.x + d.x * m) / M, Z = (p.z + d.z * m) / M; if (p.y + d.y * m > groundY(X, Z)) a = m; else b = m; }
      const X = clamp((p.x + d.x * b) / M, 0, N - 1e-6), Z = clamp((p.z + d.z * b) / M, 0, NY - 1e-6); return { x: Math.floor(X), y: Math.floor(Z), fx: X, fy: Z, h: groundY(X, Z), tall: false };
    }
    return null;
  }
  // Posune (a když je potřeba, oddálí) mapu, aby body obrazovky pts ležely uvnitř obdélníku. Když v něm už jsou, nic nedělá.
  bring(pts, x0, y0, x1, y1) {
    if (pts.every(p => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1)) return; const X = pts.map(p => p.x), Y = pts.map(p => p.y), lx = Math.min(...X), hx = Math.max(...X), ly = Math.min(...Y), hy = Math.max(...Y), f = Math.max((hx - lx) / (x1 - x0), (hy - ly) / (y1 - y0)), k = f > 0.9 ? f * 1.15 : 1;
    const a = {}, b = {}, c = {}; if (!this.plane((lx + hx) / 2, (ly + hy) / 2, a) || !this.plane((x0 + x1) / 2, (y0 + y1) / 2, b) || !this.plane(this.w / 2 + this.sx, this.h / 2 + this.sy, c)) return; this.follow = null; this.gx = this.x + a.x - c.x - (b.x - c.x) * k; this.gz = this.z + a.z - c.z - (b.z - c.z) * k; this.gd = this.d * k; this.limit(); this.moved++;
  }
  zoom(f, px, py) { const ok = px !== undefined && this.plane(px, py, this.p0), d0 = this.gd; this.gd = clamp(this.gd * f, 22, this.maxD); const k = 1 - this.gd / d0; if (ok && !this.follow) { this.gx += (this.p0.x - this.gx) * k; this.gz += (this.p0.z - this.gz) * k; } this.limit(); this.moved++; }
  // Posun mapy tahem z bodu obrazovky (x0, y0) do (x1, y1): místo pod prstem zůstane pod prstem.
  pan(x0, y0, x1, y1) {
    if (!this.plane(x0, y0, this.p0) || !this.plane(x1, y1, this.p1)) return; if (this.follow) { this.on.unfollow && this.on.unfollow(); this.follow = null; }
    const mx = this.p0.x - this.p1.x, mz = this.p0.z - this.p1.z; this.gx += mx; this.gz += mz; this.x += mx * 0.999; this.z += mz * 0.999; this.x = clamp(this.x, 0, N * M); this.z = clamp(this.z, 0, NY * M); this.step(0);
  }
  bind() {
    const el = this.el, P = this.ptr, at = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; let start = null, two = null, mode = null;
    const pair = () => { const [a, b] = [...P.values()]; return { mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, len: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x), ya: a.y, yb: b.y }; };
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });   // jinak by klepnutí stisklo i tlačítko panelu, který se právě pod prstem otevřel
    el.addEventListener('pointerdown', e => { const [x, y] = at(e); try { el.setPointerCapture(e.pointerId); } catch (q) { /* syntetická událost */ } P.set(e.pointerId, { x, y, b: e.button }); if (P.size === 1 && this.on.press) this.on.press(x, y);
      if (P.size === 1 && this.tool && !e.button && !e.shiftKey) { start = null; P.get(e.pointerId).tool = true; this.tool.down(x, y, e.pointerType !== 'mouse'); } else if (P.size === 1) start = { x, y, t: performance.now(), far: false, slop: e.pointerType === 'mouse' ? 7 : 14 }; else { for (const q of P.values()) q.tool = false; if (this.tool) this.tool.cancel();   // druhý prst tah nástroje zruší
         start = null; two = pair(); two.sum = { tilt: 0, rot: 0, zoom: 0 }; mode = null; } });
    el.addEventListener('pointermove', e => {
      const q = P.get(e.pointerId), [x, y] = at(e); if (!q) { if (this.tool && e.pointerType === 'mouse') this.tool.hover(x, y); return; } const dx = x - q.x, dy = y - q.y;
      if (q.tool && e.buttons & 6) { q.tool = false; q.b = e.buttons & 2 ? 2 : 1; this.tool && this.tool.cancel(); }   // pravé nebo prostřední tlačítko během tahu ho zruší
      if (q.tool) { q.x = x; q.y = y; if (this.tool) this.tool.move(x, y); return; }
      if (P.size === 1) {
        if (start && !start.far) { if (Math.hypot(x - start.x, y - start.y) < start.slop) return; start.far = true; q.x = x; q.y = y; return; }   // chvějící se prst ještě mapu neposouvá, je to klepnutí
       
        if (q.b === 2 || (q.b === 1 && !this.tool) || e.shiftKey) { this.gaz += dx * 0.006; this.gtilt += dy * 0.005; } else this.pan(q.x, q.y, x, y);
        q.x = x; q.y = y; this.limit(); this.moved++; return;
      }
      q.x = x; q.y = y; if (P.size !== 2 || !two) return; const n = pair(), s = two.sum, da = wrap(n.ang - two.ang), dt = n.my - two.my, f = n.len > 10 && two.len > 10 ? two.len / n.len : 1;
      if (this.tool) { this.pan(two.mx, two.my, n.mx, n.my); s.rot += da; this.zoom(f, n.mx, n.my); if (Math.abs(s.rot) > 0.12) this.gaz -= da; n.sum = s; two = n; this.limit(); this.moved++; return; }   // při stavbě mapu posouvají dva prsty, naklání se tlačítky
      s.tilt += dt; s.rot += da; s.zoom += Math.log(f); if (!mode) { if (Math.abs(s.tilt) > 18 && Math.abs(s.zoom) < 0.07 && Math.abs(s.rot) < 0.09) mode = 'tilt'; else if (Math.abs(s.zoom) > 0.07 || Math.abs(s.rot) > 0.09) mode = 'turn'; }   // buď náklon, nebo přiblížení s otáčením; najednou by se to pralo
      if (mode === 'tilt') this.gtilt += dt * 0.0055; else if (mode === 'turn') { this.gaz -= da; this.zoom(f, n.mx, n.my); } n.sum = s; two = n; this.limit(); this.moved++;
    });
    const up = e => { const q = P.get(e.pointerId); P.delete(e.pointerId); if (q && q.tool) { if (this.tool) { if (e.type === 'pointerup') this.tool.up(...at(e)); else this.tool.cancel(); } return; } if (P.size) { start = null; two = null; } else if (q && start && !start.far && performance.now() - start.t < 900 && e.type === 'pointerup' && q.b === 0) this.on.tap && this.on.tap(start.x, start.y); if (!P.size) start = null; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016), ...at(e)); }, { passive: false });
    const K = { ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'a', ArrowRight: 'd', '=': '+', _: '-' }, key = e => K[e.key] || e.key.toLowerCase();
    addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,select,button') && e.key === ' ') return; const q = key(e); if (e.key === 'Home') { this.home(); e.preventDefault(); } else if ('wasdqerf+-'.includes(q)) { this.keys.add(q); if (e.key.startsWith('Arrow')) e.preventDefault(); } }); addEventListener('keyup', e => this.keys.delete(key(e))); addEventListener('blur', () => this.keys.clear());
  }
}
