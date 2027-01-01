// Stavění ve 3D světě (lab/svet.html): skutečné tahy dotykem i myší postaví silnici a rovnou, šikmou i obloukovou trať, stejný tah přes commitLine a na 2D mapě dá stejný výsledek i cenu;
// zákaz na domě a ve vodě, bourání, dva prsty hýbou kamerou, zrušení tahu, posun u okraje, rychlost přestavby bloku, uložení a načtení.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-build3d.js [složka na snímky]
const { chromium } = require('playwright'); const URL0 = 'http://localhost:8765', OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true }), p = await ctx.newPage(), bad = [];
  p.on('pageerror', e => bad.push('chyba: ' + e.message)); p.on('console', m => { if (m.type() === 'error') bad.push('konzole: ' + m.text().slice(0, 200)); });
  const ok = (c, t) => { if (!c) bad.push(t); }, wait = ms => p.waitForTimeout(ms), shot = n => OUT ? p.screenshot({ path: OUT + '/' + n + '.png' }) : null;
  const cdp = await ctx.newCDPSession(p), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const ready = () => p.waitForFunction(() => window.SVET && SVET.view.ready && !SVET.world.list.some(c => c.dirty && c.d < 900), null, { timeout: 60000, polling: 200 });
  await p.goto(URL0 + '/lab/svet.html?hned'); await p.evaluate(() => localStorage.setItem('bohemian-transport-save-1', 'moje hra')); await ready();
  // mapa srovnaná do roviny s volným místem 14 × 15, vodou a domy; čas stojí, aby šlo srovnávat stav
  const map = await p.evaluate(async () => {
    const W = await import('/lab/world3d/main.js'), S = SVET.state, free = (x, y) => S.map[y][x] < 2 && !S.bld[y][x] && !S.road[y][x] && !S.rail[y][x];
    for (let seed = 1; seed < 40; seed++) {
      W.start({ size: 64, seed, terrain: 'flat', towns: 'mid', industry: 'mid', water: 'mid' }); let f = null, w = null, h = null, best = -1;
      for (let y = 2; y < 46; y++) for (let x = 2; x < 46; x++) { let n = 0, g = 0; for (let j = 0; j < 15; j++) for (let i = 0; i < 14; i++) { n += free(x + i, y + j) ? 1 : 0; g += S.map[y + j][x + i] === 1 ? 1 : 0; } if (n === 210 && g > best) { best = g; f = { x, y }; } }
      for (let y = 4; y < 60; y++) for (let x = 4; x < 56; x++) { if (!w && S.map[y][x] === 2 && S.map[y][x + 1] === 2 && [1, 2, 3].every(i => free(x - i, y))) w = { x, y }; if (!h && S.house[y][x]) h = { x, y }; }
      if (f && w && h) { S.hgt.forEach(r => r.fill(0)); S.fnd.forEach(r => r.fill(0)); SVET.world.reset(); S.paused = true; S.money = 5e5; SVET.view.fixed = true; SVET.view.quality = 'low'; W.applyQuality(); return { f, w, h, seed }; }
    }
    return {};
  });
  ok(map.f && map.w && map.h, 'na mapě chybí volné místo, voda nebo dům: ' + JSON.stringify(map)); const { f, w, h } = map; await ready();
  const look = (x, y, d = 260) => p.evaluate(([x, y, d]) => { const r = SVET.rig; r.follow = null; r.look(x + 0.5, y + 0.5, d, Math.PI / 4, 0.75, true); r.step(0); r.step(3); r.step(3); }, [x, y, d]);
  const at = t => p.evaluate(async t => { const { project } = await import('/lab/world3d/main.js'), { M, groundY } = await import('/lab/world3d/land.js'), o = project((t.x + 0.5) * M, groundY(t.x + 0.5, t.y + 0.5), (t.y + 0.5) * M, {}); return [o.x, o.y]; }, t);
  const pick = async k => { const on = await p.evaluate(() => SVET.state.mode); if (on !== k) { const g = { road: 'roads', rail: 'rails' }[k], b = p.locator('button[data-k="' + (k || '') + '"]'); if (g && !await b.isVisible()) await p.locator('#tools button[data-g="' + g + '"]').tap(); await b.tap(); } ok(await p.evaluate(() => SVET.state.mode) === k, 'nástroj ' + k + ' se nezapnul'); };
  const path = async ts => { const out = []; for (let i = 0; i < ts.length; i++) { const q = await at(ts[i]); if (i) { const a = out[out.length - 1]; for (let k = 1; k < 8; k++) out.push([a[0] + (q[0] - a[0]) * k / 8, a[1] + (q[1] - a[1]) * k / 8]); } out.push(q); } return out; };
  const yes = async () => { const y = p.locator('#span:not([hidden]) button[data-id="yes"]'); if (await y.count()) { await y.tap(); await wait(120); } };   // potvrzení bourání a dlouhého tahu
  const touch = async (ts, n) => { const q = await path(ts); await T('touchStart', [q[0]]); for (const s of q.slice(1)) await T('touchMove', [s]); if (n) { await wait(400); await shot(n); } const line = await p.evaluate(() => { const l = SVET.state.line, r = document.getElementById('tip').getBoundingClientRect(); return l && { cost: l.cost, ok: l.ok, n: l.tiles.length, curve: l.curve, tip: document.getElementById('tip').innerText, box: [r.left, r.top, r.right, r.bottom] }; }); await T('touchEnd', []); await yes(); return { ...line, end: q[q.length - 1] }; };
  const mouse = async ts => { const q = await path(ts); await p.mouse.move(...q[0]); await p.mouse.down(); for (const s of q.slice(1)) await p.mouse.move(...s); await p.mouse.up(); await yes(); };
  const snap = () => p.evaluate(async () => { const S = SVET.state; window.before = (await import('/src/saves.js')).gameText(); return S.money; });
  const now = () => p.evaluate(() => { const S = SVET.state; return { money: S.money, grid: JSON.stringify([S.road, S.rail, S.dg, S.map, S.bld, S.fnd]), msg: document.getElementById('hint').innerText }; });
  // stejný tah přes commitLine nad stejným výchozím stavem
  const same = async (name, mode, a, c, corner) => { const r = await now(), q = await p.evaluate(async ([mode, a, c, corner]) => { const V = await import('/src/saves.js'), B = await import('/src/buildings.js'), S = SVET.state, after = V.gameText(); V.loadText(window.before); const msg = B.commitLine(mode, a, c, corner), out = { money: S.money, grid: JSON.stringify([S.road, S.rail, S.dg, S.map, S.bld, S.fnd]), msg: msg.replace(/<[^>]+>/g, '') }; V.loadText(after); S.paused = true; S.mode = mode; return out; }, [mode, a, c, corner || null]);
    ok(r.money === q.money && r.grid === q.grid && r.msg === q.msg, name + ': jiný výsledek než commitLine: ' + r.money + ' / ' + q.money + ' ' + r.msg + ' | ' + q.msg); return r; };
  const P = (i, j) => ({ x: f.x + i, y: f.y + j }), cnt = k => p.evaluate(k => SVET.state[k].flat().filter(Boolean).length, k);

  // (tah nesmí začínat těsně pod horní lištou: prohlížeč dotyk do pár pixelů od tlačítka přisoudí tlačítku)
  // 1. silnice dotykem: cena u prstu a ne pod ním, postavený blok je hned vidět
  await look(f.x + 6, f.y + 6); await pick('road'); let m0 = await snap(), n0 = await cnt('road');
  await p.evaluate(() => { const w = SVET.world, o = w.rebuildNow; window.reb = []; w.rebuildNow = function (...a) { const t = performance.now(), n = SVET.stats.builds; o.apply(this, a); window.reb.push([performance.now() - t, SVET.stats.builds - n, this.list.filter(c => c.hot).length]); }; });
  const t1 = await touch([P(1, 2), P(11, 2)], 'silnice'); ok(t1.n === 11 && t1.ok === 11 && /11 polí/.test(t1.tip) && / K(čs?)?/.test(t1.tip), 'náhled silnice: ' + JSON.stringify(t1)); const [ex, ey] = t1.end, bx = t1.box; ok(!(ex > bx[0] - 6 && ex < bx[2] + 6 && ey > bx[1] - 6 && ey < bx[3] + 6), 'cena je pod prstem ' + JSON.stringify([t1.end, bx]));
  const r1 = await same('silnice', 'road', P(1, 2), P(11, 2)); ok(m0 - r1.money === t1.cost && await cnt('road') === n0 + 11, 'silnice: cena náhledu nesedí nebo chybí pole');
  const reb = await p.evaluate(() => window.reb); ok(reb.length === 1 && reb[0][1] > 0 && reb[0][2] === 0 && reb[0][0] < 100, 'přestavba po stavbě: ' + JSON.stringify(reb)); await wait(300); await shot('silnice-hotova');
  // 2. koleje: rovně myší (přes silnici přejezd), šikmo dotykem, obloukem dotykem
  await pick('rail'); await snap(); await mouse([P(3, 0), P(3, 8)]); await same('rovná kolej', 'rail', P(3, 0), P(3, 8)); ok(await p.evaluate(t => SVET.state.rail[t.y][t.x] && SVET.state.road[t.y][t.x], P(3, 2)), 'chybí přejezd');
  await look(f.x + 8, f.y + 7); await snap(); await touch([P(5, 4), P(10, 9)], 'sikmo'); await same('šikmá kolej', 'rail', P(5, 4), P(10, 9)); ok(await cnt('dg') >= 6, 'šikmá trať nevznikla');
  await look(f.x + 8, f.y + 11, 300);   // u okraje obrazovky by se kamera posouvala
  const m2 = await snap(), c = await touch([P(1, 14), P(12, 14), P(12, 6)], 'oblouk'); const r3 = await same('oblouk', 'rail', P(1, 14), P(12, 6), P(12, 14)); ok(c.curve > 0 && /oblouk/.test(r3.msg), 'oblouk nevznikl: ' + JSON.stringify(c) + r3.msg); await wait(400); await shot('koleje-hotove');
  // 2b. totéž tažením na skutečné 2D mapě
  const p2 = await ctx.newPage(); await p2.goto(URL0 + '/?2d'); await p2.waitForTimeout(500); const text = await p.evaluate(() => window.before), wants = { money: r3.money, grid: r3.grid };
  const q2 = await p2.evaluate(async ([text, ts]) => {
    const V = await import('/src/saves.js'), S = (await import('/src/state.js')).state, C = await import('/src/camera.js'); V.loadText(text); S.paused = true; document.getElementById('menu').style.display = 'none'; S.mode = 'rail'; C.cam.z = 1; C.cam.x = innerWidth / 2 - (ts[1].x - ts[1].y) * 16; C.cam.y = innerHeight / 2 - (ts[1].x + ts[1].y) * 8 + 60;
    const at = t => { for (let y = 0; y < innerHeight; y += 2) for (let x = 0; x < innerWidth; x += 2) { const q = C.screenToTile(x, y); if (q.x === t.x && q.y === t.y) return [x + 4, y + 4]; } return null; };
    const pts = []; ts.forEach((t, i) => { const q = at(t); if (i) { const a = pts[pts.length - 1]; for (let k = 1; k < 20; k++) pts.push([a[0] + (q[0] - a[0]) * k / 20, a[1] + (q[1] - a[1]) * k / 20]); } pts.push(q); });
    const e = document.getElementById('c'), fire = (type, [x, y]) => e.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, pointerType: 'touch', bubbles: true })); fire('pointerdown', pts[0]); pts.slice(1).forEach(q => fire('pointermove', q)); fire('pointerup', pts[pts.length - 1]);
    return { money: S.money, grid: JSON.stringify([S.road, S.rail, S.dg, S.map, S.bld, S.fnd]) };
  }, [text, [P(1, 14), P(12, 14), P(12, 6)]]); ok(q2.money === wants.money && q2.grid === wants.grid, '2D mapa dá stejným tahem jiný výsledek: ' + q2.money + ' / ' + wants.money); ok(m2 > r3.money, 'oblouk nic nestál'); await p2.close();
  // 3. zákaz: dům a voda
  await look(h.x, h.y, 140); await pick('road'); await snap(); await touch([h]); let q = await now(); ok(/lze stavět/.test(q.msg) && await p.evaluate(h => SVET.state.house[h.y][h.x] && !SVET.state.road[h.y][h.x], h), 'silnice na domě: ' + q.msg);
  await look(w.x, w.y, 200); m0 = await snap(); const wt = await touch([{ x: w.x - 3, y: w.y }, { x: w.x + 1, y: w.y }], 'voda'); q = await now(); ok(/nejde/.test(wt.tip) && /druhý břeh/.test(q.msg) && await p.evaluate(w => [0, 1, 2, 3].every(i => !SVET.state.road[w.y][w.x - i]), w), 'voda: ' + JSON.stringify(wt) + q.msg);
  // 4. bourání: klepnutím silnice, tahem obdélník; dům předem zvýrazní celý
  await look(f.x + 8, f.y + 8); await pick('bulldoze'); await snap(); await touch([P(8, 2)]); await same('bourání klepnutím', 'bulldoze', P(8, 2), P(8, 2)); ok(await p.evaluate(t => !SVET.state.road[t.y][t.x], P(8, 2)), 'pole silnice nezmizelo');
  await snap(); await touch([P(4, 3), P(11, 10)], 'bourani'); await same('bourání obdélníku', 'bulldoze', P(4, 3), P(11, 10)); ok(await p.evaluate(t => !SVET.state.dg[t.y][t.x], P(7, 6)), 'šikmá trať nezmizela'); await wait(300); await shot('bourani-hotove');
  await look(h.x, h.y, 140); const hq = await at(h); await p.mouse.move(hq[0], hq[1] - 3); await wait(500); ok(await p.evaluate(() => !document.getElementById('tip').hidden && SVET.state.line && SVET.state.line.tiles.length > 0), 'pole pod myší není zvýrazněné'); await shot('bourani-dum');
  // 5. dva prsty hýbou kamerou a nic nepostaví; zrušení druhým prstem, Esc a pravým tlačítkem
  await look(f.x + 8, f.y + 8); await pick('road'); const g0 = (await now()).grid, cam = () => p.evaluate(() => { const r = SVET.rig; return { x: r.gx, z: r.gz, d: r.gd, az: r.gaz }; }), a = await cam();
  await T('touchStart', [[300, 200]]); await T('touchMove', [[330, 210]]); ok(await p.evaluate(() => !!SVET.state.line), 'tah nemá náhled'); await T('touchStart', [[330, 210], [500, 210]]); ok(await p.evaluate(() => !SVET.state.line && document.getElementById('tip').hidden), 'druhý prst nezrušil tah');
  for (let i = 1; i <= 8; i++) await T('touchMove', [[330 + i * 8, 210 + i * 5], [500 + i * 8, 210 + i * 5]]); const m1 = await cam(); ok(Math.hypot(m1.x - a.x, m1.z - a.z) > 8 && Math.abs(m1.d / a.d - 1) < 0.06 && Math.abs(m1.az - a.az) < 0.05, 'dva prsty neposouvají: ' + JSON.stringify([a, m1]));
  for (let i = 1; i <= 8; i++) await T('touchMove', [[394 - i * 10, 250 - i * 8], [564 + i * 10, 250 + i * 8]]); const m3 = await cam(); ok(m3.d < a.d * 0.8 && Math.abs(m3.az - a.az) > 0.15, 'dva prsty nepřibližují nebo neotáčejí: ' + JSON.stringify([a, m3])); await T('touchEnd', []);
  await look(f.x + 8, f.y + 8); const s0 = await at(P(6, 11)), s1 = await at(P(10, 11)); await p.mouse.move(...s0); await p.mouse.down(); await p.mouse.move(...s1); await p.keyboard.press('Escape'); await p.mouse.move(s1[0] + 5, s1[1]); await p.mouse.up(); ok(await p.evaluate(() => SVET.state.mode) === 'road', 'Esc během tahu vypnul nástroj');
  await p.mouse.move(...s0); await p.mouse.down(); await p.mouse.move(...s1); const az = (await cam()).az; await p.mouse.down({ button: 'right' }); await p.mouse.move(s1[0] + 60, s1[1]); await p.mouse.up({ button: 'right' }); await p.mouse.up(); ok(Math.abs((await cam()).az - az) > 0.1, 'pravé tlačítko neotáčí');
  const b0 = await cam(); await p.mouse.down({ button: 'middle' }); await p.mouse.move(s1[0] - 40, s1[1] + 20, { steps: 3 }); await p.mouse.up({ button: 'middle' }); const b1 = await cam(); ok(Math.hypot(b1.x - b0.x, b1.z - b0.z) > 5, 'prostřední tlačítko neposouvá'); await p.mouse.wheel(0, -200); await wait(50); ok((await cam()).d < b1.d, 'kolečko nepřibližuje');
  ok((await now()).grid === g0, 'zrušený tah nebo pohyb kamery něco postavil');
  // 6. tah k okraji obrazovky posouvá kameru a trať roste dál; pak zrušit
  await look(f.x + 8, f.y + 8, 200); const e0 = await cam(); await T('touchStart', [[600, 200]]); await T('touchMove', [[838, 200]]); await wait(900); const e1 = await cam(); ok(Math.hypot(e1.x - e0.x, e1.z - e0.z) > 25, 'u okraje se kamera neposouvá'); await T('touchStart', [[838, 200], [400, 200]]); await T('touchEnd', []); ok((await now()).grid === g0, 'zrušený tah u okraje postavil silnici');
  // 7. uložení a načtení; běžná hra zůstala
  await p.keyboard.press('Escape'); ok(await p.evaluate(() => SVET.state.mode === null && !SVET.rig.tool), 'Esc nevypnul nástroj'); const click = t => p.evaluate(t => { const q = [...document.querySelectorAll('button')].find(x => x.offsetParent && !x.disabled && x.textContent.includes(t)); if (q) q.click(); return !!q; }, t);
  const want = await now(); await p.locator('#menuB').tap(); await click('Uložit hru'); ok(await click('Uložit do pozice 2'), 'chybí uložení'); await p.reload(); await ready(); await p.locator('#menuB').tap(); await click('Nahrát hru'); ok(await click('Pozice 2'), 'uložená krajina chybí v nabídce'); await p.waitForFunction(m => SVET.state.money <= m && SVET.view.ready && document.getElementById('ov').hidden, want.money, { timeout: 30000, polling: 200 });
  const got = await now(); ok(JSON.stringify(JSON.parse(got.grid).slice(0, 3)) === JSON.stringify(JSON.parse(want.grid).slice(0, 3)), 'po načtení chybí postavené cesty'); ok(await p.evaluate(() => localStorage.getItem('bohemian-transport-save-1') === 'moje hra' && !localStorage.getItem('bohemian-transport-save-2') && !!localStorage.getItem('bohemian-transport-svet-save-2')), 'uložení ve 3D sáhlo na běžné hry');
  // automatické uložení jde také jen do pozic 3D světa
  await p.evaluate(() => { SVET.state.autosave = true; }); await wait(400); ok(await p.evaluate(() => !!localStorage.getItem('bohemian-transport-svet-save-auto') && !localStorage.getItem('bohemian-transport-save-auto')), 'automatické uložení 3D světa');
  console.log('přestavba po položení: ' + reb.map(r => Math.round(r[0]) + ' ms, ' + r[1] + ' bloky').join('; ')); console.log(bad.length ? 'CHYBA:\n' + bad.join('\n') : 'OK: stavění ve 3D'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
