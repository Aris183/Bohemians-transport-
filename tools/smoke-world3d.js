// 3D krajina (lab/svet.html): vstup z nabídky, že běžná hra nic z ní nestahuje, provoz, kamera a gesta, klepnutí s panelem, přestavba jen dotčených bloků,
// meze výkonu (volání kreslení a trojúhelníky), vlastní uložené hry s kopií běžné hry a zpráva bez WebGL.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-world3d.js [složka na snímky]
const { chromium } = require('playwright'); const URL0 = 'http://localhost:8765', OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }), p = await ctx.newPage(), bad = [], err = [], got = [];
  p.on('pageerror', e => err.push(e.message)); p.on('console', m => { if (m.type() === 'error') err.push(m.text().slice(0, 300)); }); p.on('request', r => got.push(r.url()));
  const ok = (c, t) => { if (!c) bad.push(t); }, shot = n => OUT ? p.screenshot({ path: OUT + '/' + n + '.png' }) : null, wait = ms => p.waitForTimeout(ms);
  const click = t => p.evaluate(t => { const q = [...document.querySelectorAll('button')].find(x => x.offsetParent && !x.disabled && x.textContent.includes(t)); if (q) q.click(); return !!q; }, t);
  const ready = () => p.waitForFunction(() => window.SVET && SVET.view.ready && !SVET.world.list.some(c => c.dirty && c.d < SVET.rig.d * 3 + 800), null, { timeout: 60000, polling: 200 }), cam = () => p.evaluate(() => { const r = SVET.rig; return { x: r.gx, z: r.gz, d: r.gd, az: r.gaz, tilt: r.gtilt }; });

  // 1. běžná hra: nic navíc nestahuje; uloží se do pozice 1; tlačítko vede do 3D krajiny
  await p.goto(URL0 + '/'); await wait(400); await click('Nová hra'); await wait(150); await click('Testovací svět'); await wait(200); await click('Testovací svět'); await wait(900);
  const own = await p.evaluate(async () => { const { state } = await import('/src/state.js'), S = await import('/src/saves.js'); state.money = 123456; S.saveGame(1); return localStorage.getItem('bohemian-transport-save-1'); });
  ok(!got.some(u => /world3d|svet\.html/.test(u)), 'běžná hra stahuje 3D krajinu'); ok(own, 'hra se neuložila');
  await p.goto(URL0 + '/'); await wait(400); await click('Nová hra'); await wait(150); ok(await click('3D svět'), 'v nabídce chybí 3D svět'); await p.waitForURL('**/lab/svet.html');
  await ready(); ok(await click('Testovací svět'), 'úvodní nabídka 3D krajiny se neukázala'); await wait(500); await ready(); await p.evaluate(() => { SVET.view.fixed = true; }); await wait(800); await shot('svet');

  // 2. vozidla jedou a instance jsou vidět
  const v0 = await p.evaluate(() => SVET.fleet.list.filter(r => r.n).map(r => [r.k.id, r.x, r.z])); await wait(2500); const moved = await p.evaluate(v => v.filter(([id, x, z]) => { const r = SVET.fleet.list.find(q => q.k.id === id); return r && Math.hypot(r.x - x, r.z - z) > 3; }).length, v0); ok(v0.length > 12, 'na trati je jen ' + v0.length + ' vozidel'); ok(moved > 6, 'hýbe se jen ' + moved + ' vozidel');

  // 3. kamera: tlačítka, tažení, dva prsty, výchozí pohled, nikdy pod terénem
  const c0 = await cam(); await p.click('#rr'); await p.click('#zi'); const c1 = await cam(); ok(Math.abs(c1.az - c0.az) > 0.5 && c1.d < c0.d * 0.8, 'otočení nebo přiblížení tlačítkem nefunguje');
  await p.mouse.move(420, 220); await p.mouse.down(); await p.mouse.move(480, 250, { steps: 4 }); await p.mouse.up(); const c2 = await cam(); ok(Math.hypot(c2.x - c1.x, c2.z - c1.z) > 5, 'posun tažením nefunguje');
  await p.evaluate(() => { const e = document.getElementById('v'), f = (t, id, x, y) => e.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: y, pointerType: 'touch', bubbles: true })); f('pointerdown', 11, 300, 200); f('pointerdown', 12, 500, 200); for (let i = 1; i <= 10; i++) { f('pointermove', 11, 300 - i * 6, 200 + i * 5); f('pointermove', 12, 500 + i * 6, 200 - i * 5); } f('pointerup', 11, 0, 0); f('pointerup', 12, 0, 0); });
  const c3 = await cam(); ok(c3.d < c2.d * 0.85 && Math.abs(c3.az - c2.az) > 0.15, 'dva prsty nepřibližují nebo neotáčejí ' + JSON.stringify([c2, c3]));
  await p.click('#home'); await wait(900); const c4 = await cam(); ok(Math.abs(Math.sin(c4.az - Math.PI / 4)) < 0.01 && Math.abs(c4.tilt - Math.PI / 6) < 0.01, 'výchozí pohled nesedí');
  const under = await p.evaluate(async () => { const { groundY, M } = await import('/lab/world3d/land.js'), r = SVET.rig, q = r.cam.position; let n = 0; for (let a = 0; a < 6.3; a += 0.4) { r.look(44, 88, 60, a, 0.05, true); for (let i = 0; i < 4; i++) r.step(0.05); if (q.y < groundY(q.x / M, q.z / M) + 0.8) n++; } return n; }); ok(!under, 'kamera pod terénem ' + under + '×');

  // 4. klepnutí: podnik (důl u 16,37), pole a vozidlo s panelem a sledováním
  const tap = async (x, y, h) => { const q = await p.evaluate(async ([x, y, h]) => { const { project } = await import('/lab/world3d/main.js'), { M, groundY } = await import('/lab/world3d/land.js'); SVET.rig.look(x, y, 170, Math.PI / 4, 0.7, true); SVET.rig.step(0); return project(x * M, groundY(x, y) + h, y * M, {}); }, [x, y, h]); await p.mouse.click(q.x, q.y); await wait(150); return p.evaluate(() => { const i = document.getElementById('info'); return i.hidden ? '' : i.innerText; }); };
  const st = await p.evaluate(() => { const m = SVET.state.inds.mine ? SVET.state.inds.mine[0] : Object.values(SVET.state.inds).flat()[0]; return [m.x, m.y]; }); const t1 = await tap(st[0] + 1.5, st[1] + 1.5, 2); ok(t1.length > 15 && !/^Pole/.test(t1), 'klepnutí na podnik: ' + t1.slice(0, 60)); await shot('panel'); const t2 = await tap(10.5, 75.5, 0); ok(/^Pole 10, 75/.test(t2), 'klepnutí na pole: ' + t2.slice(0, 40));
  const car = await p.evaluate(async () => { const { project } = await import('/lab/world3d/main.js'), r = SVET.fleet.list.find(q => q.n && q.k.type === 'train'); SVET.state.speedIndex = 3; SVET.rig.look(r.x / 12, r.z / 12, 120, Math.PI / 4, 0.6, true); SVET.rig.step(0); await new Promise(f => setTimeout(f, 400)); return project(r.x, r.y + 1.5, r.z, {}); }); await p.mouse.click(car.x, car.y); await wait(200); ok(/^Vlak/.test(await p.evaluate(() => document.getElementById('info').innerText)), 'klepnutí na vlak'); ok(await click('Sledovat'), 'chybí sledování'); ok(await p.evaluate(() => !!SVET.rig.follow), 'kamera nesleduje'); await p.evaluate(() => { SVET.state.speedIndex = 0; }); await wait(1500); await shot('vlak');

  // 5. změna mapy přestaví jen dotčené bloky
  const ch = await p.evaluate(async () => { const S = SVET.state, w = SVET.world, s = ms => new Promise(f => setTimeout(f, ms)); S.paused = true; SVET.rig.follow = null; SVET.rig.look(40, 30, 300, Math.PI / 4, 0.6, true); await s(3000); const n = SVET.stats.builds; S.road[27][39] = 1; await s(3500); const a = SVET.stats.builds - n; S.road[27][39] = 0; await s(3500); const c = SVET.stats.builds - n - a; S.paused = false; return [a, c, SVET.stats.last]; }); ok(ch[0] >= 1 && ch[0] <= 2 && ch[1] >= 1 && ch[1] <= 2, 'po změně pole se přestavělo bloků: ' + ch);

  // 6. výkon na velké mapě
  const perf = []; for (const d of [140, 420, 3300]) { if (!perf.length) { await p.evaluate(async () => { (await import('/lab/world3d/main.js')).start({ size: 256, seed: 11, terrain: 'mountains', towns: 'many', industry: 'many', water: 'mid' }); const t = SVET.state.towns[0]; window.T0 = [t.x, t.y]; }); await ready(); } await p.evaluate(d => { const a = d > 1000 ? [128, 128] : T0; SVET.rig.look(a[0], a[1], d, Math.PI / 4, Math.PI / 6, true); }, d); await wait(1200); await ready(); await wait(1200); let c = 0, t = 0; for (let i = 0; i < 5; i++) { await wait(200); const f = await p.evaluate(() => SVET.frame); c = Math.max(c, f.calls); t = Math.max(t, f.tris); } perf.push([d, c, t]); } await shot('velka');
  ok(perf.every(q => q[1] <= 150), 'moc volání kreslení: ' + JSON.stringify(perf)); ok(perf[0][2] < 350000 && perf[1][2] < 400000 && perf[2][2] < 550000, 'moc trojúhelníků: ' + JSON.stringify(perf));

  // 7. uložené hry: vlastní pozice, kopie běžné hry, originál beze změny
  await p.click('#menuB'); ok(await click('Uložit do pozice 2'), 'nejde uložit'); await wait(200); const keys = await p.evaluate(() => Object.keys(localStorage).filter(k => /save/.test(k)).sort().join()); ok(keys === 'bohemian-transport-save-1,bohemian-transport-svet-save-2', 'uložené pozice: ' + keys);
  await click('Jiná krajina'); await wait(100); await click('Moje hry'); await wait(150); ok(await click('Pozice 1'), 'kopie hry se nenabízí'); await wait(700); await ready(); ok(await p.evaluate(() => Math.abs(SVET.state.money - 123456) < 60000 && SVET.world.n === 6), 'kopie běžné hry se nenahrála'); ok(await p.evaluate(() => localStorage.getItem('bohemian-transport-save-1')) === own, 'běžná uložená hra se změnila');

  // 8. bez WebGL
  await p.goto(URL0 + '/lab/svet.html?bezgl'); await wait(700); const t = await p.evaluate(() => document.body.innerText); ok(/nejde spustit/.test(t), 'bez WebGL chybí vysvětlení'); await shot('bezgl'); await click('Zpět do hry'); await wait(700); ok(new URL(p.url()).pathname === '/', 'návrat vede na ' + p.url());
  console.log(JSON.stringify({ vozidel: v0.length, jede: moved, prestavba: ch, vykon: perf })); console.log(bad.length || err.length ? 'CHYBA: ' + bad.concat(err).join('; ') : 'OK: 3D krajina'); await b.close(); process.exit(bad.length || err.length ? 1 : 0);
})();
