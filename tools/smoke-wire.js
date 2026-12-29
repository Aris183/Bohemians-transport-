// Kontrola elektrifikace: elektrická lokomotiva jezdí jen pod trolejí. Nepovinný argument = cesta ke snímku.
const { chromium } = require('playwright');
const shot = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: shot ? 2 : 1 })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'); const T = await import('/src/trucks.js'); const L = await import('/src/gameLoop.js'); const U = await import('/src/buildings.js'); const S = await import('/src/saves.js'); const { N } = await import('/src/config.js');
    state.startYear = 1990; state.money = 1e7; state.speedIndex = 0; state.day = 1; const out = {}, count = () => state.wire.flat().filter(Boolean).length;
    for (const row of state.wire) row.fill(0);
    U.commitLine('railStation', { x: 38, y: 62 }, { x: 40, y: 62 });
    const st = (x, y) => state.stations.find(s => s.x === x && s.y === y), rd = state.depots.find(d => d.rail && d.x === 30 && d.y === 63);
    const buy = loco => { T.buyTrain(rd, loco, ['pax', 'pax']); const k = state.trucks[state.trucks.length - 1]; k.orders = [{ id: st(20, 62).id }, { id: st(38, 62).id }]; k.full = false; return k; };
    const run = (n, ks) => { for (let i = 0; i < n; i++) { L.simStep(); ks.forEach(k => { k.cond = 100; k.broken = 0; }); } };
    const el = buy(9); T.dispatchTruck(el); run(300, [el]); out.bezTroleje = [Math.round(el.odo), T.truckStatus(el).replace(/<[^>]+>/g, '')];
    const m0 = state.money; out.stavba = U.commitLine('wire', { x: 20, y: 62 }, { x: 40, y: 62 }); out.cena = m0 - state.money; out.poli = count();
    run(3000, [el]); out.podTroleji = Math.round(el.odo);
    S.saveGame('9'); const w0 = count(); for (const row of state.wire) row.fill(0); S.loadGame('9'); out.ulozeni = count() === w0;
    const k = state.trucks.find(q => q.type === 'train' && q.loco === 9); state.paused = true;
    for (let i = 0; i < 2000 && !(k.x > 33 && k.x < 34.5 && k.path.length); i++) run(1, [k]);
    out.odstraneni = U.commitLine('wire', { x: 32, y: 62 }, { x: 36, y: 62 }); out.zbylo = count();
    run(1500, [k]); out.poOdstraneni = [k.out, T.truckStatus(k).replace(/<[^>]+>/g, '')];
    U.commitLine('wire', { x: 28, y: 62 }, { x: 40, y: 62 }); T.dispatchTruck(k); const o0 = k.odo; run(2000, [k]); out.znovu = Math.round(k.odo - o0);
    const c1 = count(); const d = U.demolish({ x: 25, y: 62 }); out.bourani = [d, c1 - count()];
    U.commitLine('rail', { x: 25, y: 62 }, { x: 25, y: 62 }); U.commitLine('wire', { x: 24, y: 62 }, { x: 26, y: 62 });
    k.orders = [{ id: st(20, 62).id }, { id: st(38, 62).id }]; run(700, [k]); state.pops = []; state.redraw = true;
    const C = await import('/src/camera.js'), c = C.cam; c.z = 3; c.x = 420 - (k.x - k.y) * 16 * c.z; c.y = 190 - (k.x + k.y) * 8 * c.z;
    return out;
  });
  if (shot) { await p.waitForTimeout(700); await p.screenshot({ path: shot }); }
  const ok = r.bezTroleje[0] === 0 && /trolej/.test(r.bezTroleje[1]) && r.podTroleji > 30 && r.ulozeni && r.poOdstraneni[0] === false && r.znovu > 20 && r.bourani[1] === 1 && !errs.length;
  console.log(JSON.stringify(r, null, 1)); console.log(ok ? 'OK: trolej' : 'CHYBA trolej ' + errs.join('; ')); await b.close(); })();
