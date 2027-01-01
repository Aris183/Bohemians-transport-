// Roční období a počasí: počasí je z čísla mapy vždy stejné, sníh leží jen v zimě a zpomalí jen auta, krajina se překresluje postupně,
// vypnutí vzhledu nezmění simulaci, skoky v Testovacím světě, kabina a pohled shora bez chyb.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-seasons.js [složka na snímky]
const { setting, openSet, closeSet } = require('./nast.js');
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(), bad = [], ok = (c, t) => { if (!c) bad.push(t); };
  const open = async () => {
    const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
    p.on('pageerror', e => bad.push(e.message)); p.on('console', m => { if (m.type() === 'error') bad.push(m.text()); });
    await p.addInitScript(() => { let s = 12345; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; let q = 777; const free = Math.random, mine = () => (q = q * 16807 % 2147483647) / 2147483647; window.sim = fn => { Math.random = mine; fn(); Math.random = free; }; });   // náhoda vždy stejná; sim() má vlastní řadu (Three.js si při kreslení bere náhodná čísla taky)
    await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(300);
    const go = t => p.evaluate(t => { const q = [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)); if (q) q.click(); return q ? q.textContent : ''; }, t);
    await go('Nová hra'); await p.evaluate(async () => { const { state } = await import('/src/state.js'); setInterval(() => { state.paused = true; }, 1); }); await go('Testovací'); await go('Testovací');   // hra stojí od začátku, kroky počítá jen test
    await p.waitForTimeout(900);
    await p.evaluate(async () => {
      window.M = n => import('/src/' + n + '.js'); const { state } = await M('state'), { settings } = await M('settings'); Object.assign(window, { st: state, SET: settings, W: await M('weather'), R: await M('renderer'), T: await M('trucks'), L: await M('gameLoop'), S: await M('seasons') });
      state.paused = true; state.money = 1e7; window.wait = ms => new Promise(r => setTimeout(r, ms));
      window.settle = async () => { let n = 0; do { R.draw(); await wait(5); n++; } while (R.groundStats().waiting && n < 900); return n; };
      window.white = () => { const c = document.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let w = 0, g = 0, n = 0; for (let i = 0; i < d.length; i += 404) { n++; if (Math.min(d[i], d[i + 1], d[i + 2]) > 150) w++; if (d[i + 1] > d[i + 2] * 1.4) g++; } return [w / n, g / n]; };
    });
    return { p, go };
  };
  const { p, go } = await open();
  // 1. počasí
  const w = await p.evaluate(async () => {
    const { sunNow } = await M('renew'), seed0 = st.seed, day0 = st.day, o = { wet: [], grip: [], sun: [0, 0, 0, 0] }, line = () => { const l = []; for (let d = 0; d < 1800; d += 7) { st.day = d; l.push(W.rainNow().toFixed(3) + W.snowfallNow().toFixed(3) + W.roadGrip().toFixed(3)); } return l.join(); };
    const a = line(); SET.seasons = SET.weather = false; const c = line(); SET.seasons = SET.weather = true; st.seed = seed0 + 1; o.other = line() !== a; st.seed = seed0; o.same = a === c && a === line();
    for (const seed of [3, 77, 4242]) {
      st.seed = seed; let wet = 0, g = 0, lo = 1;
      for (let d = 360; d < 360 * 6; d++) {
        st.day = d; const m = d % 360, r = W.rainNow(), s = W.snowfallNow(), c = W.snowCover(), q = W.roadGrip(); if (r + s > 0.15) wet++; g += q; lo = Math.min(lo, q);
        if (m > 80 && m < 315 && (c || s || q < 1)) o.summer = m; if ((m < 40 || m > 352) && c < 0.9) o.winter = m; if (r && s) o.both = d;
        const i = r > 0.5 ? 0 : 2; if (m > 100 && m < 260) { o.sun[i] += sunNow(d); o.sun[i + 1]++; }
      }
      o.wet.push(+(wet / 1800).toFixed(2)); o.grip.push(+(g / 1800).toFixed(3), +lo.toFixed(2));
    }
    st.seed = seed0; st.day = day0; return o;
  });
  ok(w.same, 'počasí není pro stejnou mapu stejné nebo závisí na nastavení'); ok(w.other, 'jiná mapa má stejné počasí'); ok(w.summer === undefined, 'sníh v létě, den ' + w.summer); ok(w.winter === undefined, 'v zimě neleží sníh, den ' + w.winter); ok(!w.both, 'prší i sněží');
  ok(w.wet.every(v => v > 0.1 && v < 0.45), 'divný podíl deště ' + w.wet); ok(w.grip.every((v, i) => i % 2 ? v > 0.6 && v < 0.9 : v > 0.95 && v < 1), 'divné zpomalení ' + w.grip); const sun = w.sun[0] / w.sun[1], dry = w.sun[2] / w.sun[3]; ok(sun < dry * 0.75, 'při dešti nesvítí méně slunce ' + sun + ' / ' + dry);
  // 2. vzhled: skoky z Nastavení, postupné překreslení
  await p.click('#mn'); await p.waitForTimeout(100); await openSet(p); const seen = [];
  for (let i = 0; i < 4; i++) {
    seen.push(await p.evaluate(() => { document.querySelector('#set [data-g=test]').click(); const r = document.querySelector('#set [data-s=jump]'), t = r.querySelector('.name').textContent; r.querySelector('button').click(); return t.split(': ')[1]; })); const r = await p.evaluate(async () => { SET.weather = false; R.draw(); const first = R.groundStats(), n = await settle(); return { key: S.look.key, first: first.waiting, n, left: R.groundStats().waiting, px: R.groundStats().pixels, col: white() }; });
    ok(!r.left, 'překreslení období neskončilo'); if (i) ok(r.first > 1, 'celá mapa se překreslila naráz (' + seen[i] + ')'); const snow = /3$/.test(r.key); ok(snow === (seen[i] === 'zima'), 'špatný vzhled ' + seen[i] + ' ' + r.key); ok(snow ? r.col[0] > 0.5 && r.col[1] < 0.1 : r.col[1] > 0.5 && r.col[0] < 0.2, 'barvy ' + seen[i] + ' ' + r.col); ok(r.px < 9e6, 'mezipaměť ' + r.px);
    if (OUT) { await p.evaluate(() => { ['menu', 'set'].forEach(i => { document.getElementById(i).style.visibility = 'hidden'; }); }); await p.screenshot({ path: OUT + '/obdobi-' + seen[i] + '.png' }); await p.evaluate(() => { ['menu', 'set'].forEach(i => { document.getElementById(i).style.visibility = ''; }); }); }
  }
  ok([...seen].sort().join() === 'jaro,léto,podzim,zima', 'skoky ' + seen);
  await p.evaluate(() => { SET.weather = true; }); await setting(p, 'test', 'snow'); ok(await p.evaluate(() => W.snowfallNow() > 0.7 && W.roadGrip() < 0.95), 'skok na sněžení'); await setting(p, 'obraz', 'season', 'Léto'); ok(await p.evaluate(async () => { await settle(); for (let i = 0; i < 20 && !(S.look.key === 'summer0' && white()[1] > 0.5); i++) { await wait(100); await settle(); } window.vid = [S.look.key, white()]; return S.look.key === 'summer0' && white()[1] > 0.5; }), 'vypnuté období není léto'); await setting(p, 'obraz', 'season', 'Podle data');
  await setting(p, 'test', 'rain'); ok(await p.evaluate(() => W.rainNow() > 0.7), 'skok na déšť'); ok(await setting(p, 'obraz', 'weather') === false, 'chybí přepínač počasí'); await setting(p, 'obraz', 'weather');
  // 3. všechny stupně, kvality a přiblížení bez chyb; auta jsou na sněhu pomalejší, vlaky ne
  await p.evaluate(async () => { const { cam } = await M('camera'); for (const q of ['low', 'high']) { SET.quality = q; R.resize(); for (const z of [0.6, 2.2, 7]) { cam.z = z; cam.x = 422 - 40 * z; cam.y = 195 - 600 * z; for (const d of [320, 330, 345, 370, 415, 420, 460, 520, 640, 660]) { st.day = 720 + d; R.draw(); R.draw(); } } } SET.quality = 'medium'; R.resize(); });
  const cab = await p.evaluate(async () => { document.getElementById('menu').style.display = 'none'; const C = await M('cabview'), d = st.depots.find(q => !q.rail); st.day = 730; T.buyBus(d); const k = st.trucks[st.trucks.length - 1]; T.resolveOrders(k); T.dispatchTruck(k); for (let i = 0; i < 260; i++) L.simStep(); C.openCab(k); const t = []; for (const q of [730, 1000, 840]) { st.day = q; await wait(1200); t.push(+C.cabCost.toFixed(1)); } C.closeCab(); return t; });
  // 4. stejná hra se vzhledem i bez něj
  const run = async on => { const q = (await open()).p; const r = await q.evaluate(async on => {
    SET.seasons = SET.weather = on; st.day = 300; const d = st.depots.find(q => !q.rail); sim(() => { T.buyBus(d); st.trucks.forEach(k => { T.resolveOrders(k); T.dispatchTruck(k); }); });
    let slow = 0; for (let i = 0; i < 400; i++) { sim(() => { st.speedIndex = 0; st.acc = 1; L.update(); for (let s = 0; s < 9; s++) L.simStep(); st.pops = []; }); if (i % 8 === 0) R.draw(); if (W.roadGrip() < 1) slow++; }
    return { s: JSON.stringify([st.day, st.money, st.trucks.map(k => [k.x, k.y, k.earned, k.odo, k.load]), st.towns.map(t => t.pop)]), slow, key: S.look.key }; }, on); await q.close(); return r; };
  const A = await run(true), B = await run(false); ok(A.s === B.s, 'vzhled změnil simulaci: ' + A.s.slice(0, 200) + ' / ' + B.s.slice(0, 200)); ok(A.slow > 50, 'zima se v běhu neprojevila'); ok(B.key === 'summer0' && A.key !== 'summer0', 'vzhled ' + A.key + ' ' + B.key);
  console.log('mokrých dnů ' + w.wet + ', silnice průměr/nejhorší ' + w.grip + ', slunce při dešti ' + (sun / dry * 100).toFixed(0) + ' %, kabina ms ' + cab); console.log(bad.length ? 'CHYBA: ' + [...new Set(bad)].join('; ') : 'OK: roční období a počasí'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
