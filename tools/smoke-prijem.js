// Příjem při vykládce je vidět i z vozidla: skutečná vykládka v pohledu zezadu, z volné kamery a z kabiny. Spuštění: NODE_PATH=$(npm root -g) node tools/smoke-prijem.js [adresa] [složka na snímky]
const { chromium } = require('playwright'), url = process.argv[2] || 'http://localhost:8765', dir = process.argv[3];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], ok = (v, t, i) => { console.log((v ? 'ok    ' : 'CHYBA ') + t, i === undefined ? '' : JSON.stringify(i)); if (!v) bad.push(t); };
  try {
    const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); p.on('pageerror', e => ok(false, 'chyba stránky ' + e.message));
    await p.goto(url + '/lab/svet.html?hned', { timeout: 90000 }); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 90000 });
    const found = await p.evaluate(async () => {
      const S = SVET.state, G = await import('/src/gameLoop.js'); S.paused = true; SVET.view.fixed = true; SVET.view.quality = 'low'; const Tr = await import('/src/traffic.js'); window.T = { i: 0, R: await import('/lab/world3d/ride.js'), P: await import('/lab/world3d/pops.js'), raf: () => new Promise(f => requestAnimationFrame(f)), step: () => { if (++T.i % 20) { Tr.trafficFrame(); G.simStep(); } else { S.paused = false; S.speedIndex = 0; S.acc = 1; G.update(); S.paused = true; } for (const k of S.trucks) { k.cond = 100; if (k.broken < 1e5) k.broken = 0; } } };
      // auto, které co nejčastěji vykládá za peníze, a místo, kde u toho stojí
      const cars = S.trucks.filter(q => !q.air && !q.ship && !q.heli), was = new Map(cars.map(q => [q, q.earned || 0])), n = new Map(); for (let i = 0; i < 9000; i++) { T.step(); for (const q of cars) if ((q.earned || 0) > was.get(q)) { was.set(q, q.earned); const o = n.get(q) || { n: 0 }; o.n++; o.x = q.x; o.y = q.y; n.set(q, o); } }
      const best = [...n].sort((a, c) => c[1].n - a[1].n)[0]; if (!best) return null; T.k = best[0]; T.at = best[1]; return T.at;
    });
    ok(!!found, 'v Testovacím světě auto vykládá za peníze', found);
    for (const [mode, name] of found ? [['back', 'zezadu'], ['free', 'volná kamera'], ['cab', 'kabina']] : []) {
      const r = await p.evaluate(async mode => {
        const S = SVET.state, { k, at, raf, P, R, step } = T, near = () => k.load > 0 && !(k.v > 0) && Math.hypot(k.x - at.x, k.y - at.y) < 0.6; let i = 0; for (; i < 12000 && near(); i++) step(); for (; i < 12000 && !near(); i++) step(); S.pops = [];
        if (!R.riding()) R.openRide(k); await raf(); document.querySelector('#rdmode [data-m="' + mode + '"]').click(); for (let i = 0; i < 6; i++) await raf();
        // kreslí se průběžně, ať kamera auto sleduje jako ve hře; platby jiných vozidel stranou
        const e0 = k.earned || 0; for (let i = 0; i < 9000 && (k.earned || 0) === e0; i++) { S.pops = []; step(); if (i % 30 === 0) await raf(); } S.pops = S.pops.filter(q => Math.hypot(q.x - k.x, q.y - k.y) < 0.01); const gain = k.earned - e0; let l = [];
        for (let i = 0; i < 5 && !l.length; i++) { await raf(); l = P.popInfo.list().filter(q => q.on && q.sign === '+').map(q => { const s = getComputedStyle(q.e); return { text: q.e.textContent, sum: q.sum, x: q.l + q.w / 2, y: q.t, vis: q.e.getBoundingClientRect().width > 0 && s.visibility === 'visible' && +getComputedStyle(q.e.parentNode).zIndex > Math.max(+getComputedStyle(document.getElementById('hint')).zIndex, +getComputedStyle(document.getElementById('cab')).zIndex) }; }); }
        let far = 0; if (mode === 'cab') { const n = P.popInfo.made; S.pops.push({ x: k.x + 9, y: k.y, t: 0, text: '+77 Kč' }); await raf(); await raf(); far = P.popInfo.made - n; } return { gain, l, far };
      }, mode);
      if (dir) await p.screenshot({ path: dir + '/prijem-' + mode + '.png' }); const q = r.l.find(q => q.sum === r.gain);
      ok(r.gain > 0 && !!q && q.vis && q.x > 0 && q.x < 844 && q.y > (mode === 'free' ? 0 : 100) && q.y < 300, name + ': bublina ukazuje skutečný příjem, nad zprávami hry', r); if (mode === 'cab') ok(r.far === 0, 'v kabině se cizí platby neukazují', r.far);
    }
  } catch (e) { ok(false, e.message); }
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: příjem z vozidla'); process.exit(bad.length ? 1 : 0);
})();
