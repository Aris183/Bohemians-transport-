// Souběžné koleje: dvě tratě těsně vedle sebe se samy nespojí (hledání cest, úseky semaforů, ramena kolejí a trolej ve 2D i 3D), spojí se jen tahem. Výhybka, křížení, propojení napříč, oblouk a šikmá trať vedle rovné,
// nádraží, depo, most a tunel, tři a víc kolejí, bourání, uložení, načtení a převod starší hry. Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-parallel.js [složka na snímky]
const { chromium } = require('playwright'); const URL0 = 'http://localhost:8765', OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 844, height: 390 } }), bad = []; require('./oldlocos.js')(p);
  const watch = q => { q.on('pageerror', e => bad.push('chyba: ' + e.message)); q.on('console', m => { if (m.type() === 'error') bad.push('konzole: ' + m.text().slice(0, 200)); }); }; watch(p);
  await p.goto(URL0 + '/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 60000, polling: 200 }); await require('./volno.js')(p);
  const run = await p.evaluate(async () => {
    const S = SVET.state, imp = f => import('/src/' + f + '.js'), B = await imp('buildings'), W = await imp('world'), P = await imp('pathfinding'), T = await imp('traffic'), K = await imp('trucks'), V = await imp('saves'), L = await imp('gameLoop'), G = await imp('generation'), land = await import('/lab/world3d/land.js'), C = await imp('curves'), out = [];
    S.paused = true; const N = S.map.length, ok = (c, t) => { if (!c) out.push(t); };
    const pt = (x, y) => ({ x, y }), rail = (x0, y0, x1 = x0, y1 = y0, c) => B.commitLine('rail', pt(x0, y0), pt(x1, y1), c && pt(...c)), st = (x0, y0, x1, y1) => B.commitLine('railStation', pt(x0, y0), pt(x1, y1)), raze = (x, y) => B.demolish(pt(x, y));
    const depot = (x, y, face) => { B.startGhost('railDepot', pt(x, y)); S.ghost.face = face; return B.confirmGhost(); };
    const clean = () => {   // rovná prázdná tráva
      for (const g of ['map', 'stock', 'bld', 'road', 'rail', 'dg', 'cut', 'wire', 'pline', 'bridge', 'tunnel', 'hole', 'fnd', 'house', 'hyr', 'hgt']) S[g].forEach(r => r.fill(0)); S.org.forEach(r => r.fill(null));
      Object.keys(S.inds).forEach(k => { S.inds[k] = []; }); Object.assign(S, { trucks: [], stations: [], depots: [], signals: [], towns: [], subs: [], exports: [], renew: [], wrecks: [], regrow: [], rivals: null, pops: [], money: 1e8 }); T.railsTouched(); T.trafficFrame();
    };
    const J = (x, y, dx, dy) => W.railJoined(x, y, dx, dy), way = (x, y, u, v) => { const r = P.bfs(x, y, (a, b) => a === u && b === v, true); return r ? r.length : 0; };
    const arms = (x, y) => land.trackAt(x, y).dirs.map(d => d.join()).sort().join(' '), H = '-1,0 1,0', sym = () => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (S.cut[y][x] && !W.isRailPassable(x, y)) return x + ',' + y; return ''; };
    const step = (n, each) => { for (let i = 0; i < n; i++) { S.speedIndex = 0; L.simStep(); each && each(); } };

    // 1. dvě a víc rovných tratí vedle sebe
    clean(); rail(5, 10, 25, 10); rail(5, 11, 25, 11); rail(25, 12, 5, 12); rail(5, 13, 25, 13);
    for (let y = 10; y < 13; y++) for (let x = 5; x <= 25; x++) ok(!J(x, y, 0, 1) && !J(x, y + 1, 0, -1), 'souběh se spojil ' + x + ',' + y);
    for (let y = 10; y < 14; y++) { ok(way(5, y, 25, y) === 20, 'trať ' + y + ' není průjezdná'); for (let x = 6; x < 25; x++) ok(arms(x, y) === H, 'ramena 3D ' + x + ',' + y + ': ' + arms(x, y)); }
    ok(!way(5, 10, 25, 11) && !way(5, 12, 5, 13), 'cesta mezi souběžnými tratěmi');
    B.commitLine('wire', pt(5, 10), pt(25, 10)); B.commitLine('wire', pt(5, 11), pt(25, 11)); ok(S.wire[10][15] && S.wire[11][15] && land.wireArms(15, 10).length === 2 && land.wireArms(15, 11).length === 2, 'trolej se kreslí mezi tratěmi');
    ok(/koleji, která s ní souvisí/.test(B.commitLine('wire', pt(5, 10), pt(25, 12))), 'trolej se natáhla přes nespojené koleje');
    // propojení tahem napříč (zdarma), přes tři koleje a zase jen v tom sloupci
    let m = S.money; ok(/propojeny/.test(rail(15, 10, 15, 11)) && S.money === m, 'propojení napříč: ' + S.money + ' ' + m); ok(J(15, 10, 0, 1) && !J(14, 10, 0, 1) && !J(16, 10, 0, 1) && !J(15, 11, 0, 1) && way(5, 10, 25, 11) === 21, 'propojení dvou kolejí');
    ok(/už jsou/.test(rail(15, 10, 15, 11)), 'opakované propojení'); rail(20, 10, 20, 13); ok(way(5, 10, 25, 13) === 23, 'propojení přes čtyři koleje');
    // bourání a nové položení je zase rozpojí; bourání jedné koleje nespojí jiné
    raze(15, 11); ok(!S.cut[11][15] && !(S.cut[10][15] & 2), 'po bourání zbylo přerušení'); ok(!J(14, 10, 0, 1) && !J(14, 11, 0, 1) && !J(16, 11, 0, 1), 'bourání spojilo jiné koleje'); rail(14, 11, 16, 11); ok(!J(15, 10, 0, 1) && way(5, 11, 14, 11) === 9 && J(15, 11, 1, 0), 'znovu položená kolej');
    B.commitLine('bulldoze', pt(5, 10), pt(25, 13)); ok(!S.rail.flat().some(Boolean) && !S.cut.flat().some(Boolean), 'po zbourání všeho zbyla přerušení');

    // 2. jedno klepnutí: s konci tratí ano, s průběžnou ze strany ne
    clean(); rail(5, 10, 9, 10); rail(11, 10, 15, 10); rail(5, 11, 15, 11); rail(10, 10); ok(way(5, 10, 15, 10) === 10 && !J(10, 10, 0, 1), 'klepnutí do mezery'); rail(8, 9); ok(!J(8, 9, 0, 1), 'klepnutí vedle trati');
    rail(20, 5); rail(21, 5); rail(22, 5); ok(way(20, 5, 22, 5) === 2, 'stavba po jednom poli'); rail(21, 6); ok(!J(21, 6, 0, -1), 'klepnutí pod trať z jednotlivých polí');
    // výhybka a křížení
    rail(8, 11, 8, 16); ok(J(8, 11, 0, 1) && way(5, 11, 8, 16) === 8, 'výhybka z trati'); rail(12, 6, 12, 20); ok(J(12, 10, 0, 1) && J(12, 10, 0, -1) && J(12, 11, 0, 1) && J(12, 10, 1, 0) && way(12, 6, 12, 20) === 14 && way(5, 11, 15, 11) === 10, 'křížení'); rail(14, 13, 14, 12); ok(!J(14, 12, 0, -1), 'tah končící pod průběžnou tratí se spojil');
    rail(16, 10, 18, 10); ok(J(15, 10, 1, 0), 'prodloužení konce trati'); rail(18, 11, 16, 11); ok(J(15, 11, 1, 0) && !J(17, 10, 0, 1), 'prodloužení k existujícímu konci');

    // 3. oblouk vedle rovné, soustředné oblouky a šikmé tratě vedle sebe
    clean(); rail(5, 5, 20, 5); rail(5, 6, 20, 16, [20, 6]); ok(way(5, 6, 20, 16) > 0 && !way(5, 5, 5, 6), 'oblouk vedle rovné'); rail(5, 7, 19, 16, [19, 7]); ok(way(5, 7, 19, 16) > 0 && !way(5, 6, 5, 7), 'soustředné oblouky'); C.syncCurves((x, y) => land.railArmsAt(x, y, null)); ok(C.curveList().length === 4, 'velkých zlomů ' + C.curveList().length);
    for (let y = 8; y < 16; y++) ok(!J(19, y, 1, 0), 'svislé části oblouků ' + y);
    rail(30, 5, 38, 13); rail(31, 5, 39, 13); rail(32, 5, 40, 13); ok(way(30, 5, 38, 13) === 8 && way(31, 5, 39, 13) === 8 && !way(30, 5, 31, 5) && !way(38, 13, 39, 13) && !way(39, 13, 40, 13), 'šikmé souběžně');
    rail(41, 13, 46, 13); ok(way(32, 5, 46, 13) === 14, 'rovná za šikmou'); rail(50, 5, 55, 5); rail(56, 5, 60, 9); ok(way(50, 5, 60, 9) === 10, 'šikmá za koncem rovné'); rail(52, 5, 54, 7); ok(way(50, 5, 54, 7) === 4, 'šikmá odbočka z trati');

    // 4. nádraží (i široké s rozjezdy), depo, most, tunel
    clean(); rail(5, 10, 30, 10); rail(5, 11, 30, 11); st(10, 10, 13, 11); ok(S.stations.length === 1 && S.stations[0].tracks === 2, 'nádraží přes dvě souběžné koleje'); ok(way(5, 10, 30, 10) === 25 && way(5, 11, 30, 11) === 25 && !way(5, 10, 5, 11), 'nádraží spojilo souběžné tratě');
    raze(10, 10); ok(!S.stations.length && !way(5, 10, 5, 11) && way(5, 10, 30, 10) === 25, 'zbourané nádraží spojilo koleje');
    st(31, 10, 33, 10); ok(J(30, 10, 1, 0) && !J(30, 11, 1, 0), 'nádraží na konec trati'); rail(34, 10, 36, 10); ok(J(33, 10, 1, 0), 'trať od nádraží'); rail(34, 11, 38, 11); ok(!J(34, 11, 0, -1), 'trať u konce nádraží');
    st(20, 20, 25, 22); rail(10, 21, 18, 21); rail(27, 21, 35, 21); ok([20, 21, 22].every(y => way(10, 21, 25, y) && way(35, 21, 20, y)), 'široké nádraží s přívody'); rail(10, 23, 35, 23); ok(!way(10, 23, 10, 21), 'trať vedle širokého nádraží'); ok(arms(19, 21) === '-1,0 0,-1 0,1 1,0', 'rozjezd ' + arms(19, 21));
    rail(10, 30, 18, 30); st(20, 29, 25, 31); ok(way(10, 30, 25, 29) > 0, 'nádraží přistavěné k trati');
    depot(15, 24, 3); ok(way(15, 24, 10, 23), 'depo u trati'); depot(15, 20, 1); ok(way(15, 20, 10, 21), 'depo přistavěné k trati'); depot(40, 20, 0); rail(41, 20, 45, 20); rail(38, 21, 45, 21); ok(way(40, 20, 45, 20) && !way(40, 20, 45, 21), 'trať od vrat depa'); rail(40, 19, 45, 19); ok(!J(40, 19, 0, 1), 'trať za zády depa');
    for (let y = 40; y < 60; y++) for (let x = 30; x < 34; x++) S.map[y][x] = 2; for (let y = 45; y < 49; y++) { rail(20, y, 28, y); const q = B.planBridge(B.lineTiles(pt(29, y), pt(34, y)), true); ok(q.ok, 'most: ' + q.msg); if (q.ok) B.buildBridge(q, 3); rail(35, y, 40, y); }
    for (let y = 45; y < 49; y++) { ok(way(20, y, 40, y) === 20, 'most ' + y); ok(W.bridgeAxis(31, y) === 'x', 'směr mostu ' + y); if (y > 45) ok(!way(20, y - 1, 20, y) && !J(29, y, 0, -1), 'mosty vedle sebe ' + y); }
    raze(31, 46); ok(!S.cut[46][31] && !way(20, 45, 20, 47) && way(20, 45, 40, 45) === 20, 'zbouraný most mezi mosty');
    const hill = [0, 1, 2, 3, 3, 3, 2, 1, 0]; for (let y = 68; y <= 84; y++) hill.forEach((h, i) => { S.hgt[y][20 + i] = h; }); for (let y = 72; y < 75; y++) { rail(12, y, 19, y); ok(/Postaven/.test(B.commitLine('railTunnel', pt(20, y), pt(27, y))), 'tunel ' + y); rail(28, y, 34, y); }
    for (let y = 72; y < 75; y++) { ok(way(12, y, 34, y) === 22, 'tunel ' + y + ' není průjezdný'); if (y > 72) ok(!way(12, y - 1, 12, y) && !J(20, y, 0, -1), 'tunely vedle sebe'); }
    B.commitLine('railTunnel', pt(16, 77), pt(31, 77)); ok(way(16, 77, 31, 77) === 15, 'tunel tažený z roviny'); raze(23, 73); ok(!S.cut[73].some((v, x) => v && x > 19 && x < 28) && way(12, 72, 34, 72) === 22, 'zbouraný tunel');
    ok(!sym(), 'přerušení na poli bez koleje ' + sym());

    // 5. přejezd přes dvě souběžné koleje, semafory a dva vlaky
    clean(); for (const y of [10, 11]) { rail(4, y, 34, y); st(y > 10 ? 8 : 4, y, y > 10 ? 11 : 7, y); st(y > 10 ? 27 : 31, y, y > 10 ? 30 : 34, y); } ok(S.stations.length === 4, 'nádraží šikmo za sebou se nemají spojit'); depot(10, 9, 1); depot(12, 12, 3); B.commitLine('road', pt(20, 5), pt(20, 16)); ok(S.road[10][20] && S.road[11][20], 'přejezd přes dvě koleje');
    S.sigType = 'block'; for (const y of [10, 11]) for (const x of [14, 26]) { ok(/postaven/.test(B.commitLine('signal', pt(x, y), pt(x, y))), 'semafor ' + x + ',' + y); } ok(S.signals.length === 4 && S.signals.every(s => T.signalAxis(s) === 'x'), 'osa semaforu u souběhu');
    const id = (x, y) => S.stations.find(s => s.x === x && s.y === y).id, loco = 1; S.depots.forEach(d => K.buyTrain(d, loco, ['pax', 'pax'])); ok(S.trucks.length === 2, 'vlaky'); S.trucks.forEach((k, i) => { k.orders = [{ id: id(i ? 27 : 31, 10 + i) }, { id: id(i ? 8 : 4, 10 + i) }]; K.dispatchTruck(k); });
    const rows = S.trucks.map(() => new Set()), far = S.trucks.map(() => 0); let held = 0; step(9000, () => S.trucks.forEach((k, i) => { if (Math.abs(k.y - Math.round(k.y)) < 1e-6 && k.out && Math.round(k.y) > 9 && Math.round(k.y) < 12) rows[i].add(Math.round(k.y)); far[i] = Math.max(far[i], k.x); if (k.hold) held++; }));
    ok(S.trucks.length === 2 && !S.wrecks.length, 'vlaky vedle sebe se srazily'); ok(rows.every((r, i) => r.size === 1 && r.has(10 + i)) && far.every(x => x > 28), 'vlaky vyjely ze své koleje ' + rows.map(r => [...r]) + ' ' + far); ok(!held, 'vlaky na sebe čekaly (' + held + ')');

    // 6. uložení, načtení a hra starší verze: ta zůstane propojená
    const text = V.gameText(), cut = JSON.stringify(S.cut); S.cut.forEach(r => r.fill(0)); ok(V.loadText(text) === null && JSON.stringify(SVET.state.cut) === cut && !J(20, 10, 0, 1), 'uložení a načtení'); const old = JSON.parse(text); old.version = 51; delete old.cut;
    ok(V.loadText(JSON.stringify(old)) === null && S.cut.length === N && J(20, 10, 0, 1) && J(23, 11, 0, -1), 'starší hra má zůstat propojená'); ok(!J(5, 10, 0, 1), 'koleje nádraží vedle sebe'); raze(23, 11); rail(22, 11, 24, 11); ok(!J(23, 10, 0, 1) && J(22, 10, 0, 1) && J(23, 11, 1, 0), 'oddělení starší dvoukolejky');
    S.trucks = []; raze(4, 10); ok(!J(5, 10, 0, 1), 'zbourané nádraží starší hry spojilo koleje');
    return out;
  });
  run.forEach(t => bad.push(t));
  // ukázka v Testovacím světě a snímky ve 3D
  await p.evaluate(async () => { (await import('/lab/world3d/main.js')).start({ test: true }); SVET.state.paused = true; }); await p.waitForFunction(() => SVET.view.ready && !SVET.world.list.some(c => c.dirty && c.d < 900), null, { timeout: 60000, polling: 200 });
  const demo = await p.evaluate(async () => { const S = SVET.state, W = await import('/src/world.js'), P = await import('/src/pathfinding.js'), way = (x, y, u, v) => !!P.bfs(x, y, (a, b) => a === u && b === v, true); return { ab: way(62, 92, 62, 93), bc: way(62, 93, 80, 94), side: W.railJoined(80, 93, 0, 1), trains: S.trucks.filter(k => k.out && (k.y === 92 || k.y === 93)).length }; });
  if (demo.ab || !demo.bc || demo.side || demo.trains !== 2) bad.push('Testovací svět: ' + JSON.stringify(demo));
  if (OUT) for (const [n, x, y, d, t] of [['3d-souběh', 80, 93, 170, 0.8], ['3d-propojení', 75, 93.5, 70, 0.9], ['3d-nádraží', 65, 92.5, 90, 0.7]]) { await p.evaluate(([x, y, d, t]) => { const r = SVET.rig; r.follow = null; r.look(x, y, d, Math.PI / 4, t, true); r.step(0); r.step(3); r.step(3); }, [x, y, d, t]); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '/' + n + '.png' }); }
  // totéž na 2D mapě
  const q = await b.newPage({ viewport: { width: 844, height: 390 } }); watch(q); await q.goto(URL0 + '/?2d'); await q.waitForTimeout(500); await q.click('#menu button'); await q.waitForTimeout(300); require('./oldlocos.js')(q);
  await q.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await q.waitForTimeout(1000);
  const map = await q.evaluate(async () => { const B = await import('/src/buildings.js'), { state: S } = await import('/src/state.js'); S.paused = true; S.money = 1e8; [92, 93].forEach(y => B.commitLine('wire', { x: 68, y }, { x: 88, y })); return !!S.wire[92][78] && !!S.wire[93][78]; }); if (!map) bad.push('trolej na souběhu ve 2D');
  if (OUT) for (const [n, z, cx, cy] of [['2d-souběh', 2.2, 80, 93], ['2d-propojení', 5, 75, 93.5], ['2d-nádraží', 4, 66, 92.5]]) { await q.evaluate(async ([z, cx, cy]) => { const { cam } = await import('/src/camera.js'), { state } = await import('/src/state.js'); cam.z = z; cam.x = 422 - (cx - cy) * 16 * z; cam.y = 195 - (cx + cy) * 8 * z; state.redraw = true; }, [z, cx, cy]); await q.waitForTimeout(700); await q.screenshot({ path: OUT + '/' + n + '.png' }); }
  await b.close(); console.log(bad.length ? 'SELHALO:\n' + bad.join('\n') : 'OK: souběžné koleje'); process.exit(bad.length ? 1 : 0);
})();
