// Podoba mostů: jediný popis konstrukce pro pohled shora (renderer.js) i z kabiny (cabview.js), aby byl most v obou stejný.
// Rozměry jsou v polích (1 pole = 12 m), výška h se měří od mostovky v místě ref (poloha podél pole 0 až 1).
export const DECK = { 1: [166, 124, 74], 2: [138, 146, 154], 3: [201, 198, 188], 4: [172, 160, 136], 5: [190, 188, 180] };   // barva mostovky: dřevo, ocel, beton (zavěšený), kámen, beton (oblouk)
export const PIER = { 1: [74, 50, 32], 2: [143, 138, 128], 3: [226, 221, 208], 4: [160, 144, 114], 5: [206, 202, 190] };
const cache = new Map(), PYLON = 1.5;
// Jedno pole mostu: { side: čáry jedné strany (druhá je zrcadlově), over: příčníky nad mostem }, čára = [t0, l0, h0, ref0, t1, l1, h1, ref1, tloušťka, barva].
// type = 1 dřevěný, 2 ocelový, 3 zavěšený, 4 kamenný, 5 betonový obloukový (oblouky kreslí jen 3D svět, ways.js); i = kolikáté pole mostu z len.
export function bridgeParts(type, i, len) {
  const key = type * 1e6 + len * 1000 + i; let r = cache.get(key); if (r) return r;
  const side = [], over = [], first = i === 0, last = i === len - 1, L = 0.35, on = (a, h0, b, h1, w, col) => side.push([a, L, h0, a, b, L, h1, b, w, col]);
  if (type === 1) for (let t = 0; t < 1; t += 0.25) {   // dřevěné zábradlí
    on(t, 0, t, 0.17, 0.028, [104, 70, 40]); [0.09, 0.165].forEach(h => on(t, h, t + 0.25, h, 0.022, [126, 88, 52]));
  } else if (type === 2) {   // ocelová příhradovina s příčníky nad mostem, na koncích zkosená
    const H = 0.62, up = t => first && t < 0.5 ? H * t * 2 : last && t > 0.5 ? H * (1 - t) * 2 : H, c = [70, 112, 154], c2 = [88, 132, 172];
    [0, 0.5].forEach(t => {
      on(t, 0, t, up(t), 0.03, c); on(t, up(t), t + 0.5, up(t + 0.5), 0.045, c2); on(t, t ? up(t) : 0, t + 0.5, t ? 0 : up(t + 0.5), 0.024, c); on(t, 0.12, t + 0.5, 0.12, 0.016, [150, 160, 168]);
      if (up(t) > H * 0.9) over.push([t, -L, up(t), t, t, L, up(t), t, 0.035, c]);
    });
  } else if (type > 3) {   // kamenný a betonový: zábradlí (u kamenného plná zídka)
    const c = type === 4 ? [160, 144, 114] : [206, 202, 190]; for (let t = 0; t < 1; t += 0.25) { on(t, 0.1, t + 0.25, 0.1, type === 4 ? 0.075 : 0.022, c); if (type === 5) on(t, 0, t, 0.1, 0.02, c); }
  } else {   // zavěšený: pylony na koncích, prověšená lana, závěsy a zábradlí; výška lan se měří od středu pole (ref 0,5)
    const cab = t => { const q = 2 * (i + t) / len - 1; return 0.2 + (PYLON - 0.2) * q * q; }, c = PIER[3];
    for (let t = 0; t < 1; t += 0.25) { side.push([t, L, cab(t), 0.5, t + 0.25, L, cab(t + 0.25), 0.5, 0.02, [240, 240, 236]], [t, L, 0, t, t, L, cab(t), 0.5, 0.007, [214, 214, 210]]); on(t, 0.13, t + 0.25, 0.13, 0.018, [170, 170, 166]); }
    [first && 0.15, last && 0.85].forEach(t => { if (!t) return; side.push([t, L, 0, t, t, L, PYLON, 0.5, 0.08, c]); over.push([t, -L, PYLON - 0.1, 0.5, t, L, PYLON - 0.1, 0.5, 0.07, c], [t, -L, 0.68, 0.5, t, L, 0.68, 0.5, 0.06, c]); });
  }
  cache.set(key, r = { side, over }); return r;
}
