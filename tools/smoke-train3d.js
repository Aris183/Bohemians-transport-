// 3D vlaky v běžné hře: Testovací svět, vlak s modelem i bez něj, vypínač v Nastavení, odebrané a chybějící 3D, stejná simulace s 3D i bez něj.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-train3d.js [složka na snímky]
const { setting, openSet, closeSet } = require('./nast.js');
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [];
  const ok = (c, t) => { if (!c) bad.push(t); };
  const open = async block => {
    const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 })).newPage(); require('./oldlocos.js')(p);
    p.on('pageerror', e => bad.push(e.message)); if (block) await p.route('**/lab/**', r => r.abort());
    await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(300);
    const go = t => p.evaluate(t => { const q = [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)); if (q) q.click(); return q ? q.textContent : ''; }, t);
    await go('Nová hra'); await go('Testovací'); await go('1970'); await go('Testovací'); await p.waitForTimeout(1500);
    await p.evaluate(async () => {   // tři vlaky na okruhu: 423.0 a 534.0 (3D), 556.0 (kreslená: test jí model schválně odebere, ať se hlídá souběh)
      window.M = n => import('/src/' + n + '.js'); const { state } = await M('state'), T = await M('trucks'), L = await M('gameLoop'), { view3d } = await M('renderer'); Object.assign(window, { st: state, V: view3d }); state.paused = true; state.money = 1e7;
      const d = state.depots.find(q => q.rail && q.x === 30 && q.y === 54), s = state.stations.filter(q => q.rail && ((q.x === 4 && q.y === 50) || (q.x === 33 && q.y === 47)));
      const W = (await M('config')).WAGONS; window.buy = id => { const n = state.trucks.length; window.msg = T.buyTrain(d, id, ['coal', 'pax', 'mail'].map(c => W.find(w => w.cargo === c).id)); const k = state.trucks[n]; if (!k) throw Error(msg); k.orders = s.map(q => ({ id: q.id })); T.dispatchTruck(k); return k; };
      window.go = n => { for (let i = 0; i < n; i++) L.simStep(); };
      window.look = async (k, z) => { const { cam } = await M('camera'); cam.z = z; cam.x = 400 - (k.x - k.y) * 16 * z; cam.y = 200 - (k.x + k.y + 1) * 8 * z; state.redraw = true; };
    });
    return { p, go };
  };
  const A = await open(false), p = A.p;
  const start = await p.evaluate(async () => { window.C = await import('/lab/car3d.js'); delete C.LOCO_MODELS[3]; window.ks = [buy(1)]; go(500); ks.push(buy(2)); go(500); ks.push(buy(3)); go(500); return { on: !!V.car, got: ks.map(k => k && k.loco), out: ks.map(k => k && k.out), has: ks.map(k => k && !!V.train(k)) }; });
  ok(start.on, '3D se po spuštění hry nezapnulo'); ok(start.got.join() === '1,2,3' && start.out.every(Boolean), 'vlaky nevyjely ' + JSON.stringify(start)); ok(start.has.join() === 'true,true,false', 'model mají jiné vlaky ' + start.has);
  for (let i = 0; i < 3; i++) { await p.evaluate(i => look(ks[i], 5), i); await p.waitForTimeout(500); if (OUT) await p.screenshot({ path: OUT + '/v' + i + '.png' }); }
  const r1 = await p.evaluate(() => ({ ...C.stats })); ok(r1.renders > 0 && !r1.failed, 'nic se nevykreslilo ve 3D ' + JSON.stringify(r1));
  // rychlost snímku: vlaky jedou, měří se samotné kreslení, 3D i kreslené
  const speed = () => p.evaluate(async () => { const R = await M('renderer'); await look(ks[0], 3); const t = []; for (let i = 0; i < 120; i++) { go(2); const a = performance.now(); R.draw(i / 60); t.push(performance.now() - a); } t.sort((a, b) => a - b); return [t[60], t[114]].map(x => +x.toFixed(1)); });
  const f3 = await speed();
  // odebrané 3D (telefon po návratu do hry): kreslí se po staru, po vrácení zase 3D
  const lost = await p.evaluate(async () => { const o = {}; C.stats.lost = true; o.has = !!V.train(ks[0]); const R = await M('renderer'); R.draw(9); C.stats.lost = false; o.back = !!V.train(ks[0]); return o; }); ok(!lost.has && lost.back, 'výpadek 3D ' + JSON.stringify(lost));
  await p.click('#mn'); await p.waitForTimeout(150); await openSet(p); ok(await setting(p, 'hra', 'trains3d') === false, 'v Nastavení chybí Vozidla'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => !V.car && /Vozidla: kreslené/.test(document.getElementById('set').textContent)), 'vypnutí nefunguje'); const f2 = await speed(); if (OUT) { await p.evaluate(() => { ['menu', 'set'].forEach(i => { document.getElementById(i).style.display = 'none'; }); return look(ks[1], 5); }); await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/v2d.png' }); await p.evaluate(() => { ['menu', 'set'].forEach(i => { document.getElementById(i).style.display = ''; }); }); }
  await setting(p, 'hra', 'trains3d'); await p.waitForTimeout(200); ok(await p.evaluate(() => !!V.car), 'nejde znovu zapnout');
  // nenačtené 3D (výpadek sítě) nesmí hru shodit; simulace musí dopadnout stejně
  const B = await open(true), sim = () => { ks = [buy(1)]; go(500); ks.push(buy(2)); go(4000); return JSON.stringify([ks.map(k => [k.x.toFixed(3), k.y.toFixed(3), (k.wagons || []).length]), st.money]); };
  ok(await B.p.evaluate(() => !V.car), '3D se zapnulo bez souborů'); const s2 = await B.p.evaluate('window.ks=[];(' + sim + ')()');
  const D = await open(false); ok(await D.p.evaluate(() => !!V.car), '3D nenaběhlo podruhé'); const s3 = await D.p.evaluate('window.ks=[];(' + sim + ')()'); ok(s2 === s3, 'simulace se liší: ' + s2 + ' / ' + s3);
  console.log('snímek (medián, 95 %): 3D ' + f3 + ' ms, kreslené ' + f2 + ' ms; ' + JSON.stringify(r1)); console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: 3D vlaky ve hře'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
