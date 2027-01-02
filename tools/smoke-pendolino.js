// Pendolino (jednotka ČD 680): nákup od roku 2005, jen osobní vozy, čelo na konci, výměna, jízda pod trolejí.
// Použití: `python3 -m http.server 8765 &`, pak `NODE_PATH=$(npm root -g) node tools/smoke-pendolino.js [adresa]`.
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto(URL + '?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(800);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'), T = await import('/src/trucks.js'), L = await import('/src/gameLoop.js'), W = await import('/src/testworld.js'), C = await import('/src/cabcars.js'), S = await import('/src/swap.js');
    const o = {}, ok = (k, v) => { o[k] = !!v; }, txt = s => String(s).replace(/<[^>]+>/g, '');
    const dep = () => state.depots.find(d => d.x === 14 && d.y === 56);
    ok('pred_2005_se_neprodava', T.currentYear() < 2005 && /2005/.test(T.buyTrain(dep(), 14, ['pax'])));
    state.startYear = 2010; state.money = 5e7; W.buildTestWorld(); state.startYear = 2010; state.money = 5e7;
    o.log = W.lastLog.filter(l => /Pendolino/.test(l[0])).map(l => l[0] + ': ' + txt(l[1]).slice(0, 80));
    const k = state.trucks.find(t => t.loco === 14); ok('ve_zkusebnim_svete', k); if (!k) return o;
    ok('uhli_neveze', /jen cestující/.test(txt(T.buyTrain(dep(), 14, ['coal'])))); ok('postu_nepripoji', /jen cestující/.test(txt(T.addWagon({ ...k, out: false }, 'mail'))));
    const head = C.modelOfCar(k, 0), mid = C.modelOfCar(k, 1), tail = C.modelOfCar(k, 2); ok('tri_ruzne_vozy', head !== mid && mid !== tail && head !== tail);
    ok('vymena_jen_za_jednotku', (S.swapModel(k) || { unit: true }).unit);
    let far = 0, x0 = k.x, moved = 0; for (let d = 0; d < 150; d++) { state.speedIndex = 0; state.acc = 1; L.update(); for (let s = 0; s < 19; s++) L.simStep(); if (k.out) { moved = Math.max(moved, Math.abs(k.x - x0)); } state.pops = []; }
    ok('jezdi', moved > 5); o.stav = txt(T.truckStatus(k)); o.vydelek = k.earned; return o;
  });
  console.log(JSON.stringify(r, null, 1)); const bad = Object.entries(r).filter(([, v]) => v === false).map(q => q[0]);
  console.log('chyby v konzoli:', errs.length ? errs : 'žádné', bad.length ? 'NEPROŠLO: ' + bad : 'vše prošlo'); await b.close(); process.exit(errs.length || bad.length ? 1 : 0);
})();
