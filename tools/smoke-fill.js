// Kontrola zasypání vody: skutečný tah prstem přes řeku, cena, zákaz pod mostem, stavba na nové půdě, uložení a překreslení podkladu.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-fill.js [složka na snímky]
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(), bad = [], ok = (c, t) => { if (!c) bad.push(t); }, p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage(); p.setDefaultTimeout(5000);
  p.on('pageerror', e => bad.push(e.message)); await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(400);
  for (const t of ['Nová hra', 'Testovací', 'Testovací']) await p.evaluate(t => [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)).click(), t); await p.waitForTimeout(900);
  const at = (x, y) => p.evaluate(async ([x, y]) => { const { cam } = await import('/src/camera.js'), { state } = await import('/src/state.js'); state.paused = true; cam.z = 2; cam.x = 422 - (60 - 50) * 32; cam.y = 190 - (60 + 50) * 16; state.redraw = true; return [(x - y) * 32 + cam.x, (x + y + 1) * 16 + cam.y]; }, [x, y]);
  const drag = async (a, c) => { const [x0, y0] = await at(...a), [x1, y1] = await at(...c); await p.mouse.move(x0, y0); await p.mouse.down(); for (let i = 1; i <= 6; i++) { await p.mouse.move(x0 + (x1 - x0) * i / 6, y0 + (y1 - y0) * i / 6); await p.waitForTimeout(25); } await p.mouse.up(); await p.waitForTimeout(200); };
  const get = () => p.evaluate(async () => { const { state: s } = await import('/src/state.js'); return { money: s.money, n: [49, 50, 51].reduce((t, y) => t + [59, 60, 61, 62].filter(x => s.map[y][x] === 2).length, 0), wet: [48, 49, 50, 51, 52].map(y => [60, 61].map(x => s.map[y][x]).join('')).join(' ') }; });
  const px = () => p.evaluate(async () => { const { cam } = await import('/src/camera.js'), c = document.querySelector('canvas'), k = c.width / innerWidth; return [...c.getContext('2d').getImageData(((60.5 - 50.5) * 32 + cam.x) * k | 0, (111 * 16 + 16 + cam.y) * k | 0, 1, 1).data]; });
  await at(60, 50); await p.waitForTimeout(900); const a = await get(), blue = await px(); ok(a.wet === '22 22 22 22 22', 'řeka není, kde má být: ' + a.wet); if (OUT) await p.screenshot({ path: OUT + '/fill0.png' });
  await p.locator('#bar button', { hasText: 'Krajina' }).tap(); await p.locator('#tb button[title="Zasypat vodu"]').tap(); await drag([59, 49], [62, 51]); await p.waitForTimeout(700);
  const c = await get(), green = await px(), cost = await p.evaluate(async () => (await import('/src/config.js')).COST.fill); ok(c.wet === '22 00 00 00 22', 'po tahu: ' + c.wet); ok(a.money - c.money === (a.n - c.n) * cost, 'cena ' + (a.money - c.money) + ' místo ' + (a.n - c.n) * cost);
  ok(blue[2] > blue[1] && green[1] > green[2], 'podklad se nepřekreslil: ' + blue + ' → ' + green); if (OUT) await p.screenshot({ path: OUT + '/fill1.png' });
  const r = await p.evaluate(async () => {
    const M = q => import('/src/' + q + '.js'), { state: s } = await M('state'), B = await M('buildings'), V = await M('saves'), C = await M('config'), out = {};
    let by = -1; for (let y = 0; y < s.map.length; y++) if (s.map[y][60] === 2 && s.bridge[y][60]) by = y; const m0 = s.money;
    out.bridge = B.commitLine('fill', { x: 60, y: by }, { x: 61, y: by }); out.same = s.money === m0 && s.map[by][60] === 2; out.grass = B.commitLine('fill', { x: 20, y: 50 }, { x: 21, y: 50 });
    const h = s.hgt.map(q => q.join()).join(); B.commitLine('road', { x: 57, y: 50 }, { x: 64, y: 50 }); out.road = [60, 61].every(x => s.road[50][x]); out.flat = h === s.hgt.map(q => q.join()).join();
    s.money = C.COST.fill * 1.5; out.poor = B.commitLine('fill', { x: 60, y: 54 }, { x: 61, y: 54 }); out.one = s.map[54][60] !== 2 && s.map[54][61] === 2; s.money = 1e6;
    return out; }).catch(e => ({ err: e.message }));
  if (r.err) bad.push(r.err); else { ok(/pod mostem/.test(r.bridge) && r.same, 'pod mostem: ' + r.bridge); ok(/není co/.test(r.grass), 'na trávě: ' + r.grass); ok(r.road && r.flat, 'na zasypané vodě nejde silnice'); ok(r.one && /chybí peníze/.test(r.poor), 'málo peněz: ' + r.poor); }
  const back = await p.evaluate(async () => { const M = q => import('/src/' + q + '.js'), { state: s } = await M('state'), V = await M('saves'), d = JSON.stringify(s.map); V.saveGame(1); s.map[50][60] = 2; V.loadGame(1); return JSON.stringify(s.map) === d && s.map[50][60] === 0; });
  ok(back, 'po uložení a nahrání je mapa jiná');
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: zasypání vody'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
