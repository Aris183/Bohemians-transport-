// Volná jízda: vozidla bez příkazů a zastávek vyjedou z depa a jezdí po síti, vlak i bez vagónů, letadlo jen na stání; převzetí řízení, návrat, uložení a přechod na trasu.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 740, height: 320 } }), errs = []; p.on('pageerror', e => errs.push(e.stack.slice(0, 300))); require('./oldlocos.js')(p);
  await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(300);
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), { state: s } = await im('state'), S = await im('state'), C = await im('config'), U = await im('buildings'), T = await im('trucks'), L = await im('gameLoop'), G = await im('generation'), D = await im('drive'), V = await im('saves'), Tr = await im('traffic'), bad = [], out = {}, ok = (c, m) => { if (!c) bad.push(m); }, plain = t => String(t).replace(/<[^>]*>/g, '');
    C.setMapSize(64); S.resetGame(); G.generateWorld(5, 'flat', 'mid'); const N = C.N;
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) s.hgt[y][x] = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { s.map[y][x] = 0; s.stock[y][x] = 0; s.bld[y][x] = 0; s.road[y][x] = 0; s.rail[y][x] = 0; s.org[y][x] = null; s.house[y][x] = 0; s.bridge[y][x] = 0; }
    Object.keys(s.inds).forEach(k => { s.inds[k] = []; }); s.towns = []; s.trucks = []; s.stations = []; s.depots = []; s.regrow = []; s.startYear = 1965; s.day = 1; s.money = 1e7; s.powerRule = false; s.paused = true;
    const line = (m, x0, y0, x1, y1) => U.commitLine(m, { x: x0, y: y0 }, { x: x1, y: y1 }), put = (m, x, y) => { s.mode = m; const a = U.startGhost(m, { x, y }); return [a, U.confirmGhost()]; }, step = n => { for (let i = 0; i < n; i++) { if (i % 20 === 0) Tr.trafficFrame(); L.simStep(); s.trucks.forEach(k => { k.cond = 100; k.broken = 0; }); } };
    // depo bez silnice nevyšle; pak okruh se slepou odbočkou
    put('depot', 8, 11); const d = s.depots[0]; T.buyBus(d); T.buyCoalTruck(d); out.bezSilnice = plain(T.dispatchTruck(s.trucks[0])); ok(/silnice/.test(out.bezSilnice) && !s.trucks[0].out, 'depo bez silnice');
    line('road', 4, 10, 30, 10); line('road', 30, 10, 30, 24); line('road', 30, 24, 4, 24); line('road', 4, 24, 4, 10); line('road', 18, 10, 18, 4);
    for (let i = 0; i < 4 && /nevede/.test(T.dispatchTruck(s.trucks[0])); i++) U.rotateDepot(d); s.trucks[0].out = false;
    line('rail', 4, 40, 50, 40); put('railDepot', 8, 41); const rd = s.depots.find(q => q.rail);
    out.vlak = plain(T.buyTrain(rd, C.LOCOS[0].id, [])); const [bus, car, tr] = s.trucks; if (!tr || !d || !rd) return { out, bad: ['stavba: ' + out.vlak + !!d + !!rd] };
    ok(!s.stations.length, 'nemá tu být žádná zastávka'); out.hlasky = s.trucks.map(k => plain(T.dispatchTruck(k))); ok(s.trucks.every(k => k.out), 'nevyjela');
    const seen = s.trucks.map(() => new Set()), still = [0, 0, 0], most = [0, 0, 0]; for (let i = 0; i < 6000; i++) { step(1); s.trucks.forEach((k, j) => { seen[j].add(Math.round(k.x) + ',' + Math.round(k.y)); still[j] = k.v ? 0 : still[j] + 1; most[j] = Math.max(most[j], still[j]); }); }
    out.poli = seen.map(q => q.size); out.nejdelStoji = most; ok(seen.every(q => q.size > 25), 'málo projetých polí ' + out.poli); ok(most.every(n => n < 200), 'dlouho stojí ' + most); out.stav = s.trucks.map(k => plain(T.truckStatus(k))); ok(out.stav.every(t => /volně/.test(t) || /koloně/.test(t)), 'stav');
    // řízení: s plynem jede dál a na konci cesty dostane další; úplná kontrola a návrat na nejbližší silnici
    ok(D.takeOver(bus), 'řízení nejde převzít'); D.setPedals(bus, 1, 0); const o0 = bus.odo; step(1500); ok(bus.odo - o0 > 20, 'řízené vozidlo nejede: ' + (bus.odo - o0)); ok(D.driveInfo(bus).name === null, 'cíl volné jízdy se nemá jmenovat');
    let g = 0; while ((bus.x < 8 || bus.x > 28 || Math.abs(bus.y - 10) > 0.1 && Math.abs(bus.y - 24) > 0.1 || state(bus)) && g++ < 6000) step(1); function state(k) { return !k.path.length; }
    D.takeFree(bus); D.setPedals(bus, 1, 0, 1); step(70); const off = !s.road[Math.round(bus.y)][Math.round(bus.x)]; out.mimo = off; const okBack = D.handOver(bus); step(800); ok(okBack && !bus.back && s.road[Math.round(bus.y)][Math.round(bus.x)], 'návrat na silnici ' + JSON.stringify(bus.back)); const o1 = bus.odo; step(600); ok(bus.odo > o1, 'po návratu nejede');
    // uložení, odvolání do depa
    ok(V.loadText(V.gameText()) === null, 'uložení'); const [b2, c2, t2] = s.trucks; step(200); s.trucks.forEach(k => T.recallTruck(k)); step(4000); ok(s.trucks.every(k => !k.out), 'nevrátila se do depa ' + s.trucks.map(k => k.out));
    // nové zastávky a trasa: vozidlo přejde na trasu, vlak bez vagónů objíždí nádraží
    put('paxStop', 12, 10); put('paxStop', 25, 24); line('railStation', 12, 40, 14, 40); line('railStation', 40, 40, 42, 40); const ps = s.stations.filter(q => !q.rail), rs = s.stations.filter(q => q.rail); if (ps.length < 2 || rs.length < 2) { bad.push('zastávky ' + ps.length + ' ' + rs.length); return { out, bad }; }
    const stat = k => plain(T.truckStatus(k)); c2.orders = []; const visit = new Set(); b2.orders = ps.map(q => ({ id: q.id })); t2.orders = rs.map(q => ({ id: q.id })); out.trasa = [b2, t2].map(k => plain(T.dispatchTruck(k))); let tv = new Set(); for (let i = 0; i < 5000; i++) { step(1); if (b2.at) visit.add(b2.at); const q = s.org[Math.round(t2.y)][Math.round(t2.x)]; if (q) tv.add(q.x); }
    ok(visit.size === 2 && !/volně/.test(stat(b2)), 'autobus na trase ' + [...visit] + stat(b2)); ok(tv.has(12) && tv.has(40), 'vlak bez vagónů po trase ' + [...tv]);
    // letadlo na jediném letišti: vyjede na stání a nevzlétne
    s.towns = []; put('airport', 40, 5); const ad = s.depots.find(q => q.air); if (!ad) { bad.push('letiště nestojí'); return { out, bad }; } T.buyPlane(ad); const a = s.trucks.find(k => k.air); out.letadlo = plain(T.dispatchTruck(a)); const ph = new Set(); for (let i = 0; i < 4000; i++) { step(1); ph.add(a.ph); }
    out.faze = [...ph]; ok(a.out && a.ph === 'stand' && !ph.has('take') && !ph.has('cruise') && a.z === 0, 'letadlo ' + out.faze); out.letadloStav = stat(a); T.recallTruck(a); step(3000); ok(!a.out, 'letadlo se nevrátilo do hangáru'); return { out, bad };
  });
  await b.close(); console.log(JSON.stringify(r.out)); const bad = r.bad.concat(errs); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: volná jízda'); process.exit(bad.length ? 1 : 0);
})();
