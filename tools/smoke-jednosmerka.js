// Jednosměrné silnice: směr v hledání cesty, tah a klepnutí ve 3D, předjíždění bez protisměru, uložení a starší hra, bourání, spojení dvou vozovek.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-jednosmerka.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2], bad = [], ok = (v, t, i) => { console.log((v ? 'ok    ' : 'CHYBA ') + t, i === undefined ? '' : JSON.stringify(i)); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const c = await b.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => ok(false, 'chyba stránky ' + e.message));
    await p.goto('http://localhost:8765/lab/svet.html?hned', { timeout: 90000 }); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 90000 });
    const t = await p.evaluate(async () => {
      const I = n => import('/src/' + n + '.js'), S = window.S = SVET.state, G = await I('gameLoop'), O = window.O = await I('oneway'), Tr = await I('traffic'), l = S.trucks.filter(k => k.home.x === 12 && k.home.y === 34); S.paused = true; SVET.view.fixed = true; SVET.view.quality = 'low'; (await import('/lab/world3d/main.js')).applyQuality();
      const o = { cars: l.length, twin: O.twins(10, 33), pass: 0, wrong: 0, odo: 0, stuck: 0 }; S.trucks = l; const od = l.map(k => k.odo); let still = 0;
      for (let i = 0; i < 6000; i++) { l.forEach(k => { k.broken = 0; k.cond = 100; }); G.simStep(); for (const k of l) { if (!k.out) continue; const w = O.wayAt(Math.round(k.x), Math.round(k.y)); if (w && k.v > 0 && (w - 1 + 2) % 4 === k.face) o.wrong++; if (k.side > 0.9) o.pass++; } }
      o.odo = l.map((k, i) => k.odo - od[i]); return o; });
    ok(t.cars === 3 && t.twin.length === 1 && !t.twin[0].same, 'Testovací svět má čtyřproudovou silnici', [t.cars, t.twin]); ok(!t.wrong, 'nikdo nejede v protisměru', t.wrong); ok(t.pass > 100 && t.odo.every(v => v > 100), 'auta jezdí dokola a předjíždějí se', [t.pass, t.odo]);
    if (OUT) { await p.evaluate(() => { SVET.rig.follow = null; SVET.rig.look(12, 33, 60, 0.35, 0.75, true); }); await p.waitForTimeout(3000); await p.screenshot({ path: OUT + '/jedno.png' }); }
    const r = await p.evaluate(async () => {
      const I = n => import('/src/' + n + '.js'), W = await import('/lab/world3d/main.js'), B = window.B = await I('buildings'), P = await I('pathfinding'), V = await I('saves'), G = await I('gameLoop'), T = await I('trucks'), C = await I('config'), Tw = await I('testworld'), o = {};
      const proto = S.trucks.find(k => k.home.x === 12 && k.home.y === 34); const keep = JSON.parse(JSON.stringify(proto));
      W.start({ size: 64, seed: 3, terrain: 'flat', towns: 'few', industry: 'few', water: 'none' }); S.paused = true; S.money = 1e6; S.towns = []; for (let y = 5; y < 58; y++) for (let x = 5; x < 58; x++) { S.map[y][x] = 0; S.hgt[y][x] = 0; S.bld[y][x] = 0; S.org[y][x] = null; S.road[y][x] = 0; S.house[y][x] = 0; S.rail[y][x] = 0; }
      const q = (x, y) => ({ x, y }), way = (a, b) => { B.commitLine('road', a, b); return O.setWay(B.lineTiles(a, b, false)); }, go = (a, b) => { const l = P.bfs(a.x, a.y, (x, y) => x === b.x && y === b.y, false); return l && l.length; };
      way(q(10, 20), q(50, 20)); o.tam = go(q(10, 20), q(50, 20)); o.zpet = go(q(50, 20), q(10, 20)); B.commitLine('road', q(30, 10), q(30, 30)); o.kriz = go(q(30, 10), q(30, 30)); o.vjezd = [go(q(30, 10), q(50, 20)), go(q(30, 10), q(10, 20))];
      const txt = V.gameText(); O.clearWay(q(12, 20)); o.zruseno = go(q(50, 20), q(10, 20)); V.loadText(txt); S.paused = true; o.ulozeno = go(q(50, 20), q(10, 20)); const old = JSON.parse(txt); o.ver = old.version; old.version = 56; delete old.way; o.stara = [V.loadText(JSON.stringify(old)) || '', go(q(50, 20), q(10, 20))]; V.loadText(txt); S.paused = true;
      B.commitLine('bulldoze', q(20, 20), q(20, 20)); B.commitLine('road', q(20, 20), q(20, 20)); o.bourani = S.way[20][20];
      // plynulost: stejná dvojice aut (pomalé vpředu), rychlé má předjet i s proudem aut v protisměru; obousměrná silnice proti jednosměrce
      const race = one => { for (const y of [40, 41]) for (let x = 6; x < 58; x++) { S.road[y][x] = 0; S.way[y][x] = 0; } if (one) { way(q(6, 41), q(56, 41)); } else B.commitLine('road', q(6, 41), q(56, 41));
        const car = (x, model, dir) => { const k = { ...JSON.parse(JSON.stringify(keep)), id: 9000 + S.trucks.length, model, x, y: 41, v: 0, out: true, returning: false, service: false, wait: 0, broken: 0, cond: 100, face: dir > 0 ? 0 : 2, path: [], orders: [] }; for (const f of ['side', 'pass', 'queue', 'drive', 'back', 'roam']) delete k[f]; for (let a = x + dir; a >= 6 && a <= 56; a += dir) k.path.push(q(a, 41)); S.trucks.push(k); return k; };
        S.trucks = []; const slow = car(10, 'tatra_43', 1), l = T, fast = car(8, fastId, 1); if (!one) for (let i = 0; i < 12; i++) car(18 + i * 3, 'tatra_43', -1); let n = 0; while (fast.path.length && n < 6000) { n++; S.trucks.forEach(k => { k.wait = 0; T.stepTruck(k); }); } return [n, fast.x > slow.x]; };
      const E = await I('eras'), fastId = E.VEHICLES ? E.VEHICLES.filter(m => m.type === 'truck' || m.kind === 'truck').sort((a, b) => b.speed - a.speed)[0].id : keep.model; o.fast = fastId; o.obous = race(false); o.jedno = race(true); S.trucks = [];
      for (const y of [40, 41]) for (let x = 6; x < 58; x++) { S.road[y][x] = 0; S.way[y][x] = 0; } SVET.world.reset(); return o;
    });
    ok(r.tam === 40 && r.zpet === null, 'po směru ano, proti ne', [r.tam, r.zpet]); ok(r.kriz === 20 && r.vjezd[0] === 30 && r.vjezd[1] === null, 'křížit a odbočit po směru jde', [r.kriz, r.vjezd]); ok(r.zruseno === 40, 'klepnutím zase obousměrná', r.zruseno);
    ok(r.ulozeno === null && r.ver === 58 && r.stara[1] === 40, 'uložení, načtení a starší hra', [r.ulozeno, r.ver, r.stara]); ok(r.bourani === 0, 'po zbourání směr nezůstane'); ok(r.jedno[1] && r.jedno[0] < r.obous[0], 'na jednosměrce rychlé auto předjede a dojede dřív', [r.fast, r.obous, r.jedno]);
    // ovládání dotykem
    const cdp = await c.newCDPSession(p), T = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y]) => ({ x, y })) });
    const at = (x, y) => p.evaluate(async ([x, y]) => { const { project } = await import('/lab/world3d/main.js'), { M, groundY } = await import('/lab/world3d/land.js'), o = project((x + 0.5) * M, groundY(x + 0.5, y + 0.5), (y + 0.5) * M, {}); return [o.x, o.y]; }, [x, y]);
    const drag = async (a, z) => { await p.evaluate(() => { const r = SVET.rig; r.follow = null; r.look(33, 40.5, 250, Math.PI / 2, 1.2, true); r.step(0); r.step(3); r.step(3); }); const s = await at(...a), e = await at(...z); await T('touchStart', [s]); if (a + '' !== z + '') for (let i = 1; i <= 8; i++) await T('touchMove', [[s[0] + (e[0] - s[0]) * i / 8, s[1] + (e[1] - s[1]) * i / 8]]); await T('touchEnd', []); await p.waitForTimeout(200); };
    await p.locator('#tools button[data-g="roads"]').tap(); const b1 = p.locator('button[data-k="oneway"]'); ok(await b1.isVisible(), 'nástroj je v nabídce'); await p.waitForTimeout(200); if (OUT) await p.screenshot({ path: OUT + '/nabidka.png' });
    const fit = await p.evaluate(() => [...document.querySelectorAll('#subtools button')].every(e => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.scrollWidth !== 0 && e.scrollWidth <= e.clientWidth + 1; })); ok(fit, 'nabídka se vejde'); await b1.tap();
    const ways = () => p.evaluate(() => [40, 41].map(y => [33, 36].map(x => S.way[y][x]).join('')).join(' ')); await drag([32, 41], [38, 41]); const w1 = await ways(); await drag([38, 40], [32, 40]); const w2 = await ways(), tw = await p.evaluate(() => O.twins(35, 40).length); ok(w1 === '00 11' && w2 === '33 11' && tw === 1, 'dva tahy = čtyřproudová silnice', [w1, w2, tw, await p.evaluate(() => document.getElementById('hint').innerText)]);
    await drag([34, 41], [34, 41]); ok(await ways() === '33 00', 'klepnutí směr zruší', await ways());
  } catch (e) { ok(false, e.message.slice(0, 500)); }
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: jednosměrky'); process.exit(bad.length ? 1 : 0);
})();
