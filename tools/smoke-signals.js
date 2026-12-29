// Kontrola semaforů a srážek vlaků v Testovacím světě: vlak 1 se po šesti dnech porouchá, vlak 2 za ním dojede.
// Bez semaforů se musí srazit (oba zmizí, pokuta), se semafory musí počkat (žádný vrak).
// Použití: `python3 -m http.server 8765 &`, pak `NODE_PATH=$(npm root -g) node tools/smoke-signals.js`.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = [], bad = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  for (const withSig of [false, true]) {
    await p.evaluate(async () => { localStorage.clear(); });
    const r = await p.evaluate(async (withSig) => {
      const { state } = await import('/src/state.js'); state.startYear = 1930; const T = await import('/src/trucks.js'); const L = await import('/src/gameLoop.js'); const Bu = await import('/src/buildings.js'); const TR = await import('/src/traffic.js');
      state.trucks = []; state.signals = []; state.wrecks = []; state.money = 800000; state.notice = null;
      const rd = state.depots.find(d => d.rail && d.x === 30 && d.y === 41);
      const A = state.stations.find(s => s.x === 46 && s.y === 40).id, Bst = state.stations.find(s => s.x === 8 && s.y === 40).id;
      const out = { sig: [] };
      if (withSig) for (const x of [22, 33, 38, 42]) out.sig.push(TR.toggleSignal({ x, y: 40 }).replace(/<[^>]+>/g, '').slice(0, 50));
      for (let i = 0; i < 2; i++) T.buyTrain(rd, 1, ['coal', 'coal']);
      state.trucks.forEach((k, i) => { k.orders = [{ id: A, full: false }, { id: Bst, full: false }]; k.oi = 0; });
      out.d0 = T.dispatchTruck(state.trucks[0]); out.buy = state.trucks.length;
      let started = false;
      for (let d = 0; d < 400; d++) {
        state.speedIndex = 0; state.acc = 1; L.update(); for (let s = 0; s < 19; s++) L.simStep(); state.pops = [];
        if (d === 6) { state.trucks[0].broken = 3000; }
        if (d === 3 && !started) { started = true; if (state.trucks[1]) T.dispatchTruck(state.trucks[1]); }
      }
      out.trucks = state.trucks.map(k => k.id + ':' + k.earned + ' ' + T.truckStatus(k).replace(/<[^>]+>/g, '') + ' @' + k.x.toFixed(1) + ',' + k.y.toFixed(1));
      out.wrecks = state.wrecks.length; out.notice = (state.notice || '').replace(/<[^>]+>/g, '').slice(0, 160); out.money = state.money; return out;
    }, withSig);
    const crash = /Srážka/.test(r.notice) || r.trucks.length < 2; if (crash === withSig) bad.push(withSig ? 'vlaky se srazily i se semafory' : 'bez semaforů se vlaky nesrazily'); if (withSig && r.sig.filter(m => /postaven/.test(m)).length !== 4) bad.push('semafory nestojí');
    console.log(withSig ? 'S SEMAFORY' : 'BEZ SEMAFORŮ', JSON.stringify(r));
  }
  if (errs.length) bad.push('konzole: ' + errs.join('; ')); console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: semafory a srážky'); await b.close(); process.exit(bad.length ? 1 : 0); })();
