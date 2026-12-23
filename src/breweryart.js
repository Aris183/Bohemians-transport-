// Kresba chmelnice, pivovaru a vinohradu pro factoryart.js (rozměry v metrech, 1 pole = 12 m). Pomůcky K kreslí 2D obrázek i tělesa pro Test 3D.
// Chmel a réva se mění podle ročního období (seasons.js): zjara nízké, v létě plné, na podzim barevné, v zimě zůstanou jen tyče s dráty a holé keře.
import { look } from './seasons.js';

const HOP = { spring: 1, summer: 3, aut1: 3 };                                         // jinak 0 = sklizeno
const VINE = { spring: 'a', summer: 'b', aut1: 'c', aut2: 'd', aut3: 'e' };             // jinak '0' = holé keře
export const hopStage = () => HOP[look.leaf] || 0, vineStage = () => VINE[look.leaf] || '0';
export const VINE_COL = { a: ['#7fa64a', '#a5c667'], b: ['#4f7d33', '#7ba64c'], c: ['#8c9238', '#b9b455'], d: ['#b0702c', '#d6a044'], e: ['#8a5a34', '#b0804a'] };

export function breweryArt(K) {
  const { proj, seg, block, gable, hip, lean, cyl, cone, stack, beam, area, ruts, fence, bush, lamp, drum, sack, crate, cart, rect, win, wins, gate, plinth, cornice, floor, smoke, step } = K, draw = () => K.mode() === 'draw';
  // jedna rostlina: štíhlý trs listí od země do výšky h (v = 0 až 1 náhoda)
  const plant = (x, y, h, r, [dark, light], v) => {
    const kit = K.kit(); if (kit) return kit.cone(x, y, 0, h, r * 1.3, v > 0.5 ? dark : light); const g = K.g(), [a, b] = proj(x, y, 0), [, t] = proj(x, y, h), w = r * 1.9;
    for (const [c, q, o] of [[dark, 1, 0], [light, 0.55, -0.35]]) { g.fillStyle = c; g.beginPath(); g.moveTo(a - w * q + o * w, b); g.quadraticCurveTo(a - w * q * 1.25 + o * w, (b + t) / 2 + v, a - w * 0.35 * q + o * w, t); g.lineTo(a + w * 0.35 * q + o * w, t + 0.4); g.quadraticCurveTo(a + w * q * 1.25 + o * w, (b + t) / 2 - v, a + w * q + o * w, b); g.fill(); }
  };
  const barrel = (x, y, z = 0) => drum(x, y, z, '#9a6a3c');
  const barrels = (n, x, y, per) => { for (let i = 0; i < n; i++) { const c = i % per, r = Math.floor(i / per); barrel(x + c * 1.15 + (r % 2 ? 0.3 : 0), y + r * 1.05); } };

  const hopyard = {
    up: 24, right: 8,
    ground() { area(1.2, 13.4, 33.6, 21.6, 'dirt', 0.95); area(19, 2, 14, 11.4, 'gravel', 0.7); ruts([[35, 12.2], [26, 11.6], [18, 12.4]], 1.3); },
    body(lv) {
      // sušárna chmele: zděný dům s vysokou střechou a dvěma větracími komíny
      block(3, 2.4, 15, 8.4, 0, 6.2, 'brick', null, { l: (L, h) => { plinth(L, 0.8, '#8f8779'); wins(4, L, 3.6, 0.9, 1.2, { sur: '#d8cdb4', nx: 2, ny: 2 }); gate(6, 0, 2.8, 3, '#5b4630', { sur: '#d8cdb4' }); cornice(L, h - 0.4, '#d8cdb4', 0.3); }, r: (L, h) => { plinth(L, 0.8, '#8f8779'); wins(2, L, 1.4, 1, 1.3, { sur: '#d8cdb4', nx: 2, ny: 2 }); wins(2, L, 3.8, 0.9, 1.1, { sur: '#d8cdb4', nx: 2, ny: 2 }); cornice(L, h - 0.4, '#d8cdb4', 0.3); } });
      gable(3, 2.4, 15, 8.4, 6.2, 5.2, 'x', 'tiles', 'brick', { ov: 0.5, e: 0.4, gable: D => { win(D / 2 - 0.5, 1.6, 1, 1.4, { sur: '#d8cdb4', sill: null }); } });
      for (const x of [6.4, 13]) { block(x, 5.6, 1.7, 1.9, 11, 1.6, '#8a6a4a', null); gable(x, 5.6, 1.7, 1.9, 12.6, 0.8, 'x', 'slate', '#8a6a4a', { ov: 0.3, e: 0.25 }); }
      if (lv >= 2) { block(20.4, 3, 10.6, 6.6, 0, 3.8, 'planksV', null, { l: L => { gate(L / 2 - 1.7, 0, 3.4, 3.2, '#6a4a30', { sur: null }); } }); gable(20.4, 3, 10.6, 6.6, 3.8, 2.8, 'x', 'slate', 'planksV', { ov: 0.6, e: 0.5 }); }   // česačka
      else cart(24, 7);
      if (lv >= 3) { cyl(33.4, 9.8, 0, 6.6, 1.5, 1.5, '#aab2b4', { rows: 1.1 }); cone(33.4, 9.8, 6.6, 1.1, 1.7, '#7f8b8f', { ribs: 8 }); }
      bush(2.2, 12, 0.7);
      // nádrž na zalévání
      cyl(20.4, 12, 0, 1.3, 1.1, 1.1, '#7f939c', { rows: 0.5, top: '#4a88ac' });
    },
    // konstrukce i rostliny patří k sobě (řádek po řádku odzadu), proto jsou v obrázku podle období
    stock: m => {
      const st = hopStage(), n = step(m.hops, 300, 6), o = [['h' + st, [1.4, 14, 33.2, 21, 8], () => {
        const H = 6.4, X0 = 2.2, X1 = 33.8, green = [['#47702c', '#7a9f42'], ['#527c33', '#88ad4e']];
        for (let r = 0; r < 6; r++) { const y = 15 + r * 3.8;
          if (!draw()) { if (st) block(X0, y - 0.3, X1 - X0, 0.6, 0, st === 1 ? 2 : H, '#47702c'); else for (let x = X0; x <= X1; x += 7.9) beam([x, y, 0], [x, y, H], '#6b4e34', 0.2); continue; }
          for (let i = 0; i <= 4; i++) beam([X0 + i * 7.9, y, 0], [X0 + i * 7.9, y, H + 0.4], '#6b5138', 0.3);
          if (st) for (let i = 0; i < 26; i++) { const v = (Math.sin(r * 37.7 + i * 12.9) + 1) / 2, x = X0 + 0.5 + i * 1.22; plant(x, y, st === 1 ? 1.6 + v * 1.4 : H - 0.5 + v * 0.7, st === 1 ? 0.26 : 0.52, green[i % 2], v); }
          else if (!K.kit()) for (let i = 0; i < 26; i++) { const [a, b] = proj(X0 + 0.5 + i * 1.22, y, 0); seg([a, b], [a, b - 0.7], '#6a5a34', 0.5); }
          seg(proj(X0, y, H), proj(X1, y, H), 'rgba(52,48,44,.8)', 0.22); if (r < 5) for (let i = 0; i <= 4; i++) seg(proj(X0 + i * 7.9, y, H), proj(X0 + i * 7.9, y + 3.8, H), 'rgba(52,48,44,.7)', 0.2);
        }
        for (const [x, d] of [[X0, -1], [X1, 1]]) for (let r = 0; r < 6; r++) seg(proj(x, 15 + r * 3.8, H), proj(x + d * 0.9, 15 + r * 3.8, 0), 'rgba(52,48,44,.6)', 0.18);
      }]];
      if (n) o.push(['s' + n, [22.6, 10.4, 9, 2.6, 2], () => { for (let i = 0; i < n; i++) sack(23.2 + i * 1.3, 11.4 + (i % 2) * 0.5, 0, '#a9a866'); }]);
      return o;
    },
    anim(ctx, m, now) { if (m.work > 0) smoke(ctx, 7.2, 6.4, 13.4, now, { a: 0.4, r: 0.9, rise: 10, n: 5, speed: 0.12 }); },
  };

  const arch = { arch: 0.55, sur: '#e8dfc8', nx: 3, ny: 4 };
  const brewery = {
    up: 44, right: 14,
    ground() { area(1.6, 1.6, 44.8, 44.8, 'cobble', 0.95); ruts([[46, 34], [32, 33], [20, 36]], 1.6); },
    body(lv) {
      // varna: vysoká okna, za kterými se lesknou měděné kádě
      block(3, 3, 21, 12, 0, 11, 'plaster', null, { l: (L, h) => { plinth(L, 1.1, '#8b8478'); for (let i = 0; i < 4; i++) { const a = 1.6 + i * 4.8; rect(a, 1.8, 3, 5.4, '#2c3436'); rect(a + 0.4, 1.8, 2.2, 2, '#b8703a'); rect(a + 0.7, 2.2, 0.5, 1.5, '#e8a868'); win(a, 1.8, 3, 5.4, { ...arch, glass: 'rgba(120,150,160,.35)' }); } wins(8, L, 8.4, 0.9, 1.3, { sur: '#e8dfc8', nx: 2, ny: 2 }); cornice(L, h - 0.5, '#d9c9a2'); cornice(L, 7.7, '#d9c9a2', 0.25); }, r: (L, h) => { plinth(L, 1.1, '#8b8478'); gate(1.4, 0, 3, 3.6, '#4f5f4a', { sur: '#e8dfc8', arch: 0.6 }); wins(1, L, 1.8, 3, 5.4, { ...arch, from: 6 }); wins(4, L, 8.4, 0.9, 1.3, { sur: '#e8dfc8', nx: 2, ny: 2 }); cornice(L, h - 0.5, '#d9c9a2'); cornice(L, 7.7, '#d9c9a2', 0.25); } });
      gable(3, 3, 21, 12, 11, 5.4, 'x', 'tiles', 'plaster', { ov: 0.6, e: 0.4, gable: D => { win(D / 2 - 0.7, 1.2, 1.4, 1.9, { sur: '#e8dfc8', arch: 0.4 }); } });
      for (const x of [8, 17]) { cyl(x, 9, 15.6, 1.6, 0.75, 0.75, '#b8703a', { top: null }); cone(x, 9, 17.2, 1.1, 1.2, '#8d5a34'); }   // parníky varny
      // sladovna s hvozdem (jehlancová střecha a otočný kouřovod)
      block(27, 3, 9, 9, 0, 13, 'brick', null, { l: (L, h) => { plinth(L, 1, '#8b8478'); for (const b of [2, 5.4, 8.8]) wins(3, L, b, 1, 1.5, { sur: '#e0d4b8', nx: 2, ny: 2 }); cornice(L, h - 0.5, '#d9c9a2'); }, r: (L, h) => { plinth(L, 1, '#8b8478'); for (const b of [2, 5.4, 8.8]) wins(3, L, b, 1, 1.5, { sur: '#e0d4b8', nx: 2, ny: 2 }); cornice(L, h - 0.5, '#d9c9a2'); } });
      hip(27, 3, 9, 9, 13, 6.4, 'slate', 0.5, 0); cyl(31.5, 7.5, 18.2, 1.8, 0.8, 0.8, '#c9c4b4', { top: null }); cone(31.5, 7.5, 20, 1.5, 1.2, '#6c767a');
      stack(41, 8, 27, 1.35);
      // ležácký sklep a stáčírna s rampou
      block(3, 19, 16, 9, 0, 5, 'plaster', null, { l: (L, h) => { plinth(L, 0.9, '#8b8478'); [1.4, 6.2, 11].forEach(a => gate(a, 0.9, 3, 3, '#5b4630', { sur: '#e8dfc8', arch: 0.6 })); cornice(L, h - 0.4, '#d9c9a2', 0.3); }, r: (L, h) => { plinth(L, 0.9, '#8b8478'); wins(3, L, 1.8, 1.1, 1.5, { sur: '#e8dfc8', nx: 2, ny: 2 }); cornice(L, h - 0.4, '#d9c9a2', 0.3); } });
      gable(3, 19, 16, 9, 5, 3.6, 'x', 'tiles', 'plaster', { ov: 0.6, e: 0.4 }); block(3, 28, 16, 2.4, 0, 0.9, 'stone', '#b9b2a2');
      if (lv >= 2) for (let i = 0; i < 4; i++) { const x = 24.6 + i * 4.6; cyl(x, 20, 1.4, 9, 1.9, 1.9, '#c3cbce', { rows: 1.5 }); cone(x, 20, 10.4, 1, 2, '#9fabb0'); if (draw()) [[-1.2, 1.2], [1.2, 1.2]].forEach(([a, b]) => beam([x + a, 20 + b, 0], [x + a, 20 + b, 1.6], '#6d7679', 0.3)); }   // ocelové kvasné nádrže
      if (lv >= 3) { block(27, 27, 17, 8, 0, 6, 'brick', null, { l: (L, h) => { plinth(L, 0.9, '#8b8478'); wins(5, L, 1.8, 1.6, 2.6, { arch: 0.4, sur: '#e0d4b8', nx: 2, ny: 3 }); cornice(L, h - 0.4, '#d9c9a2', 0.3); }, r: (L, h) => { gate(2.4, 0, 3.2, 3.6, '#4f5f4a', { sur: '#e0d4b8' }); cornice(L, h - 0.4, '#d9c9a2', 0.3); } }); gable(27, 27, 17, 8, 6, 3, 'x', 'slate', 'brick', { ov: 0.5, e: 0.4 }); }
      cart(25, 39); lamp(45, 24); lamp(21, 34); fence(2, 46, 26, 'x', { h: 1.5, c: '#7d6a52' }); bush(44, 44, 1.2); bush(4, 43.6, 1);
    },
    stock: m => {
      const b = step(m.beer, 300, 24), h = step(m.hops, 300, 6), z = step(m.grain, 300, 6), o = [];
      if (b) o.push(['b' + b, [5, 33.6, 11, 6, 1.4], () => barrels(b, 5.8, 34.4, 8)]);
      if (h) o.push(['h' + h, [32, 37.6, 9, 2, 1.4], () => { for (let i = 0; i < h; i++) sack(32.8 + i * 1.35, 38.6, 0, '#a9a866'); }]);
      if (z) o.push(['z' + z, [32, 41, 9, 2, 1.4], () => { for (let i = 0; i < z; i++) sack(32.8 + i * 1.35, 42, 0); }]);
      return o;
    },
    anim(ctx, m, now) { const f = m.work > 0 ? 1 : 0.25; smoke(ctx, 41, 8, 27.6, now, { a: 0.7 * f, r: 1.6, rise: 24, n: 7 }); if (m.work > 0) [8, 17].forEach(x => smoke(ctx, x, 9, 18.4, now, { col: '240,241,240', a: 0.7, r: 1.2, rise: 14, n: 5, speed: 0.14 })); },
  };

  const vineyard = {
    up: 12, right: 8,
    ground() { area(1.4, 11, 33.2, 23.8, 'dirt', 0.75); area(1.4, 11, 33.2, 23.8, 'grass', 0.35); area(15, 6, 19, 5, 'gravel', 0.75); ruts([[35, 9], [26, 8.6], [16, 9]], 1.2); },
    body(lv) {
      // lisovna: bílý domek s modrou podezdívkou, vedle sklep zakrytý hlínou
      const blue = L => { rect(0, 0, L, 0.9, '#3f6fa3'); };
      block(3, 2, 9, 6.4, 0, 3.6, 'white', null, { l: L => { blue(L); gate(3.4, 0, 2.2, 2.7, '#5b4630', { sur: '#3f6fa3', arch: 0.7 }); wins(1, L, 1.4, 0.9, 1.1, { to: 3.2, nx: 2, ny: 2 }); wins(1, L, 1.4, 0.9, 1.1, { from: 6, nx: 2, ny: 2 }); }, r: L => { blue(L); wins(2, L, 1.4, 0.9, 1.1, { nx: 2, ny: 2 }); } });
      gable(3, 2, 9, 6.4, 3.6, 3.2, 'x', 'tiles', 'white', { ov: 0.5, e: 0.4, gable: D => win(D / 2 - 0.4, 0.8, 0.8, 0.9, { sill: null }) });
      const cellar = x => { block(x, 2.6, 6, 5, 0, 2.7, 'stone', '#6d9a4c', { l: L => { rect(0, 0, L, 2.7, '#ece6d8'); blue(L); gate(L / 2 - 1.1, 0, 2.2, 2.2, '#5b4630', { sur: '#3f6fa3', arch: 0.8 }); } }); gable(x, 2.6, 6, 5, 2.7, 1.5, 'y', '#6d9a4c', '#ece6d8', { ov: 0.1, e: 0, verge: '#ece6d8' }); };
      cellar(13.4); if (lv >= 2) cellar(20.6); if (lv >= 3) cellar(27.8); bush(33.4, 4, 1);
    },
    stock: m => {
      const st = vineStage(), n = step(m.wine, 300, 10), o = [['v' + st, [1.8, 11.4, 32.6, 23.4, 2.4], () => {
        for (let r = 0; r < 10; r++) { const y = 12.6 + r * 2.35, X0 = 2.4, L = 31.2;
          if (!draw()) { block(X0, y - 0.25, L, 0.5, 0, st === '0' ? 0.9 : 1.7, '#4f7d33'); continue; }
          for (let i = 0; i <= 6; i++) beam([X0 + i * 5.2, y, 0], [X0 + i * 5.2, y, 1.9], '#8a7458', 0.17);
          for (let i = 0; i < 26; i++) { const x = X0 + 0.5 + i * 1.2, v = (Math.sin(r * 21.3 + i * 7.7) + 1) / 2; if (st === '0') { const [a, b] = proj(x, y, 0), c = '#5a4636'; seg(proj(x, y, 0), proj(x, y, 0.9), c, 0.45); if (!K.kit()) { seg([a, b - 1.5], [a - 1, b - 2.2 - v], c, 0.25); seg([a, b - 1.5], [a + 1, b - 1.8 - v], c, 0.25); } } else plant(x, y, 1.45 + v * 0.45, st === 'e' ? 0.42 : 0.58, VINE_COL[st], v); }
          seg(proj(X0, y, 1.7), proj(X0 + L, y, 1.7), 'rgba(70,64,58,.55)', 0.13);
        }
      }]];
      if (n) o.push(['w' + n, [14.4, 8.6, 13, 2.4, 1.4], () => barrels(n, 15.2, 9.2, 10)]);
      return o;
    },
  };
  return { hopyard, brewery, vineyard };
}
