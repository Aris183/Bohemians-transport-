// Vystoupit a chodit: zdi a vstup do vody, zaparkované auto a auto převzaté řidičem, mávnutí a přesednutí, páka prstem, klávesy, zavření, uložení.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-chuze.js [složka na snímky]
const { chromium } = require('playwright'); const OUT = process.argv[2], bad = [], ok = (v, t, i) => { console.log(v ? 'ok   ' : 'CHYBA', t, i === undefined ? '' : JSON.stringify(i)); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [w, h] of [[844, 390], [640, 360]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true }), p = await ctx.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => ok(false, 'chyba stránky: ' + e.message)); p.on('console', m => m.type() === 'error' && ok(false, 'konzole: ' + m.text().slice(0, 200)));
    await p.addInitScript(() => localStorage.setItem('bohemian-transport-settings', JSON.stringify({ freeOk: true, news: 'off' }))); await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 90000 });
    await p.evaluate(async () => {
      const M = n => import('/src/' + n + '.js'); Object.assign(window, { S: SVET.state, D: await M('drive'), T: await M('trucks'), G: await M('gameLoop'), Wa: await M('walk'), C: await M('config'), Sv: await M('saves'), Rd: await import('/lab/world3d/ride.js') }); S.paused = true; S.speedIndex = 0;
      const tr = S.trucks.filter(k => k.out && !k.air && !k.heli && !k.ship && k.type !== 'train'); window.K = tr[0]; window.L = tr.find(k => k !== K && k.type === 'bus'); window.ids = [K.id, L.id];
      // volná louka vedle silnice: 6 × 3 pole bez ničeho, silnice nad ní
      const n = S.map.length, free = (x, y) => S.map[y][x] === C.T.GRASS && !S.road[y][x] && !S.rail[y][x] && !S.bld[y][x] && !S.stock[y][x] && !S.bridge[y][x] && !S.tunnel[y][x] && S.hgt[y][x] === S.hgt[y + 1][x] && S.hgt[y][x] === S.hgt[y][x + 1]; window.spot = null;
      for (let y = 3; y < n - 5 && !spot; y++) for (let x = 3; x < n - 9; x++) { let f = true; for (let i = 0; i < 6 && f; i++) { f = S.road[y - 1][x + i] && !S.bridge[y - 1][x + i] && !S.tunnel[y - 1][x + i] && !S.rail[y - 1][x + i]; for (let j = 0; j < 3; j++) f = f && free(x + i, y + j); } if (f) { spot = [x, y]; break; } }
      window.put = (k, x, y, hd) => { D.takeFree(k); Object.assign(k, { x, y, v: 0, broken: 0 }); Object.assign(k.drive, { hd, sv: 0, wh: 0, sl: 0 }); }; window.walk = (a, n) => { for (let i = 0; i < n; i++) { Wa.steerWalk(a, 1); Wa.walkStep(); } };
    });
    ok(await p.evaluate(() => !!spot && !!K && !!L), w + ': louka u silnice, auto a autobus', await p.evaluate(() => spot));
    if (w === 844) {
      const r = await p.evaluate(() => {
        const o = {}, [X, Y] = spot, W = () => S.walk; put(K, X + 2, Y + 1, 0); K.v = 0.01; o.moving = Wa.canGetOut(K); K.v = 0; o.msg = Wa.getOut(K); o.parked = D.parkedOut(K) && !K.drive; o.lost = D.backLost(K); const at = [K.x, K.y]; for (let i = 0; i < 100; i++) T.stepTruck(K); o.stays = K.x === at[0] && K.y === at[1];
        // rovně po louce, do zdi, do vody
        const x0 = W().x, y0 = W().y; walk(0, 60); o.run = [W().x - x0, W().y - y0]; Object.assign(W(), { x: X + 1, y: Y + 1.9, v: 0 }); const m = S.map[Y + 2][X + 3]; S.bld[Y + 2][X + 3] = C.B.DEPOT; walk(0, 200); o.wall = [W().x - X, W().hit]; S.bld[Y + 2][X + 3] = 0; S.map[Y + 2][X + 3] = C.T.WATER; walk(0, 60); o.water = [W().x - X, W().hit]; walk(-0.5, 60); o.slide = W().y - Y; S.map[Y + 2][X + 3] = m;
        // auto hráče odstrčí, stromy projde
        Object.assign(W(), { x: K.x, y: K.y - 0.6, v: 0 }); walk(Math.PI / 2, 120); const q = Wa.placeOf(K); o.car = [W().y - q.y, W().x - q.x]; 
        // nastoupit zpátky do zaparkovaného
        Object.assign(W(), { x: K.x, y: K.y - 0.2, v: 0 }); const near = Wa.nearCar(); o.near = [near.k === K, near.ok]; o.board = Wa.board() === K && !S.walk; D.takeFree(K); o.free = !!K.drive.free && !K.back;
        // na silnici auto převezme řidič
        put(K, X + 3, Y - 1, 0); Wa.getOut(K); o.driver = [!!K.back, D.parkedOut(K), K.drive === undefined]; o.dist = Math.abs(W().y - (Y - 1)); Wa.endWalk(); o.end = S.walk === null;
        // zaparkované auto: panel zavolá řidiče, příkaz do depa ho rozjede
        put(K, X + 2, Y + 1, 0); Wa.getOut(K); Wa.endWalk(); o.call = [D.callDriver(K) !== '', D.parkedOut(K)]; put(K, X + 2, Y + 1, 0); Wa.getOut(K); K.returning = true; for (let i = 0; i < 40; i++) T.stepTruck(K); o.home = !D.parkedOut(K); K.returning = false; Wa.endWalk();
        // uložení: chůze se neuloží, zaparkované auto ano
        put(K, X + 2, Y + 1, 0); Wa.getOut(K); const t = Sv.gameText(); o.save = [t.includes('"walk"'), t.includes('"park":true')]; Sv.loadText(t); o.load = [S.walk, D.parkedOut(S.trucks.find(k => k.id === ids[0]))]; K = S.trucks.find(k => k.id === ids[0]); L = S.trucks.find(k => k.id === ids[1]); return o;
      }); console.log(JSON.stringify(r));
      ok(!r.moving && r.parked && !r.lost && r.stays && r.msg.includes('zůstane stát'), 'z jedoucího auta se nevystupuje, zaparkované stojí na místě'); ok(r.run[0] > 0.9 && r.run[0] < 1.2 && Math.abs(r.run[1]) < 0.01, 'chůze rovně', r.run);
      ok(r.wall[0] < 2.5 && r.wall[0] > 2.3 && !!r.wall[1] && r.water[0] > 2.7 && !r.water[1], 'zastaví ho budova, do vody vejde a plave', [r.wall, r.water]); ok(r.slide < 1.8, 'podél zdi klouže', r.slide); ok(Math.hypot(...r.car) > 0.13, 'nestojí uvnitř auta', r.car);
      ok(r.near.every(Boolean) && r.board && r.free, 'nastoupí zpátky a řídí'); ok(r.driver[0] && !r.driver[1] && r.driver[2] && r.dist > 0.15, 'ze silnice auto převezme řidič', [r.driver, r.dist]); ok(r.end && r.call[0] && !r.call[1] && r.home, 'řidič pro zaparkované auto a návrat do depa', r.call); ok(!r.save[0] && r.save[1] && r.load[0] === null && r.load[1], 'uložení a načtení', [r.save, r.load]);
    }
    // skutečné ovládání
    await p.evaluate(() => { S.paused = true; if (K.back) delete K.back; Rd.openRide(K); put(K, spot[0] + 2, spot[1] + 1.2, 0); }); await p.waitForTimeout(500); const over = () => p.evaluate(() => { const l = [...document.querySelectorAll('#cab button, #wkstick, #wkinfo > div, #dvinfo, #rddash')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).visibility !== 'hidden'; }).map(e => { const r = e.getBoundingClientRect(); return [e.id || e.className || e.dataset.m, r.left, r.top, r.right, r.bottom]; }), o = []; l.forEach((a, i) => { if (a[1] < 0 || a[2] < 0 || a[3] > innerWidth || a[4] > innerHeight) o.push('ven:' + a[0]); l.slice(i + 1).forEach(q => { if (a[1] < q[3] - 1 && q[1] < a[3] - 1 && a[2] < q[4] - 1 && q[2] < a[4] - 1) o.push(a[0] + '×' + q[0]); }); }); return o; });
    ok((await over()).length === 0, w + ': v autě se nic nekryje', await over()); await p.click('#rdmode [data-m=back]'); await p.waitForTimeout(700); if (OUT) await p.screenshot({ path: OUT + '/chuze-auto-' + w + '.png' }); await p.click('#wkout'); await p.waitForTimeout(900); ok(await p.evaluate(() => !!S.walk && D.parkedOut(K) && document.body.classList.contains('walking')), w + ': tlačítko Vystoupit'); ok((await over()).length === 0, w + ': pěšky se nic nekryje', await over()); if (OUT) await p.screenshot({ path: OUT + '/chuze-ven-' + w + '.png' });
    const cdp = await ctx.newCDPSession(p), Tt = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l }), s = await p.locator('#wkstick').boundingBox(), c = { x: s.x + s.width / 2, y: s.y + s.height / 2, id: 1 }, a = await p.evaluate(() => [S.walk.x, S.walk.y]);
    await Tt('touchStart', [c]); await Tt('touchMove', [{ ...c, y: c.y - 55 }]); await p.waitForFunction(a => Math.hypot(S.walk.x - a[0], S.walk.y - a[1]) > 0.12, a, { timeout: 15000 }).catch(() => {}); if (OUT) await p.screenshot({ path: OUT + '/chuze-jde-' + w + '.png' }); await Tt('touchEnd', []); await p.waitForTimeout(500); const e = await p.evaluate(() => [S.walk.x, S.walk.y, S.walk.go]); ok(Math.hypot(e[0] - a[0], e[1] - a[1]) > 0.1 && e[2] === 0, w + ': páka prstem, puštěná stojí', [a, e]);
    await p.keyboard.down('a'); await p.waitForTimeout(500); const go = await p.evaluate(() => S.walk.go); await p.keyboard.up('a'); await p.waitForTimeout(300); ok(go === 1 && await p.evaluate(() => S.walk.go === 0), w + ': klávesy');
    // jiné auto: autobus na silnici nedaleko, mávnout, dojít a nastoupit
    await p.evaluate(() => { const [X, Y] = spot; S.trucks = [K, L]; ['drive', 'back'].forEach(f => delete L[f]); Object.assign(L, { x: X + 1, y: Y - 1, face: 0, path: [{ x: X + 2, y: Y - 1 }, { x: X + 3, y: Y - 1 }, { x: X + 4, y: Y - 1 }], v: 0.01, wait: 0, at: null, broken: 0, cond: 100 }); Object.assign(S.walk, { x: X + 3, y: Y - 0.3, hd: -1.57, v: 0 }); });
    await p.waitForFunction(() => document.getElementById('wkgo').classList.contains('go') && document.getElementById('wkgo').textContent.includes('Zastavit')); if (OUT) await p.screenshot({ path: OUT + '/chuze-mava-' + w + '.png' }); await p.click('#wkgo'); await p.waitForFunction(() => S.walk.hail === L && !(L.v > 0)); ok(true, w + ': autobus na mávnutí zastavil');
    await p.evaluate(() => { const q = Wa.placeOf(L); Object.assign(S.walk, { x: q.x, y: q.y + 0.3 }); }); await p.waitForFunction(() => document.getElementById('wkgo').classList.contains('ok')); ok((await over()).length === 0, w + ': Nastoupit se s ničím nekryje', await over()); await p.waitForTimeout(400); if (OUT) await p.screenshot({ path: OUT + '/chuze-nastup-' + w + '.png' }); await p.click('#wkgo'); await p.waitForTimeout(700);
    ok(await p.evaluate(() => !S.walk && Rd.riding() === L && L.drive && L.drive.free && D.parkedOut(K)), w + ': hráč řídí autobus, první auto dál parkuje'); ok((await over()).length === 0, w + ': po nastoupení se nic nekryje', await over()); if (OUT) await p.screenshot({ path: OUT + '/chuze-autobus-' + w + '.png' });
    // E vystoupí, křížek při chůzi všechno uklidí
    await p.evaluate(() => { L.v = 0; L.drive.sv = 0; L.drive.gas = 0; }); await p.keyboard.press('e'); await p.waitForTimeout(400); ok(await p.evaluate(() => !!S.walk), w + ': klávesa E'); await p.click('#cabx'); await p.waitForTimeout(500); ok(await p.evaluate(() => !S.walk && !Rd.riding() && !document.body.classList.contains('walking') && S.trucks.every(k => !k.drive)), w + ': zavření chůzi ukončí');
    await ctx.close();
  }
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: chůze a přesedání'); process.exit(bad.length ? 1 : 0);
})();
