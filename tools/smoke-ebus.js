// Elektrobusy a elektrická auta (ebus.js): nákup vedle naftových, vybíjení, samočinné nabití v depu, depo bez proudu, prázdná baterie, čekání na proud, pořadí odběrů, provoz, rozjezd, uložení, okno depa a snímky.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-ebus.js [složka na snímky]
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(), bad = [], p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage(); p.on('pageerror', e => bad.push('chyba stránky: ' + e.message));
  const open = async () => { await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(400); };
  await open();
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), { state: s } = await im('state'), S = await im('state'), C = await im('config'), W = await im('world'), U = await im('buildings'), T = await im('trucks'), L = await im('gameLoop'), E = await im('ebus'), Y = await im('eras'), M = await im('motion'), O = await im('power'), G = await im('generation'), K = await im('economy'), V = await im('saves'), bad = [], log = [], ok = (n, c, x) => { log.push((c ? 'ok ' : 'CHYBA ') + n + (x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) bad.push(n + ' ' + JSON.stringify(x)); };
    C.setMapSize(64); S.resetGame(); let q = 7; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; G.generateWorld(5, 'flat', 'mid'); const N = C.N, B = C.B, clean = t => String(t).replace(/<[^>]*>/g, '');
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) s.hgt[y][x] = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { s.map[y][x] = 0; s.stock[y][x] = 0; s.bld[y][x] = 0; s.road[y][x] = 0; s.rail[y][x] = 0; s.org[y][x] = null; s.house[y][x] = 0; s.bridge[y][x] = 0; }
    Object.keys(s.inds).forEach(k => { s.inds[k] = []; }); s.towns = []; s.trucks = []; s.stations = []; s.depots = []; s.startYear = 2000; s.day = 1; s.money = 1e7;
    const put = (m, x, y) => { s.mode = m; U.startGhost(m, { x, y }); return U.confirmGhost(); };
    [[4, 19], [50, 19]].forEach(([x, y], i) => { const id = i + 1; s.towns.push({ id, name: 'T' + id, x, y, r: 3, pop: 400, kind: 1, houses: 12, got: {}, last: {}, gp: 0 }); for (let j = 0; j < 12; j++) { const a = x + j % 6, c = y + 2 + Math.floor(j / 6); s.bld[c][a] = B.HOUSE; s.org[c][a] = { x: a, y: c }; s.house[c][a] = id * 8 + 4; } });
    s.inds.coal.push({ x: 4, y: 15, lv: 1, coal: 0, reserve: 1e6, mined: 0 }); W.setBuilding(4, 15, B.COAL); s.inds.power.push({ x: 50, y: 14, lv: 1, coal: 0, n: 0, mwh: 0 }); W.setBuilding(50, 14, B.POWER);
    U.commitLine('road', { x: 2, y: 20 }, { x: 58, y: 20 }); put('stop', 7, 20); put('stop', 48, 20); put('paxStop', 9, 20); put('paxStop', 52, 20); put('depot', 28, 19); put('depot', 40, 21);
    const d = s.depots[0], far = s.depots[1], ld = s.stations.filter(o => o.kind !== 'pax'), px = s.stations.filter(o => o.kind === 'pax'), P = s.inds.power[0]; ok('trať stojí', s.stations.length === 4 && s.depots.length === 2 && far, s.stations.length);
    const tick = (n, coal = 600) => { for (let i = 0; i < n; i++) { if (coal !== null) P.coal = coal; s.speedIndex = 0; s.acc = 1; L.update(); for (let j = 0; j < 19; j++) L.simStep(); s.pops = []; s.sfxQ = []; s.trucks.forEach(k => { k.cond = Math.max(k.cond, 90); k.broken = 0; }); } };
    const go = (k, st) => { k.orders = st.map(o => ({ id: o.id })); return clean(T.dispatchTruck(k)); }, last = () => s.trucks[s.trucks.length - 1];

    // nabídka: elektrické modely jsou vedle naftových
    for (let y = 1918; y <= 2035; y++) for (const k of ['bus', 'truck']) { const v = Y.newestIn(y, k); if (!v || v.electric) bad.push('rok ' + y + ' nemá naftový ' + k); }
    ok('v roce 2000 se elektrobus neprodává', !E.evModel('bus') && /ještě neprodává/.test(T.buyEv(d, 'bus')) && !s.trucks.length);
    s.startYear = 2025; ok('v roce 2025 oba modely', T.roadModel('bus').id === 'crossway' && E.evModel('bus').electric && E.evModel('truck').electric, [E.evModel('bus').name, E.evModel('truck').name]);
    Y.VEHICLES.filter(v => v.electric).forEach(v => ok('údaje ' + v.id, v.info.maker && v.info.text && v.info.source && v.electric.range > 100));

    // depo bez proudu: varování při nákupu, jezdí dál a s prázdnou baterií se plouží, ale nestojí
    ok('nákup varuje', /nenabije/.test(clean(T.buyEv(d, 'bus')))); const e = last(); ok('nové je nabité', e.bat === 1); ok('naftové baterii nemá', (T.buyBus(d), last().bat === undefined)); const n = last();
    go(e, px); go(n, px); let g = 0; while (e.bat > 0 && g++ < 1500) tick(1); ok('baterie se vybila za polí', e.odo > 150 && e.odo < 400 && e.bat === 0, e.odo);
    ok('zpráva o depu bez proudu', /není připojené k elektřině/.test(clean(s.notice || '')), clean(s.notice || '').slice(0, 160)); const o0 = e.odo; let v = 0; for (let i = 0; i < 300; i++) { tick(1); v = Math.max(v, e.v); } ok('s prázdnou baterií jede pomalu, ale jede', e.odo > o0 + 20 && v < T.modelOf(e).speed * 0.35, [e.odo - o0, +(v / T.modelOf(e).speed).toFixed(2)]); ok('stav prázdná', /prázdná baterie/.test(clean(T.truckStatus(e))), clean(T.truckStatus(e)));

    // připojení depa vedením: vozidlo se samo zajede nabít a pokračuje
    const msg = clean(U.commitLine('pline', { x: 50, y: 15 }, { x: 28, y: 19 })); ok('vedení k depu', E.depotPower(d) === 'ok' && /nabíjení v depu/.test(msg), msg); ok('druhé depo proud nemá', E.depotPower(far) === 'none');
    const earned = e.earned; let sawIn = 0, mw = 0, st = ''; g = 0; while (e.bat < 0.9 && g++ < 1500) { tick(1); if (e.recharge) { sawIn++; mw = Math.max(mw, O.powerNet().termAt(d).chUsed); st = clean(T.truckStatus(e)); } } ok('samo se nabilo v depu', sawIn > 3 && mw > 0.9 && /nabíjí se/.test(st), [sawIn, +mw.toFixed(1), st]);
    tick(200); ok('po nabití jede dál a vydělává', e.out && e.earned > earned, [e.out, e.earned - earned]); let low = 1; for (let i = 0; i < 2000; i++) { tick(1); low = Math.min(low, e.bat); } ok('s proudem se už nevybije', low > 0.02, +low.toFixed(2));

    // elektrárna nedává proud: nabíječka čeká a pak vozidlo pustí dál
    const isl = () => O.powerNet().termAt(d); e.bat = 0.5; g = 0; E.sendToCharge(e); while (!e.recharge && g++ < 600) tick(1); ok('tlačítko Nabít', e.recharge); const wind = P.heat; C.POWER.base = 0; P.heat = 0; let wait = 0; while (e.recharge && wait < 400) { P.coal = 0; P.heat = 0; tick(1, 0); wait++; }
    ok('bez proudu nečeká věčně', !e.recharge && e.out && wait > 10 && wait < 60, wait); ok('depo hlásí, že elektrárna nedává proud', E.depotPower(d) === 'dead' && /nedává proud/.test(E.depotLines(d).join())); C.POWER.base = 2; P.heat = wind; tick(20);

    // pořadí: města mají přednost před nabíjením, nabíjení před prodejem; na záložní výkon se nabíjí i bez uhlí
    const home = { x: 50, y: 21 }; U.commitLine('pline', { x: 53, y: 15 }, home); U.commitLine('pline', { x: 53, y: 17 }, home); s.towns[1].pop = 5000; e.skipChg = 0; e.bat = 0.1; T.recallTruck(e); g = 0; while (e.out && g++ < 900) tick(1); e.bat = 0.1; tick(3); const i1 = isl(); ok('město na síti', i1.towns.length === 1, i1.towns.length); ok('na nabíjení zbude po městě', i1.townUsed > 5 && i1.chUsed <= i1.chNeed && i1.chUsed > 0, [i1.townUsed, i1.chUsed, i1.chNeed].map(v => +v.toFixed(2)));
    ok('součet nepřekročí výkon', i1.demand + i1.indUsed + i1.townUsed + i1.chUsed <= i1.avail + 0.01); ok('v depu se dobíjí i odstavené', (tick(40), e.bat > 0.9 && !e.out), +e.bat.toFixed(2));

    // náklad, kopec, provoz, rozjezd
    ok('nákup auta na uhlí', /koupeno/.test(T.buyEv(d, 'coal')) && last().cargo === 'coal'); const t = last(); ok('elektrická pošta', /koupeno/.test(T.buyEv(d, 'mail')) && last().bat === 1 && T.isMail(last())); s.trucks.pop();
    const use = (load, up) => { t.load = load; t.bat = 1; E.drain(t, 10, up); const u = 1 - t.bat; t.bat = 1; t.load = 0; return u; }; ok('plné a do kopce bere víc', use(T.capOf(t), false) > use(0, false) * 1.2 && use(0, true) > use(0, false) * 1.5);
    T.buyCoalTruck(d); const td = last(); t.driven = td.driven = 50; ok('levnější provoz', K.truckMonthCost(t) < K.truckMonthCost(td) * 0.7, [K.truckMonthCost(t), K.truckMonthCost(td)]); t.driven = td.driven = 0; ok('rychlejší rozjezd', M.motionOf(t).up < M.motionOf(td).up * 0.7);
    go(t, ld); go(td, ld); tick(1500); ok('elektrické auto vozí uhlí', t.earned > 0 && t.odo > 200, [t.earned, td.earned, t.odo]);
    ok('v panelu depa', /Nabíjení/.test(E.depotLines(d).join()) && E.depotLines(far).join().includes('není připojené')); ok('panel elektrárny', /nabíjení v depu/.test(O.plantLines(P).join()));

    // uložení a načtení; zbourání depa odpojí vedení
    const bats = s.trucks.map(k => k.bat), rc = e.recharge; V.saveGame(1); s.trucks = []; ok('načtení', V.loadGame(1) === null && JSON.stringify(s.trucks.map(k => k.bat)) === JSON.stringify(bats)); tick(50);
    s.trucks = []; U.demolish({ x: 28, y: 19 }); ok('bourání depa', !s.bld[19][28] && !s.pline[19][28]); ok('odpojené depo zmizelo ze sítě', !O.powerNet().islands.size || [...O.powerNet().islands.values()].every(i => i.depots.every(o => o.x !== 28)));
    return { bad, log };
  });
  r.log.forEach(l => console.log(l)); bad.push(...r.bad);
  // rozhraní v Testovacím světě: záložka Elektřina, okno nákupu, panel vozidla
  await open(); const click = t => p.evaluate(t => { const q = [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)); if (q) q.click(); return !!q; }, t); await click('Nová hra'); await click('Testovací'); await click('Testovací'); await p.waitForTimeout(1200);
  const ui = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), { state: s } = await im('state'), T = await im('trucks'), W = await im('testworld'), E = await im('ebus'), { cam } = await im('camera'), d = s.depots.find(q => q.x === 32 && q.y === 15), ev = s.trucks.filter(k => k.bat !== undefined), out = { log: W.lastLog.filter(l => /elektro|proud depo/.test(l[0])), power: E.depotPower(d), n: ev.length };
    s.startYear = 2025; s.infoSel = { x: 32, y: 15 }; s.paused = false; ev.slice(0, 2).forEach(k => T.dispatchTruck(k)); window.ev = ev; cam.z = 5; const { TW, TH } = await im('config'); cam.x = innerWidth / 2 - (32 - 15) * TW / 2 * cam.z - 60; cam.y = innerHeight / 2 - (32 + 15) * TH / 2 * cam.z - 40; s.redraw = true; return out; });
  console.log(JSON.stringify(ui)); if (ui.power !== 'ok' || ui.n !== 5) bad.push('Testovací svět: elektrické depo'); await p.waitForTimeout(900);
  const press = (sel, t) => p.evaluate(([sel, t]) => { const q = [...document.querySelectorAll(sel + ' button')].find(x => x.textContent.includes(t)); if (q) q.click(); return !!q; }, [sel, t]);
  if (!await press('#bp', 'Nové vozidlo')) bad.push('chybí Nové vozidlo'); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('#bp .iib').click()); await p.waitForTimeout(150); if (!/Nabíjení/.test(await p.textContent('#bp'))) bad.push('panel depa nemá nabíjení');
  const before = await p.textContent('#nv'); if (/⚡ Autobus/.test(before)) bad.push('elektrický model se ukazuje mezi naftovými'); if (!await press('#nv', 'Elektřina')) bad.push('chybí záložka Elektřina'); await p.waitForTimeout(150); const nv = await p.textContent('#nv'); if (!/Dojezd/.test(nv) || !/se nabije/.test(nv)) bad.push('okno nákupu nemá dojezd: ' + nv.slice(0, 200)); if (OUT) await p.screenshot({ path: OUT + '/ebus-nakup.png' });
  await p.evaluate(() => ([...document.querySelectorAll('#bp .drow')].find(r => /🔋|🪫|⚡/u.test(r.textContent)) || document.querySelector('#bp .drow')).click()); await p.waitForTimeout(150); if (!await press('#bp', 'Trasa')) bad.push('nejde otevřít trasu vozidla'); await p.waitForTimeout(300); if (!await press('#tp', '←')) bad.push('z trasy nejde zpět do panelu vozidla'); await p.waitForTimeout(150); const tp = await p.textContent('#tp'); if (!/Baterie/.test(tp) || !/dojezd/.test(tp)) bad.push('panel vozidla nemá baterii: ' + tp.slice(0, 300)); if (OUT) await p.screenshot({ path: OUT + '/ebus-panel.png' });
  await press('#tp', 'Zavřít'); await press('#bp', 'Zavřít'); await press('#nv', '✕');
  await p.evaluate(async () => {   // vzhled: elektrická a naftová vozidla ve všech čtyřech směrech, depo se sloupkem
    const im = n => import('/src/' + n + '.js'), { state: s } = await im('state'), T = await im('trucks'), Y = await im('eras'), { cam } = await im('camera'), { TW, TH } = await im('config'), d = s.depots.find(q => q.x === 32 && q.y === 15); s.speedIndex = 0; s.paused = true; s.trucks = s.trucks.filter(k => k.bat !== undefined && !k.out); s.money = 1e6; s.trucks[0].bat = 0.4;
    ['bus', 'mail', 'coal'].forEach((c, i) => [0, 1, 2, 3].forEach(f => { T.buyEv(d, c); const k = s.trucks[s.trucks.length - 1]; Object.assign(k, { out: true, face: f, x: 27 + f * 1.5, y: 14 + 1 + i, load: i === 2 ? 20 : 0 }); }));
    [0, 1].forEach(f => { T.buyBus(d); Object.assign(s.trucks[s.trucks.length - 1], { out: true, face: f, x: 33 + f * 1.4, y: 16 }); T.buyCoalTruck(d); Object.assign(s.trucks[s.trucks.length - 1], { out: true, face: f, x: 33 + f * 1.4, y: 17, load: 20 }); });
    cam.z = 7; cam.x = innerWidth / 2 - (31 - 16) * TW / 2 * cam.z; cam.y = innerHeight / 2 - (31 + 16) * TH / 2 * cam.z; s.notice = null; s.pops = []; s.redraw = true; ['bp', 'tp', 'nv', 'hint'].forEach(i => { const e = document.getElementById(i); if (e) e.style.visibility = 'hidden'; }); });
  await p.waitForTimeout(700); if (OUT) await p.screenshot({ path: OUT + '/ebus-vzhled.png' });
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: elektrobusy'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
