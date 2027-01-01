// Další české hrady a zámky ve 3D (jen na skutečné mapě, seznam v src/hrady.js). Souřadnice v metrech od středu stavby, a = dopředu k bráně, l = doprava (viz shapes.js). Tvary, výšky a barvy jsou z obecné znalosti siluet, s fotkou neporovnané.
import { LAY } from './tex.js';
import { flag, slits, teeth, tower, wall } from './castles3d.js';

const { fac, got, arc } = LAY, STONE = LAY.stone, GRASS = LAY.grass, RED = '#9c4a34', DARK = '#3b3a38';
// Kulatá věž s kuželovou střechou: r = poloměr, y0–y1 zdivo, h = výška střechy.
const round = (s, a, l, r, y0, y1, h, c, roof, o = {}) => s.lathe(a, l, [[r * (o.foot || 1), y0], [r, y1, c], ...(o.head ? [[r + 0.5, y1 + 0.3, c], [r + 0.5, y1 + o.head, c]] : []), [r + (o.head ? 1 : 0.5), y1 + (o.head || 0), roof], [0.05, y1 + (o.head || 0) + h, roof, LAY.roof]], o.n || 12, c, o.win ? { win: o.win } : { lay: o.lay ?? LAY.plaster });
// Křídlo se sedlovou (dir) nebo valbovou střechou.
const wing = (s, a0, a1, l0, l1, y0, y1, r, dir, c, roof, n, k, o = {}) => { const f = dir === 'l' ? n : k, q = dir === 'l' ? k : n, v = o.v || Math.max(1, Math.round((y1 - y0) / 4)); s.walls(a0, a1, l0, l1, y0, y1, c, { f: [o.lay || fac, f, v], b: [o.lay || fac, f, v], s: [o.lay || fac, q, v], t: 0 }); if (o.hip === undefined) s.gable(a0, a1, l0, l1, y1, r, dir, roof, c, { wt: 0 }); else s.hip(a0, a1, l0, l1, y1, r, o.hip, dir, roof); };
const gate = (s, l, a, w, h, y = 0) => s.fine(() => { s.disc('f', l, y + h, w / 2, a, DARK); s.rect('f', l - w / 2, l + w / 2, y, y + h, a, DARK); });
const rock = (s, a, l, prof, n, turn, c = '#7d776a') => s.lathe(a, l, prof, n, c, { lay: STONE, turn });

