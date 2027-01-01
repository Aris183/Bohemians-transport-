// Svahy, tunely a depa: tah přes šikmý svah nikdy nemá schod, tunel podjede silnici, kolej i dům, hra ukáže, kde se přerušila cesta, a vozidlo vyjíždí z depa vraty.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-svahy2.js [složka]   (do složky uloží snímky; bez prohlížeče jen pravidla: SIM=1)
const path = require('path'), scenar = require('./svahy-scenar.js'), OUT = process.argv[2], bad = [], ok = (c, t, v) => { if (!c) bad.push(t + (v === undefined ? '' : ': ' + JSON.stringify(v))); };
const done = () => { console.log(bad.length ? 'CHYBA svahy2: ' + bad.join('; ') : 'OK: svahy, tunely pod vším, přerušená cesta a výjezd z depa'); process.exit(bad.length ? 1 : 0); };
(async () => {
  // 1) pravidla bez prohlížeče
  globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
  const I = m => import('file://' + path.join(__dirname, '../src', m + '.js')), { state } = await I('state'), G = await I('generation'), { healAll } = await I('roadslope'); await I('gameLoop');
  const fresh = (seed, ...a) => { G.generateWorld(seed, ...a); state.paused = true; Object.assign(state, { money: 1e7, day: 170, startYear: 1950 }); }; fresh(5, 'flat', 'none');
  const r = await scenar(I, 20, 20); bad.push(...r.bad); console.log('tahů přes šikmé svahy: ' + Object.keys(r.forms).length + ', nenavázalo: ' + JSON.stringify(r.apart || []) + ', jízda: ' + JSON.stringify(r.jizda));
  for (const seed of [1, 2, 3]) { fresh(seed, 'mountains', 'many'); const h = healAll(); ok(!h.found, 'nová mapa ' + seed + ' má schody v ulicích', h); }
  if (process.env.SIM) done();
  // 2) totéž ve 3D světě
  const { chromium } = require('playwright'), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 800, height: 360 } }); p.on('pageerror', e => bad.push(e.message)); p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && bad.push(m.text().slice(0, 300)));
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 120000 });
  await p.evaluate(src => { window.scenar = (0, eval)('(() => { const module = {}; ' + src + '; return module.exports; })()'); }, require('fs').readFileSync(path.join(__dirname, 'svahy-scenar.js'), 'utf8'));
  const q = await p.evaluate(async () => {
    const I = m => import('/src/' + m + '.js'), { state: s } = await I('state'), Bu = await I('buildings'), T = await I('trucks'), W = await I('world'); window.I = I; window.s = s; s.paused = true; s.trucks = []; (await I('generation')).generateWorld(5, 'flat', 'none'); Object.assign(s, { dams: null, walls: null, money: 1e7, day: 170, startYear: 1950, paused: true });
    const X = 40, Y = 40, r = await scenar(I, X, Y, false), L = (m, a, c, d, e) => Bu.commitLine(m, { x: X + a, y: Y + c }, { x: X + d, y: Y + e }), put = (m, x, y) => { Bu.startGhost(m, { x: X + x, y: Y + y }); return Bu.confirmGhost(); };
    // vedle: šikmý svah se silnicí, kolejí a napojením; depa a zastávka u cesty na rovině
    for (let y = Y + 1; y < Y + 26; y++) for (let x = X - 30; x < X - 1; x++) { s.hgt[y][x] = Math.max(0, Math.min(2, Math.floor((x - X + 30 + y - Y - 16) / 2))); } W.heightsChanged(); L('road', -28, 8, -6, 8); L('rail', -28, 11, -6, 11); L('road', -14, 20, -14, 9); L('rail', -28, 14, -6, 14);
    put('depot', 4, 5); put('railDepot', 5, 10); put('station', 16, 7); s.redraw = true; const near = s.depots.slice(-2), n = s.trucks.length; T.buyBus(near[0]); T.buyTrain(near[1], 2, ['pax', 'pax']); window.V = s.trucks.slice(n); return { bad: r.bad, d: s.depots.map(d => [d.x - X, d.y - Y, d.face]), st: s.stations.map(t => [t.x - X, t.y - Y, t.kind]), v: V.length };
  }); bad.push(...q.bad); ok(q.v === 2, 'vozidla pro snímky', q); console.log(JSON.stringify(q));
  const X = 40, Y = 40, snap = async (n, x, y, d, a, t) => { await p.evaluate(c => SVET.rig.look(...c, true), [X + x, Y + y, d, a, t]); await p.waitForTimeout(2500); if (OUT) await p.screenshot({ path: OUT + '/svahy2-' + n + '.png' }); };
  await snap('svah-a', -17, 11, 170, 0.6, 0.7); await snap('svah-b', -17, 9, 80, 0.2, 0.45); await snap('tunel-a', 9, 8, 120, -1.2, 0.6); await snap('tunel-b', 8, 6.5, 50, -1.57, 0.35); await snap('tunel-c', 14, 8, 70, 1.4, 0.4);
  // výjezd z depa: v každém kroku je vidět jen část vozu před vraty
  const G3 = await p.evaluate(async () => { const g = await import('/lab/world3d/gates.js'), T = await I('trucks'), o = [], cut = [0, 0]; V.forEach(k => T.dispatchTruck(k)); let cuts = 0, hid = 0; for (const [x, yaw, len] of [[0, 0, 10], [0, 0, 7], [3, 0, 10], [-9, 0, 14], [30, 0, 10], [0, Math.PI, 10]]) { const vis = g.gateCut({ x: 0, z: 0, nx: 1, nz: 0 }, x, 0, yaw, len, cut); o.push([vis, cut[0], +cut[1].toFixed(2)]); } return o; });
  ok(JSON.stringify(G3) === '[[true,1,4.3],[false,0,0],[true,1,1.3],[false,0,0],[true,0,0],[true,-1,-4.3]]', 'řez v rovině vrat', G3);
  const step = n => p.evaluate(async n => { const T = await I('trucks'); for (let i = 0; i < n; i++) V.forEach(k => T.stepTruck(k)); SVET.fleet.tick(performance.now()); return V.map(k => [k.x - 40, k.y - 40, k.out]); }, n);
  await snap('depo-0', 4.5, 7.5, 55, 0.6, 0.6); for (let i = 1; i <= 4; i++) { console.log(JSON.stringify(await step(i < 3 ? 14 : 30))); await snap('depo-' + i, 4.5, 7.5, 55, 0.6, 0.6); }
  await b.close(); done();
})();
