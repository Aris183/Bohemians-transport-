// Slovenské hrady a zámky ve 3D (jen na mapě Československa). Souřadnice jako v castles3d.js: metry od středu stavby, a = dopředu k bráně, l = doprava. Podklady: NAVRH-slovenske-stavby.md.
import { LAY } from './tex.js';
import { flag, STONE, teeth, tower, wall } from './castles3d.js';

const { fac, got, grass } = LAY, HOLE = '#3b3a38';
// Kopec nebo skála: prstence [poloměr v a, poloměr v l, výška, barva, vrstva, posun a, posun l] odspodu, poslední je zavřený vršek. rough = jak moc je hrana členitá.
const hill = (s, a, l, rings, n, rough = 0.12) => {
  const at = (j, i) => { const [ra, rl, y, , , da = 0, dl = 0] = rings[j], t = (i % n) / n * 6.28318, h = Math.sin((i % n) * 12.9 + j * 4.1) * rough, q = 1 + h; return [a + da + Math.cos(t) * ra * q, y, l + dl + Math.sin(t) * rl * q]; };
  for (let j = 0; j + 1 < rings.length; j++) { const [, , , c, lay = STONE] = rings[j]; for (let i = 0; i < n; i++) { const m = (i + 0.5) / n * 6.28318, out = [Math.cos(m), 0.6, Math.sin(m)], p = at(j, i), q = at(j, i + 1), r = at(j + 1, i + 1), t = at(j + 1, i); s.face([p, q, r], out, c, lay); s.face([p, r, t], out, c, lay); } }
  const k = rings.length - 1; s.face(Array.from({ length: n }, (_, i) => at(k, i)), [0, 1, 0], rings[k][3], rings[k][4] ?? grass);
};
// Hradba po bodech [a, l, y0, y1]
const run = (s, pts, c, t) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, l, y0, y1] = pts[i], [d, e] = pts[i + 1]; wall(s, a, l, d, e, y0, y1, c, t); } };
const round = (s, a, l, r, y0, y1, c, roof, h, o = {}) => s.lathe(a, l, [[r, y0], [r * 0.97, y1], [r + 0.4, y1 + 0.1, roof], [0.05, y1 + h, roof, LAY.roof]], o.n || 10, c, { win: o.win, lay: o.lay });

