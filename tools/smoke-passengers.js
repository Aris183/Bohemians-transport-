// Kontrola čekajících cestujících: na zastávce nečekají lidé do měst, kam nic nejezdí (chyba od testera, zastávka se jimi zaplnila).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'); state.trucks = []; const T = await import('/src/trucks.js'); const L = await import('/src/gameLoop.js');
    const run = n => { for (let d = 0; d < n; d++) { state.speedIndex = 0; state.acc = 1; L.update(); for (let s = 0; s < 19; s++) L.simStep(); state.pops = []; } };
    const pax = state.stations.filter(s => s.kind === 'pax' && !s.rail); const out = { ids: pax.map(s => s.id) };
    run(60); out.bezSluzby = pax.map(s => JSON.stringify(s.pax));
    T.buyBus(state.depots.find(d => !d.rail)); const bus = state.trucks[0]; bus.orders = [{ id: pax[0].id }, { id: pax[1].id }]; T.dispatchTruck(bus);
    run(60); out.sBusem = pax.map(s => JSON.stringify(s.pax)); out.earned = bus.earned;
    return out;
  });
  console.log(JSON.stringify(r, null, 1)); console.log(errs); await b.close(); })();