const chalet = (s, a, l, d, w, h, dir, c, roof) => { s.walls(a - d / 2, a + d / 2, l - w / 2, l + w / 2, -2, 0.9, '#a39c8e', { lay: STONE, t: 0 }); wing(s, a - d / 2, a + d / 2, l - w / 2, l + w / 2, 0.9, 0.9 + h, d * (dir === 'l' ? 0.42 : 0) + w * (dir === 'a' ? 0.42 : 0), dir, c, roof, Math.round(w / 2.6), Math.round(d / 2.6), { lay: LAY.log, v: Math.round(h / 2.8) }); s.fine(() => { const n = Math.round(w / 2.6); for (let j = 0; j < Math.round(h / 2.8); j++) for (let i = 0; i < n; i++) for (const [k, e] of [['f', 1], ['b', -1]]) s.win(k, l - w / 2 + w * (i + 0.5) / n, 1.7 + j * 2.8, 0.95, 1.2, a + e * d / 2); for (let j = 0; j < Math.round(h / 2.8); j++) for (const q of [-0.28, 0, 0.28]) for (const [k, e] of [['r', 1], ['q', -1]]) s.win(k, a + q * d, 1.7 + j * 2.8, 0.95, 1.2, l + e * w / 2); s.box(a + d / 2, a + d / 2 + 1, l - w / 2, l + w / 2, 3.4, 3.55, '#7a573c', { bottom: true }); s.box(a + d / 2 + 0.9, a + d / 2 + 1, l - w / 2, l + w / 2, 3.55, 4.4, '#7a573c'); }); };
export const REAL3D = {
  // Valtice: barokní zámek se třemi křídly kolem dvora, uprostřed průčelí věž s bání.
  valtice(s) {
    const c = '#ecd9a4', r = '#9a5040', o = '#f5efdc'; wing(s, 2, 9.5, -20, 20, 0, 12.4, 4.4, 'l', c, r, 15, 3, { v: 3, hip: 33 }); for (const k of [-1, 1]) wing(s, -14, 2, k > 0 ? 12.6 : -20, k > 0 ? 20 : -12.6, 0, 11.4, 4, 'a', c, r, 3, 6, { v: 3 });
    s.walls(8, 11, -5, 5, 0, 15.6, o, { f: [fac, 5, 3], s: [fac, 1, 3], t: 0 }); s.hip(7, 11.4, -5.4, 5.4, 15.6, 2.4, 6, 'l', r); tower(s, 3.4, 8.4, -2.5, 2.5, 12, 23, o, '#5f8a78', 3.4, { lay: fac, f: [fac, 2, 2], s: [fac, 2, 2] }); round(s, 5.9, 0, 1, 24, 27.6, 2.6, o, '#5f8a78', { n: 8 }); gate(s, 0, 11.05, 3, 3.2);
    s.fine(() => { s.box(1.9, 9.6, -20.2, 20.2, 11.9, 12.4, o); s.box(-14, -13.3, -12, 12, 0, 1.2, o); for (const l of [-8, 8]) s.box(11.5, 15.5, l - 3, l + 3, 0.02, 0.3, '#4c7d40', { top: '#7fae5c' }); });
  },
  // Pec pod Sněžkou: dřevěné horské boudy, od roku 1949 dolní stanice lanovky. Obecná podoba, ne skutečné domy.
  pec(s, v) {
    const r = '#5b5e62', c = '#8a5f3f'; chalet(s, -5, -11, 9, 11, 6, 'l', c, '#7a3f32'); chalet(s, 4, 11.5, 8, 9, 5.6, 'a', '#9a7048', r); s.fine(() => { for (let i = 0; i < 5; i++) s.b.beam(8.6, 0, -14 + i * 0.5, 8.3, 1.9, -14 + i * 0.5, 0.09, ['#b03a2e', '#e8e2da', '#2f5f8a'][i % 3]); });   // opřené lyže
    if (!v) { chalet(s, -5.5, 4, 7, 8, 3.2, 'l', '#a07a50', r); return; } s.walls(-5, 5, -3.6, 4, -2, 4.4, '#cfc8b6', { f: [LAY.band, 2, 1], b: [LAY.band, 2, 1], s: [LAY.band, 3, 1], t: 0 }); s.gable(-5, 5, -3.6, 4, 4.4, 2.4, 'a', r, '#8a6a48', { wt: 0, wl: LAY.wood, ov: 1 }); s.fine(() => { s.rect('f', -2.2, 2.6, 3.5, 4.2, 5, '#b03a2e'); s.rect('f', -1.8, 2.2, 3.7, 4, 5.04, '#f4efe0'); });
  },
  // Konopiště: trojkřídlý zámek ve svahu parku, kolem suchý příkop, štíhlá východní věž a nízké kulaté věže na nárožích.
  konopiste(s) {
    const c = '#dccfae', r = RED; s.walls(-17.5, 17.5, -17.5, 17.5, -3, 0.6, '#8f9a62', { lay: GRASS, ta: 1.2, t: 0, top: '#7f9a55', topLay: GRASS }); s.walls(-13.5, 12, -14, 14, 0.4, 2.4, '#a79c80', { lay: STONE, ta: 0.6, t: 0, top: '#a39a80' });
    wing(s, -12, -5, -12, 12, 2, 13.5, 5, 'l', c, r, 9, 3, { hip: 18 }); wing(s, -5, 10, -12, -5.5, 2, 12.5, 4.6, 'a', c, r, 5, 3); wing(s, -5, 10, 5.5, 12, 2, 12.5, 4.6, 'a', c, r, 5, 3); s.walls(8.5, 10.4, -5.5, 5.5, 2, 6.4, c, { f: [fac, 4, 1], t: 0, top: r }); gate(s, 0, 10.4, 2.6, 2, 2);
    round(s, 10.5, 12, 3.1, 0, 26, 9, c, r, { head: 2.2, n: 14 }); round(s, 10.5, -12, 3.6, 0, 13, 5.6, c, r, { n: 12 }); round(s, -12, 12, 3.4, 0, 14, 5.6, c, r, { n: 12 }); round(s, -12, -12, 3.8, 0, 14.5, 6, c, r, { n: 12 }); round(s, -13, 0, 2.6, 0, 15, 5, c, r, { n: 10 });
    s.fine(() => { for (const y of [8, 14, 20]) s.rect('f', 11.6, 12.4, y, y + 1.4, 13.55, DARK); s.box(10.4, 17.4, -1.5, 1.5, 1.5, 2.1, '#a79c80'); for (const l of [-1.5, 1.5]) s.box(10.4, 17.4, l - 0.15, l + 0.15, 2.1, 2.9, '#a79c80'); s.cross(10.5, 12, 37, 1.4); });
  },
  // Zvíkov: skála nad soutokem, vzadu palác kolem dvorku a hranatá Markomanka, vpředu samostatná kulatá věž.
  zvikov(s) {
    const c = '#d9ceb4', k = '#9b917d', r = '#9a5038'; s.walls(-17.5, 17.5, -17.5, 17.5, -6, 1, '#837c6c', { lay: STONE, ta: 1.8, t: 0, top: '#8a9560', topLay: GRASS });
    s.walls(-14.5, -6.5, 3, 11, 0.5, 19, k, { lay: STONE, ta: 0.5, t: 0 }); s.hip(-14, -7, 3.5, 10.5, 19, 4.5, 0, 'l', r); slits(s, -14.5, -7, 3.5, 10.5, 6, 5, 3);   // Markomanka
    wing(s, -14, -8, -12, 3, 0.8, 10, 4.2, 'l', c, r, 6, 2); wing(s, -8, 3, -12.5, -7, 0.8, 9.6, 3.8, 'a', c, r, 4, 2, { lay: got, v: 1 }); wing(s, -6.5, 3, 6, 11.5, 0.8, 9.6, 3.8, 'a', c, r, 4, 2); s.walls(1.5, 3.4, -7, 6, 0.8, 7.6, c, { f: [arc, 5, 2], b: [arc, 5, 2], t: 0, top: r });
    s.lathe(12, -8.5, [[3.3, 0], [3.1, 24], [3.1, 24.2, r], [3.7, 24.2, r], [0.05, 30, r, LAY.roof]], 12, k, { lay: STONE }); s.fine(() => { for (const y of [9, 15, 20]) s.rect('f', -8.9, -8.1, y, y + 1.5, 15.1, DARK); });   // hláska
    for (const [a, l, d, e] of [[15.5, -5, 15.5, 15], [15.5, 15, -15.5, 15], [-15.5, 15, -15.5, -15.5], [-15.5, -15.5, 9, -15.5], [9, -15.5, 12, -11]]) wall(s, a, l, d, e, 0, 4.6, k); teeth(s, 15, 16, -4, 15, 4.6, k, 6); s.walls(13.4, 17, 1, 6, 0, 8, k, { lay: STONE, t: 0 }); s.hip(13.4, 17, 1, 6, 8, 3.4, 1.4, 'l', r); gate(s, 3.5, 17, 2.4, 2.4);
  },
  // Orlík: bílý čtyřkřídlý zámek s kulatými nárožními věžemi, cimbuřím a tmavými střechami na skále.
  orlik(s) {
    const c = '#f3efe2', r = '#5b5f66', sh = '#e6dfcc'; s.walls(-17.5, 17.5, -17.5, 17.5, -7, 0.4, '#8b7f6c', { lay: STONE, ta: 2.2, t: 0, top: '#83935c', topLay: GRASS });
    wing(s, -11, -4, -11, 11, 0.2, 17, 5, 'l', c, r, 8, 3, { hip: 16, v: 4 }); wing(s, 4, 11, -11, 11, 0.2, 17, 5, 'l', c, r, 8, 3, { hip: 16, v: 4 }); wing(s, -4, 4, -11, -4.5, 0.2, 16, 4, 'a', c, r, 3, 2, { v: 4 }); wing(s, -4, 4, 4.5, 11, 0.2, 16, 4, 'a', c, r, 3, 2, { v: 4 }); s.walls(10.9, 11.5, -10, 10, 15.6, 18, sh, { t: 0, top: sh }); teeth(s, 10.9, 11.4, -10, 10, 18, sh, 12, 1);
    for (const [a, l, h] of [[11, 11, 19], [11, -11, 19], [-11, 11, 17.5], [-11, -11, 17.5]]) { round(s, a, l, 3.6, -3, h, 7.5, c, r, { head: 1.6, n: 14 }); s.fine(() => { for (const y of [4, 8.6, 13.2]) for (const f of a > 0 ? ['f'] : ['b']) s.win(f, l, y, 1, 1.8, a + (a > 0 ? 3.55 : -3.55)); }); }
    gate(s, 0, 11.05, 2.6, 2.4); s.walls(11, 13, -3.4, 3.4, 5, 9.6, c, { f: [got, 3, 1], s: [got, 1, 1], t: 0, top: sh }); flag(s, 0, 0, 20);
  },
  // Český Šternberk: dlouhý úzký hrad na hřebeni, dvě mohutné kulaté bašty na koncích, červené střechy.
  sternberk(s) {
    const c = '#ece2c8', r = RED; s.walls(-11.5, 11.5, -23.5, 23.5, -7, 1, '#7f7868', { lay: STONE, ta: 3.2, tl: 1.6, t: 0, top: '#83935c', topLay: GRASS }); s.walls(-7, 7, -20, 19, 0.4, 5, '#b8ac90', { lay: STONE, ta: 0.7, t: 0, top: '#a39a80' });
    wing(s, -5.6, 5.6, -11, 6, 4.8, 17, 6, 'l', c, r, 9, 4, { v: 3 }); wing(s, -5, 5, 6, 14, 4.8, 14, 5, 'l', c, r, 4, 4, { v: 2 }); wing(s, -4.6, 4.6, -17, -11, 4.8, 13, 4.6, 'l', c, r, 3, 3, { v: 2 });
    round(s, 0, 18.4, 4.6, 0, 12.5, 6, '#d8cbac', r, { n: 14, foot: 1.06 }); round(s, 0.5, -19, 4.2, 0, 15, 6.5, '#d8cbac', r, { n: 14, foot: 1.06, head: 1.4 }); tower(s, -3.6, 0.6, 1.5, 5.7, 17, 24.5, c, r, 5, { f: [fac, 1, 1], s: [fac, 1, 1] }); gate(s, 11, 5.1, 2, 2.2, 5);
    s.fine(() => { for (const l of [-8, -4, 0]) { s.box(5.2, 6, l - 0.7, l + 0.7, 17, 19, c, { top: r }); } s.cross(0, 18.4, 18, 1.2); });
  },
  // Kunětická hora: osamělý strmý kopec, nahoře hrad s palácem a věží.
  kunetice(s) {
    const c = '#d9ccae', r = '#a5523a', g = '#6f8a4c'; s.lathe(0, 0, [[24, -4], [21, 0], [15.6, 6], [11.8, 11.5], [11.4, 12], [0.01, 12.2]], 14, g, { lay: GRASS, turn: 0.2 }); rock(s, 6, 6, [[7.4, 3], [5.2, 11.6], [0.02, 12]], 7, 0.4, '#8b8371'); rock(s, 3, -9, [[6, 2.6], [3.6, 11.6], [0.02, 12]], 6, 0.1, '#8b8371');
    for (const [a, l, d, e] of [[10, -6, 10, 6], [10, 6, 4, 10.4], [4, 10.4, -8, 8.4], [-8, 8.4, -10.4, 0], [-10.4, 0, -7, -8.6], [-7, -8.6, 5, -10], [5, -10, 10, -6]]) wall(s, a, l, d, e, 10, 15.4, '#b8ab8c');
    wing(s, -7.6, -1, -7, 5, 12, 21, 5, 'l', c, r, 5, 3, { v: 2 }); wing(s, -1, 6, -7.4, -2, 12, 18.6, 4, 'a', c, r, 3, 2, { v: 2 }); s.lathe(1.6, 5.4, [[2.9, 11], [2.7, 27, c], [3.2, 27.2, c], [3.2, 29, c], [3.6, 29, r], [0.05, 34, r, LAY.roof]], 12, c, { lay: STONE }); s.walls(8.4, 11.4, -1.6, 1.8, 10, 17, c, { lay: STONE, t: 0 }); s.hip(8.4, 11.4, -1.6, 1.8, 17, 2.8, 0, 'l', r); gate(s, 0.1, 11.4, 1.8, 1.8, 10.5); teeth(s, 9.8, 10.2, 2, 6, 15.4, '#b8ab8c', 3);
    s.fine(() => { for (const y of [15, 20, 24]) s.rect('f', 5, 5.8, y, y + 1.4, 4.4, DARK); });
  },
  // Pernštejn: vysoké zdivo s přečnívajícím horním patrem a arkýři, střechy v různých výškách, dřevěný můstek k věži Barborce.
  pernstejn(s) {
    const c = '#dcd5c2', r = '#8f4f3c', w = '#6a4f38'; s.walls(-17.5, 17.5, -17.5, 17.5, -5, 1.4, '#8a8374', { lay: STONE, ta: 1.8, t: 0, top: '#8a9560', topLay: GRASS }); rock(s, -3, 0, [[14, -1], [12, 5], [0.01, 5.4]], 9, 0.3);
    for (const [a0, a1, l0, l1, h, rr, d, n] of [[-11, -2, -9, 1, 25, 7, 'l', 3], [-10, 0, 1, 9, 22, 6.5, 'a', 3], [-2, 5, -8, 1, 20.5, 6, 'a', 3]]) { s.walls(a0, a1, l0, l1, 2, h - 4.2, c, { f: [fac, n, 4], b: [fac, n, 4], s: [fac, n, 4], t: 0 }); s.walls(a0 - 0.7, a1 + 0.7, l0 - 0.7, l1 + 0.7, h - 4.2, h, c, { f: [fac, n + 1, 1], b: [fac, n + 1, 1], s: [fac, n + 1, 1], t: 0 }); s.hip(a0 - 0.7, a1 + 0.7, l0 - 0.7, l1 + 0.7, h, rr, 3, d, r); }
    for (const [a, l, y] of [[5, -5.4, 12], [0, 6.4, 13], [0.6, 3, 9]]) { s.walls(a, a + 1.6, l - 1.3, l + 1.3, y, y + 4.4, c, { f: [fac, 1, 1], s: [fac, 1, 1], t: 0 }); s.hip(a, a + 1.6, l - 1.3, l + 1.3, y + 4.4, 2, 0, 'l', r, { ov: 0.2 }); s.fine(() => s.plate(a + 1.4, l, [[0.3, y - 1.4], [1.3, y]], '#bdb39c', 1.2)); }
    s.walls(-7, -2.6, 13, 17.4, -1, 24, c, { f: [fac, 1, 3], b: [fac, 1, 3], s: [fac, 1, 3], t: 0 }); s.hip(-7, -2.6, 13, 17.4, 24, 5.6, 0, 'l', r); s.box(-6, -3.6, 9.6, 13, 15.2, 17.6, w, { top: w }); s.gable(-6, -3.6, 9.7, 12.9, 17.6, 1.2, 'l', r, w, { ov: 0.2, og: 0 });   // Barborka a krytý můstek
    round(s, 6, 9.5, 2.4, 0, 17, 7, c, '#5f7f73', { n: 10, head: 1.4 }); wing(s, 8, 14, -14, -3, 1, 8.4, 3.6, 'l', c, r, 5, 2); for (const [a, l, d, e] of [[15, -3, 15, 13], [15, 13, 4, 15.6], [-14, 13, -14, -14], [-14, -14, 9, -15]]) wall(s, a, l, d, e, 0, 5.4, '#a89f8b'); s.walls(13, 17, 2, 7, 0, 8.6, c, { lay: STONE, t: 0 }); s.hip(13, 17, 2, 7, 8.6, 3.6, 1, 'l', r); gate(s, 4.5, 17, 2.2, 2.4);
  },
  // Bouzov: vysoká hlavní věž s ochozem a strmou střechou, kolem dvora křídla s vikýři a štíhlé vížky.
  bouzov(s) {
    const c = '#e4dcc6', k = '#a89d88', r = '#8d4a37'; s.walls(-17.5, 17.5, -17.5, 17.5, -4, 1.2, '#8f8a72', { lay: STONE, ta: 1.6, t: 0, top: '#83935c', topLay: GRASS });
    s.walls(-9, -2, -3.5, 3.5, 1, 30, c, { f: [fac, 2, 6], b: [fac, 2, 6], s: [fac, 2, 6], t: 0 }); s.walls(-9.7, -1.3, -4.2, 4.2, 30, 33.4, k, { f: [fac, 3, 1], b: [fac, 3, 1], s: [fac, 3, 1], t: 0 }); s.hip(-9.7, -1.3, -4.2, 4.2, 33.4, 10.5, 1.6, 'l', r, { ov: 0.2 }); for (const a of [-9.6, -1.4]) for (const l of [-4.1, 4.1]) s.lathe(a, l, [[0.7, 29], [1.2, 30.6], [1.2, 34.6], [1.4, 34.6, r], [0.05, 38.6, r]], 8, c);   // hlavní věž
    wing(s, -13, -6.5, -13, -3.5, 1, 13, 7, 'l', c, r, 4, 3); wing(s, -6.5, 9, -13.5, -7, 1, 11, 6.4, 'a', c, r, 6, 3); wing(s, -13, 6, 7, 13.5, 1, 13, 7, 'a', c, r, 7, 3); wing(s, 6, 12, 2.4, 13.5, 1, 10, 6, 'l', c, r, 5, 3);
    s.walls(8, 13.4, -4.4, 1.4, 0, 14, k, { lay: STONE, t: 0 }); s.hip(8, 13.4, -4.4, 1.4, 14, 6.4, 1.2, 'l', r); gate(s, -1.5, 13.4, 2.4, 2.6); round(s, 9.6, -12.5, 2.3, -1, 14, 7, k, r, { n: 10, lay: STONE }); round(s, -12.4, 13, 2.4, -1, 16, 7.5, c, r, { n: 10 }); round(s, -2, 8, 1.7, 1, 22, 7, c, r, { n: 8 }); wall(s, 12, -4, 11, -12, 0, 5.4, k); wall(s, -13.4, -3.5, -13.4, 7, 0, 7, k);
    s.fine(() => { for (const l of [-10, -7.5]) s.box(-9, -7, l - 0.6, l + 0.6, 15, 17.4, c, { top: r }); for (const a of [-9, -4, 1]) s.box(a - 0.7, a + 0.7, 6.8, 8, 14, 16.4, c, { top: r }); s.box(13.4, 17.5, -2.9, -0.1, 0.4, 1, k); }); flag(s, -5.5, 0, 43);
  },
  // Helfštýn: dlouhá zřícenina, několik bran za sebou, kulaté bašty v hradbách a vysoké zdi paláce bez střechy na konci.
  helfstyn(s) {
    const c = '#b5a98d', d = '#a2977d', r = '#8d5340'; s.walls(-17.5, 17.5, -23.5, 23.5, -4, 0.8, '#7f8a5a', { lay: GRASS, ta: 1.6, t: 0, top: '#83935c', topLay: GRASS });
    for (const [a, l, e, f, y] of [[-11, -22, 6, -22, 7], [-11, -22, -14, -6, 7], [-14, -6, -13, 20, 6], [6, -22, 11, -6, 7], [11, -6, 12.5, 19, 6], [-13, 20, 12.5, 19, 6.4], [-14, -6, 11, -6, 5.4], [-13.4, 7, 12, 7, 5.4]]) wall(s, a, l, e, f, -1, y, d, 0.8);
    for (const [a, l, q, h] of [[-13.6, -6, 3, 9], [11.6, -6, 3.2, 9.5], [-13.4, 7.4, 2.8, 8], [12.4, 7.4, 2.8, 8], [-12.6, 20, 3, 8.6], [12, 19.4, 3, 8.6]]) s.lathe(a, l, [[q * 1.08, -2], [q, h], [q - 0.7, h], [q - 0.7, h - 1], [0.01, h - 1, '#8a9560', GRASS]], 10, c, { lay: STONE });
    s.walls(-9, 3, -20, -9, 0, 12.6, c, { f: [fac, 4, 3, '#a2977d'], b: [fac, 4, 3, '#a2977d'], s: [fac, 4, 3, '#a2977d'], t: 0 }); s.walls(-8.2, 2.2, -19.2, -9.8, 9, 12.5, '#8e846d', { lay: STONE, t: 0, ta: -0.02, top: '#6f6858' }); s.walls(-9, -4, -20, -14, 12.6, 16.4, c, { lay: STONE, t: 0, top: '#6f6858' }); s.box(1, 3, -12, -9, 12.6, 14.6, c); s.box(-4.6, -2, -20, -18.6, 12.6, 15, c);   // palác
    tower(s, -2.4, 2.6, -8.4, -3.6, 0, 13, c, r, 5); tower(s, -3, 2, 4.8, 9.2, 0, 10.5, c, r, 4.4); tower(s, -2.4, 2.4, 17, 21.4, 0, 9, c, r, 4); wing(s, -10, -5, 9.5, 17, 0.6, 6, 3, 'l', c, r, 3, 2, { v: 1 }); wing(s, 5, 9.6, -3, 5, 0.6, 5.6, 3, 'l', c, r, 3, 2, { v: 1 });
    s.fine(() => { for (const l of [21.4, 9.2]) { s.disc('r', 0, 2.8, 1.2, l, DARK); s.rect('r', -1.2, 1.2, 0, 2.8, l, DARK); } }); gate(s, 1, 12.6, 2.4, 2.6); teeth(s, 12, 12.6, 9, 18, 6, d, 5);
  },
};
