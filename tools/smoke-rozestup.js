// Auta do sebe nezajíždějí: délka ve hře = délka 3D modelu, rozestup v koloně i přes roh, překrytí obdélníků aut v Testovacím světě ve 3D.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-rozestup.js [složka na snímky]
const { chromium } = require('playwright'); const OUT = process.argv[2], JEN = process.env.JEN_MERENI;   // JEN_MERENI = jen vypsat překrytí (porovnání se starší verzí)
(async () => {
  const b = await chromium.launch(), bad = [], ok = (c, t) => { if (!c) bad.push(t); }, p = await b.newPage({ viewport: { width: 844, height: 390 } }); p.on('pageerror', e => bad.push(e.message));
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 60000 });
  if (!JEN) {
    const len = await p.evaluate(async () => { const T = await import('/lab/models/trucks3d.js'), B = await import('/lab/models/buses3d.js'), E = await import('/src/eras.js'), K = await import('/src/trucks.js'); return E.VEHICLES.filter(v => ['truck', 'bus', 'minibus'].includes(v.kind)).map(v => [v.id, K.lenOf({ type: v.kind === 'truck' ? 'truck' : 'bus', model: v.id }) * 12, T.TRUCK_LEN[v.id] || B.BUS_LEN[v.id]]).filter(q => q[2] && Math.abs(q[1] - q[2]) > 0.1); });
    ok(!len.length, 'délka ve hře nesedí s 3D modelem: ' + JSON.stringify(len));
  }
  // kamion stojí s poruchou hned za rohem: druhý za ním zastaví ještě před rohem, stejně jako v rovině
  if (!JEN) {
    const g = await p.evaluate(async () => {
      const { state: s } = await import('/src/state.js'), K = await import('/src/trucks.js'), keep = s.trucks, road = s.road.map(r => r.slice()), out = {}; s.paused = true;
      let X = 0, Y = 0; for (let y = 2; y < s.map.length - 8 && !Y; y++) for (let x = 2; x < s.map.length - 8 && !Y; x++) { let free = true; for (let j = 0; j < 7 && free; j++) for (let i = 0; i < 7; i++) if (s.map[y + j][x + i] !== 0 || s.bld[y + j][x + i] || s.road[y + j][x + i] || s.rail[y + j][x + i] || s.bridge[y + j][x + i] || s.hgt[y + j][x + i] !== s.hgt[y][x]) { free = false; break; } if (free) { X = x; Y = y; } }
      out.at = [X, Y]; for (let i = 0; i < 7; i++) s.road[Y][X + i] = s.road[Y + i][X + 6] = 1;
      const mk = (id, x, y, face, path, broken) => ({ id, type: 'truck', model: 'tesla_semi', cargo: 'coal', out: true, x, y, face, path, broken, orders: [], oi: 0, load: 0, wait: 0, v: 0, cond: 100, home: { x: 0, y: 0 }, odo: 0, driven: 0, costs: 0, earned: 0, built: s.day, bat: 1e9 });
      const run = (vx, vy, face) => { const lead = mk(9001, vx, vy, face, [{ x: X + 6, y: Y + 6 }], 1e6), k = mk(9002, X, Y, 0, [...Array(6).keys()].map(i => ({ x: X + 1 + i, y: Y })).concat([...Array(6).keys()].map(i => ({ x: X + 6, y: Y + 1 + i })))); s.trucks = [lead, k]; for (let i = 0; i < 600; i++) K.stepTruck(k); return (Math.abs(k.x - vx) + Math.abs(k.y - vy)) * 12; };
      out.rovne = run(X + 5, Y, 0); out.roh = run(X + 6, Y + 0.5, 1); s.trucks = keep; s.road.forEach((r, y) => r.splice(0, r.length, ...road[y])); s.paused = false; return out; });
    console.log('rozestup kamionů (m mezi středy): ' + JSON.stringify(g)); ok(g.rovne > 12.5 && g.rovne < 20, 'v rovině ' + g.rovne); ok(g.roh > 12.5 && g.roh < 17, 'za rohem ' + g.roh);
  }
  // všechna auta Testovacího světa: kolik dvojic se překrývá (obdélník podle skutečné délky a šířky 2,2 m)
  const r = await p.evaluate(async () => {
    const S = SVET.state, F = SVET.fleet, G = await import('/src/gameLoop.js'), K = await import('/src/trucks.js'), T = await import('/lab/models/trucks3d.js'), B = await import('/lab/models/buses3d.js'); S.paused = true; const seen = new Map(), out = { par: 0, kroku: 0, skrz: 0, ukazky: [] };   // skrz = auto čekalo v koloně přes 800 kroků a hra ho schválně pustila, aby se provoz nezasekl (QUEUE_MAX v trucks.js)
    const car = r => r.n && r.k.out && !r.k.ship && !r.k.air && !r.k.heli && r.k.type !== 'train' && !r.k.sink, L = k => { const id = K.modelOf(k).id; return T.TRUCK_LEN[id] || B.BUS_LEN[id] || 7; };
    const box = r => { const b = r.b, c = Math.cos(b[3]), s = Math.sin(b[3]); return { x: b[0], z: b[2], c, s, l: L(r.k) / 2 - 0.25, w: 1.1 }; };
    const hit = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z; for (const [ux, uz] of [[a.c, a.s], [-a.s, a.c], [b.c, b.s], [-b.s, b.c]]) { const e = q => Math.abs(q.c * ux + q.s * uz) * q.l + Math.abs(-q.s * ux + q.c * uz) * q.w; if (Math.abs(dx * ux + dz * uz) >= e(a) + e(b)) return false; } return true; };
    for (let i = 0; i < 5000; i++) { G.simStep(); F.tick(performance.now()); if (i % 5) continue; const l = F.list.filter(car), q = l.map(box);
      for (let a = 0; a < l.length; a++) for (let c = a + 1; c < l.length; c++) if (Math.abs(q[a].x - q[c].x) < 14 && Math.abs(q[a].z - q[c].z) < 14 && hit(q[a], q[c])) { const A = l[a].k, C = l[c].k; if (Math.max(A.queue || 0, C.queue || 0) >= 800) { out.skrz++; continue; } const id = A.id + '-' + C.id, n = (seen.get(id) || 0) + 1; seen.set(id, n); out.kroku++; if (n === 1) out.ukazky.push([K.modelOf(A).id, K.modelOf(C).id, A.x.toFixed(1), A.y.toFixed(1), C.x.toFixed(1), C.y.toFixed(1), 'f' + A.face + C.face, 'q' + (A.queue || 0) + '/' + (C.queue || 0)].join(' ')); } }
    out.par = seen.size; out.aut = F.list.filter(car).length; S.paused = false; return out; });
  console.log('překrytí v Testovacím světě: ' + JSON.stringify({ ...r, ukazky: r.ukazky.slice(0, 12) }));
  // předjíždění (overtake.js) na prázdné vodorovné silnici: stojící auto, pomalé auto za jízdy, protijedoucí auto má přednost
  if (!JEN) {
    const q = await p.evaluate(async () => {
      const { state: s } = await import('/src/state.js'), K = await import('/src/trucks.js'), n = s.map.length, keep = s.trucks, out = {}; s.paused = true; const g = ['road', 'bld', 'rail', 'bridge', 'tunnel', 'hole', 'cut'].filter(q => s[q]), row = 1, was = g.map(q => s[q][row].slice()); g.forEach(q => s[q][row].fill(0)); s.road[row].fill(1);
      const mk = (id, model, x, dir, o = {}) => ({ id, type: 'truck', model, cargo: 'coal', out: true, x, y: row, face: dir > 0 ? 0 : 2, path: Array.from({ length: dir > 0 ? n - 2 - x : x - 1 }, (_, i) => ({ x: x + dir * (i + 1), y: row })), broken: 0, orders: [], oi: 0, load: 0, wait: 0, v: 0, cond: 100, home: { x: 0, y: 0 }, odo: 0, driven: 0, costs: 0, earned: 0, built: s.day, ...o });
      const touch = (a, b) => Math.abs(a.x - b.x) < (K.lenOf(a) + K.lenOf(b)) / 2 - 0.02 && Math.abs((a.face === 0 ? 1 : -1) * K.laneOf(a) - (b.face === 0 ? 1 : -1) * K.laneOf(b)) < 0.19;
      const run = (l, t) => { s.trucks = l; const r = { nabour: 0, vlevo: 0, stal: 0 }; for (let i = 0; i < t; i++) { for (const k of l) { k.cond = 100; if (k.stuck) k.broken = 1e6; else k.broken = 0; if (k.path.length || k.stuck) K.stepTruck(k); } if (l[0].side > 0.9) r.vlevo++; if (!l[0].v) r.stal++; for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) if (touch(l[a], l[b])) r.nabour++; } r.x = l.map(k => +k.x.toFixed(1)); r.side = l.map(k => k.side || 0); return r; };
      out.stojici = run([mk(9001, 'tatra_815', 5, 1), mk(9002, 'tesla_semi', 14, 1, { stuck: 1 })], 400);
      out.pomale = run([mk(9001, 'tatra_815', 5, 1), mk(9002, 'praga_l', 9, 1)], 500);
      out.rada = run([mk(9001, 'tatra_815', 5, 1), mk(9002, 'praga_l', 14, 1, { stuck: 1 }), mk(9003, 'praga_l', 15, 1, { stuck: 1 })], 400);
      out.proti = run([mk(9001, 'tatra_815', 5, 1), mk(9002, 'tesla_semi', 14, 1, { stuck: 1 }), mk(9003, 'praga_l', 24, -1)], 600);
      out.stejne = run([mk(9001, 'tatra_815', 5, 1), mk(9002, 'tatra_148', 8, 1)], 400);
      out.otoceni = run([mk(9001, 'tatra_815', 20, 1, { path: Array.from({ length: 14 }, (_, i) => ({ x: 19 - i, y: row })) }), mk(9002, 'tesla_semi', 20, 1, { stuck: 1, side: 1 })], 400);   // konečná: vedle v druhém pruhu stojí kamion
      s.trucks = keep; g.forEach((q, i) => { s[q][row] = was[i]; }); s.paused = false; return out; });
    console.log('předjíždění: ' + JSON.stringify(q)); for (const [n, r] of Object.entries(q)) ok(!r.nabour, n + ': auta se překryla ' + r.nabour + '×');
    for (const n of ['stojici', 'pomale', 'rada', 'proti']) ok(q[n].vlevo > 5 && q[n].x[0] > Math.max(...q[n].x.slice(1, n === 'proti' ? 2 : 9)) && !q[n].side[0], n + ': nepředjel nebo se nezařadil'); ok(q.otoceni.x[0] < 7 && q.otoceni.vlevo > 5 && !q.otoceni.side[0], 'otoceni: neodjel z konečné nebo se nezařadil'); ok(q.proti.stal > 5, 'nepočkal na protijedoucí auto'); ok(!q.stejne.vlevo, 'předjíždí auto skoro stejně rychlé');
  }
  if (OUT) { await p.evaluate(async () => { const S = SVET.state, { stepTruck } = await import('/src/trucks.js'), mk = (id, model, type, x, path, broken) => ({ id, type, model, cargo: type === 'truck' ? 'wood' : null, out: true, x, y: 14, face: 0, path, broken, orders: [], oi: 0, load: 0, wait: 0, v: 0, cond: 100, home: { x: 0, y: 0 }, odo: 0, driven: 0, costs: 0, earned: 0, built: S.day }); S.paused = true; const l = [mk(9001, 'citaro', 'bus', 36, [{ x: 40, y: 14 }], 1e6), mk(9002, 'tesla_semi', 'truck', 32, [33, 34, 35, 36, 37, 38].map(x => ({ x, y: 14 })), 0)]; S.trucks = S.trucks.filter(k => Math.abs(k.y - 14) > 1).concat(l); for (let i = 0; i < 600; i++) stepTruck(l[1]); SVET.rig.look(35, 14, 26, 1.2, 0.35, true); }); await p.waitForTimeout(3000); await p.screenshot({ path: OUT + '/rozestup.png' }); }
  if (!JEN) ok(r.kroku < 120 && r.aut > 15, 'auta se překrývají ' + r.kroku + '× (před opravou 679×)');
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: rozestupy aut'); process.exit(bad.length ? 1 : 0);
})();
