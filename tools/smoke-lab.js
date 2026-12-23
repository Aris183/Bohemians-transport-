// Test 3D (lab/): otevře ho z nabídky, v depu smí být jen lokomotivy s 3D modelem, koupí vlak jako hráč, vyšle ho a ověří jízdu, 3D domy a les a že hra v kořeni zůstala beze změny.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-lab.js [složka na snímky]
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), err = [], bad = [];
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: OUT ? 2 : 1 })).newPage();
  p.on('pageerror', e => err.push(e.message)); p.on('console', m => { if (m.type() === 'error' || /Test 3D/.test(m.text())) err.push(m.text()); });
  const ok = (c, t) => { if (!c) bad.push(t); }, shot = n => OUT ? p.screenshot({ path: OUT + '/' + n + '.png' }) : null;
  const click = t => p.evaluate(t => { const q = [...document.querySelectorAll('button')].find(x => x.offsetParent && x.textContent.includes(t)); if (q) q.click(); return !!q; }, t);
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(300);
  const all = await p.evaluate(async () => (await import('/src/config.js')).LOCOS.length);
  await p.click('#menu button'); await p.waitForTimeout(150); ok(await click('3D svět'), 'v nabídce chybí 3D svět');
  await p.waitForURL('**/lab/svet.html'); await p.waitForFunction(() => [...document.querySelectorAll('button')].some(q => q.textContent.includes('3D modely na dnešní mapě')), null, { timeout: 30000 }); await click('3D modely na dnešní mapě');   // Test 3D je teď pod 3D krajinou
  await p.waitForURL(u => u.pathname === '/lab/'); await p.waitForTimeout(1200); await shot('start');
  const r = await p.evaluate(async () => { const c = await import('/src/config.js'), { cam } = await import('/src/camera.js'), { LOCO_MODELS } = await import('/lab/car3d.js'); window.S = (await import('/src/state.js')).state; return { locos: c.LOCOS.map(l => l.id), models: Object.keys(LOCO_MODELS).map(Number), tap: [cam.x + (30 - 41) * 16 * cam.z, cam.y + (30 + 41 + 1) * 8 * cam.z] }; });
  ok(r.locos.length && r.locos.every(i => r.models.includes(i)), 'v depu je lokomotiva bez 3D modelu');
  await p.mouse.click(...r.tap); await p.waitForTimeout(200); ok(await click('Nové vozidlo'), 'depo se neotevřelo'); await p.waitForTimeout(150);
  ok(await click('Hotový vlak'), 'nejde koupit vlak'); await p.waitForTimeout(150); ok(await click('Vyslat'), 'nejde vyslat vlak'); 
  await p.waitForFunction(() => { const k = S.trucks.filter(q => q.type === 'train').pop(); return k && Math.hypot(k.x - 30, k.y - 41) > 1.5; }, null, { timeout: 20000 }).catch(() => {});
  const k = await p.evaluate(() => { const k = S.trucks.filter(q => q.type === 'train').pop(); return k && { x: k.x, y: k.y, out: k.out }; }); ok(k && k.out && Math.hypot(k.x - 30, k.y - 41) > 1.5, 'vlak nejede');
  const look = (x, y, z) => p.evaluate(async ([x, y, z]) => { const { cam } = await import('/src/camera.js'); cam.z = z; cam.x = innerWidth / 2 - (x - y) * 16 * z; cam.y = innerHeight / 2 - (x + y + 1) * 8 * z; S.redraw = true; }, [x, y, z]);
  await p.evaluate(() => { const c = [...document.querySelectorAll('button')].filter(q => q.offsetParent && (q.textContent === '✕' || q.textContent === 'Zavřít')); c.forEach(q => q.click()); });
  if (k) { await look(k.x, k.y, 6); await p.waitForTimeout(400); await shot('vlak'); }
  await look(16, 14, 4); await p.waitForTimeout(700); await shot('mesto'); await look(67, 33, 4); await p.waitForTimeout(700); await shot('les');
  const s = await p.evaluate(() => window.LAB3D); ok(s.renders > 10 && !s.failed, '3D kreslení selhalo: ' + s.failed);
  // nabídka uvnitř Testu 3D nesmí vést na lab/lab/ (404), ale zpět do hry
  await p.click('#mn'); await p.waitForTimeout(150); ok(await click('Zpět do běžné hry'), 'chybí návrat do hry'); await p.waitForTimeout(800); ok(new URL(p.url()).pathname === '/', 'návrat vede na ' + p.url());
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(300); ok(await p.evaluate(async () => (await import('/src/config.js')).LOCOS.length) === all, 'hra v kořeni má jiné lokomotivy');
  console.log(JSON.stringify(s)); console.log(bad.length || err.length ? 'CHYBA: ' + bad.concat(err).join('; ') : 'OK: Test 3D'); await b.close();
})();
