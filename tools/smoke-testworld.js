// Rychlý kontrolní běh hry v Testovacím světě (spouští se po každé větší změně).
// Použití: v kořeni projektu `python3 -m http.server 8765 &`, pak `NODE_PATH=$(npm root -g) node tools/smoke-testworld.js [adresa]`.
// Zkontroluje: svět se postaví bez chyby (hlášky staveb), koupí se vlak a autobus, 300 dní jede bez chyb v konzoli, zaznamená výdělek.
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/', SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto(URL + '?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'); const T = await import('/src/trucks.js'); const L = await import('/src/gameLoop.js'); const W = await import('/src/testworld.js');
    const o = { n: state.map.length, towns: state.towns.length, stations: state.stations.length, depots: state.depots.length, inds: Object.entries(state.inds).map(([k, v]) => k + ':' + v.length).join(' '),
      tunnels: state.tunnel.flat().filter(Boolean).length, bridges: state.bridge.flat().filter(Boolean).length, water: state.map.flat().filter(t => t === 1).length };
    o.log = W.lastLog.map(([n, m]) => n + ': ' + m.replace(/<[^>]+>/g, '').slice(0, 70)); o.fail = W.lastLog.filter(([n, m]) => !/postaven|natažen|propojeny|Koleje:|Silnice:|Postaveno|Železniční depo|Depo postaveno|zastávka/i.test(m) || /nejdou|musí|nesmí|nelze/i.test(m)).map(([n, m]) => n + ': ' + m.replace(/<[^>]+>/g, '').slice(0, 120));
    o.clash = []; state.bld.forEach((row, y) => row.forEach((b, x) => { if (state.house[y][x] && (state.rail[y][x] || state.road[y][x] || state.bridge[y][x] || state.tunnel[y][x])) o.clash.push(x + ',' + y); }));   // dům na koleji, silnici, mostě nebo tunelu
    const rd = state.depots.find(d => d.rail && d.x === 30 && d.y === 41), sd = state.depots.find(d => !d.rail);
    o.train = T.buyTrain(rd, 1, ['coal', 'coal']).replace(/<[^>]+>/g, '').slice(0, 60); o.bus = T.buyBus(sd).replace(/<[^>]+>/g, '').slice(0, 40);
    state.trucks.forEach(k => { T.resolveOrders(k); if (T.isTrain(k)) { k.orders = [state.stations.find(s => s.x === 8 && s.y === 40).id, state.stations.find(s => s.x === 46 && s.y === 40).id].map(id => ({ id, full: false })); k.oi = 0; } T.dispatchTruck(k); });   // vlak: uhelný důl → elektrárna
    for (let d = 0; d < 300; d++) { state.speedIndex = 0; state.acc = 1; L.update(); for (let s = 0; s < 19; s++) L.simStep(); state.pops = []; }
    o.earned = state.trucks.map(k => k.type + ':' + k.earned + ' (' + T.truckStatus(k).replace(/<[^>]+>/g, '') + ')'); return o;
  });
  console.log(JSON.stringify(r, null, 1)); if (r.fail.length) console.log('SELHALO PŘI STAVBĚ SVĚTA:', r.fail);
  if (SHOT) await p.screenshot({ path: SHOT });
  console.log('chyby v konzoli:', errs.length ? errs : 'žádné'); await b.close(); if (r.clash.length) console.log('DOMY NA TRATI NEBO SILNICI:', r.clash); process.exit(errs.length || r.clash.length ? 1 : 0);
})();
