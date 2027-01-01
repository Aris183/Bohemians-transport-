// Překrývání domů: vozidlo, semafor nebo trolej za domy nesmí pokazit pořadí domů (porovná rychlé kreslení z mezipaměti s úplným překreslením všeho zezadu dopředu).
// Dál: průhledné domy, tlačítko ve zprávě o výmolu, město nestaví na zbouraném místě, v kabině domy neblikají.
const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 844, height: 390 } }), bad = [], ok = (v, m) => { if (!v) bad.push(m); };
  p.on('pageerror', e => bad.push(e.message)); await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(400);
  await p.evaluate(() => { for (const t of ['Nová hra', 'Testovací', 'Testovací']) [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)).click(); }); await p.waitForTimeout(900);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'), W = await import('/src/world.js'), C = await import('/src/config.js'), T = await import('/src/towns.js'), R = await import('/src/renderer.js'), { cam, lookAt } = await import('/src/camera.js'), { settings } = await import('/src/settings.js');
    state.paused = true; settings.quality = 'low'; let res0; const x0 = 60, y0 = 4, n = 14, cv = document.getElementById('c'), g = cv.getContext('2d');
    for (const q of state.sights) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { state.bld[y][x] = 0; state.org[y][x] = null; } state.sights = [];   // bez památek: 2D je kreslí jen jako kvádr a ten se vedle vysokého domu řadí jinak (2D je zmrazená záloha)
    // husté město z vysokých domů: každé třetí pole řádku je silnice, jedna řada kolej se semaforem a trolejí
    for (let y = y0; y < y0 + n; y++) for (let x = x0; x < x0 + n; x++) { state.hgt[y][x] = state.hgt[y + 1][x] = state.hgt[y][x + 1] = state.hgt[y + 1][x + 1] = 1; state.map[y][x] = 0; state.stock[y][x] = 0; state.bld[y][x] = state.road[y][x] = state.rail[y][x] = state.pline[y][x] = state.wire[y][x] = state.bridge[y][x] = state.tunnel[y][x] = 0; state.org[y][x] = null; state.house[y][x] = 0; state.stations = state.stations.filter(s => !(s.x >= x0 && s.x < x0 + n && s.y >= y0 && s.y < y0 + n));
      if (y === y0 + 6) { state.rail[y][x] = 1; state.wire[y][x] = 1; } else if (y % 4 === 1) state.road[y][x] = 1; else { W.setBuilding(x, y, C.B.HOUSE); state.house[y][x] = 8 + 3 + (x * 7 + y * 3) % 2; T.setHouseYear(x, y, 1900 + (x * 13 + y * 5) % 90); } }
    for (let y = 0; y < C.N; y++) for (let x = 0; x < C.N; x++) if (state.bld[y][x] === C.B.PORT) { state.bld[y][x] = 0; state.org[y][x] = null; } state.stations = state.stations.filter(s => !s.port);   // vlajka přístavu vlaje, snímky by se lišily
    state.signals = []; state.wrecks = []; state.trucks.forEach(k => { k.out = false; }); state.money = 1e6; const TR = await import('/src/traffic.js'); res0 = TR.toggleSignal({ x: x0 + 5, y: y0 + 6 }, 'block');
    const car = state.trucks.find(k => k.type !== 'train' && !k.air && !k.ship); state.trucks.forEach(k => { k.out = false; }); car.out = true; car.path = []; const ry = [...Array(n).keys()].map(i => y0 + i).find(y => state.road[y][x0]);
    const res = { semafor: state.signals.length, res0, diff: [], ms: [] };
    for (const z of [0.8, 1.6, 2.2]) for (const [cx, cy] of [[x0 + 4.3, ry], [x0 + 7.5, ry], [x0 + 6, ry + 4]]) {
      car.x = cx; car.y = cy; car.px = cx; car.py = cy; lookAt(cx, cy); cam.z = z; lookAt(cx, cy); if (z < 1.2) { cam.z = z; cam.x = innerWidth / 2 - (cx - cy) * 16 * z; cam.y = innerHeight / 2 - (cx + cy) * 8 * z; }
      const shot = full => { R.debugDraw.full = full; for (let i = 0; i < 12; i++) R.draw(); return g.getImageData(0, 0, cv.width, cv.height).data; };
      const a = shot(false), b = shot(true); R.debugDraw.full = false; const w = cv.width, bad = i => Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60;
      let d = 0; for (let y = 1; y < cv.height - 1; y++) for (let x = 1; x < w - 1; x++) { let all = true; for (let q = -1; q < 2 && all; q++) for (let u = -1; u < 2; u++) if (!bad(((y + q) * w + x + u) * 4)) { all = false; break; } if (all) d++; }   // jen souvislé plochy 3 × 3, ne půlpixelové rozdíly na hranách
      res.diff.push(d);
      const t = performance.now(); for (let i = 0; i < 20; i++) R.draw(); res.ms.push(+((performance.now() - t) / 20).toFixed(1));
    }
    car.y = ry; settings.quality = 'medium'; window.town = [x0, y0, ry, car.id]; return res;
  });
  console.log(JSON.stringify(r)); ok(Math.max(...r.diff) < 40, 'pořadí domů se liší od úplného překreslení: ' + r.diff); if (out) await p.screenshot({ path: out + '-domy.png' });
  // panel Průhlednost: každý druh věcí průhledně i skrytě změní obraz, klávesa X vše vrátí na původní obraz
  const seen = kind => p.evaluate(async kind => (await import('/src/seethrough.js')).seeOf(kind), kind), pic = () => p.evaluate(async () => { const R = await import('/src/renderer.js'), { state } = await import('/src/state.js'); state.pops = []; let n = 0; while (R.draw() && n++ < 200); R.draw(); const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 28) h = (Math.imul(h, 31) + d[i]) | 0; return h; });
  await p.evaluate(async () => { const { settings } = await import('/src/settings.js'); settings.quality = 'low'; }); await p.click('#see');
  for (const z of [1.6, 5]) { await p.evaluate(async z => { const { cam, lookAt } = await import('/src/camera.js'); cam.z = z; const [x0, , ry] = window.town; lookAt(x0 + 5, ry + 2); }, z); const base = await pic();
    for (const kind of ['houses', 'power']) { await p.click('#sth [data-k=' + kind + '][data-row=on]'); const a = await pic(), m1 = await seen(kind); await p.click('#sth [data-k=' + kind + '][data-row=inv]'); const b2 = await pic(), m2 = await seen(kind); ok(m1 === 1 && m2 === 2 && a !== base && b2 !== a, 'průhlednost ' + kind + ' ×' + z); if (kind === 'houses' && out) await p.screenshot({ path: out + '-skryte' + z + '.png' }); await p.click('#sth [data-all]'); }
    ok(await pic() === base, 'po Vše zpět je obraz jiný ×' + z); }
  await p.evaluate(async () => { const { cam } = await import('/src/camera.js'); cam.z = 0.7; cam.x = innerWidth / 2 - 10; cam.y = -100; }); await p.keyboard.press('x'); ok(await seen('houses') === 1 && await seen('trees') === 1, 'klávesa X');
  for (const k of ['industry', 'stations', 'bridges', 'power']) await p.click('#sth [data-k=' + k + '][data-row=on]'); await pic(); if (out) await p.screenshot({ path: out + '-pruhledne.png' });
  await p.keyboard.press('x'); ok(!(await seen('trees')) && !(await seen('bridges')), 'klávesa X nevrátila vzhled'); await p.click('#sth [data-x]');
  // zpráva o výmolu
  const h = await p.evaluate(async () => { const { state } = await import('/src/state.js'), UP = await import('/src/upkeep.js'); state.hole.forEach(q => q.fill(0)); const m = Math.random; Math.random = () => 0.5; const [x0, , ry] = window.town; let n = 0; Math.random = () => (n++ === 0 ? 0 : 1); state.road.forEach((r, y) => r.forEach((v, x) => UP.roadPass(x, y))); state.day = 30; UP.dailyUpkeep(); Math.random = m; state.paused = false; await new Promise(f => setTimeout(f, 200)); state.paused = true; const q = document.querySelector('#i [data-go]'); return q ? q.dataset.go : document.getElementById('i').innerHTML; });
  if (/^\d+,\d+$/.test(h)) { await p.click('#i [data-go]'); await p.waitForTimeout(200); ok(await p.evaluate(async h => { const { state } = await import('/src/state.js'); return state.holeSel && state.holeSel.x + ',' + state.holeSel.y === h; }, h), 'tlačítko Ukázat neotevřelo výmol'); if (out) await p.screenshot({ path: out + '-vymol.png' }); } else bad.push('zpráva o výmolu bez tlačítka: ' + h);
  // zbourané místo zůstane rok volné
  const kc = await p.evaluate(async () => { const { state } = await import('/src/state.js'), BD = await import('/src/buildings.js'), [x0, , ry] = window.town; state.trucks.forEach(k => { k.out = false; }); state.money = 1e6; const D = Object.entries(BD).find(([n]) => /^demolish/i.test(n)); const m = D && D[1]({ x: x0 + 3, y: ry }); const { N } = await import('/src/config.js'); return [state.road[ry][x0 + 3], state.keepClear[ry * N + x0 + 3] - state.day, D && D[0], JSON.stringify(m)]; });
  console.log(JSON.stringify(kc)); ok(kc[0] === 0 && kc[1] === 360, 'zbourané místo není chráněné');
  // hodnocení městem: bez zásluh dům zbourat nejde, s dopravou se hodnocení zlepší a dům jde vykoupit, hodnocení pak klesne
  const h2 = await p.evaluate(async () => { const { state } = await import('/src/state.js'), BD = await import('/src/buildings.js'), RT = await import('/src/rating.js'), G = await import('/src/growth.js'), t = state.towns.reduce((a, b) => b.houses > a.houses ? b : a), o = {}; let q = null;
    state.house.forEach((r, y) => r.forEach((v, x) => { if (state.bld[y][x] && v && Math.floor(v / 8) === t.id && v % 8 >= 1 && v % 8 < 5 && !(x >= 60 && y < 18)) q = q || { x, y }; })); state.money = 1e6;
    o.no = BD.demolish(q); o.still = state.house[q.y][q.x] > 0; let n = 0; while (RT.ratingOf(t) < 200 && n++ < 60) { G.noteTown(t.id, 'pax', 20); G.rollGrowthMonth(); } o.months = n; const r0 = RT.ratingOf(t), p0 = t.pop, h0 = t.houses, m0 = state.money; o.yes = BD.demolish(q); o.gone = !state.house[q.y][q.x] && !state.bld[q.y][q.x]; o.rate = [r0, RT.ratingOf(t)]; o.pop = t.pop < p0 && t.houses === h0 - 1; o.paid = m0 - state.money; for (let i = 0; i < 24; i++) G.rollGrowthMonth(); o.forgot = RT.ratingOf(t); return o; });
  console.log(JSON.stringify(h2)); ok(/nedovolí/.test(h2.no) && h2.still && h2.gone && h2.pop && h2.paid > 0 && h2.rate[1] < h2.rate[0] && h2.months > 3 && h2.months < 30, 'hodnocení města a bourání domu');
  // kabina: domy zepředu, výmol před autem
  await p.evaluate(async () => { const { state } = await import('/src/state.js'), V = await import('/src/cabview.js'), [x0, , ry, id] = window.town, k = state.trucks.find(q => q.id === id); state.road[ry][x0 + 3] = 1; state.hole[ry][x0 + 4] = 1; k.out = true; k.x = x0 + 2; k.y = ry; k.dx = 1; k.dy = 0; k.path = [{ x: x0 + 9, y: ry }]; V.openCab(k); }); await p.waitForTimeout(1500); if (out) await p.screenshot({ path: out + '-kabina.png' });
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: překrývání'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
