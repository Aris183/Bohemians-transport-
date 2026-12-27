// Klonování vozidel (clone.js, depotui.js): všechny druhy, kopie a společná trasa, málo peněz, vyřazený model, zbourané depo, uložení a tlačítka dotykem na výřezu 844 × 390.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-klon.js [složka na snímky]
const { chromium } = require('playwright'); const URL0 = 'http://localhost:8765', OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }), p = await ctx.newPage(), bad = [];
  p.setDefaultTimeout(8000); p.on('pageerror', e => bad.push('chyba: ' + e.message)); p.on('console', m => { if (m.type() === 'error') bad.push('konzole: ' + m.text().slice(0, 200)); });
  const ok = (c, t) => { if (!c) bad.push(t); }, shot = n => OUT ? p.screenshot({ path: OUT + '/' + n + '.png' }) : null;
  await p.goto(URL0 + '/lab/svet.html?hned', { timeout: 60000 }); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 60000, polling: 200 });
  const r = await p.evaluate(async () => {
    const M = n => import('/src/' + n + '.js'), S = SVET.state, C = await M('clone'), T = await M('trucks'), O = await M('orders'), V = await M('saves'), bad = [], info = {}, ok = (c, t) => { if (!c) bad.push(t); }; S.paused = true; S.money = 1e8; SVET.view.fixed = true;
    const kinds = { auto: k => k.type === 'truck' && !k.ship && !k.heli && k.bat === undefined, autobus: k => k.type === 'bus' && !k.air && !k.heli && !k.ship && k.bat === undefined, elektro: k => k.bat !== undefined, vlak: k => k.type === 'train', lod: k => k.ship, letadlo: k => k.air, vrtulnik: k => k.heli }, key = k => JSON.stringify(O.mates && k.orders);
    for (const [n, f] of Object.entries(kinds)) {
      const y0 = S.startYear; if (n === 'elektro') { ok(S.trucks.filter(f).every(C.cloneProblem), 'elektro: klonuje se před začátkem prodeje'); S.startYear = 2015; }   // elektrické vozy se v roce Testovacího světa ještě neprodávají
      const l = S.trucks.filter(f), k = l.find(q => T.hasRoute(q) && !C.cloneProblem(q)) || l.find(q => !C.cloneProblem(q)); if (!k) { ok(false, n + ': není co klonovat (' + l.length + ')'); continue; }
      const route = T.hasRoute(k), was = key(k), out = k.out;
      for (const share of [false, true]) {
        const m0 = S.money, price = C.clonePrice(k), q = C.cloneTruck(k, share), c = q.k; if (!c) { ok(false, n + ': ' + q.text); continue; }
        ok(m0 - S.money === price && c.price === price, n + ': cena ' + (m0 - S.money) + ' místo ' + price); ok(c.type === k.type && (c.cargo || null) === (k.cargo || null) && !!c.air === !!k.air && !!c.heli === !!k.heli && !!c.ship === !!k.ship && (c.bat !== undefined) === (k.bat !== undefined), n + ': jiný druh');
        ok(c.home.x === k.home.x && c.home.y === k.home.y && !c.out && !c.load && c.id !== k.id && c.oi === 0 && c.cond === 100 && !c.earned, n + ': klon není nový v depu'); if (k.type === 'train') ok(c.wagons.map(w => w.cargo).join() === k.wagons.map(w => w.cargo).join() && c.wagons.every(w => !w.load) && c.wagons[0] !== k.wagons[0], 'vlak: jiné vagóny');
        if (route) { ok(key(c) === was && c.orders !== k.orders && c.orders[0] !== k.orders[0], n + ': jiná trasa ' + key(c) + ' / ' + was); ok(share ? c.sh && c.sh === k.sh : !c.sh, n + ': sdílení'); }
        if (route && !T.isPlane(c)) { T.dispatchTruck(c); ok(c.out, n + ': klon nevyjel'); c.out = false; }
      }
      ok(key(k) === was && k.out === out, n + ': vzor se změnil'); info[n] = [k.id, C.cloneOther(k), C.clonePrice(k)]; S.startYear = y0;
    }
    // úprava společné trasy platí pro klon, úprava kopie ne
    const k = S.trucks.find(q => kinds.auto(q) && T.hasRoute(q)), a = C.cloneTruck(k, false).k, c = C.cloneTruck(k, true).k; O.setLoad(k, 0, 'full'); ok(c.orders[0].full && !a.orders[0].full, 'úprava společné trasy');
    // málo peněz, vyřazený model, zbourané depo, auto z garáže
    let n = S.trucks.length; S.money = 10; ok(!C.cloneTruck(k).k && S.trucks.length === n && S.money === 10, 'klon bez peněz'); S.money = 1e8;
    const old = k.model; k.model = 'tatra_43'; ok(C.cloneOther(k) && C.cloneTruck(k).k.model === C.cloneModel(k).id, 'vyřazený model se nenahradil'); k.model = old;
    const h = k.home; k.home = { x: 0, y: 0 }; ok(!C.cloneTruck(k).k, 'klon bez depa'); k.home = h; ok(!C.cloneTruck({ fun: 1, home: h }).k, 'klon auta z garáže');
    const before = JSON.stringify(S.trucks.map(q => [q.id, q.sh, q.orders])); V.loadText(V.gameText()); ok(JSON.stringify(SVET.state.trucks.map(q => [q.id, q.sh, q.orders])) === before, 'uložení');
    const s = SVET.state.trucks.find(q => q.id === c.id); window.K = s.id; window.D = s.home; return { bad, info };
  }); r.bad.forEach(t => ok(false, t)); console.log(JSON.stringify(r.info));
  // tlačítka: depo i panel vozidla
  await p.evaluate(() => { const S = SVET.state; S.paused = true; S.infoSel = { ...D }; });
  const tap = async (box, t) => { const l = p.locator(box + ' button', { hasText: t }).first(); await l.scrollIntoViewIfNeeded(); await l.tap(); await p.waitForTimeout(250); }, count = () => p.evaluate(() => SVET.state.trucks.length);
  await p.evaluate(async () => { const I = await import('/src/interface.js'); (I.openPanel)('info', { ...D }); }); await p.waitForTimeout(400);
  await p.evaluate(async () => { const T = await import('/src/trucks.js'), k = SVET.state.trucks.find(q => q.id === K); [...document.querySelectorAll('.drow')].find(r => r.textContent.includes(T.vehName(k))).click(); }); await p.waitForTimeout(250);
  let n = await count(); await tap('#bp', 'Klonovat'); await shot('depo'); await tap('#bp', 'Společná trasa'); await tap('#bp', 'Vlastní trasa'); ok(await count() === n + 2, 'v depu se nekoupily dva klony: ' + (await count() - n)); await p.locator('[aria-label="Zavřít klonování"]').first().tap(); ok(await p.locator('#bp button', { hasText: 'Klonovat' }).count() === 1, 'volba se nezavřela');
  await p.evaluate(async () => { const I = await import('/src/interface.js'); I.openPanel('truck', SVET.state.trucks.find(q => q.id === K)); }); await p.waitForTimeout(300); n = await count(); await tap('#tp', 'Klonovat'); await shot('panel'); await tap('#tp', 'Vlastní trasa'); ok(await count() === n + 1, 'v panelu se klon nekoupil');
  const wide = await p.evaluate(() => { const t = document.getElementById('tp'); return t.scrollWidth - t.clientWidth; }); ok(wide <= 1, 'panel přetéká o ' + wide);
  bad.forEach(t => console.log('! ' + t)); console.log(bad.length ? 'CHYB: ' + bad.length : 'OK: klonování'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('CHYBA', e.message.slice(0, 500)); process.exit(1); });
