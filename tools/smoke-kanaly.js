// Kanály v libovolné výšce (canalWhy, commitCanal v src/buildings.js, src/ships.js, lab/world3d/canals3d.js): kde jdou vykopat, cena, spojení s řekou, přístavy a loď na náhorní rovině,
// mosty přes kanál (výška, zvedací, vysoký), zasypání, uložení hry a kresba hladiny. Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-kanaly.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(), bad = [];
  p.on('pageerror', e => bad.push('chyba: ' + e.message)); p.on('console', m => { if (m.type() === 'error') bad.push('konzole: ' + m.text().slice(0, 200)); });
  const ok = (c, t, v) => { if (!c) { bad.push(t); console.log('CHYBA ' + t + ' ' + JSON.stringify(v)); } };
  const ready = () => p.waitForFunction(() => window.SVET && SVET.view.ready && !SVET.world.list.some(c => c.dirty && c.d < 900), null, { timeout: 60000, polling: 200 });
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await ready();
  // svět: řeka x 4–5, náhorní rovina ve výšce 2 od x 14 (svah x 12 a 13)
  const r = await p.evaluate(async () => {
    const W = await import('/lab/world3d/main.js'), D = await import('/src/buildings.js'), C = await import('/src/config.js'), Tr = await import('/src/trucks.js'), L = await import('/src/lift.js'), Sh = await import('/src/ships.js'), Wo = await import('/src/world.js'), G = await import('/src/gameLoop.js'), La = await import('/lab/world3d/land.js'), Sv = await import('/src/saves.js'), Te = await import('/src/terraform.js'), S = SVET.state;
    W.start({ size: 64, seed: 3, terrain: 'flat', towns: 'none', industry: 'few', water: 'none', rivals: 'none', nova: true });
    for (const k of ['map', 'bld', 'org', 'house', 'road', 'rail', 'stock', 'hgt', 'fnd', 'bw', 'bridge', 'wire', 'tunnel', 'dg', 'cut', 'pline']) S[k].forEach(r => r.fill(k === 'org' ? null : 0)); S.towns.length = 0; for (const k in S.inds) S.inds[k] = [];
    for (let y = 0; y < 64; y++) { S.map[y][4] = S.map[y][5] = 2; } for (let y = 0; y <= 64; y++) for (let x = 13; x <= 64; x++) S.hgt[y][x] = Math.min(2, x - 12); Sh.waterChanged(); Wo.heightsChanged(); S.money = 1e7; S.paused = true;
    const o = {}, line = (m, a, c) => D.commitLine(m, { x: a[0], y: a[1] }, { x: c[0], y: c[1] }), plan = (a, c) => D.planLine('canal', D.lineTiles({ x: a[0], y: a[1] }, { x: c[0], y: c[1] })), put = (m, x, y) => { S.mode = m; D.startGhost(m, { x, y }); const r = D.confirmGhost(); S.mode = null; return r; };
    // řeka → kanál dole, svah ne, nahoře ano
    let m0 = S.money; const q = plan([5, 30], [11, 30]); o.low = [q.ok, q.cost, line('canal', [5, 30], [11, 30]), m0 - S.money, Sh.lakeAt(5, 0) === Sh.lakeAt(11, 30), Sh.isCanal(6, 30), Sh.isCanal(5, 30)];
    const s = plan([10, 34], [18, 34]); o.slope = [s.tiles.map(t => +t.ok).join(''), s.why, line('canal', [10, 34], [18, 34])]; o.apart = [Sh.lakeAt(11, 34) !== Sh.lakeAt(14, 34), Sh.lakeAt(14, 34) > 0, Sh.waterLevel(14, 34), Sh.waterLevel(11, 34)];
    line('canal', [20, 30], [50, 30]); line('canal', [50, 30], [50, 45]); o.long = [Sh.lakeSize(20, 30), Sh.waterLevel(30, 30)];
    line('road', [25, 50], [25, 54]); o.road = [plan([20, 52], [30, 52]).tiles.map(t => +t.ok).join(''), line('canal', [25, 52], [25, 52])]; o.edge = line('canal', [63, 5], [63, 5]);
    // přístavy nahoře a loď
    o.ports = [put('port', 20, 28), put('port', 51, 43)]; const P = S.stations.filter(z => z.port); o.join = P.length === 2 && Sh.portsReachable(P[0]).length; o.dock = P.map(z => Sh.waterLevel(z.dock.x, z.dock.y));
    const T0 = S.stations.length; o.wrong = put('port', 30, 40); o.kept = S.stations.length === T0;
    // mosty: krátký zvedací ve výšce břehu, dlouhý přes širší místo vysoký nad hladinou kanálu
    line('road', [30, 24], [30, 29]); line('road', [30, 31], [30, 36]); const bp = D.planBridge(D.lineTiles({ x: 30, y: 29 }, { x: 30, y: 31 }), false); o.bridge = [bp.ok, bp.base, bp.low, bp.kind, D.buildBridge(bp, 2), La.deckY(30, 30, 0) / La.LEV, L.bridgeKind(30, 30), Wo.isPassable(30, 30)];
    for (let y = 31; y <= 34; y++) line('canal', [38, y], [44, y]); const hp = D.planBridge(D.lineTiles({ x: 41, y: 29 }, { x: 41, y: 35 }), false); o.high = [hp.ok, hp.kind, hp.ok && D.buildBridge(hp, 2), La.deckY(41, 32, 0.5) - 2 * La.LEV];
    // loď pluje mezi přístavy
    const k = (() => { S.startYear = 1950; const m = Tr.buyShip ? Tr.buyShip(P[0], 'pax') : ''; o.buy = m; return S.trucks.find(z => z.ship); })(); window.K = k; o.path = Sh.waterPath(P[0].dock.x, P[0].dock.y, P[1].dock.x, P[1].dock.y).length;
    if (k) { k.orders = P.map(z => ({ id: z.id })); Tr.launch ? Tr.launch(k) : 0; }
    // uložení
    const t = Sv.gameText(), can = (x, y) => [Sh.isCanal(x, y), Sh.waterLevel(x, y), Sh.lakeSize(x, y)].join(), a = [can(30, 30), can(8, 30)].join(';'); o.save = [Sv.loadText(t), a === [can(30, 30), can(8, 30)].join(';'), a]; S.paused = true;
    o.lower = Te.planTerra([{ x: 20, y: 31, h: 1 }]).ok; m0 = S.money; o.fill = [line('fill', [48, 30], [48, 30]), Sh.isCanal(48, 30), S.map[30][48], S.hgt[30][48]]; line('canal', [48, 30], [48, 30]); o.info = D.describeTile({ x: 35, y: 30 }); return o;
  });
  console.log(JSON.stringify(r));
  ok(r.low[0] === 7 && r.low[1] === 3600 && r.low[3] === 3600 && r.low[4] && r.low[5] && !r.low[6], 'kanál od řeky: cena a spojení', r.low);
  ok(r.slope[0] === '110011111' && /svah/.test(r.slope[1]) && /svah/i.test(r.slope[2]) && r.apart[0] && r.apart[1] && r.apart[2] === 2 && r.apart[3] === 0, 'přes svah se voda nespojí', [r.slope, r.apart]);
  ok(r.road[0] === '11111011111' && /most/.test(r.road[1]) && /okraj/.test(r.edge), 'silnice v cestě a okraj mapy', [r.road, r.edge]);
  ok(r.long[1] === 2 && r.join === 1 && r.dock.join() === '2,2' && r.kept && r.path === 45, 'přístavy na náhorní rovině', r);
  ok(r.bridge[0] && r.bridge[1] === 2 && r.bridge[2] === 2 && r.bridge[3] === 'lift' && r.bridge[5] === 2 && r.bridge[6] === 'lift' && r.bridge[7], 'krátký most ve výšce břehu, zvedací', r.bridge);
  ok(r.high[0] && r.high[1] === 'high' && Math.abs(r.high[3] - 7) < 0.01, 'dlouhý most 7 m nad hladinou kanálu', r.high);
  ok(!r.save[0] && r.save[1], 'uložení a načtení', r.save); ok(!r.lower && !r.fill[1] && r.fill[2] === 0 && r.fill[3] === 2 && /Kanál.*výšce 2/.test(r.info), 'terén u kanálu, zasypání, popis pole', [r.lower, r.fill, r.info]);
  // loď tam a zpátky, zvedací most se před ní otevře
  const sail = await p.evaluate(async () => {
    const G = await import('/src/gameLoop.js'), Tr = await import('/src/trucks.js'), L = await import('/src/lift.js'), S = SVET.state, P = S.stations.filter(z => z.port), k = S.trucks.find(z => z.ship); k.orders = P.map(z => ({ id: z.id })); const msg = Tr.dispatchTruck(k), at = new Set(); let up = 0, off = 0, first = 0;
    for (let i = 0; i < 24000; i++) { G.simStep(); if (k.moor) at.add(k.moor); up = Math.max(up, L.liftUp(30, 30)); if (S.map[Math.round(k.y)][Math.round(k.x)] !== 2) off++; if (at.size > 1 && !first) first = i; } return { msg, at: at.size, up, off, first, driven: k.driven, cond: k.cond };
  }); console.log(JSON.stringify(sail)); ok(sail.at === 2 && sail.up === 1 && !sail.off && sail.driven > 80, 'loď pluje po kanálu ve výšce 2', sail);
  // 3D: hladina kanálu, loď na ní, klepnutí do náhledu
  await p.evaluate(() => { SVET.view.quality = 'high'; SVET.view.fixed = true; }); await ready();
  const view = await p.evaluate(async () => {
    const La = await import('/lab/world3d/land.js'), G = await import('/src/gameLoop.js'), S = SVET.state, k = S.trucks.find(z => z.ship); for (let i = 0; i < 6000 && !(Math.abs(k.x - 34) < 2 && Math.abs(k.y - 30) < 1); i++) G.simStep(); SVET.fleet.tick(performance.now()); await new Promise(f => setTimeout(f, 700));
    const r = SVET.fleet.list.find(q => q.k === k), m = SVET.canals.mesh.geometry.attributes.position; let n = 0, w = 0; for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (S.map[y][x] === 2 && S.hgt[y][x]) n++; for (let i = 0; i < m.count; i++) if (Math.abs(m.getY(i) - 2 * La.LEV - La.WATER_Y) > 0.01) w++;
    return { ship: r.y - La.surfaceY(Math.round(k.x), Math.round(k.y)), quads: m.count / 4, n, w, at: [k.x, k.y] };
  }); console.log(JSON.stringify(view)); ok(view.quads === view.n && !view.w && Math.abs(view.ship) < 2, 'hladina a loď ve výšce kanálu', view);
  const shot = async (n, x, y, d, az, t) => { await p.evaluate(a => { SVET.rig.follow = null; SVET.rig.look(...a, true); }, [x, y, d, az, t]); await p.waitForTimeout(300); await ready(); await p.waitForTimeout(300); if (OUT) await p.screenshot({ path: OUT + '/' + n + '.png' }); };
  await shot('kanal', 32, 31, 130, 0.9, 0.45); await shot('kanal-zblizka', 27, 30, 55, 0.5, 0.3); await shot('kanal-reka', 9, 32, 90, 0.9, 0.5); await shot('kanal-pristav', 21, 30, 70, 2.4, 0.5); await shot('kanal-roh', 50, 32, 60, 0.3, 0.5); await shot('kanal-most', 41, 32, 90, 1.2, 0.35);
  // nástroj v menu Krajina: skutečný tah prstem
  await p.evaluate(() => { SVET.rig.look(30, 40, 170, Math.PI / 4, 0.8, true); }); await ready(); const tap = await p.evaluate(async () => { const { project } = await import('/lab/world3d/main.js'), La = await import('/lab/world3d/land.js'), B = await import('/lab/world3d/build.js'); const has = B.TOOLS.find(t => t.key === 'canal' || (t.tools || []).some(q => q.key === 'canal')); return { has: !!has, pts: [[24, 40], [34, 40]].map(([x, y]) => { const o = project((x + 0.5) * 12, La.groundY(x + 0.5, y + 0.5), (y + 0.5) * 12, {}); return [o.x, o.y]; }) }; });
  await p.click('#tools [data-g=land]').catch(() => bad.push('tlačítko Krajina')); await p.waitForTimeout(300); await p.click('#subtools [data-k=canal]').catch(() => bad.push('tlačítko Kanál')); await p.waitForTimeout(200);
  await p.mouse.move(...tap.pts[0]); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(tap.pts[0][0] + (tap.pts[1][0] - tap.pts[0][0]) * i / 8, tap.pts[0][1] + (tap.pts[1][1] - tap.pts[0][1]) * i / 8); await p.waitForTimeout(150); const tip = await p.evaluate(() => document.getElementById('tip').innerText); if (OUT) await p.screenshot({ path: OUT + '/kanal-tah.png' }); await p.mouse.up(); await p.waitForTimeout(300);
  const dug = await p.evaluate(async () => { const Sh = await import('/src/ships.js'); let n = 0; for (let x = 20; x < 40; x++) if (Sh.isCanal(x, 40)) n++; return [n, document.getElementById('hint').innerText]; }); console.log(tip, JSON.stringify(dug)); ok(dug[0] >= 9 && /Kanál/.test(dug[1]), 'tah nástrojem Kanál', dug);
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: kanály'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