export const SLOVAK3D = {
  // Spišský hrad: dlouhá bílá zřícenina na holém kopci, vlevo nahoře horní hrad s válcovou věží, vpravo dolů dvě nádvoří v dlouhých hradbách
  spis(s) {
    const c = '#d9d3c2', old = '#c8c0ab', cliff = '#b9b3a1', G = '#8f9a62';
    hill(s, 0, 0, [[18.4, 30.4, -1, G, grass], [15.6, 27.6, 1.8, G, grass], [13.5, 25.5, 3.4, G, grass]], 18, 0.04);
    hill(s, -1, -13, [[12.5, 14.5, 1.5, G, grass], [10, 11.5, 5, cliff], [8.4, 9.6, 11.5, '#a5a07f', grass]], 12, 0.1);   // skála horního hradu
    s.lathe(-2.5, -15.5, [[4.1, 10], [3.9, 27], [3.9, 27.4], [3, 27.4], [3, 26.6], [0.01, 26.6, '#6f6a5e']], 14, c, { lay: STONE });
    s.fine(() => { for (let i = 0; i < 9; i++) { const t = i / 9 * 6.283; s.box(-2.5 + Math.cos(t) * 3.45 - 0.4, -2.5 + Math.cos(t) * 3.45 + 0.4, -15.5 + Math.sin(t) * 3.45 - 0.4, -15.5 + Math.sin(t) * 3.45 + 0.4, 27.4, 28.4, c); } for (const y of [15, 19, 23]) s.rect('f', -15.8, -15.2, y, y + 1.5, 1.42, HOLE); });
    run(s, [[5.6, -18, 9.5, 17.5], [6, -11, 9.5, 19.5], [4.6, -6, 9.5, 15]], c); run(s, [[-6.6, -20, 9, 15], [5.6, -18, 9, 14.5]], old); run(s, [[4.6, -6, 9, 18.5], [-3, -5.2, 9, 20.5], [-7.4, -9, 9, 16.5], [-6.6, -20, 9, 15]], c);   // paláce horního hradu bez střech
    wall(s, 1.6, -11.5, 1, -6, 10.5, 15.5, old); s.fine(() => { for (const l of [-16.4, -14, -9.6, -7.6]) s.rect('f', l - 0.5, l + 0.5, 13, 15, l < -11 ? 6.42 : 6.1, HOLE); });
    run(s, [[12, -20, 0.5, 6.6], [13.6, -6, 0.5, 7.4], [13.4, 8, 0.5, 6.4], [10.4, 20, 0.5, 5.8], [3, 25, 0.5, 5.6], [-6, 24.4, 0.5, 6.4], [-12, 16, 0.5, 6.8], [-13, 2, 0.5, 7.6], [-10.6, -9, 0.5, 9]], c, 0.7);   // hradby nádvoří
    run(s, [[13.4, 3, 2.4, 7.4], [2, 5.4, 2.4, 8.6], [-12.8, 4, 2.4, 7.6]], old, 0.6);   // příčná zeď mezi nádvořími
    s.lathe(3, 25, [[3.2, -1], [3, 7.6], [3, 8], [2.2, 8], [2.2, 7.4], [0.01, 7.4, '#77705f']], 10, c, { lay: STONE }); s.lathe(-12, 16, [[2.4, 0], [2.3, 8.4], [0.01, 8.4, '#77705f']], 8, c, { lay: STONE });
    s.walls(11.4, 15.4, -2.6, 2, 0, 9.4, c, { lay: STONE, t: 0, top: '#77705f' }); teeth(s, 11.6, 15.2, -2.4, 1.8, 9.4, c, 3); s.fine(() => { s.rect('f', -1.6, 1, 0, 3.4, 15.4, HOLE); });   // brána
    run(s, [[-9.6, 8, 2.6, 6.4], [-9.4, 14, 2.6, 5.2], [-5.6, 14.4, 2.6, 4.6]], old, 0.5); s.walls(4, 8.6, 11, 17, 2.8, 5.6, old, { lay: STONE, t: 0, top: '#8a8468' });   // zbytky staveb na nádvoří
  },
  // Oravský hrad: tři stupně na úzké skále, nahoře štíhlá citadela, dole brána s okrouhlou věží
  orava(s) {
    const c = '#e4dbc6', st = '#c9bfa8', r = '#7d4634', rock = '#8b867a', G = '#7f9159';
    hill(s, 0, 0, [[18, 18.4, -1, G, grass], [15.6, 17, 1.2, G, grass], [13, 15.6, 2.4, G, grass]], 14, 0.05);
    hill(s, -3, -3, [[12, 14, 0.5, rock], [9.6, 11, 7, rock], [8.6, 9.6, 10, '#8f9a68', grass]], 12, 0.13); hill(s, -4, -9, [[8.6, 8.2, 5, rock], [7, 6.8, 13, rock], [6.4, 6.2, 21, rock], [5.6, 5.4, 22.4, '#8f9a68', grass]], 10, 0.12);
    s.walls(-7.4, -0.8, -12.4, -6, 20, 33, c, { t: 0, f: [fac, 2, 4], b: [fac, 2, 4], s: [fac, 2, 4] }); s.gable(-7.4, -0.8, -12.4, -6, 33, 6, 'l', r, c, { wt: 0 });   // citadela
    s.walls(-6.6, -1.8, -6, -3.4, 14, 28, st, { lay: STONE, t: 0 }); s.gable(-6.6, -1.8, -6, -3.4, 28, 3.4, 'l', r, st, { wt: 0, wl: STONE, og: 0.1 }); s.lathe(-0.9, -12.3, [[0.2, 22], [1.6, 24.6], [1.6, 31.4], [2, 31.5, r], [0.05, 36, r, LAY.roof]], 8, c);
    s.walls(-9, -1.6, -3.4, 5, 7, 18, c, { t: 0, f: [fac, 3, 3], b: [fac, 3, 3], s: [fac, 2, 3] }); s.gable(-9, -1.6, -3.4, 5, 18, 5.4, 'l', r, c, { wt: 0 });   // střední hrad
    tower(s, -2.4, 1.6, 0, 4, 5, 17, c, r, 5, { f: [fac, 1, 3], s: [fac, 1, 3] }); run(s, [[3.4, -9, 4, 12.6], [4.6, -2, 4, 11.6], [2.6, 0.6, 4, 11.6]], st);
    s.walls(-10, -3, 5, 14, 0, 11, c, { t: 0, f: [fac, 3, 2], b: [fac, 3, 2], s: [fac, 2, 2] }); s.gable(-10, -3, 5, 14, 11, 5, 'l', r, c, { wt: 0 });   // dolní hrad
    s.walls(-3, 4, 9.6, 14.6, 0, 8.6, c, { t: 0, f: [got, 1, 1], s: [got, 2, 1] }); s.gable(-3, 4, 9.6, 14.6, 8.6, 4.4, 'a', r, c, { wt: 0 }); s.lathe(4, 12.1, [[2.4, 0], [2.4, 8.4], [2.7, 8.5, r], [0.05, 12, r, LAY.roof]], 10, c, { win: [got, 5, 1] }); s.fine(() => { s.lathe(-1.6, 12.1, [[0.7, 12.4], [0.7, 14.4], [0.95, 14.5, r], [0.04, 17, r]], 6, c); s.cross(-1.6, 12.1, 16.9, 1.2); });   // kaple
    run(s, [[2.6, 0.6, 1, 6.4], [9, 2, 0, 6.4], [13, 6, -1, 5.6]], st); run(s, [[13, 12, -1, 5.6], [8, 16, -1, 5.6], [-6, 16.4, -1, 5.8], [-11, 14, -1, 6]], st); round(s, 8.6, 15.6, 2.8, -1.5, 8.6, c, r, 5, { win: [fac, 7, 3] });
    tower(s, 10.6, 15, 6, 11, -1.5, 9, c, r, 4.6, { f: [fac, 2, 2], s: [fac, 2, 2] }); s.fine(() => { s.disc('f', 8.5, 3.2, 1.3, 15, HOLE); s.rect('f', 7.2, 9.8, 0, 3.2, 15, HOLE); }); wall(s, 13, 5, 13, 6.2, -1, 5.6, st); wall(s, 13, 11, 13, 12.2, -1, 5.6, st);
    hill(s, 8.6, -8, [[7, 6, -1, rock], [4, 3.6, 3.6, '#8f9a68', grass]], 7, 0.16); flag(s, -4, -9.2, 38.8);
  },
  // Bojnický zámek: světlé zdi, vysoký palác uprostřed, dokola prstenec křídel a věží s příkrými šedomodrými střechami, kolem příkop
  bojnice(s) {
    const c = '#e9dec3', w = '#d6c9ab', r = '#5f6d7c', red = '#a3573d', G = '#84a05c';
    s.walls(-17.6, 17.6, -17.6, 17.6, -3, 0.6, '#a39a80', { lay: STONE, t: 0, ta: 0.6, top: G, topLay: grass }); hill(s, -0.5, 0, [[15.4, 16, 0.5, '#8a9a66', grass], [13.6, 14.4, 2.8, '#9a9a78', grass]], 16, 0.03);
    s.fine(() => { for (let i = 0; i < 14; i++) { const t = i / 14 * 6.283; if (Math.abs(Math.cos(t) - 1) < 0.15) continue; s.lathe(Math.cos(t) * 16.6, Math.sin(t) * 16.6, [[1, 0.5], [1.3, 2], [0.05, 4]], 5, '#4f7a45', { lay: 0 }); } });
    s.walls(-6.4, 2, -4.6, 5, 2, 23, c, { t: 0, f: [got, 3, 5], b: [got, 3, 5], s: [got, 3, 5] }); s.box(-6.8, 2.4, -5, 5.4, 23, 23.8, w); s.hip(-6.8, 2.4, -5, 5.4, 23.8, 10, 3.4, 'l', r, { ov: 0.3 });   // hlavní palác
    for (const [a, l] of [[2, -4.6], [2, 5], [-6.4, -4.6], [-6.4, 5]]) s.lathe(a, l, [[0.3, 17.5], [1.3, 19.5], [1.3, 25.4], [1.6, 25.5, r], [0.04, 31, r]], 8, c);   // arkýřové věžičky
    s.fine(() => { for (const l of [-2.4, 2.8]) s.box(-2.8, -1.8, l - 0.5, l + 0.5, 28, 34.6, '#a8674c'); });
    const wing = (a0, a1, l0, l1, h, d, roof, rh, o) => { s.walls(a0, a1, l0, l1, 0.6, h, c, { t: 0, ...o }); s.gable(a0, a1, l0, l1, h, rh, d, roof, c, { wt: 0 }); };
    wing(-13, -7.6, -8, 9, 12.4, 'l', red, 4.4, { b: [got, 5, 3], f: [fac, 5, 3], s: [fac, 2, 3] }); wing(-8, 8, -13, -7.6, 11.6, 'a', r, 5, { s: [got, 5, 3], f: [fac, 2, 3], b: [fac, 2, 3] }); wing(-8, 7, 8.2, 13.4, 10.6, 'a', red, 4.4, { s: [got, 5, 2], f: [fac, 2, 2], b: [fac, 2, 2] });
    wing(7.4, 12.6, -8.6, -2.6, 10, 'l', red, 4, { f: [got, 2, 2], b: [fac, 2, 2], s: [fac, 2, 2] }); wing(7.4, 12.6, 3, 9, 10, 'l', red, 4, { f: [got, 2, 2], b: [fac, 2, 2], s: [fac, 2, 2] });
    for (const [a, l, q, h, k] of [[11.4, -10.6, 3.1, 16, 9], [11, 11.4, 2.7, 13.6, 7.4], [-11, -10.6, 2.9, 17, 8.6], [-11.4, 11, 3.3, 15, 8]]) { s.lathe(a, l, [[q, 0.4], [q, h], [q + 0.45, h + 0.1, w], [q + 0.45, h + 1.2, w], [q + 0.6, h + 1.2, r], [0.05, h + 1.2 + k, r, LAY.roof]], 12, c, { win: [fac, 8, 4] }); }   // nárožní věže
    s.walls(-1, 4, 5.4, 9.4, 2, 14.4, c, { t: 0, f: [got, 1, 2], s: [got, 2, 2] }); s.gable(-1, 4, 5.4, 9.4, 14.4, 5.6, 'a', r, c, { wt: 0 }); s.lathe(1.4, 7.4, [[0.8, 18.6], [0.8, 21.4], [1.05, 21.5, r], [0.04, 26, r]], 6, c);   // kaple s věžičkou
    s.walls(8.6, 14, -2.6, 3, 0.4, 13, c, { t: 0, f: [got, 2, 1], s: [fac, 2, 3] }); s.hip(8.6, 14, -2.6, 3, 13, 7, 1.6, 'l', r); s.fine(() => { s.disc('f', 0.2, 4, 1.5, 14, '#4a3626'); s.rect('f', -1.3, 1.7, 0.6, 4, 14, '#4a3626'); }); s.box(14, 17.8, -1.8, 2.2, -1, 0.8, w); s.fine(() => { for (const l of [-1.8, 1.9]) s.box(14, 17.8, l, l + 0.3, 0.8, 1.6, w); });   // brána s mostem
    flag(s, -2.2, 0.2, 33.4);
  },
  // Děvín: dole hradby s branou mezi dvěma půlkruhovými věžemi, nahoře na skále zbytky horního hradu, stranou úzká Panenská věž
  devin(s) {
    const c = '#b9ad93', old = '#a89c82', rock = '#7f7a70', G = '#87955f';
    hill(s, 0, 0, [[12.4, 18.4, -1, G, grass], [10.8, 17, 1.2, G, grass], [9.4, 15.6, 2.6, G, grass]], 16, 0.05);
    hill(s, -2.6, -5.6, [[8.6, 11, 1, rock], [7, 8.6, 8, rock], [6, 7.4, 14, rock], [5, 6.4, 16.4, '#8f9a68', grass]], 12, 0.13);
    run(s, [[1.6, -10, 14.4, 22], [2, -5.4, 14.4, 20], [1, -0.6, 14.4, 18]], c); run(s, [[1.6, -10, 14.4, 24], [-5.6, -10.4, 14.4, 22]], c); run(s, [[-5.6, -10.4, 14.4, 21], [-6.4, -5, 14.4, 19], [-5, -0.4, 14.4, 17.4]], old); s.walls(-5, -0.4, -9.4, -5.6, 15, 26.4, c, { lay: STONE, t: 0, top: '#6f6a5e' }); s.box(-5, -3.4, -9.4, -7.6, 26.4, 28.4, c); s.box(-1.8, -0.4, -7, -5.6, 26.4, 27.6, c);   // horní hrad
    s.fine(() => { for (const y of [18.5, 22.5]) { s.rect('f', -8, -7, y, y + 1.7, -0.4, HOLE); s.rect('r', -3.2, -2.2, y, y + 1.7, -5.6, HOLE); s.rect('q', -3.2, -2.2, y, y + 1.7, -9.4, HOLE); } });
    hill(s, -5, 12, [[4.4, 4.2, 1, rock], [2.9, 2.8, 8, rock], [2.2, 2.2, 13.4, rock]], 8, 0.14); s.lathe(-5, 12, [[1.35, 12], [1.3, 20.6], [1.65, 20.8], [1.65, 21.8], [0.01, 21.8, '#6f6a5e']], 9, c, { lay: STONE }); s.fine(() => { for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283; s.box(-5 + Math.cos(t) * 1.35 - 0.25, -5 + Math.cos(t) * 1.35 + 0.25, 12 + Math.sin(t) * 1.35 - 0.25, 12 + Math.sin(t) * 1.35 + 0.25, 21.8, 22.5, c); } s.rect('f', 11.7, 12.3, 16.6, 18.2, -3.72, HOLE); });   // Panenská věž
    run(s, [[2.6, 2, 5, 9.6], [-1, 6.6, 3, 8.4], [-5, 9.6, 3, 8.4]], old);   // střední hrad
    run(s, [[7.4, -14, -0.5, 6], [9.2, -4, -0.5, 5.6]], c); run(s, [[9.2, 2.4, -0.5, 5.6], [8, 11, -0.5, 5.2], [3, 16, -0.5, 5], [-5.6, 16.4, -0.5, 4.6]], c); run(s, [[7.4, -14, -0.5, 6], [-1, -16.2, -0.5, 6.6], [-8, -13, -0.5, 6]], old);
    for (const l of [-3.6, 2]) { s.lathe(9.2, l, [[2.1, -1], [2, 8], [2, 8.2], [0.01, 8.2, '#6f6a5e']], 10, c, { lay: STONE }); s.fine(() => { for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283; s.box(9.2 + Math.cos(t) * 1.65 - 0.3, 9.2 + Math.cos(t) * 1.65 + 0.3, l + Math.sin(t) * 1.65 - 0.3, l + Math.sin(t) * 1.65 + 0.3, 8.2, 9, c); } }); } s.walls(8.4, 10, -2, 0.4, -0.5, 7, c, { lay: STONE, t: 0, top: '#6f6a5e' }); s.fine(() => { s.rect('f', -1.8, 0.2, 0, 3.6, 10, HOLE); });   // brána
  },
  // Bratislavský hrad: hranol kolem nádvoří se čtyřmi věžemi v rozích, jedna (Korunní) je vyšší. now = 0 vyhořelé zdi, 1 po obnově
  blava(s, now) {
    const c = now ? '#f4efe2' : '#b7a88d', w = now ? '#e3dac6' : '#9d8f76', r = '#a9492f', H = 17.5, L = now ? {} : { lay: STONE };
    s.walls(-17.6, 17.6, -17.6, 17.6, -3, 3, '#b0a48a', { lay: STONE, t: 0, ta: 1.8, top: '#8f9f62', topLay: grass }); s.fine(() => { for (const l of [-15.6, 15.4]) s.box(-15.6, 15.6, l, l + 0.3, 3, 3.9, w); s.box(-15.6, -15.3, -15.6, 15.6, 3, 3.9, w); });
    const W = (n, k) => now ? [fac, n, k] : undefined;
    for (const [a0, a1, l0, l1, d] of [[5, 11, -11, 11, 'l'], [-11, -5, -11, 11, 'l'], [-5, 5, -11, -5, 'a'], [-5, 5, 5, 11, 'a']]) {   // čtyři křídla kolem nádvoří
      const n = d === 'l' ? 7 : 2, m = d === 'l' ? 2 : 3; s.walls(a0, a1, l0, l1, 3, now ? H : H - 3, c, { t: 0, f: W(n, 4), b: W(n, 4), s: W(m, 4), ...L, top: now ? undefined : '#5f584c' });
      if (now) { if (d === 'l') s.hip(a0, a1, l0, l1, H, 4.4, 16, 'l', r, { ov: 0.1 }); else s.gable(-8, 8, l0, l1, H, 4.4, 'a', r, r, { wt: 0, og: 0, ov: 0.1 }); }
    }
    for (const [a, l, q, h] of [[-10.6, -10.6, 3.4, 30], [-10.6, 10.6, 2.6, 24.5], [10.6, -10.6, 2.6, 24.5], [10.6, 10.6, 2.6, 24.5]]) {
      const y = now ? h : h - (l > 0 ? 5 : 3); s.walls(a - q, a + q, l - q, l + q, 2.6, y, c, { t: 0, f: W(2, q > 3 ? 6 : 5), b: W(2, q > 3 ? 6 : 5), s: W(2, q > 3 ? 6 : 5), ...L, top: now ? undefined : '#5f584c' });
      if (now) { s.box(a - q - 0.25, a + q + 0.25, l - q - 0.25, l + q + 0.25, y, y + 0.7, w); s.hip(a - q, a + q, l - q, l + q, y + 0.7, q > 3 ? 5 : 4.2, 0, 'l', r, { ov: 0.5 }); s.fine(() => { s.b.beam(a, y + (q > 3 ? 5.4 : 4.6), l, a, y + 8, l, 0.12, '#c9a94e'); }); } else { s.box(a - q, a, l - q, l + 0.6, y, y + 2.2, c); s.box(a + q * 0.4, a + q, l, l + q, y, y + 1.2, c); }
    }
    if (!now) s.fine(() => { for (const y of [6, 10]) { for (let i = 0; i < 5; i++) { const l = -6.4 + i * 3.2; s.rect('f', l - 0.6, l + 0.6, y, y + 2, 11, HOLE); s.rect('b', l - 0.6, l + 0.6, y, y + 2, -11, HOLE); s.rect('r', l - 0.6, l + 0.6, y, y + 2, 11, HOLE); s.rect('q', l - 0.6, l + 0.6, y, y + 2, -11, HOLE); } } });
    s.box(11, 11.7, -2.6, 2.6, 3, now ? 11 : 9, w); s.fine(() => { s.disc('f', 0, 6, 1.4, 11.7, HOLE); s.rect('f', -1.4, 1.4, 3, 6, 11.7, HOLE); }); if (now) s.plate(11.8, 0, [[2.6, 11], [0.01, 13.2]], w, 0.6);   // brána
    s.walls(13.4, 16.4, -2.4, 2.4, -1, 5.8, w, { lay: STONE, t: 0, top: '#8a8272' }); s.fine(() => { s.disc('f', 0, 2.4, 1.2, 16.4, HOLE); s.rect('f', -1.2, 1.2, 0, 2.4, 16.4, HOLE); }); if (now) flag(s, -10.6, -10.6, 36);
  },
};
