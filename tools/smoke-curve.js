// Kolejové oblouky: tah prstem „za roh“ položí rovně – šikmo – rovně, přímý a šikmý tah zůstává jako dřív; kolejnice i vlaky jedou po stejné kružnici.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-curve.js [složka/]   (do složky uloží snímky)
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(), bad = [], ok = (c, t) => { if (!c) bad.push(t); };
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: OUT ? 2 : 1, hasTouch: true }), p = await ctx.newPage(); p.on('pageerror', e => bad.push(e.message));
  await p.goto('http://localhost:' + (process.env.PORT || 8765) + '/?2d'); await p.waitForTimeout(300);
  await p.evaluate(async () => {
    const M = n => import('/src/' + n + '.js'); Object.assign(window, { M, s: (await M('state')).state, B: await M('buildings'), C: await M('curves'), T: await M('trucks'), L: await M('gameLoop') }); const { cam } = await M('camera');
    (await M('settings')).settings.trains3d = false;
    (await M('main')).startNew({ size: 64, terrain: 'flat', towns: 'none' }); await new Promise(r => setTimeout(r, 500));
    s.money = 1e6; s.startYear = 1950; for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { s.map[y][x] = 0; s.bld[y][x] = 0; s.stock[y][x] = 0; } s.hgt.forEach(r => r.fill(0)); Object.keys(s.inds).forEach(k => { s.inds[k] = []; }); s.redraw = true;
    window.look = (x, y, z) => { cam.z = z; cam.x = 340 - (x - y) * 16 * z; cam.y = 180 - (x + y + 1) * 8 * z; s.redraw = true; };
    window.at = (x, y) => [(x - y) * 16 * cam.z + cam.x, (x + y + 1) * 8 * cam.z + cam.y];   // střed pole na obrazovce
    window.tiles = () => { let n = 0, d = 0; s.rail.forEach((r, y) => r.forEach((v, x) => { if (v) n++; if (s.dg[y][x]) d++; })); return [n, d]; };
  });
  const cdp = await ctx.newCDPSession(p);
  const drag = async (pts, mode = 'rail') => {   // skutečný dotyk po lomené čáře přes dané středy polí
    await p.evaluate(m => { s.mode = m; }, mode); const q = await p.evaluate(l => l.map(t => at(...t)), pts), to = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await to('touchStart', ...q[0]);
    for (let i = 1; i < q.length; i++) for (let k = 1; k <= 8; k++) await to('touchMove', q[i - 1][0] + (q[i][0] - q[i - 1][0]) * k / 8, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * k / 8);
    await p.waitForTimeout(80); const plan = await p.evaluate(() => s.line && { cost: s.line.cost, ok: s.line.ok, n: s.line.tiles.length, curve: s.line.curve, corner: s.line.corner }), m0 = await p.evaluate(() => s.money);
    await to('touchEnd'); await p.waitForTimeout(60); return { plan, paid: m0 - await p.evaluate(() => s.money), say: await p.evaluate(() => document.body.innerText) };
  };
  await p.evaluate(() => look(26, 26, 1));
  // 1) tah doprava a pak dolů = oblouk; cena v náhledu sedí se skutečnou
  let r = await drag([[16, 20], [30, 20], [30, 32]]); if (OUT) { await p.evaluate(() => look(28, 23, 4)); await p.waitForTimeout(500); await p.screenshot({ path: OUT + 'curve-a.png' }); await p.evaluate(() => look(26, 26, 1)); }
  ok(r.plan && r.plan.curve === 5, 'tah za roh nemá oblouk: ' + JSON.stringify(r.plan)); ok(r.plan && r.paid === r.plan.cost && r.paid > 0, 'cena oblouku nesedí: ' + r.paid); ok(/Koleje s obloukem/.test(r.say), 'chybí hláška o oblouku');
  let g = await p.evaluate(() => ({ n: tiles(), corner: s.rail[20][30], bends: C.curveList().map(b => +b.t.toFixed(2)) })); ok(g.corner === 0 && g.n[1] === 6, 'roh není zkosený ' + JSON.stringify(g)); ok(g.bends.length === 2 && g.bends.every(t => t === 3), 'poloměr oblouku ' + g.bends);
  // 2) přímý, šikmý a mírně křivý tah jako dřív
  await p.evaluate(() => look(32, 44, 0.8)); r = await drag([[16, 40], [30, 41]]); ok(!r.plan.corner && r.plan.n === 15, 'rovný tah: ' + JSON.stringify(r.plan)); r = await drag([[36, 36], [44, 44]]); ok(!r.plan.corner && r.plan.n === 9, 'šikmý tah: ' + JSON.stringify(r.plan)); r = await drag([[16, 44], [30, 49]]); ok(!r.plan.corner, 'přímý tah šikmo přes pole nemá dělat oblouk');
  // 3) prst se vrátí: oblouk zmizí
  r = await drag([[16, 52], [28, 52], [28, 58], [28, 52]]); ok(!r.plan.corner && r.plan.n === 13, 'po návratu prstu zůstal oblouk ' + JSON.stringify(r.plan));
  // 4) voda v rohu: kratší oblouk; všude kolem rohu: ostrá zatáčka
  await p.evaluate(() => { s.map[23][48] = 2; look(46, 24, 1); }); r = await drag([[40, 20], [50, 20], [50, 30]]); ok(r.plan.curve === 4, 'překážka nezkrátí oblouk ' + JSON.stringify(r.plan));
  // 5) vlak projede obloukem tam i zpět, jede po kružnici a bez skoků
  const t = await p.evaluate(async () => {
    const R = await M('renderer'), out = {}, { DAY_TICKS } = await M('config'); 
    out.st = [B.commitLine('railStation', { x: 16, y: 20 }, { x: 19, y: 20 }), B.commitLine('railStation', { x: 30, y: 29 }, { x: 30, y: 32 })]; B.startGhost('railDepot', { x: 22, y: 21 }); B.confirmGhost();
    out.buy = T.buyTrain(s.depots[0], 1, ['pax', 'pax']); const k = s.trucks[0]; if (!k) return out; k.orders = s.stations.filter(q => q.rail).slice(0, 2).map(q => ({ id: q.id, full: false })); T.dispatchTruck(k); s.paused = true;
    let jump = 0, last = null, seen = 0, maxTurn = 0, la = null; const vis = new Set();
    for (let i = 0; i < 9000; i++) {
      L.simStep(); vis.add(Math.round(k.x) + ',' + Math.round(k.y)); if (!k.v) { last = null; continue; }
      const q = C.curvePoint(k.x, k.y), w = q || { x: k.x, y: k.y }; if (q) seen++;
      if (last) { const d = Math.hypot(w.x - last.x, w.y - last.y); jump = Math.max(jump, d / k.v); } last = w;
    }
    return Object.assign(out, { jump, seen, ends: [vis.has('17,20') || vis.has('16,20') || vis.has('18,20'), vis.has('30,31') || vis.has('30,30') || vis.has('30,32')] });
  });
  ok(t.ends && t.ends[0] && t.ends[1], 'vlak nedojel na oba konce ' + JSON.stringify(t)); ok(t.seen > 50, 'vlak nejede po oblouku'); ok(t.jump < 1.25, 'vlak na oblouku skáče ' + t.jump);
  // 6) kolejnice sousedních polí na sebe navazují (poloha i směr)
  const gap = await p.evaluate(() => { let worst = 0, n = 0; const list = [];
    s.rail.forEach((r, y) => r.forEach((v, x) => { const c = v && C.curveTile(x, y); if (c) list.push([0, c.len].map(q => { const a = c.at(q); return [x + a[0], y + a[1], a[2], a[3]]; })); }));
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) for (const a of list[i]) for (const b of list[j]) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d < 0.3) { n++; worst = Math.max(worst, d, Math.abs(a[2] * b[3] - a[3] * b[2])); } }
    return [n, worst]; });
  ok(gap[0] >= 5 && gap[1] < 1e-3, 'kolejnice na hranici polí nenavazují ' + gap);
  // 7) semafor hned u oblouku: oblouk zůstane, jaký byl, a návěstidlo stojí podle něj (sigpose.js)
  await p.evaluate(() => { s.redraw = true; return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))); });   // depo z předchozího kroku oblouk zmenšilo, přepočítá se až při kreslení
  const bow = () => p.evaluate(() => JSON.stringify(C.curveList().map(b => [b.x, b.y, b.t]))), was = await bow();
  const sig = await p.evaluate(() => { s.sigType = 'block'; const m = B.commitLine('signal', { x: 23, y: 20 }, { x: 23, y: 20 }); return m; }); await p.waitForTimeout(200);
  ok(await bow() === was && await p.evaluate(async () => { const P = await import('/src/sigpose.js'), q = P.signalPose(s.signals.find(z => z.x === 23 && z.y === 20), 1); return Math.abs(Math.hypot(q.tx, q.ty) - 1) < 1e-6 && Math.abs(q.x - 23.2) < 0.2 && Math.abs(q.y - 20.5) < 0.3; }), 'semafor rozbil oblouk nebo stojí mimo kolej ' + sig);
  if (OUT) { await p.evaluate(() => { s.signals = []; look(28, 23, 3); const k = s.trucks[0]; for (let i = 0; i < 6000 && !(k.v && C.curvePoint(k.x, k.y) && k.y > 21.5); i++) L.simStep(); }); await p.waitForTimeout(500); await p.screenshot({ path: OUT + 'curve-b.png' }); }
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: kolejové oblouky'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
