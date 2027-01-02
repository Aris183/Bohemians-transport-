// Maglev (mag.js): stavba žlabu, oddělení od kolejí, nákup a jízda, přejezdy, bourání, uložení.
// Použití: `python3 -m http.server 8765 &`, pak `NODE_PATH=$(npm root -g) node tools/smoke-maglev.js [adresa]`.
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/', SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto(URL + '?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(800);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'), T = await import('/src/trucks.js'), L = await import('/src/gameLoop.js'), B = await import('/src/buildings.js'), W = await import('/src/world.js'), S = await import('/src/saves.js');
    const o = {}, ok = (k, v) => { o[k] = !!v; }, txt = s => String(s).replace(/<[^>]+>/g, ''), N = state.map.length;
    ok('zamceno_pred_2027', T.currentYear() < 2027); state.startYear = 2030; state.money = 20000000;
    // čistá rovná louka místo zkušebního světa
    const X = 2, Y = 40;
    state.trucks = []; state.stations = []; state.depots = []; state.towns = []; state.sights = [];
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) state.hgt[y][x] = 0;
    for (const g of ['map', 'stock', 'bld', 'road', 'rail', 'dg', 'cut', 'way', 'mag', 'wire', 'pline', 'bridge', 'tunnel', 'house', 'hyr', 'hole', 'fnd']) for (const row of state[g]) row.fill(0);
    for (const row of state.org) row.fill(null); for (const k in state.inds) state.inds[k] = [];
    const p = (i, j = 0) => ({ x: X + i, y: Y + j });
    o.stavba = txt(B.commitLine('mag', p(2), p(30)));
    ok('zlab', Array.from({ length: 29 }, (_, i) => i + 2).every(i => state.rail[Y][X + i] && state.mag[Y][X + i]));
    B.commitLine('railStation', p(3), p(8)); B.commitLine('railStation', p(24), p(29));
    B.startGhost('railDepot', p(16, 1)); o.depo = txt(B.confirmGhost());
    const dp = state.depots.find(d => d.x === X + 16 && d.y === Y + 1), st = [3, 24].map(i => state.stations.find(s => s.rail && s.x === X + i && s.y === Y));
    ok('depo_se_prida', dp && state.mag[Y + 1][X + 16]); ok('nadrazi_na_zlabu', st.every(Boolean) && state.mag[Y][X + 3] && state.mag[Y][X + 29]);
    o.nakup_uhli = txt(T.buyTrain(dp, 13, ['coal'])); ok('uhli_neveze', /jen cestuj/.test(o.nakup_uhli));
    B.commitLine('rail', p(2, 2), p(14, 2)); B.startGhost('railDepot', p(8, 3)); B.confirmGhost(); const plain = state.depots.find(d => d.rail && !state.mag[d.y][d.x]); ok('jen_na_zlabu', /žlabu/.test(T.buyTrain(plain, 13, ['pax']))); ok('parni_ne_na_maglev', /maglevu/.test(T.buyTrain(dp, 1, ['pax'])));
    const n0 = state.trucks.length; o.nakup = txt(T.buyTrain(dp, 13, ['pax', 'pax', 'mail'])); const k = state.trucks[n0]; ok('koupen', k && k.loco === 13);
    // vedle vedoucí obyčejná kolej se nespojí
    B.commitLine('rail', p(31), p(33)); ok('nespoji_se', !W.railJoined(X + 30, Y, 1, 0));
    // silnice úrovňově nekřižuje, ani naopak
    B.commitLine('road', p(12, -1), p(12, 2)); ok('silnice_neprejde', !state.road[Y][X + 12]);
    B.commitLine('road', p(33, 2), p(33, 5)); o.naKrizeni = txt(B.commitLine('mag', p(30, 4), p(33, 4))); ok('zlab_ne_pres_silnici', !state.mag[Y + 4][X + 33]);
    if (k) { k.orders = st.map(s => ({ id: s.id })); T.resolveOrders(k); o.vyslan = txt(T.dispatchTruck(k));
      let seen = 0, offMag = 0, far = 0; for (let d = 0; d < 120; d++) { state.speedIndex = 0; state.acc = 1; L.update(); for (let s = 0; s < 19; s++) { L.simStep(); if (k.out) { seen++; const x = Math.round(k.x), y = Math.round(k.y); if (!state.mag[y][x]) offMag++; far = Math.max(far, x - X); } } state.pops = []; }
      ok('jezdi', seen > 100 && far >= 24); ok('jen_po_zlabu', offMag === 0); o.stav = txt(T.truckStatus(k)); o.vydelek = k.earned; }
    // bourání žlabu vrátí obyčejnou kolej
    B.commitLine('rail', { x: X + 2, y: Y + 6 }, { x: X + 10, y: Y + 6 }); B.commitLine('mag', p(2, 6), p(10, 6)); ok('prestavba', state.mag[Y + 6][X + 5]); B.commitLine('mag', p(2, 6), p(10, 6)); ok('odstraneni', !state.mag[Y + 6][X + 5] && state.rail[Y + 6][X + 5]);
    B.commitLine('mag', p(2, 4), p(10, 4)); B.commitLine('bulldoze', p(5, 4), p(5, 4)); ok('zbourani', !state.mag[Y + 4][X + 5] && !state.rail[Y + 4][X + 5]);
    ok('ulozit', S.saveGame(1) !== false); const m = state.mag[Y][X + 12]; state.mag[Y][X + 12] = 0; S.loadGame(1); ok('nahrano', m === 1 && state.mag[Y][X + 12] === 1);
    o.X = X; o.Y = Y; return o;
  });
  console.log(JSON.stringify(r, null, 1)); const bad = Object.entries(r).filter(([k, v]) => v === false).map(q => q[0]);
  if (SHOT) await p.screenshot({ path: SHOT });
  console.log('chyby v konzoli:', errs.length ? errs : 'žádné', bad.length ? 'NEPROŠLO: ' + bad : 'vše prošlo'); await b.close(); process.exit(errs.length || bad.length ? 1 : 0);
})();
