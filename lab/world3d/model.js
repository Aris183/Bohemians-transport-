// Převod jednoduchých modelů hry (src/cab3d.js: vypuklé díly se stěnami a malovanými okny) na trojúhelníky pro Three.js.
// Model má osu a dopředu, l doprava a z nahoru; tady je X = a, Y = výška, Z = l (metry). Okna a pruhy leží kousek před stěnou, aby neblikala.
import { BufferGeometry, BufferAttribute } from '../vendor/three.min.js';
import { TILE_M } from '../../src/config.js';
import { Buf, BASE, FINE } from './buf.js';
import { LAY } from './tex.js';
import { WheelTags } from './wheels3d.js';

const work = new Buf(8192);
const ROOFS = ['#a8492e', '#8e4030', '#6d5a50', '#7a3b2c'].join();
const hex = c => '#' + c.map(v => (v | 0).toString(16).padStart(2, '0')).join('');
// Jaká textura patří na stěnu: šikmá střecha tašky nebo plech, zdi omítka, červené zdi cihly.
function layerOf(f, kind) {
  const [r, g, b] = f.c, up = f.n[2];
  if (kind === 'car') return LAY.plain;
  if (up > 0.15 && up < 0.98) return kind === 'house' || ROOFS.includes(hex(f.c)) ? LAY.roof : r > g * 1.25 && kind !== 'heap' ? LAY.roof : kind === 'plant' ? LAY.sheet : LAY.roof;
  if (up >= 0.98) return LAY.gravel;
  if (up < -0.5) return LAY.plain;
  return r > g * 1.35 && r > 110 ? LAY.brick : r > g * 1.18 && r < 200 && b < 110 ? LAY.wood : LAY.plaster;
}
// Sklo okna podle barvy: modrošedá (modrá vyšší než červená, zelená mezi nimi). Cedule a znaky firmy mají lift, ty se nepočítají.
const isPane = ([r, g, b]) => b - r > 20 && g >= r && b >= g && r > 40 && r < 150;
// Číslo místnosti do uvl: malé okno má jedno, pás oken se dělí po 2,6 m a po patrech 3,2 m.
function rooms(P, n, id) {
  const side = Math.abs(n[0]) > Math.abs(n[2]) ? 2 : 0, U = P.map(p => p[side]), V = P.map(p => p[1]), wide = Math.max(...U) - Math.min(...U) > 3, high = Math.max(...V) - Math.min(...V) > 3.4;
  return P.map((p, i) => [id * 3.0 + 0.5 + (wide ? U[i] / 2.6 + 40 : 0), side * 50 + 0.5 + (high ? V[i] / 3.2 : Math.floor(V[0] / 3.2))]);
}
// opts: kind = 'house' | 'plant' | 'car', fix(p, i) = úprava dílu před převodem
export function compile(model, opts = {}) {
  const b = work.reset(), T = TILE_M, kind = opts.kind || 'house', tint = [], W = kind === 'car' ? new WheelTags() : null, rods = [], isWheel = p => p.faces.some(f => f.name === 'face');
  const list = W ? [...model.parts.filter(isWheel), ...model.parts.filter(p => !isWheel(p))] : model.parts;   // kola první: tyče mezi nimi se poznají podle nich
  list.forEach((p, i) => {
    const from = b.n, rod = W && W.isRod(p); if (rod) { rods.push(rod); return; }
    const wheel = kind === 'car' && opts.gauge && p.faces.some(f => f.name === 'face'), fine = p.fine && !(kind === 'car' && wheel);
    let dl = 0; if (wheel) { const l0 = p.bb[2] * T, l1 = p.bb[3] * T, side = l0 + l1 < 0 ? -1 : 1, out = side < 0 ? -l0 : l1; dl = side * (0.79 - out); }   // kola vlaku na skutečný rozchod
    p.faces.forEach(f => {
      const lay = opts.lay ? opts.lay(f, p, i) : layerOf(f, kind), n = [f.n[0], f.n[2], f.n[1]], i0 = b.n; b.sec = fine ? FINE : BASE;
      b.poly(f.v.map(q => [q[0] * T, q[2] * T, q[1] * T + dl]), n, f.c, lay);
      const wall = lay === LAY.plaster || lay === LAY.brick; for (let j = i0; j < b.n; j++) tint[j] = wall ? 1 : 0;
      f.dec.forEach((d, j) => { const e = (kind === 'car' ? 0.012 : 0.05) + j % 4 * (kind === 'car' ? 0.004 : 0.012) + (d.fine ? 0.01 : 0) + (d.lift || 0), k0 = b.n; b.sec = d.fine || fine ? FINE : BASE; const P = d.v.map(q => [q[0] * T + n[0] * e, q[2] * T + n[1] * e, q[1] * T + n[2] * e + dl]), pane = kind !== 'car' && !opts.lay && !d.lift && Math.abs(n[1]) < 0.3 && isPane(d.c); b.poly(P, n, d.c, pane ? LAY.pane : LAY.plain, pane ? rooms(P, n, i * 7 + j) : undefined); for (let q = k0; q < b.n; q++) tint[q] = 0; });
    });
    if (W) W.part(b, p, from);
  });
  if (W) W.rods(b, rods);
  if (opts.more) opts.more(b);
  const n = b.n; for (let j = tint.length; j < n; j++) tint[j] = 0;
  return { n, pos: b.pos.slice(0, n * 3), nor: b.nor.slice(0, n * 4), col: b.col.slice(0, n * 4), uvl: b.uvl.slice(0, n * 3), idx: [null, b.idx[1].slice(0, b.ni[1]), b.idx[2].slice(0, b.ni[2])], tint, whl: W && W.array(n), len: model.len, H: (model.H || 0) * T, stacks: model.stacks, chimney: model.chimney, props: model.props, exhaust: model.exhaust };
}
// Totéž jako samostatná síť (vozidla): nejdřív hrubé trojúhelníky, za nimi jemné; part = [0, hrubé, jemné].
export function toGeometry(t) {
  const g = new BufferGeometry(), a = t.idx[1], b = t.idx[2], I = new (t.n < 65536 ? Uint16Array : Uint32Array)(a.length + b.length); I.set(a, 0); I.set(b, a.length);
  g.setAttribute('position', new BufferAttribute(t.pos, 3)); g.setAttribute('normal', new BufferAttribute(t.nor, 4, true)); g.setAttribute('color', new BufferAttribute(t.col, 4, true)); g.setAttribute('uvl', new BufferAttribute(t.uvl, 3)); g.setIndex(new BufferAttribute(I, 1)); if (t.whl) g.setAttribute('whl', new BufferAttribute(t.whl, 4));
  g.userData.part = [0, a.length, b.length]; g.computeBoundingSphere(); return g;
}
