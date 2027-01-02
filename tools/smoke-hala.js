// Garáž jako 3D hala (lab/world3d/garage3d.js): zaparkovaná auta a volná stání, výběr, koupě, barva, otáčení, vyjetí, seznam a zavření.
// Použití: `python3 -m http.server 8765 &`, pak `NODE_PATH=$(npm root -g) node tools/smoke-hala.js [adresa] [složka na snímky]`.
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/', OUT = process.argv[3];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [];
  const ok = (c, t, i) => { if (!c) bad.push(t); console.log((c ? 'ok    ' : 'CHYBA ') + t + (i === undefined ? '' : ' ' + JSON.stringify(i))); };
  const p = await (await b.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', e => bad.push('chyba: ' + e.message)); p.on('console', m => { if (m.type() === 'error') bad.push('konzole: ' + m.text().slice(0, 300)); });
  await p.addInitScript(() => { localStorage.setItem('bohemian-transport-dilna', '1'); localStorage.setItem('bohemian-transport-settings', JSON.stringify({ news: 'off' })); });
  await p.goto(URL + 'lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 90000 });
  await p.evaluate(async () => { const M = n => import('/src/' + n + '.js'); Object.assign(window, { S: SVET.state, G: await M('garage'), I: await M('interface') });
    S.startYear = 2026; S.money = 9e6; S.paused = false; S.firm.garage = { own: ['praga_alfa', 'tatra_603', 'skoda_fabia'] };
    for (let y = 2; y < S.map.length - 3 && !S.firm.hq; y++) for (let x = 2; x < S.map[0].length - 3 && !S.firm.hq; x++) if (!S.bld[y][x] && !S.road[y][x]) S.firm.hq = { x, y };
    I.openPanel('info', S.firm.hq); });
  const wait = ms => p.waitForTimeout(ms), shot = async n => { if (OUT) await p.screenshot({ path: OUT + '/' + n + '.png' }); };
  const tap = async t => { const l = p.locator('button', { hasText: t }).filter({ visible: true }).first(); await l.scrollIntoViewIfNeeded(); await l.tap(); await wait(400); };
  const st = () => p.evaluate(async () => (await import('/lab/world3d/garage3d.js')).garageState());
  const spot = async id => { const q = await p.evaluate(async id => (await import('/lab/world3d/garage3d.js')).garageState().spot(id), id); await p.touchscreen.tap(q.x, q.y); await wait(500); };
  const card = () => p.evaluate(() => document.querySelector('#garaz3d .gcard3').innerText);
  await tap('🚗 Garáž'); await wait(1500); await shot('hala');
  let s = await st(); ok(s.open && s.cars.sort().join() === 'praga_alfa,skoda_fabia,tatra_603', 'v hale stojí právě moje auta', s.cars); ok(await p.evaluate(() => S.paused), 'hra je v garáži pozastavená');
  ok(await p.evaluate(() => getComputedStyle(document.getElementById('top')).visibility === 'hidden'), 'lišta hry je schovaná');
  await spot('tatra_603'); ok((await st()).sel === 'tatra_603' && /Vyjet/.test(await card()), 'klepnutí na auto otevře kartu'); await shot('karta');
  await tap('🎨 Barva'); await p.locator('#garaz3d .gpaint button[aria-label="Barva: původní"]').waitFor(); await p.locator('#garaz3d .gpaint button').nth(1).tap(); await wait(400); ok(await p.evaluate(() => !!G.carPaint('tatra_603')), 'barva se uloží');
  await tap('✕'); await spot('skoda_120'); ok(/Koupit/.test(await card()), 'volné stání nabídne koupi', await card()); const m0 = await p.evaluate(() => S.money); await tap('🛒'); s = await st(); ok(s.cars.includes('skoda_120') && await p.evaluate(() => S.money) < m0, 'koupené auto zaparkuje');
  await tap('✕'); await spot('tatra_613'); ok(/příběhu/.test(await card()) && !/Koupit/.test(await card()), 'auto z odměny koupit nejde');
  const yaw = (await st()).view.yaw; await p.mouse.move(500, 120); await p.mouse.down(); await p.mouse.move(620, 130, { steps: 5 }); await p.mouse.up(); ok(Math.abs((await st()).view.yaw - yaw) > 0.3, 'tahem se hala otáčí'); await shot('otocena');
  await tap('← Zpět'); ok(!(await st()).open && await p.evaluate(() => !S.paused && getComputedStyle(document.getElementById('top')).visibility !== 'hidden'), 'zavření vrátí hru');
  await p.evaluate(() => I.openPanel('info', S.firm.hq)); await tap('🚗 Garáž'); await tap('☰ Seznam'); await p.waitForSelector('#garage'); ok(!(await st()).open, 'seznam a loďky jdou otevřít');
  await p.evaluate(() => I.openPanel(null)); await p.evaluate(() => I.openPanel('info', S.firm.hq)); if (await p.locator('button', { hasText: '🚗 Garáž' }).filter({ visible: true }).count()) await tap('🚗 Garáž'); await wait(800);
  if ((await st()).open) { await spot('skoda_fabia'); await tap('🔑 Vyjet'); await wait(800); ok(!(await st()).open && await p.evaluate(() => { const k = G.funCar(); return !!k && k.model === 'skoda_fabia'; }), 'z haly se dá vyjet'); } else ok(false, 'hala se podruhé neotevřela');
  console.log(bad.length ? 'NEPROŠLO: ' + bad : 'vše prošlo'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
