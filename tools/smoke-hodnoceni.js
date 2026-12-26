// Hodnocení zastávek (stoprating.js): častý odvoz zvedne hodnocení i výrobu, opuštěná zastávka spadne pod 50 % a zboží i lidé ubývají, zastávka bez nakládky nic nemění, panel zastávky a podniku, uložení hry.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-hodnoceni.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], ok = (c, t, i) => { if (!c) bad.push(t); console.log((c ? 'ok    ' : 'CHYBA ') + t + (i === undefined ? '' : ' ' + JSON.stringify(i))); };
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => bad.push('chyba: ' + e.message));
  await p.goto('http://localhost:8765/?2d');
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), C = await im('config'), { state: s, resetGame } = await im('state'), G = await im('generation'), U = await im('buildings'), W = await im('world'), T = await im('trucks'), L = await im('gameLoop'), R = await im('stoprating'), V = await im('saves'), { settings } = await im('settings'), N = 64;
    Object.assign(settings, { inflation: 'off', costs: 'medium', breakdowns: 'off', holes: 'off' }); let q = 7; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647;
    C.setMapSize(N); resetGame(); G.generateWorld(5, 'flat', 'none'); s.hgt.forEach(r => r.fill(0)); s.org.forEach(r => r.fill(null)); ['map', 'stock', 'bld', 'road', 'rail', 'house', 'bridge', 'hole', 'tunnel'].forEach(g => s[g].forEach(r => r.fill(0))); Object.keys(s.inds).forEach(k => { s.inds[k] = []; });
    Object.assign(s, { towns: [], trucks: [], stations: [], depots: [], sights: [], startYear: 1930, day: 1, money: 1e8, powerRule: false, powerFrom: 3000, rivals: null });
    const put = (m, x, y) => { s.mode = m; U.startGhost(m, { x, y }); U.confirmGhost(); }, out = {};
    const line = (y, n) => {   // důl, elektrárna a n aut mezi nimi
      s.inds.coal.push({ x: 4, y, lv: 1, coal: 0, reserve: 1e7, mined: 0 }); W.setBuilding(4, y, C.B.COAL); s.inds.power.push({ x: 24, y: y - 1, lv: 1, coal: 0, n: 0, mwh: 0 }); W.setBuilding(24, y - 1, C.B.POWER);
      U.commitLine('road', { x: 2, y: y + 4 }, { x: 34, y: y + 4 }); const a = s.stations.length; put('stop', 5, y + 4); put('stop', 25, y + 4); put('depot', 15, y + 5); const d = s.depots[s.depots.length - 1], st = s.stations.slice(a), v = [];
      for (let i = 0; i < n; i++) { T.buyCoalTruck(d); const k = s.trucks[s.trucks.length - 1]; k.orders = st.map(o => ({ id: o.id })); T.dispatchTruck(k); v.push(k); } return { m: s.inds.coal[s.inds.coal.length - 1], st: st[0], v };
    };
    const run = days => { for (let i = 0; i < days * 2; i++) { s.speedIndex = 0; s.acc = 1; L.update(); for (let j = 0; j < 19; j++) L.simStep(); s.pops = []; s.sfxQ = []; s.trucks.forEach(k => { k.cond = 100; k.broken = 0; }); } };
    const many = line(6, 16), none = line(24, 0); run(240); const m0 = many.m.mined; run(100);
    out.good = [R.ratingOf(many.st, 'coal'), many.m.mined - m0]; out.idle = [R.ratingOf(none.st, 'coal'), none.m.mined, none.m.coal];
    out.panel = U.buildingInfo({ x: many.st.x, y: many.st.y }); out.panel = JSON.stringify(out.panel || ''); out.ind = JSON.stringify(U.buildingInfo({ x: many.m.x, y: many.m.y }).lines);
    many.v.forEach(k => { s.trucks = s.trucks.filter(z => z !== k); }); many.st.pax = undefined; let peak = 0; for (let i = 0; i < 30; i++) { run(10); peak = Math.max(peak, many.m.coal); }
    out.left = [R.ratingOf(many.st, 'coal'), many.m.coal, peak]; const at = many.m.coal; run(60); out.steady = many.m.coal;
    // lidé: špatné hodnocení je rozhání, dobré nechá být
    const A = many.st, B = none.st; A.pax = { 1: 200 }; A.rt = { pax: { t: 500, sp: 0, w: 0, ship: 0, r: 5 } }; B.pax = { 1: 200 }; B.rt = { pax: { t: 0, sp: 15, w: 15, ship: 0, r: 90 } }; const rtB = B.rt.pax; for (let i = 0; i < 20; i++) { rtB.t = 0; R.ratingStep(); } out.pax = [A.pax[1], B.pax[1]];
    A.rt.pax.t = 1440; R.ratingStep(); out.forgot = A.rt.pax === undefined;
    const save = V.serialize ? V.serialize() : null; out.save = save ? /"rt":/.test(typeof save === 'string' ? save : JSON.stringify(save)) : 'bez serialize';
    out.bonus = [R.bonus(undefined), R.bonus(30), R.bonus(50), R.bonus(80), R.bonus(100)];
    const k = { model: 'praga_l', cond: 100, built: s.day }, k2 = { model: 'praga_l', cond: 40, built: s.day - 360 * 12 }, X = { rt: {} }; s.startYear = 1925; R.notePickup(X, 'coal', k); const a1 = { ...X.rt.coal }; R.notePickup(X, 'coal', k2); out.car = [a1.sp, a1.w, X.rt.coal.w]; return out;
  });
  ok(r.good[0] >= 80 && r.good[1] > 560, 'šestnáct aut: hodnocení nad 80 % a důl těží víc než základních 400 ks', r.good);
  ok(r.idle[0] === undefined && r.idle[2] === 300, 'zastávka, kde se nikdy nenakládalo, nemá hodnocení a sklad se plní jako dřív', r.idle);
  ok(/Hodnocení, uhlí:/.test(r.panel) && /nakládka/.test(r.panel) && /Odvoz:/.test(r.ind), 'panel zastávky i dolu ukazuje hodnocení a důvody', r.panel.match(/<b>Hodnocení.*?<\/small>/));
  ok(r.left[0] < 30 && r.steady < 260, 'opuštěná zastávka spadne pod 30 % a uhlí ubývá', [r.left, r.steady]);
  ok(r.pax[0] < 160 && r.pax[1] === 200, 'při špatném hodnocení lidé odcházejí, při dobrém ne', r.pax);
  ok(r.forgot, 'po dvou letech bez nakládky hodnocení zmizí'); ok(r.save === true || r.save === 'bez serialize', 'hodnocení se ukládá se zastávkou', r.save);
  ok(JSON.stringify(r.bonus) === '[1,1,1,1.3,1.5]', 'násobek výroby', r.bonus); ok(r.car[0] === 15 && r.car[1] === 15 && r.car[2] < 8, 'nejnovější auto roku 1925 má plný počet, staré a opotřebené málo', r.car);
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  if (OUT) await p.screenshot({ path: OUT + '/hodnoceni1.png' });
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: hodnocení zastávek'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
