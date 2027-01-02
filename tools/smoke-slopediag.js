// Šikmé koleje a oblouky ve svahu: všechny směry a tvary svahů (soustavně i náhodně), návaznost výšek, cena, zákazy, výhybky a rovné koleje u náspu, jízda vlaku se 4 vagóny tam i zpět,
// shoda 2D a 3D, terén, bourání, uložení. Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-slopediag.js [složka na snímky/]
const { chromium } = require('playwright'); const URL0 = 'http://localhost:8765', OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 844, height: 390 } }), bad = [];
  const watch = q => { q.on('pageerror', e => bad.push('chyba: ' + e.message)); q.on('console', m => { if (m.type() === 'error') bad.push('konzole: ' + m.text().slice(0, 200)); }); }; watch(p);
  await p.goto(URL0 + '/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 60000, polling: 200 });
  const run = await p.evaluate(async () => {
    const S = SVET.state, imp = f => import('/src/' + f + '.js'), B = await imp('buildings'), W = await imp('world'), R = await imp('railslope'), P = await imp('pathfinding'), T = await imp('traffic'), K = await imp('trucks'), V = await imp('saves'), L = await imp('gameLoop'), TF = await imp('terraform'), C = await imp('curves'), CF = await imp('config'), land = await import('/lab/world3d/land.js'), ways = await import('/lab/world3d/ways.js');
    S.paused = true; const N = S.map.length, out = [], info = {}, ok = (c, t) => { if (!c && out.length < 40) out.push(t); return !!c; }, pt = (x, y) => ({ x, y });
    let seed = 5; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const clean = (h = () => 0) => {
      for (const g of ['map', 'stock', 'bld', 'road', 'rail', 'dg', 'cut', 'wire', 'pline', 'bridge', 'tunnel', 'hole', 'fnd', 'house', 'hyr', 'hgt']) S[g].forEach(r => r.fill(0)); S.org.forEach(r => r.fill(null));
      Object.keys(S.inds).forEach(k => { S.inds[k] = []; }); Object.assign(S, { trucks: [], stations: [], depots: [], signals: [], towns: [], subs: [], exports: [], renew: [], wrecks: [], regrow: [], rivals: null, pops: [], money: 1e8, dams: null, walls: null });
      for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) S.hgt[y][x] = Math.max(0, Math.min(9, Math.round(h(x, y)))); W.smoothHeights(); W.heightsChanged(); T.railsTouched(); T.trafficFrame(); C.syncCurves(land.railArmsAt);
    };
    window.TT = { clean, S, B, W, T, K, L, C, land, pt };
    // Projde celou síť: každý spoj musí mít na hranici polí stejnou výšku z obou stran, kolej nesmí být pod zemí ani víc než FILL_MAX nad ní a na jednom poli nestoupá o víc než 1.
    const DIR8 = [[1, 0], [0, 1], [1, 1], [1, -1]], worst = { step: 0, grade: 0, fill: 0, n: 0, y3: 0, bury: 0, hang: 0 };
    const check = name => {
      let links = 0;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (S.rail[y][x]) {
        const c = W.tileCorners(x, y), raw = W.rawCorners(x, y); if (W.isRamp(x, y)) { ok(c.every((h, i) => h >= raw[i] && h - raw[i] <= R.FILL_MAX), name + ': kolej pod zemí nebo moc vysoko ' + [x, y, c, raw]); worst.fill = Math.max(worst.fill, ...c.map((h, i) => h - raw[i])); }
        for (const [dx, dy] of DIR8) {
          const u = x + dx, v = y + dy; if (!W.inMap(u, v)) continue; const di = dx && dy, on = di ? S.dg[y][x] & (1 << W.dgBit(dx, dy)) : W.railJoined(x, y, dx, dy); if (!on) continue; if (!di && !W.isRamp(x, y) && !W.isRamp(u, v)) continue; links++;
          const X = x + 0.5, Y = y + 0.5, e = 1e-5, a = W.groundAt(X + dx * (0.5 - e), Y + dy * (0.5 - e)), z = W.groundAt(X + dx * (0.5 + e), Y + dy * (0.5 + e)), m = W.groundAt(X + dx / 2, Y + dy / 2); worst.step = Math.max(worst.step, Math.abs(a - z), Math.abs(a - m));
          if (!ok(Math.abs(a - z) < 1e-3 && Math.abs(a - m) < 1e-3, name + ': schod ' + [x, y, dx, dy, a, m, z] + ' ' + JSON.stringify([[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => { const X = x + Math.min(0, dx) + i, Y = y + Math.min(0, dy) + j; return [X, Y, S.rail[Y][X], S.dg[Y][X], S.fnd[Y][X], W.tileCorners(X, Y).join()]; })))) return 0;
          worst.grade = Math.max(worst.grade, Math.abs(W.groundAt(X, Y) - W.groundAt(X + dx, Y + dy)));
        }
      }
      worst.n += links; return links;
    };
    // Kolejové pásy ve 3D: konce sousedních polí se potkají i ve výšce, osa má výšku ze simulace a lože nezajíždí pod trávu.
    const check3d = name => {
      C.syncCurves(land.railArmsAt); const ends = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (S.rail[y][x] && (S.dg[y][x] || W.isRamp(x, y))) for (const l of ways.trackLines(x, y)) {
        ends.push([x, y, l[0]], [x, y, l[l.length - 1]]);
        for (const q of l) for (const k of [-1.6, 0, 1.6]) { const v = land.groundY((q[0] + q[3] * k) / 12, (q[2] + q[4] * k) / 12) - q[1]; if (v > worst.bury && ![-1, 0].some(i => [-1, 0].some(j => W.foundLevel(Math.floor((q[0] + q[3] * k) / 12) + i, Math.floor((q[2] + q[4] * k) / 12) + j) >= 0))) { worst.bury = v; worst.at = [name, x, y, k, q.map(z => +(z / 12).toFixed(3)).slice(0, 3), S.fnd[y][x], W.rawCorners(x, y), W.tileCorners(x, y)].join(' '); } }
      }
      for (const a of ends) for (const z of ends) if ((a[0] !== z[0] || a[1] !== z[1]) && Math.hypot(a[2][0] - z[2][0], a[2][2] - z[2][2]) < 0.05 && Math.abs(a[0] - z[0]) < 2 && Math.abs(a[1] - z[1]) < 2) { const joined = a[0] !== z[0] && a[1] !== z[1] ? S.dg[a[1]][a[0]] & (1 << W.dgBit(z[0] - a[0], z[1] - a[1])) : W.railJoined(a[0], a[1], z[0] - a[0], z[1] - a[1]); if (joined) worst.y3 = Math.max(worst.y3, Math.abs(a[2][1] - z[2][1])); }
    };
    const LAND = {
      'svah x': (x, y) => (x - 20) / 1, 'svah y': (x, y) => y - 20, 'svah -x': (x, y) => 40 - x, 'svah -y': (x, y) => 40 - y, 'mírný x': (x, y) => (x - 18) / 3, 'šikmý svah': (x, y) => (x + y - 46) / 2, 'šikmý svah 2': (x, y) => (x - y) / 2 + 3,
      hřbet: (x, y) => 4 - Math.abs(x - 30), 'hřbet šikmo': (x, y) => 4 - Math.abs(x + y - 60) / 2, údolí: (x, y) => Math.abs(x - 30), 'údolí šikmo': (x, y) => Math.abs(x - y) / 2, kopec: (x, y) => 5 - Math.hypot(x - 30, y - 30), stupeň: (x, y) => x > 30 ? 1 : 0, 'stupeň šikmo': (x, y) => x + y > 60 ? 1 : 0, roh: (x, y) => x > 30 && y > 30 ? 1 : 0, důl: (x, y) => x === 30 && y === 30 ? 0 : 1, hrot: (x, y) => x === 30 && y === 30 ? 1 : 0,
    };
    const go = (name, a, z, c) => {   // postaví tah, porovná náhled se skutečností
      const m = S.money, tr = c ? { a, b: z, corner: c } : B.lineTiles(a, z, true), plan = B.planLine('rail', tr), msg = B.commitLine('rail', a, z, c); ok(m - S.money === plan.cost, name + ': cena ' + (m - S.money) + ' ≠ náhled ' + plan.cost + ' ' + msg); return { plan, msg };
    };
    const long = new Set(); let cut = 0, all = 0; const D4 = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    for (const [name, h] of Object.entries(LAND)) for (const [dx, dy] of D4) for (const o of [0, 1]) {
      clean(h); const a = pt(30 - dx * 6 + o, 30 - dy * 6), z = pt(30 + dx * 6 + o, 30 + dy * 6), r = go(name, a, z); all++; if (/dlouh/.test(r.plan.why)) { long.add(name); check(name); continue; } if (r.plan.steep || r.plan.ok !== 13) { cut++; out.push(name + ' ' + [dx, dy, o] + ': nejde ' + JSON.stringify([r.plan.ok, r.plan.steep])); }
      ok(check(name + ' ' + [dx, dy, o]) >= 12, name + ' ' + [dx, dy] + ': málo spojů'); if (!o) check3d(name); ok(P.bfs(a.x, a.y, (x, y) => x === z.x && y === z.y, true), name + ': neprojede');
    }
    for (const [name, h] of Object.entries(LAND)) for (const [dx, dy] of D4) for (const alongX of [true, false]) {   // tah za roh = oblouk
      clean(h); const a = pt(30 - dx * 7, 30 - dy * 6), z = pt(30 + dx * 7, 30 + dy * 6), c = alongX ? pt(z.x, a.y) : pt(a.x, z.y), r = go('oblouk ' + name, a, z, c); all++; if (/dlouh/.test(r.plan.why)) { long.add('oblouk ' + name); check(name); continue; }
      if (r.plan.curve < 3 || r.plan.curve > 5 || r.plan.steep || !/s obloukem/.test(r.msg)) { cut++; out.push('oblouk ' + name + ' ' + [dx, dy, alongX] + ': ' + r.msg.slice(0, 90)); } check('oblouk ' + name + ' ' + [dx, dy, alongX]); check3d(name); ok(P.bfs(a.x, a.y, (x, y) => x === z.x && y === z.y, true), 'oblouk ' + name + ': neprojede');
    }
    let rand = 0, broke = 0; for (let i = 0; i < 160; i++) {   // náhodný terén i tahy, i přes sebe
      const f = [rnd() * 0.5 + 0.1, rnd() * 0.5 + 0.1, rnd() * 6, rnd() * 6, rnd() * 3 + 1]; clean((x, y) => 2 + Math.sin(x * f[0] + f[2]) * Math.cos(y * f[1] + f[3]) * f[4]);
      for (let j = 0; j < 4; j++) { const a = pt(8 + Math.floor(rnd() * 40), 8 + Math.floor(rnd() * 40)), d = D4[Math.floor(rnd() * 4)], n = 4 + Math.floor(rnd() * 8), z = pt(Math.max(1, Math.min(N - 2, a.x + d[0] * n)), Math.max(1, Math.min(N - 2, a.y + d[1] * (n + (rnd() < 0.5 ? 0 : 3))))), c = rnd() < 0.4 ? pt(z.x, a.y) : null, r = go('náhodně ' + i, a, z, c); rand++; if (r.plan.steep) broke++; }
      check('náhodně ' + i); if (i % 4 === 0) check3d('náhodně ' + i);
    }
    ok([...long].every(q => /svah|údolí|hřbet|kopec/.test(q)) && long.has('svah -x'), 'dlouhé stoupání (nejvýš 2 výšky v kuse) zakázalo i krátké svahy: ' + [...long]); info.long = [...long];
    Object.assign(info, { all, cut, rand, broke, worst });
    ok(worst.y3 < 0.03, '3D: kolejové pásy na sebe výškou nenavazují ' + worst.y3);

    // cena: na rovině jako dřív, násep 30 Kč za roh a hladinu
    clean(); let r = go('rovina', pt(20, 20), pt(28, 28)); ok(r.plan.cost === 9 * CF.COST.rail && !r.plan.fill && S.fnd.every(q => q.every(v => !v)), 'rovina stojí jinak než dřív ' + r.plan.cost);
    clean(x => (x - 22) / 2); r = go('svah', pt(20, 20), pt(30, 30)); ok(r.plan.fill > 0 && r.plan.fill === r.plan.cost - 11 * CF.COST.rail && /násep/.test(r.plan.hill) && /stoupá/.test(r.plan.hill) && /Násep/.test(r.msg), 'náhled neukáže násep a stoupání: ' + JSON.stringify([r.plan.hill, r.msg])); info.hill = r.plan.hill; info.msg = r.msg;
    { let f = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (W.isRamp(x, y)) { const q = W.tileCorners(x, y), w = W.rawCorners(x, y); f += Math.ceil(q.reduce((s, h, i) => s + h - w[i], 0) * CF.COST.foundation - 1e-6); } ok(f === r.plan.fill, 'cena náspu nesedí s tvarem ' + f + ' ' + r.plan.fill); }
    // zákazy: hotová kolej o 3 výšky výš hned vedle, voda, silnice; málo peněz
    clean((x, y) => x > 26 ? 5 : 0); for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) S.hgt[y][x] = x >= 26 ? 4 : 0; W.heightsChanged(); r = go('stěna', pt(20, 20), pt(30, 30)); ok(r.plan.steep && /moc prudk/.test(r.plan.msg) && /moc prudk/.test(r.msg), 'stěna 4 výšky není zakázaná ' + r.msg); check('stěna');
    clean(); S.map[24][24] = 2; r = go('voda', pt(20, 20), pt(28, 28)); ok(r.plan.ok < 9 && !r.plan.steep && !S.rail[24][24], 'šikmá kolej přes vodu'); clean(); B.commitLine('road', pt(24, 20), pt(24, 28)); r = go('silnice', pt(20, 20), pt(28, 28)); ok(S.rail[24][24] === 2 && S.road[24][24] === 1, 'šikmá kolej nepřekřížila silnici');   // šikmý přejezd
    clean(); B.commitLine('road', pt(24, 20), pt(24, 28)); r = go('konec', pt(20, 20), pt(24, 24)); ok(!S.rail[24][24], 'šikmá kolej skončila na silnici');
    clean(x => x - 24); S.money = 400; r = go('chudý', pt(20, 20), pt(30, 30)); ok(r.plan.poor && S.money >= 0, 'chybějící peníze'); check('chudý'); S.money = 1e8;

    // výhybka a rovné koleje u náspu, obě pořadí
    clean(x => (x - 20) / 2); rail(10, 30, 45, 30); r = go('odbočka', pt(24, 30), pt(32, 22)); check('odbočka'); info.branch = r.msg; const lift = [];
    function rail(x0, y0, x1, y1) { return B.commitLine('rail', pt(x0, y0), pt(x1, y1)); }
    clean((x, y) => y > 30 ? 0 : 2); go('na násep', pt(20, 20), pt(30, 30)); for (const [x, y, u, v] of [[30, 30, 40, 30], [30, 30, 30, 40]]) { r = go('rovně z konce', pt(x, y), pt(u, v)); check('rovně z konce'); lift.push(!!P.bfs(20, 20, (q, w) => q === u && w === v, true)); } ok(lift.every(Boolean), 'rovná kolej nenaváže na konec šikmé ' + lift);
    clean((x, y) => x > 25 ? 2 : 0); rail(30, 30, 40, 30); go('k hotové', pt(20, 20), pt(30, 30)); check('k hotové'); ok(P.bfs(20, 20, (q, w) => q === 40 && w === 30, true), 'šikmá kolej do kopce nedojede na hotovou trať');
    clean(x => x - 24); rail(20, 30, 40, 30); r = go('výhybka ve svahu', pt(27, 30), pt(31, 26)); ok(r.plan.steep, 'výhybka přímo ve svahu má být zakázaná');
    // koleje vedle sebe se ani na náspu nespojí
    clean(x => x - 24); go('A', pt(20, 20), pt(30, 30)); go('B', pt(21, 20), pt(31, 30)); check('souběh'); { let j = 0; for (let y = 20; y <= 30; y++) for (let x = 20; x <= 31; x++) for (const d of [[1, 0], [0, 1]]) if (W.railJoined(x, y, ...d)) j++; ok(!j, 'souběžné šikmé koleje se spojily ' + j); }
    // nádraží, přejezd a most na náspu nejdou, terén pod kolejí se nedá měnit, vedle ano
    { let q = null; clean(x => x - 24); rail(16, 25, 21, 25); B.commitLine('rail', pt(21, 25), pt(31, 31), pt(31, 25)); check('oblouk do svahu'); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (W.isRamp(x, y)) q = q || [x, y]; ok(q, 'žádný násep'); if (q) { ok(!B.planStation([pt(...q), pt(q[0] + 1, q[1])], 'railStation').ok, 'nádraží na náspu'); const h = JSON.stringify(S.hgt), t = TF.raiseCorner(pt(...q), 0, 1); ok(JSON.stringify(S.hgt) === h && /nejde měnit/.test(t), 'terén pod náspem se změnil: ' + t); ok(/Terén upraven/.test(TF.raiseCorner(pt(q[0], 50), 0, 1)), 'terén vedle nejde měnit'); } }
    // uložení a načtení, bourání uklidí násep
    clean((x, y) => 3 - Math.hypot(x - 30, y - 30) / 3); go('ulož', pt(20, 20), pt(38, 38)); B.commitLine('wire', pt(20, 20), pt(38, 38)); const snap = () => JSON.stringify([S.rail, S.dg, S.fnd, S.cut, S.wire, S.hgt]), was = snap(), text = V.gameText(); ok(V.loadText(text) === null && snap() === was, 'uložení nezachová násep');
    ok(W.countTiles(S.wire) >= 19, 'trolej na náspu ' + W.countTiles(S.wire)); for (let i = 20; i <= 38; i++) B.demolish(pt(i, i)); ok(!W.countTiles(S.rail) && !W.countTiles(S.dg) && !W.countTiles(S.fnd) && !W.countTiles(S.wire), 'bourání neuklidilo násep ' + [W.countTiles(S.rail), W.countTiles(S.dg), W.countTiles(S.fnd)]);
    go('zase', pt(20, 20), pt(38, 38)); B.commitLine('bulldoze', pt(26, 26), pt(28, 28)); check('po bourání kusu'); ok(!S.fnd[27][27] && !S.rail[27][27], 'zbouraný kus nechal základ'); go('oprava', pt(24, 24), pt(30, 30)); check('oprava'); ok(P.bfs(20, 20, (x, y) => x === 38 && y === 38, true), 'opravená trať není průjezdná');
    return { out, info };
  });
  bad.push(...run.out); console.log(JSON.stringify(run.info));
  // vlak se 4 vagóny přes kopec tam i zpět: výška a sklon bez skoků ve 3D, ve 2D stejná výška, do kopce pomaleji
  const ride = await p.evaluate(async () => {
    const { clean, S, B, W, T, K, L, C, land, pt } = TT, imp = f => import('/src/' + f + '.js'); clean((x, y) => Math.min(3, 5 - Math.hypot(x - 32, y - 28) / 2.2)); const out = [], CF = await imp('config');
    B.commitLine('rail', pt(8, 20), pt(16, 20)); B.commitLine('rail', pt(16, 20), pt(32, 36)); B.commitLine('rail', pt(32, 36), pt(50, 44), pt(50, 36)); B.commitLine('rail', pt(50, 44), pt(50, 56)); B.commitLine('railStation', pt(8, 20), pt(14, 20)); B.commitLine('railStation', pt(50, 49), pt(50, 55));
    C.syncCurves(land.railArmsAt); let d = null; for (let x = 8; x < 16 && !d; x++) { B.startGhost('railDepot', pt(7, 20)); S.ghost.face = 0; const m = B.confirmGhost(); d = S.depots[0]; if (!d) out.push('depo ' + m); break; }
    if (!d) return { out }; S.startYear = 1950; const buy = (() => { const i = CF.LOCOS.findIndex(l => l.power >= 5 && l.kind !== 'electric'); S.startYear = CF.LOCOS[i].year; return K.buyTrain(d, i, ['coal', 'coal', 'coal', 'coal']); })(), k = S.trucks[0]; if (!k) return { out: ['vlak nekoupen: ' + buy] }; const st = S.stations.filter(q => q.rail); k.orders = st.map(q => ({ id: q.id, full: false })); K.dispatchTruck(k); S.paused = false;
    const F = SVET.fleet, last = {}, w = { dy: 0, dp: 0, d2: 0, up: 9, flat: 0, legs: new Set(), ramp: 0, kink: 0 }; let was = null, now = performance.now();
    for (let i = 0; i < 16000; i++) {
      S.speedIndex = 0; L.simStep(); if (!k.out) continue; for (const s of st) if (Math.hypot(k.x - s.x, k.y - s.y) < 8 && !k.path.length) w.legs.add(s.id);
      const h = W.groundAt(k.x + 0.5, k.y + 0.5), v = k.v; if (W.isRamp(Math.round(k.x), Math.round(k.y))) w.ramp++; if (was) { const slope = h - was.h; if (slope > 0.01) w.up = Math.min(w.up, v); if (Math.abs(slope) < 1e-6 && k.path.length > 3) w.flat = Math.max(w.flat, v); w.d2 = Math.max(w.d2, Math.abs(slope)); } was = { h };
      F.tick(now += 50); const r = F.rec.get(k); if (!r || r.n < 5) { for (const q in last) delete last[q]; continue; } for (let j = 0; j < r.n; j++) { const o = j * 6, y = r.b[o + 1], pit = r.b[o + 4], l = last[j]; if (l && k.v > 0) { const go = Math.hypot(r.b[o] - l.x, r.b[o + 2] - l.z); if (go < 3) { w.dy = Math.max(w.dy, Math.abs(y - l.y) - go * 0.45); w.dp = Math.max(w.dp, Math.abs(pit - l.pit)); if (go > 0.3 && go < 1) { const a = Math.abs(Math.atan2(Math.sin(r.b[o + 3] - l.yaw), Math.cos(r.b[o + 3] - l.yaw))); if (a > w.kink) { w.kink = a; w.at = [j, +(r.b[o] / 12).toFixed(2), +(r.b[o + 2] / 12).toFixed(2), k.v, +go.toFixed(2), k.rev]; } } } } last[j] = { x: r.b[o], y, z: r.b[o + 2], pit, yaw: r.b[o + 3] }; }
      w.same = Math.max(w.same || 0, Math.abs(land.rideY(k.x + 0.5, k.y + 0.5) - h * land.LEV));
    }
    return { out, w: { ...w, legs: w.legs.size }, top: K.locoOf(k).speed };
  });
  bad.push(...ride.out); console.log(JSON.stringify(ride)); const w = ride.w || {};
  if (w.legs !== undefined) { const ok = (c, t) => { if (!c) bad.push(t); }; ok(w.legs === 2, 'vlak nedojel na obě nádraží ' + w.legs); ok(w.ramp > 100, 'vlak nejel po náspu'); ok(w.dy < 0.12, 'vlak skáče ve výšce ' + w.dy); ok(w.dp < 0.12, 'sklon vlaku skáče ' + w.dp); ok(w.kink < 0.16, 'směr vlaku skáče ' + w.kink); ok(w.up < w.flat * 0.85, 'vlak do kopce nezpomalil ' + [w.up, w.flat]); }
  console.log(bad.length ? 'CHYBA: ' + bad.join('\n  ') : 'OK: šikmé koleje ve svahu'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
