// Kontrola pohledu z kabiny: jízda tunelem (před, uvnitř, u výjezdu) a po mostech všech tří typů. Nepovinný argument = složka pro snímky.
const { chromium } = require('playwright');
const dir = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:8765/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click()); await p.waitForTimeout(1000);
  await p.evaluate(async () => {
    const { state } = await import('/src/state.js'); const T = await import('/src/trucks.js'); state.money = 1e7; state.startYear = 1965; state.day = 1; state.paused = true;
    const d = state.depots.find(q => q.rail); T.buyTrain(d, 5, ['pax']); T.buyBus(state.depots.find(q => !q.rail && !q.air)); window.kt = state.trucks[0]; window.kb = state.trucks[1]; window.S = state;
  });
  const views = [['tunel-pred', 0, 9.2, 86, 0], ['tunel-vjezd', 0, 11.9, 86, 0], ['tunel-uvnitr', 0, 14, 86, 0], ['tunel-bok', 0, 14, 86, 0.8], ['tunel-vyjezd', 0, 17.6, 86, 0], ['tunel-ven', 0, 19.8, 86, 0],
    ['tunel-zpet', 0, 15, 86, 0, 2], ['most-pred', 0, 57, 40, 0], ['most-na', 0, 60, 40, 0], ['most-bok', 0, 60, 40, 0.8], ['silnicni-tunel', 1, 43, 86, 0], ['silnicni-most', 1, 58, 14, 0]];
  const cost = {};
  const shoot = async ([name, bus, x, y, look, face], pre) => {
    await p.evaluate(async ([bus, x, y, look, face]) => {
      const C = await import('/src/cabview.js'); const k = bus ? kb : kt; C.closeCab(); Object.assign(k, { x, y, out: true, v: 0, face: face || 0, path: [{ x: x + (face ? -3 : 3), y }] }); C.openCab(k);
      if (look) { const r = document.getElementById('cab'), ev = (t, cx) => r.dispatchEvent(new PointerEvent(t, { clientX: cx, clientY: 200, pointerId: 1, bubbles: true })); ev('pointerdown', 600); ev('pointermove', 600 - look / 2.6 * innerWidth); }
    }, [bus, x, y, look, face]);
    await p.waitForTimeout(450); cost[(pre || '') + name] = +(await p.evaluate(async () => (await import('/src/cabview.js')).cabCost)).toFixed(1);
    if (dir) await p.screenshot({ path: dir + '/' + (pre || '') + name + '.png' });
    await p.evaluate(() => document.getElementById('cab').dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true })));
  };
  for (const v of views) await shoot(v);
  for (const type of [4, 6]) { await p.evaluate(t => { [60, 61].forEach(x => { S.bridge[40][x] = t; }); }, type); await shoot(['most-typ' + (type - 3), 0, 58.6, 40, 0]); }
  console.log('ms na snímek:', JSON.stringify(cost)); console.log(errs.length ? 'CHYBA kabina: ' + errs.join('; ') : 'OK: kabina'); await b.close(); })();
