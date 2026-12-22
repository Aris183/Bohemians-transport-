// Kontrola letecké dopravy: letiště v Testovacím světě, koupě letadla, let mezi dvěma letišti, výdělek a návrat do hangáru.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click()); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'); const T = await import('/src/trucks.js'); const L = await import('/src/gameLoop.js');
    state.startYear = 1930; state.money = 1e7;
    const run = n => { for (let d = 0; d < n; d++) { state.speedIndex = 0; state.acc = 1; L.update(); for (let s = 0; s < 19; s++) L.simStep(); state.pops = []; } };
    const out = {}, ap = state.stations.filter(s => s.air); out.letiste = ap.map(s => [s.id, s.x, s.y, s.name]);
    if (ap.length < 2) return out;
    const hang = state.depots.find(d => d.air && d.x === ap[0].x);
    out.koupe = T.buyPlane(hang); const k = state.trucks.find(t => t.air); out.model = k && k.model;
    run(40);   // ať se na letišti nasbírají cestující
    k.orders = [{ id: ap[0].id }, { id: ap[1].id }]; out.vyslani = T.dispatchTruck(k);
    const seen = { z: 0 }; for (let i = 0; i < 12; i++) { run(15); seen.z = Math.max(seen.z, k.z || 0); }
    out.vyska = Math.round(seen.z * 10) / 10; out.earned = k.earned; out.carried = k.carried; out.status = T.truckStatus(k).replace(/<[^>]+>/g, '');
    out.nan = [k.x, k.y, k.z, k.hd].some(v => v !== undefined && !Number.isFinite(v));
    T.recallTruck(k); run(200); out.dopadl = !k.out; out.x = [k.x, k.y];
    out.bus = T.buyBus(state.depots.find(d => !d.rail && !d.air)); const bus = state.trucks.find(t => !t.air && t.type === 'bus');
    out.busOrders = bus ? bus.orders.map(o => o.id) : null;   // autobus nesmí dostat letiště
    return out;
  });
  console.log(JSON.stringify(r, null, 1)); console.log(errs); await b.close(); })();
