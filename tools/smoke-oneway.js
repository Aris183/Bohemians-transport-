// Výhybna: dva vlaky proti sobě na jednokolejné trati s výhybnou (Testovací svět, y 92) a semafory se nesmí srazit, ale musí se minout.
// Použití: python3 -m http.server 8765 &, pak NODE_PATH=$(npm root -g) node tools/smoke-passing.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'); state.startYear = 1930; const T = await import('/src/trucks.js'); const L = await import('/src/gameLoop.js'); const Tr = await import('/src/traffic.js');
    state.money = 5e6; Tr.trafficFrame();
    const A = state.stations.find(s => s.x === 34 && s.y === 92), B = state.stations.find(s => s.x === 56 && s.y === 92);
    const msgs = [Tr.toggleSignal({ x: 41, y: 92 }), Tr.toggleSignal({ x: 52, y: 92 })];   // klepnutí na existující semafory: → jednosměrný (+)
    const s41 = state.signals.find(q => q.x === 41 && q.y === 92), s52 = state.signals.find(q => q.x === 52 && q.y === 92);
    Tr.toggleSignal({ x: 52, y: 92 });   // 52: otočit na (−), povolí jen jízdu na západ
    const rd = state.depots.find(d => d.rail); T.buyTrain(rd, 1, ['coal']); T.buyTrain(rd, 1, ['coal']);
    const [k1, k2] = state.trucks.filter(t => t.type === 'train');
    k1.orders = [{ id: B.id }, { id: A.id }]; k1.oi = 0; k1.out = true; k1.x = 36; k1.y = 92; k1.path = []; k1.hist = []; k1.face = 0;
    k2.orders = [{ id: A.id }, { id: B.id }]; k2.oi = 0; k2.out = true; k2.x = 56; k2.y = 92; k2.path = []; k2.hist = []; k2.face = 2;
    let maxK1 = 0, minK2 = 99, crash = -1;
    for (let i = 0; i < 1500; i++) { L.simStep(); if (state.wrecks.length) { crash = i; break; } maxK1 = Math.max(maxK1, k1.x); minK2 = Math.min(minK2, k2.x); }
    return { dir41: s41.dir, dir52: s52.dir, maxK1, minK2, crash, msg: msgs[0].slice(0, 40) };
  });
  console.log(JSON.stringify(r));
  const okk = r.dir41 === 1 && r.dir52 === -1 && r.maxK1 <= 52.1 && r.minK2 < 50 && r.crash < 0;
  console.log(okk ? 'OK: jednosměrné semafory' : 'CHYBA'); console.log('chyby v konzoli:', errs.length ? errs : 'žádné'); await b.close();
})();
