// Konce slepých ulic ve městech zůstávají volné: v nových mapách i po dlouhém růstu města; ulice se pak dá prodloužit. Město, které se nevejde, nesmaže nic sousedům.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-ulice.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), bad = [], ok = (c, t, v) => { if (!c) bad.push(t); console.log((c ? 'ok    ' : 'CHYBA ') + t + ' ' + JSON.stringify(v)); }; p.on('pageerror', e => bad.push(e.message));
  await p.goto('http://localhost:8765/tools/' + 'smoke-ulice.js'); const r = await p.evaluate(async () => {
    const { state: S } = await import('/src/state.js'), G = await import('/src/generation.js'), C = await import('/src/config.js'), W = await import('/src/world.js'), Gr = await import('/src/growth.js'), out = [];
    const ends = () => { let n = 0, house = 0, sum = 0; for (let y = 1; y < C.NY - 1; y++) for (let x = 1; x < C.N - 1; x++) { if (S.bld[y][x] === C.B.HOUSE) sum++; if (S.road[y][x] || !W.streetEnd(x, y)) continue; n++; if (S.bld[y][x] === C.B.HOUSE) house++; } return { koncu: n, zastavenych: house, domu: sum }; };
    for (const [seed, terrain] of [[11, 'plain'], [12, 'hills'], [13, 'hills']]) {
      G.generateWorld(seed, terrain, 'many'); const a = ends(), t0 = S.towns.map(t => t.houses); let day = S.day; for (const t of S.towns) t.gp = 0;
      for (let i = 0; i < 400; i++) { S.day = ++day; for (const t of S.towns) { t.gp = 1; for (const k of ['pax', 'mail', 'goods', 'beer', 'food', 'planks', 'brick']) t.got[k] = 50; } Gr.dailyGrowth(); }
      out.push({ mapa: a, poRustu: ends(), rostlo: S.towns.reduce((s, t, i) => s + t.houses - t0[i], 0) });
    }
    // město, které se nevešlo (žádný dům), po sobě uklidí jen svoje věci: soused o pár polí vedle zůstane celý
    const T = await import('/src/towns.js'), K = ['bld', 'org', 'house', 'hyr', 'road', 'map', 'stock', 'hgt', 'sights'], snap = () => JSON.stringify(K.map(k => S[k])); G.generateWorld(11, 'plain', 'few'); const t = S.towns.find(q => q.houses > 5), was = snap(); let tried = 0, changed = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = t.r + 5, x = t.x + dx * d, y = t.y + dy * d; if (!W.inMap(x, y) || S.bld[y][x] || S.map[y][x] === C.T.WATER) continue; const R = T.buildTown(99, 'Zkouška', 0, x, y, () => 0.99999, { plan: 2 }); if (R) { changed += 100; break; } tried++; if (snap() !== was) changed++; }
    return { out, nic: { tried, changed } };
  });
  ok(r.nic.tried > 1 && !r.nic.changed, 'nepovedené město nesmaže kus souseda', r.nic);
  r.out.forEach((q, i) => { ok(q.mapa.zastavenych === 0 && q.mapa.domu > 40, 'mapa ' + i + ': konce ulic volné', q.mapa); ok(q.rostlo > 20 && q.poRustu.zastavenych <= Math.ceil(q.poRustu.koncu * 0.1), 'mapa ' + i + ': po růstu', [q.poRustu, q.rostlo]); });
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: konce ulic'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
