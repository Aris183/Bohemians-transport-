// Souběžné silnice: dvě silnice těsně vedle sebe se samy nespojí (hledání cest, řízení, ramena silnic ve 2D, 3D i z kabiny), spojí se jen tahem. Křižovatka, křížení, propojení napříč, zatáčky vedle sebe, zastávky, depo,
// most, tunel, přejezd přes dvě koleje, město a jeho růst, rada „nespojí se“, dvě auta, bourání, uložení, načtení a převod starší hry. Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-parallel-road.js [složka na snímky]
const { chromium } = require('playwright'); const URL0 = 'http://localhost:8765', OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 844, height: 390 } }), bad = [];
  const watch = q => { q.on('pageerror', e => bad.push('chyba: ' + e.message)); q.on('console', m => { if (m.type() === 'error') bad.push('konzole: ' + m.text().slice(0, 200)); }); }; watch(p);
  await p.goto(URL0 + '/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 60000, polling: 200 }); await require('./volno.js')(p);
  const run = await p.evaluate(async () => {
    const S = SVET.state, imp = f => import('/src/' + f + '.js'), B = await imp('buildings'), W = await imp('world'), P = await imp('pathfinding'), T = await imp('traffic'), K = await imp('trucks'), V = await imp('saves'), L = await imp('gameLoop'), G = await imp('generation'), TW = await imp('towns'), GR = await imp('growth'), D = await imp('drive'), X = await imp('crossing'), C = await imp('config'), land = await import('/lab/world3d/land.js'), out = [];
    S.paused = true; const N = S.map.length, ok = (c, t) => { if (!c) out.push(t); };
    const pt = (x, y) => ({ x, y }), line = (m, x0, y0, x1, y1) => B.commitLine(m, pt(x0, y0), pt(x1, y1)), road = (x0, y0, x1 = x0, y1 = y0) => line('road', x0, y0, x1, y1), raze = (x, y) => B.demolish(pt(x, y)), gap = (x0, y0, x1 = x0, y1 = y0, m = 'road') => B.planLine(m, B.lineTiles(pt(x0, y0), pt(x1, y1))).gap;
    const put = (mode, x, y, face) => { B.startGhost(mode, pt(x, y)); if (face !== undefined) S.ghost.face = face; return B.confirmGhost(); };
    const clean = () => {   // rovná prázdná tráva
      for (const g of ['map', 'stock', 'bld', 'road', 'rail', 'dg', 'cut', 'wire', 'pline', 'bridge', 'tunnel', 'hole', 'fnd', 'house', 'hyr', 'hgt']) S[g].forEach(r => r.fill(0)); S.org.forEach(r => r.fill(null));
      Object.keys(S.inds).forEach(k => { S.inds[k] = []; }); Object.assign(S, { trucks: [], stations: [], depots: [], signals: [], towns: [], subs: [], exports: [], renew: [], wrecks: [], regrow: [], rivals: null, pops: [], money: 1e8 }); T.railsTouched(); T.trafficFrame();
    };
    const J = (x, y, dx, dy) => W.roadJoined(x, y, dx, dy), way = (x, y, u, v) => { const r = P.bfs(x, y, (a, b) => a === u && b === v); return r ? r.length : 0; };
    const arms = (x, y) => land.roadArms(x, y).map(d => d.join()).sort().join(' '), H = '-1,0 1,0', left = () => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (S.cut[y][x] & 12 && !W.isPassable(x, y)) return x + ',' + y; return ''; };
    const step = (n, each) => { for (let i = 0; i < n; i++) { S.speedIndex = 0; L.simStep(); each && each(); } };

    // 1. dvě až čtyři silnice vedle sebe, propojení, bourání
    clean(); road(5, 10, 25, 10); road(5, 11, 25, 11); road(25, 12, 5, 12); road(5, 13, 25, 13);
    for (let y = 10; y < 13; y++) for (let x = 5; x <= 25; x++) ok(!J(x, y, 0, 1) && !J(x, y + 1, 0, -1), 'souběh se spojil ' + x + ',' + y);
    for (let y = 10; y < 14; y++) { ok(way(5, y, 25, y) === 20, 'silnice ' + y + ' není průjezdná'); for (let x = 6; x < 25; x++) ok(arms(x, y) === H, 'ramena 3D ' + x + ',' + y + ': ' + arms(x, y)); }
    ok(!way(5, 10, 25, 11) && !way(5, 12, 5, 13), 'cesta mezi souběžnými silnicemi');
    let m = S.money; ok(/propojeny/.test(road(15, 10, 15, 11)) && S.money === m, 'propojení napříč'); ok(J(15, 10, 0, 1) && !J(14, 10, 0, 1) && !J(16, 10, 0, 1) && !J(15, 11, 0, 1) && way(5, 10, 25, 11) === 21, 'propojení dvou silnic');
    ok(/už jsou/.test(road(15, 10, 15, 11)), 'opakované propojení'); road(20, 10, 20, 13); ok(way(5, 10, 25, 13) === 23, 'propojení přes čtyři silnice');
    raze(15, 11); ok(!(S.cut[11][15] & 12) && !(S.cut[10][15] & 8), 'po bourání zbylo přerušení'); ok(!J(14, 10, 0, 1) && !J(16, 11, 0, 1), 'bourání spojilo jiné silnice'); road(14, 11, 16, 11); ok(!J(15, 10, 0, 1) && way(5, 11, 14, 11) === 9 && J(15, 11, 1, 0), 'znovu položená silnice');
    line('bulldoze', 5, 10, 25, 13); ok(!S.road.flat().some(Boolean) && !S.cut.flat().some(Boolean), 'po zbourání všeho zbyla přerušení');

    // 2. křižovatka, křížení, klepnutí, zatáčky vedle sebe; rada, když se tah nespojí
    clean(); road(5, 10, 9, 10); road(11, 10, 15, 10); road(5, 11, 15, 11); ok(!gap(10, 10), 'rada při klepnutí do mezery'); road(10, 10); ok(way(5, 10, 15, 10) === 10 && !J(10, 10, 0, 1), 'klepnutí do mezery'); ok(gap(8, 9) && /nespojí/.test(road(8, 9)) && !J(8, 9, 0, 1), 'klepnutí vedle silnice');
    road(20, 5); road(21, 5); road(22, 5); ok(way(20, 5, 22, 5) === 2, 'stavba po jednom poli');
    ok(!gap(8, 11, 8, 16), 'rada u křižovatky'); road(8, 11, 8, 16); ok(J(8, 11, 0, 1) && way(5, 11, 8, 16) === 8, 'křižovatka ze silnice'); road(12, 6, 12, 20); ok(J(12, 10, 0, 1) && J(12, 10, 0, -1) && J(12, 11, 0, 1) && J(12, 10, 1, 0) && way(12, 6, 12, 20) === 14 && way(5, 11, 15, 11) === 10, 'křížení');
    ok(gap(14, 16, 14, 12) && gap(14, 12, 14, 16), 'rada pole před silnicí'); ok(/dotáhni až na druhou/.test(road(14, 16, 14, 12)) && !J(14, 12, 0, -1), 'tah končící pod silnicí se spojil'); ok(/propojeny/.test(road(14, 12, 14, 11)) && way(14, 16, 5, 11), 'dotažení na silnici'); ok(!gap(16, 10, 18, 10), 'rada u prodloužení'); road(16, 10, 18, 10); ok(J(15, 10, 1, 0), 'prodloužení konce silnice');
    line('rail', 30, 30, 40, 30); ok(gap(35, 25, 35, 29, 'rail') && /Koleje se nespojí/.test(line('rail', 35, 25, 35, 29)), 'rada u kolejí'); ok(!gap(37, 25, 37, 30, 'rail'), 'rada u výhybky');
    for (let i = 0; i < 3; i++) { road(40, 5 + i, 50 - i, 5 + i); road(50 - i, 5 + i, 50 - i, 15); } for (let i = 0; i < 3; i++) ok(way(40, 5 + i, 50 - i, 15) === 20 - 2 * i, 'zatáčka ' + i); ok(!way(40, 5, 40, 6) && !way(40, 6, 40, 7) && arms(49, 6) === '-1,0 0,1', 'zatáčky vedle sebe ' + arms(49, 6));

    // 3. zastávky, depo, zastávka u cesty
    clean(); road(5, 10, 25, 10); road(5, 11, 25, 11); ok(/postav/i.test(put('paxStop', 10, 10)) && /postav/i.test(put('paxStop', 10, 11)) && S.stations.every(s => s.axis === 'x'), 'zastávky na souběhu ' + S.stations.map(s => s.axis)); road(30, 5, 30, 15); road(31, 5, 31, 15); put('paxStop', 30, 10); put('paxStop', 31, 10); ok(S.stations.length === 4 && S.stations[3].axis === 'y' && !way(30, 5, 31, 5), 'zastávky na svislém souběhu');
    raze(10, 10); ok(way(5, 10, 25, 10) === 20 && !way(5, 10, 5, 11), 'zbouraná zastávka spojila silnice'); put('depot', 15, 9, 1); put('depot', 15, 12, 3); ok(way(15, 9, 5, 10) && way(15, 12, 5, 11) && !way(15, 9, 15, 12), 'depa u souběhu'); put('depot', 40, 20, 0); road(41, 20, 45, 20); ok(way(40, 20, 45, 20) === 5, 'silnice od vrat depa');
    put('paxStation', 20, 12); const bay = S.bld[12][20]; if (bay) { ok(way(20, 12, 5, 11) && !way(20, 12, 5, 10), 'zastávka u cesty'); raze(20, 12); } road(26, 10, 28, 10); ok(J(25, 10, 1, 0), 'prodloužení');

    // 4. mosty a tunely vedle sebe
    clean(); for (let y = 40; y < 60; y++) for (let x = 30; x < 34; x++) S.map[y][x] = 2; for (let y = 45; y < 49; y++) { road(20, y, 28, y); const q = B.planBridge(B.lineTiles(pt(29, y), pt(34, y))); ok(q.ok, 'most: ' + q.msg); if (q.ok) B.buildBridge(q, 3); road(35, y, 40, y); }
    for (let y = 45; y < 49; y++) { ok(way(20, y, 40, y) === 20, 'most ' + y); if (y > 45) ok(!way(20, y - 1, 20, y) && !J(29, y, 0, -1), 'mosty vedle sebe ' + y); } raze(31, 46); ok(!left() && !way(20, 46, 40, 46) && way(20, 45, 40, 45) === 20, 'zbouraný most ' + left());
    for (let x = 70; x < 90; x++) for (let y = 30; y < 34; y++) S.map[y][x] = 2; for (const x of [75, 76]) { road(x, 22, x, 28); B.buildBridge(B.planBridge(B.lineTiles(pt(x, 29), pt(x, 34))), 3); road(x, 35, x, 38); } ok(W.bridgeAxis(75, 31) === 'y' && way(75, 22, 75, 38) === 16 && !way(75, 22, 76, 22), 'svislé mosty vedle sebe');
    const hill = [0, 1, 2, 3, 3, 3, 2, 1, 0]; for (let y = 68; y <= 84; y++) hill.forEach((h, i) => { S.hgt[y][20 + i] = h; }); for (let y = 72; y < 75; y++) { road(12, y, 19, y); ok(/Postaven/.test(line('tunnel', 20, y, 27, y)), 'tunel ' + y); road(28, y, 34, y); }
    for (let y = 72; y < 75; y++) { ok(way(12, y, 34, y) === 22, 'tunel ' + y + ' není průjezdný'); if (y > 72) ok(!way(12, y - 1, 12, y) && !J(20, y, 0, -1), 'tunely vedle sebe'); } line('tunnel', 16, 77, 31, 77); ok(way(16, 77, 31, 77) === 15, 'tunel tažený z roviny'); raze(23, 73); ok(!left() && way(12, 72, 34, 72) === 22, 'zbouraný tunel');

    // 5. přejezd přes dvě koleje, dvě silnice přes ně, dvě auta nezávisle
    clean(); line('rail', 4, 10, 34, 10); line('rail', 4, 11, 34, 11); road(20, 5, 20, 16); road(21, 16, 21, 5); ok([20, 21].every(x => way(x, 5, x, 16) === 11 && X.crossingRailAxis(x, 10) === 'x') && !way(20, 5, 21, 5), 'dvě silnice přes dvě koleje'); road(40, 5, 40, 15); road(41, 5, 41, 15); line('rail', 36, 8, 45, 8); ok(S.rail[8][40] && S.rail[8][41] && X.crossingRailAxis(40, 8) === 'x', 'kolej přes dvě silnice');
    clean(); for (const y of [10, 11]) { road(4, y, 34, y); put('paxStop', 5, y); put('paxStop', 33, y); } put('depot', 10, 9, 1); put('depot', 10, 12, 3); const id = (x, y) => S.stations.find(s => s.x === x && s.y === y).id; S.depots.forEach(d => K.buyBus(d)); ok(S.trucks.length === 2, 'auta'); S.trucks.forEach((k, i) => { k.orders = [{ id: id(33, 10 + i) }, { id: id(5, 10 + i) }]; K.dispatchTruck(k); });
    const rows = S.trucks.map(() => new Set()), far = S.trucks.map(() => 0); step(5000, () => S.trucks.forEach((k, i) => { if (k.out && Math.abs(k.y - Math.round(k.y)) < 1e-6 && k.y > 9 && k.y < 12) rows[i].add(k.y); far[i] = Math.max(far[i], k.x); })); ok(rows.every((r, i) => r.size === 1 && r.has(10 + i)) && far.every(x => x > 32), 'auta vyjela ze své silnice ' + rows.map(r => [...r]) + ' ' + far);
    // bez trasy bloudí jen po své silnici; řidič, který sjel z cesty, se vrátí na silnici spojenou s cílem
    S.trucks.forEach(k => { k.orders = []; k.path = []; }); const roam = S.trucks.map(() => new Set()); step(3000, () => S.trucks.forEach((k, i) => { if (k.out && Math.abs(k.y - Math.round(k.y)) < 1e-6 && k.y > 9 && k.y < 12) roam[i].add(k.y); })); ok(roam.every(r => r.size === 1), 'bloudění mimo svou silnici');
    { const k = S.trucks[0]; Object.assign(k, { out: true, x: 20, y: 13, path: [], drive: { hd: 0, sv: 0, free: true } }); const w = D.wayBack(k, { x: 33, y: 10 }); ok(w && w.nav.length && w.nav.every(q => q.y === 10), 'návrat na silnici k cíli ' + JSON.stringify(w && w.nav.slice(0, 2))); delete k.drive; }

    // 6. město: ulice hry zůstanou spojené, silnice těsně podél se nespojí, tahem na ulici ano; růst města jako dřív
    clean(); const rng = G.makeRng(7), t = TW.buildTown(1, 'Zkouška', 1, 30, 30, rng); S.towns = [t]; const streets = () => { const l = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (S.road[y][x] === 2) l.push([x, y]); return l; }, whole = () => { const seen = new Set(['30,30']); P.bfs(30, 30, (x, y) => { seen.add(x + ',' + y); return false; }); return streets().filter(q => !seen.has(q.join())).length; };
    ok(streets().length > 20 && !whole() && !S.cut.flat().some(Boolean), 'ulice města nejsou spojené'); const r0 = streets().reduce((a, q) => q[1] > a[1] ? q : a); ok(gap(r0[0], r0[1] + 6, r0[0], r0[1] + 1) === false, 'rada u konce ulice'); road(r0[0], r0[1] + 6, r0[0], r0[1] + 1); ok(way(r0[0], r0[1] + 6, 30, 30), 'silnice čelem ke konci ulice');
    const side = streets().find(([x, y]) => y === 30 && x > 31 && [0, 1].every(i => S.road[30][x + i] === 2 && !S.road[29][x + i])) || null; if (side) { for (let i = 0; i < 2; i++) { S.bld[29][side[0] + i] = 0; S.org[29][side[0] + i] = null; } road(side[0], 29, side[0] + 1, 29); ok(!J(side[0], 29, 0, 1), 'silnice podél ulice se spojila'); road(side[0], 29, side[0], 30); ok(J(side[0], 29, 0, 1), 'napojení na ulici'); } else ok(false, 'ulice na zkoušku souběhu');
    const real = Math.random; let q = 5; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; const h0 = t.houses, s0 = streets().length; for (let day = 1; day <= 1800; day++) { S.day = day; if (day % 30 === 0) GR.rollGrowthMonth(); if (day % 30 === 15) ['pax', 'planks', 'food'].forEach(k => GR.noteTown(1, k, 100)); for (let i = 0; i < C.DAY_TICKS; i++) GR.dailyGrowth(); } Math.random = real;
    ok(t.houses > h0 + 20 && streets().length >= s0 && !whole(), 'růst města: domů ' + h0 + ' → ' + t.houses + ', ulic ' + s0 + ' → ' + streets().length + ', odříznutých ' + whole());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (S.bld[y][x] === C.B.HOUSE && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => W.isPassable(x + a, y + b))) ok(false, 'dům bez ulice ' + x + ',' + y);

    // 7. uložení, načtení a hra starší verze: ta zůstane propojená
    clean(); road(5, 10, 25, 10); road(5, 11, 25, 11); line('rail', 5, 20, 25, 20); line('rail', 5, 21, 25, 21); const text = V.gameText(), cut = JSON.stringify(S.cut); S.cut.forEach(r => r.fill(0)); ok(V.loadText(text) === null && JSON.stringify(S.cut) === cut && !J(20, 10, 0, 1), 'uložení a načtení');
    const old = JSON.parse(text); old.version = 51; delete old.cut; ok(V.loadText(JSON.stringify(old)) === null && J(20, 10, 0, 1) && way(5, 10, 5, 11) === 1 && W.railJoined(20, 20, 0, 1), 'starší hra má zůstat propojená'); raze(20, 11); road(19, 11, 21, 11); ok(!J(20, 10, 0, 1) && J(20, 11, 1, 0), 'oddělení starší dvojice');
    const v52 = JSON.parse(text); v52.version = 52; v52.cut = v52.cut.split(',').map(s => { const [v, n] = s.split('*'); return (+v & 3) + (n ? '*' + n : ''); }).join(','); ok(V.loadText(JSON.stringify(v52)) === null && J(20, 10, 0, 1) && !W.railJoined(20, 20, 0, 1), 'hra 52: silnice spojené, koleje zvlášť');
    return out;
  });
  run.forEach(t => bad.push(t));
  // ukázka v Testovacím světě a snímky ve 3D
  await p.evaluate(async () => { (await import('/lab/world3d/main.js')).start({ test: true }); SVET.state.paused = true; }); await p.waitForFunction(() => SVET.view.ready && !SVET.world.list.some(c => c.dirty && c.d < 900), null, { timeout: 60000, polling: 200 });
  const demo = await p.evaluate(async () => { const S = SVET.state, W = await import('/src/world.js'), P = await import('/src/pathfinding.js'), way = (x, y, u, v) => !!P.bfs(x, y, (a, b) => a === u && b === v); return { ab: way(64, 59, 64, 60), bc: way(64, 60, 78, 61), side: W.roadJoined(78, 60, 0, 1), brew: way(20, 14, 24, 28), buses: S.trucks.filter(k => k.out && (Math.round(k.y) === 59 || Math.round(k.y) === 60) && k.x > 63).length }; });
  if (demo.ab || !demo.bc || demo.side || !demo.brew || demo.buses !== 2) bad.push('Testovací svět: ' + JSON.stringify(demo));
  if (OUT) for (const [n, x, y, d, t] of [['3d-souběh', 78, 60, 150, 0.8], ['3d-propojení', 72, 60.5, 60, 0.9]]) { await p.evaluate(([x, y, d, t]) => { const r = SVET.rig; r.follow = null; r.look(x, y, d, Math.PI / 4, t, true); r.step(0); r.step(3); r.step(3); }, [x, y, d, t]); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '/' + n + '.png' }); }
  // totéž na 2D mapě: kabina má stejná ramena jako mapa, náhled tahu ukáže radu
  const q = await b.newPage({ viewport: { width: 844, height: 390 } }); watch(q); await q.goto(URL0 + '/?2d'); await q.waitForTimeout(500); await q.click('#menu button'); await q.waitForTimeout(300);
  await q.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await q.waitForTimeout(1000);
  await q.evaluate(async () => { (await import('/src/state.js')).state.paused = true; });
  for (const [n, z, cx, cy] of [['2d-souběh', 2.4, 78, 60], ['2d-propojení', 5, 72, 60.5]]) { await q.evaluate(async ([z, cx, cy]) => { const { cam } = await import('/src/camera.js'), { state } = await import('/src/state.js'); cam.z = z; cam.x = 422 - (cx - cy) * 16 * z; cam.y = 195 - (cx + cy) * 8 * z; state.redraw = true; }, [z, cx, cy]); await q.waitForTimeout(700); if (OUT) await q.screenshot({ path: OUT + '/' + n + '.png' }); }
  await q.evaluate(async () => { const { cam } = await import('/src/camera.js'), { state } = await import('/src/state.js'); state.mode = 'road'; cam.z = 3; cam.x = 422 - (74 - 62) * 48; cam.y = 195 - (74 + 62) * 24; state.redraw = true; });   // tah zdola končí pole pod silnicí (74, 61)
  const xy = (x, y) => [422 + ((x + 0.5 - 74) - (y + 0.5 - 62)) * 48, 195 + ((x + 0.5 - 74) + (y + 0.5 - 62)) * 24]; await q.mouse.move(...xy(74, 63)); await q.mouse.down(); await q.mouse.move(...xy(74, 62), { steps: 4 }); const said = await q.evaluate(() => document.body.innerText); if (!/dotáhni až na druhou/.test(said)) bad.push('rada v náhledu 2D'); if (OUT) await q.screenshot({ path: OUT + '/2d-rada.png' }); await q.mouse.up();
  await b.close(); console.log(bad.length ? 'SELHALO:\n' + bad.join('\n') : 'OK: souběžné silnice'); process.exit(bad.length ? 1 : 0);
})();
