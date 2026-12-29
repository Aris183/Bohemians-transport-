// Kontrola závor na přejezdu: vlak a autobusy křižují jedno pole; auto nesmí být na kolejích zároveň s vlakem a nikdo nesmí uváznout.
const { chromium } = require('playwright');
const shot = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: shot ? 2 : 1 })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'); const T = await import('/src/trucks.js'); const L = await import('/src/gameLoop.js'); const U = await import('/src/buildings.js'); const X = await import('/src/crossing.js'); const F = await import('/src/traffic.js');
    const C = await import('/src/camera.js'); state.startYear = 1965; state.money = 1e7; state.speedIndex = 0; state.day = 1;
    const put = (m, x, y) => { U.startGhost(m, { x, y }); return U.confirmGhost(); }, out = { prejezd: X.isCrossing(36, 62), osa: X.crossingRailAxis(36, 62) };
    U.commitLine('railStation', { x: 38, y: 62 }, { x: 40, y: 62 }); put('paxStop', 36, 57); put('paxStop', 36, 66); put('depot', 35, 55);
    const st = (x, y) => state.stations.find(s => s.x === x && s.y === y), dep = state.depots.find(d => d.x === 35 && d.y === 55), rd = state.depots.find(d => d.rail && d.x === 30 && d.y === 63);
    state.trucks = []; for (let i = 0; i < 4; i++) T.buyBus(dep);
    const buses = state.trucks.filter(k => k.type === 'bus'); buses.forEach(k => { k.orders = [{ id: st(36, 57).id }, { id: st(36, 66).id }]; k.gateMax = 0; });
    out.vlak = T.buyTrain(rd, 5, ['pax', 'pax', 'pax']); const tr = state.trucks.find(k => k.type === 'train'); tr.orders = [{ id: st(20, 62).id }, { id: st(38, 62).id }]; out.vyslan = T.dispatchTruck(tr);
    let trips = 0, near = 0, waits = 0, together = 0, closed = 0, longest = 0, last = {}; buses.forEach((k, i) => { setTimeout(() => 0); });
    const N = 24000; for (let s = 0; s < N; s++) {
      if (s % 120 === 0 && s / 120 < 4) T.dispatchTruck(buses[s / 120]);
      L.simStep(); if (s % 20 === 0) { state.day; buses.forEach(k => { k.cond = 100; }); tr.cond = 100; }
      const on = F.trainPoints(tr).some(q => Math.abs(q.x - 36) < 0.55 && Math.abs(q.y - 62) < 0.3), bus = buses.filter(k => k.out && k.x === 36 && Math.abs(k.y - 62) < 0.45);
      if (on && bus.length) together++; if (X.gateClosed(36, 62)) closed++;
      buses.forEach(k => { if (k.gate > 0) { waits++; longest = Math.max(longest, k.gate); } const side = k.y > 62.6 ? 1 : k.y < 61.4 ? -1 : 0; if (side && last[k.id] && side !== last[k.id]) trips++; if (side) last[k.id] = side; });
    }
    Object.assign(out, { prejeti: trips, cekani: waits, spolecneNaKolejich: together, zavrenoProcent: Math.round(closed / N * 100), nejdelsiCekani: longest, vlakPoli: Math.round(tr.odo) });
    for (let s = 0; s < 6000 && !(buses.some(k => k.gate > 12) && F.trainPoints(tr).some(q => Math.abs(q.x - 36) < 0.6)); s++) L.simStep();
    out.stav = buses.map(k => T.truckStatus(k).replace(/<[^>]+>/g, ''));
    state.paused = true; state.speedIndex = 0; const c = C.cam; c.z = 4.2; c.x = 380 - (36 - 62) * 16 * c.z; c.y = 200 - (36 + 63) * 8 * c.z; state.redraw = true;
    return out;
  });
  if (shot) { await p.waitForTimeout(700); await p.screenshot({ path: shot }); }
  const ok = r.prejezd && r.spolecneNaKolejich === 0 && r.prejeti > 20 && r.cekani > 0 && !errs.length;
  console.log(JSON.stringify(r, null, 1)); console.log(ok ? 'OK: závory' : 'CHYBA závory ' + errs.join('; ')); await b.close(); })();
