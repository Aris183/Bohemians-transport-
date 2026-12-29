// Kontrola napájení troleje (elektrárna → vedení → měnírna → trolej). Nepovinný argument = cesta ke snímku.
const { chromium } = require('playwright');
const shot = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: shot ? 2 : 1 })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'); const T = await import('/src/trucks.js'); const L = await import('/src/gameLoop.js'); const U = await import('/src/buildings.js'); const S = await import('/src/saves.js'); const { B, COST } = await import('/src/config.js'); const W = await import('/src/power.js'); const E = await import('/src/production.js');
    state.startYear = 1990; state.money = 1e7; state.speedIndex = 0; state.day = 1; const out = {}, clean = s => String(s).replace(/<[^>]+>/g, ''), ok = (n, v, info) => { out[n] = [!!v, info]; };
    // čistý stůl: žádné vedení ani měnírny
    state.subs.slice().forEach(s => U.demolish({ x: s.x, y: s.y })); for (const row of state.pline) row.fill(0); W.touchPower();
    ok('bourani menirny', !state.subs.length && !state.bld.flat().includes(B.SUBST));
    U.commitLine('railStation', { x: 38, y: 62 }, { x: 40, y: 62 });   // trolej na trati 2 už v Testovacím světě visí
    const plant = state.inds.power[0], st = x => state.stations.find(s => s.x === x && s.y === 62).id, rd = state.depots.find(d => d.rail && d.x === 30 && d.y === 63);
    T.buyTrain(rd, 9, ['pax', 'pax']); let k = state.trucks[state.trucks.length - 1]; k.orders = [{ id: st(20) }, { id: st(38) }]; k.full = false;
    // coal = 0: elektrárna bez uhlí, jinak zásoba na celý běh
    const run = (n, coal) => { let v = 0, stop = 0; for (let i = 0; i < n; i++) { L.simStep(); if (i % 20 === 19) { plant.coal = coal; E.dailyProduction(); } state.trucks.forEach(q => { q.cond = 100; q.broken = 0; }); v = Math.max(v, k.v || 0); } return v; };
    const said = clean(T.dispatchTruck(k)); run(400, 100);
    ok('bez pripojeni ceka', k.odo === 0 && /není připojená k elektrárně/.test(T.truckStatus(k)) && /není připojená/.test(said), clean(T.truckStatus(k)));
    // měnírna: jen vedle troleje, klepnutí na kolej posune náhled vedle ní
    ok('menirna jen u troleje', !U.canPlace('subst', 33, 55).ok, clean(U.canPlace('subst', 33, 55).msg));
    state.mode = 'subst'; const g = clean(U.startGhost('subst', { x: 33, y: 62 })); const gh = { ...state.ghost }; const m0 = state.money; const built = clean(U.confirmGhost());
    ok('stavba menirny', state.subs.length === 1 && Math.abs(gh.y - 62) === 1 && m0 - state.money === COST.subst && /Měnírna/.test(g), [g, built]);
    run(200, 100); ok('menirna bez vedeni', k.odo === 0 && /spoj měnírnu vedením/.test(T.truckStatus(k)), clean(T.truckStatus(k)));
    // vedení tahem od elektrárny k měnírně; kříží silnici, trať i nádraží
    const s = state.subs[0], pv = U.planLine('pline', { a: { x: plant.x, y: plant.y + 3 }, b: s }), m1 = state.money, bv = clean(U.commitLine('pline', { x: plant.x, y: plant.y + 3 }, s));
    const nLine = state.pline.flat().filter(Boolean).length, poles = [...W.powerNet().poles.values()].filter(q => !q.term);
    ok('stavba vedeni', pv.ok && m1 - state.money === pv.cost && /pod proudem/.test(bv) && nLine > 10, [clean(pv.msg), bv]);
    ok('stozary jen na volnem poli', poles.length > 3 && poles.every(q => !state.bld[q.y][q.x] && !state.rail[q.y][q.x] && !state.road[q.y][q.x] && state.map[q.y][q.x] !== 2), poles.length);
    ok('znovu stejny tah nic nezbori', !U.planLine('pline', { a: { x: plant.x, y: plant.y + 3 }, b: s }).ok, clean(U.planLine('pline', { a: { x: plant.x, y: plant.y + 3 }, b: s }).msg));
    // plný proud
    const vFull = run(1500, 1000), o1 = k.odo; ok('s proudem jede', o1 > 20 && !/proud/.test(T.truckStatus(k)), [Math.round(o1), vFull.toFixed(3), clean(T.truckStatus(k))]);
    const lap = coal => { const o = k.odo; run(2400, coal); return k.odo - o; }; const full = lap(1000);
    // bez uhlí: poloviční rychlost, ale nestojí
    run(6000, 0); const weak = lap(0), wsAll = []; for (let i = 0; i < 300 && !wsAll.length; i++) { run(5, 0); if (k.path.length && /málo proudu/.test(T.truckStatus(k))) wsAll.push(clean(T.truckStatus(k))); }
    ok('bez uhli pomaleji a nezastavi', weak > 10 && weak < full * 0.75, [Math.round(full), Math.round(weak), wsAll[0]]); ok('hlaska malo proudu', wsAll.length === 1);
    // zase uhlí → rychle se zotaví; přetížení mnoha vlaky
    run(600, 1000); const again = lap(1000); ok('po dodani uhli zase naplno', again > full * 0.85, Math.round(again));
    const net = W.powerNet().subAt(s), before = net.level; for (let i = 0; i < 6; i++) { T.buyTrain(rd, 9, ['pax']); const q = state.trucks[state.trucks.length - 1]; q.orders = k.orders.map(o => ({ ...o })); q.out = true; q.v = 0.2; q.x = 22 + i; q.y = 62; q.path = [{ x: 22 + i, y: 62 }]; }
    let over = false, lvText = ''; for (let i = 0; i < 40 && !over; i++) { state.trucks.forEach(q => { if (q.loco === 9) q.v = 0.2; }); for (let j = 0; j < 20; j++) W.powerStep(); over = W.powerNet().subAt(s).level === 'weak'; }
    lvText = clean(U.buildingInfo({ x: s.x, y: s.y }).lines.join(' | ')); ok('pretizeni = slaby proud', before === 'ok' && over && /elektrárna nestačí/.test(lvText), lvText);
    state.trucks = state.trucks.filter(q => q === k || q.loco !== 9);
    run(300, 1000); ok('panel elektrarny', /Výkon/.test(U.buildingInfo(plant).lines.join()) && /Měníren v síti/.test(U.buildingInfo(plant).lines.join()), clean(U.buildingInfo(plant).lines.join(' | ')));
    // uložení a načtení
    const sum = () => JSON.stringify([state.pline.flat().filter(Boolean).length, state.subs, state.powerRule, state.inds.power[0].heat > 0]), a0 = sum(); S.saveGame('9'); for (const row of state.pline) row.fill(0); state.subs = []; S.loadGame('9');
    k = state.trucks.find(q => q.loco === 9); ok('ulozeni a nacteni', sum() === a0 && W.powerNet().subAt(state.subs[0]).level !== 'none', a0);
    const p2 = state.inds.power[0]; const go = (n, coal) => { for (let i = 0; i < n; i++) { L.simStep(); if (i % 20 === 19) { p2.coal = coal; E.dailyProduction(); } state.trucks.forEach(q => { q.cond = 100; q.broken = 0; }); } };
    // přestřižené vedení za jízdy: vlak dojede do zastávky, tam čeká; do depa se dostane vždy
    for (let i = 0; i < 6000 && !(k.path.length > 8 && k.v > 0 && !state.bld[Math.round(k.y)][Math.round(k.x)]); i++) go(1, 1000); const cut = [...W.powerNet().poles.values()].find(q => !q.term), msg = clean(U.demolish({ x: cut.x, y: cut.y })), oc = k.odo; go(120, 1000); const mid = clean(T.truckStatus(k)), moving = k.odo > oc; go(6000, 1000);
    ok('prestrizene vedeni', /Vedení odstraněno/.test(msg) && moving && /není připojená/.test(T.truckStatus(k)) && /bez proudu, dojíždí/.test(mid) && k.out && !k.path.length && state.bld[Math.round(k.y)][Math.round(k.x)] === B.RSTOP, [msg, moving, mid, clean(T.truckStatus(k)), k.path.length]);
    T.recallTruck(k); go(8000, 1000); ok('bez proudu dojede do depa', !k.out, clean(T.truckStatus(k)));
    ok('oprava jednim tahem', /pod proudem/.test(U.commitLine('pline', { x: p2.x, y: p2.y + 3 }, state.subs[0])));
    // stavění pod vedením: silnice projde (stožár si popojde), dům ani letiště na rohový stožár ne
    const run0 = [...W.powerNet().poles.values()].find(q => !q.term && (state.pline[q.y][q.x] === 10 || state.pline[q.y][q.x] === 5)), corner = [...W.powerNet().poles.values()].find(q => !q.term && state.pline[q.y][q.x] !== 10 && state.pline[q.y][q.x] !== 5);
    const d = state.pline[run0.y][run0.x] === 10 ? [1, 0] : [0, 1]; U.commitLine('road', { x: run0.x - d[0], y: run0.y - d[1] }, { x: run0.x + d[0], y: run0.y + d[1] });
    ok('silnice pod vedenim', state.road[run0.y][run0.x] && [...W.powerNet().poles.values()].every(q => q.term || !state.road[q.y][q.x]), [run0.x, run0.y]); ok('rohovy stozar', corner ? !U.canPlace('depot', corner.x, corner.y).ok : true, corner && clean(U.canPlace('depot', corner.x, corner.y).msg));
    // výkon výpočtu sítě
    const t0 = performance.now(); for (let i = 0; i < 20; i++) { W.touchPower(); W.powerNet(); } out.stavbaSiteMs = +((performance.now() - t0) / 20).toFixed(2); const t1 = performance.now(); for (let i = 0; i < 2000; i++) W.powerStep(); out.krokMs = +((performance.now() - t1) / 2000).toFixed(4);
    // migrace: hra verze 39 s trolejí (bez měníren) jezdí dál
    T.dispatchTruck(k); S.saveGame('9'); const key = Object.keys(localStorage).find(q => q.endsWith('9')), saved = localStorage[key];
    const strip = noWire => { const o = JSON.parse(saved); o.version = 39; delete o.pline; delete o.subs; delete o.powerRule; o.inds.power.forEach(q => delete q.heat); if (noWire) o.wire = '0*' + o.size * o.size; return JSON.stringify(o); };
    localStorage[key] = strip(false); const lr = S.loadGame('9'); const k2 = state.trucks.find(q => q.loco === 9), o3 = k2.odo; const p3 = state.inds.power[0]; for (let i = 0; i < 2000; i++) { L.simStep(); if (i % 20 === 19) { p3.coal = 0; E.dailyProduction(); } k2.cond = 100; k2.broken = 0; }
    ok('stara hra jezdi dal', state.powerRule === false && !state.subs.length && k2.odo - o3 > 20, [lr, Math.round(k2.odo - o3), clean(T.truckStatus(k2))]);
    localStorage[key] = strip(true); S.loadGame('9'); ok('stara hra bez troleje ma nove pravidlo', state.powerRule === true);
    localStorage[key] = saved; S.loadGame('9'); state.pops = []; const c = (await import('/src/camera.js')).cam, q = state.subs[0]; c.z = 3; c.x = 420 - (q.x - q.y) * 48; c.y = 230 - (q.x + q.y) * 24; return out;
  });
  if (shot) { await p.waitForTimeout(500); await p.screenshot({ path: shot }); }
  const bad = Object.entries(r).filter(([, v]) => Array.isArray(v) && v[0] === false).map(([n]) => n);
  console.log(JSON.stringify(r, null, 1)); const good = !bad.length && !errs.length;
  console.log(good ? 'OK: napájení' : 'CHYBA napájení: ' + bad.join(', ') + ' ' + errs.join('; ')); await b.close(); process.exit(good ? 0 : 1); })();
