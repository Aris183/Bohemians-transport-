// Kontrola překládky: vlak A složí uhlí do skladu nádraží (příkaz „složit“), vlak B ho naloží (příkaz „naložit ze skladu“) a doveze do elektrárny; výdělek se rozdělí mezi oba.
// Použití: `python3 -m http.server 8765 &`, pak `NODE_PATH=$(npm root -g) node tools/smoke-transfer.js`.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'); state.startYear = 1930; state.trucks = []; const T = await import('/src/trucks.js'); const L = await import('/src/gameLoop.js');
    state.signals = []; const rd = state.depots.find(d => d.rail && d.x === 30 && d.y === 41);
    const st = (x, y) => state.stations.find(s => s.x === x && s.y === y);
    const run = n => { for (let d = 0; d < n; d++) { state.speedIndex = 0; state.acc = 1; L.update(); for (let s = 0; s < 19; s++) L.simStep(); state.pops = []; } };
    const out = {};
    T.buyTrain(rd, 1, ['coal', 'coal']); T.buyTrain(rd, 1, ['coal', 'coal']);
    const A = state.trucks[0], B = state.trucks[1];
    A.orders = [{ id: st(8, 40).id }, { id: st(24, 40).id, act: 'drop' }]; B.orders = [{ id: st(24, 40).id, act: 'pick' }, { id: st(46, 40).id }];
    T.dispatchTruck(A); run(120);
    out.afterA = { stock: T.stockCount(st(24, 40), 'coal'), earnA: A.earned, status: T.truckStatus(A).replace(/<[^>]+>/g, ''), money: state.money };
    T.recallTruck(A); A.path = []; run(80); out.aOut = A.out;
    T.dispatchTruck(B); const m0 = state.money; run(200);
    out.afterB = { stock: T.stockCount(st(24, 40), 'coal'), earnA: A.earned, earnB: B.earned, gain: state.money - m0, status: T.truckStatus(B).replace(/<[^>]+>/g, ''), wr: state.wrecks.length };
    out.cs = JSON.stringify(st(24, 40).cs);
    return out;
  });
  console.log(JSON.stringify(r, null, 1)); console.log(errs); await b.close(); })();
