// Koleje 2: napojení ze šikmé do rovné a do hotové trati (i za hranou svahu), otočení celé soupravy najednou, velké oblouky s přechodnicemi a zákaz moc dlouhého stoupání.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-rails2.js [složka na snímky/]
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 844, height: 390 } }), bad = [];
  p.on('pageerror', e => bad.push('chyba: ' + e.message)); p.on('console', m => { if (m.type() === 'error') bad.push('konzole: ' + m.text().slice(0, 200)); });
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 90000, polling: 200 });
  const run = await p.evaluate(async () => {
    const S = SVET.state, imp = f => import('/src/' + f + '.js'), B = await imp('buildings'), W = await imp('world'), P = await imp('pathfinding'), T = await imp('traffic'), K = await imp('trucks'), L = await imp('gameLoop'), C = await imp('curves'), CF = await imp('config'), LT = await imp('linetool'), V = await imp('saves'), land = await import('/lab/world3d/land.js'), ways = await import('/lab/world3d/ways.js');
    S.paused = true; const N = S.map.length, out = [], info = {}, ok = (c, t) => { if (!c && out.length < 40) out.push(t); return !!c; }, pt = (x, y) => ({ x, y }), strip = q => q.replace(/<[^>]*>/g, '');
    const clean = (h = () => 0) => {
      for (const g of ['map', 'stock', 'bld', 'road', 'rail', 'dg', 'cut', 'wire', 'pline', 'bridge', 'tunnel', 'hole', 'fnd', 'house', 'hyr', 'hgt']) S[g].forEach(r => r.fill(0)); S.org.forEach(r => r.fill(null)); Object.keys(S.inds).forEach(k => { S.inds[k] = []; });
      Object.assign(S, { trucks: [], stations: [], depots: [], signals: [], towns: [], subs: [], exports: [], renew: [], wrecks: [], regrow: [], rivals: null, pops: [], money: 1e8, nextStationId: 1, startYear: 1950 });
      for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) S.hgt[y][x] = Math.max(0, Math.min(9, Math.round(h(x, y)))); W.smoothHeights(); W.heightsChanged(); T.railsTouched(); T.trafficFrame();
    };
    const sync = () => C.syncCurves(land.railArmsAt), rl = (a, b, c) => B.commitLine('rail', pt(...a), pt(...b), c && pt(...c)), st = (a, b) => B.commitLine('railStation', pt(...a), pt(...b)), way = (a, z) => P.bfs(a.x, a.y, (x, y) => x === z.x && y === z.y, true);
    // Tah prstem přes dvě místa, přesně jako ve hře: náhled a pak stavba. Cena musí sedět.
    const drag = (a, z) => { const d = { start: a, end: z, trace: [a] }, plan = LT.dragPlan('rail', d, 40), m = S.money, msg = B.commitLine('rail', a, z, d.corner); ok(m - S.money === plan.cost, 'cena tahu ' + (m - S.money) + ' ≠ náhled ' + plan.cost + ' ' + msg); return { plan, msg: strip(msg) }; };
    window.R2 = { clean, S, B, W, T, K, L, C, CF, land, pt, rl, st, sync, drag };

    // ---- 1) napojení ----
    const LANDS = { rovina: () => 0, hrana: x => x > 30 ? 1 : 0, 'hrana y': (x, y) => y > 30 ? 1 : 0, 'šikmá hrana': (x, y) => x + y > 60 ? 1 : 0, 'roh nahoru': (x, y) => x > 30 && y > 30 ? 1 : 0, 'roh dolů': (x, y) => x > 30 || y > 30 ? 1 : 0, mírný: x => (x - 24) / 3, 'z kopce': x => x > 30 ? 0 : 1 };
    let joins = 0, no = 0; const why = {};
    for (const [name, h] of Object.entries(LANDS)) for (const fx of [1, -1]) for (const fy of [1, -1]) for (const swap of [0, 1]) for (const e of [0, 2, 3, 4, 6]) for (const [gx, gy] of [[1, 0], [2, 0], [2, 1], [3, 1], [4, 1], [5, 2], [3, 3]]) {
      const Q = (x, y) => { let X = fx > 0 ? x : 60 - x, Y = fy > 0 ? y : 60 - y; return swap ? pt(Y, X) : pt(X, Y); }, H = (x, y) => { let X = swap ? y : x, Y = swap ? x : y; X = fx > 0 ? X : 61 - X; Y = fy > 0 ? Y : 61 - Y; return h(X, Y); };
      clean(H); const A = Q(22, 22), E = Q(27 + e, 27 + e), t0 = Q(27 + e + gx, 27 + e + gy), t1 = Q(27 + e + gx + 5, 27 + e + gy); B.commitLine('rail', t0, t1); if (!S.rail[t1.y][t1.x]) continue; B.commitLine('rail', A, E); const r = drag(E, t0), id = [name, fx, fy, swap, e, gx, gy].join(' ');
      if (way(A, t1)) joins++; else { no++; const m = r.plan.why || '?'; why[m] = (why[m] || 0) + 1; ok(r.plan.steep && r.plan.msg && r.plan.why && !/^moc prudké/.test(r.plan.why), id + ': nespojeno a bez důvodu: ' + r.msg.slice(0, 90)); }
    }
    info.napojeni = { joins, no, why }; ok(joins > 8 * 35 * 6 && no < joins * 0.1, 'napojení ze šikmé: ' + joins + ' ano, ' + no + ' ne');
    // jediný tah od moře až na hotovou kolej o řádek vedle (snímek od testera), v obou pořadích
    clean((x, y) => x + y > 60 ? 1 : 0); rl([36, 33], [42, 33]); drag(pt(24, 24), pt(36, 33)); ok(way(pt(24, 24), pt(42, 33)), 'jeden tah na hotovou kolej ji nenapojil'); clean((x, y) => x + y > 60 ? 1 : 0); drag(pt(24, 24), pt(36, 33)); rl([36, 33], [42, 33]); ok(way(pt(24, 24), pt(42, 33)), 'hotová kolej ze šikmé nepokračuje rovně');
    // ze středu šikmé trati odbočí rovná; ze svahu ne a náhled řekne proč
    clean(); rl([20, 20], [32, 32]); let r = drag(pt(26, 26), pt(34, 26)); ok(way(pt(20, 20), pt(34, 26)) && way(pt(32, 32), pt(34, 26)), 'rovná odbočka ze šikmé: ' + r.msg);
    { let j = 0; for (let y = 18; y < 35; y++) for (let x = 18; x < 36; x++) for (const d of [[1, 0], [0, 1]]) if (W.railJoined(x, y, ...d)) j++; ok(j === 8, 'odbočka se spojila i s vedlejšími poli ' + j); }
    clean(x => Math.min(2, x - 24)); for (let x = 14; x <= 40; x++) S.rail[30][x] = 1; r = drag(pt(25, 30), pt(28, 33)); ok(r.plan.steep && /Výhybka tu nejde/.test(strip(r.plan.msg)) && !S.dg[30][25], 'odbočka ze svahu: ' + r.msg);
    clean(); rl([20, 20], [30, 20]); r = drag(pt(20, 25), pt(30, 26)); ok(r.plan.tiles.length === 11 && !S.rail[26][30], 'nepřesný rovný tah má zůstat rovný');

    // ---- 3) oblouky ----
    const rmin = (a, z) => {   // nejmenší poloměr dráhy (v polích) a největší zlom směru; dráha po 1/40 pole
      sync(); const H = []; let o = a; for (const g of way(a, z)) { const n = 40; for (let i = 1; i <= n; i++) { const x = o.x + (g.x - o.x) * i / n, y = o.y + (g.y - o.y) * i / n, q = C.curvePoint(x, y) || { x, y }; H.push([q.x, q.y]); } o = g; }
      let R = 99, kink = 0, gap = 0; for (let i = 1; i < H.length; i++) gap = Math.max(gap, Math.hypot(H[i][0] - H[i - 1][0], H[i][1] - H[i - 1][1])); for (let i = 24; i < H.length - 24; i++) { const A = H[i - 24], M = H[i], D = H[i + 24]; let t = Math.abs(Math.atan2(D[1] - M[1], D[0] - M[0]) - Math.atan2(M[1] - A[1], M[0] - A[0])); if (t > Math.PI) t = 2 * Math.PI - t; if (t > 1e-6) R = Math.min(R, Math.hypot(D[0] - A[0], D[1] - A[1]) / 2 / t); kink = Math.max(kink, t); } return { R: +R.toFixed(2), kink: +kink.toFixed(3), gap: +gap.toFixed(4) };
    };
    clean(); r = rl([10, 10], [26, 26], [26, 10]); const wide = rmin(pt(10, 10), pt(26, 26)); clean(); rl([10, 10], [14, 14], [14, 10]); const tight = rmin(pt(10, 10), pt(14, 14)); info.oblouk = { wide, tight, r: strip(r) };
    ok(wide.R > 5.4 && wide.gap < 0.04 && wide.kink < 0.2, 'velký oblouk ' + JSON.stringify(wide)); ok(tight.R > 1 && tight.R < 2.5, 'těsný oblouk ' + JSON.stringify(tight));
    clean(); rl([10, 10], [26, 26], [26, 10]); sync(); const t0 = Math.max(...C.curveList().map(q => q.t)), v0 = C.curveList()[0]; B.commitLine('road', pt(v0.x - 1, v0.y + 1), pt(v0.x + 1, v0.y + 1)); T.railsTouched(); sync(); ok(t0 > 2.9 && Math.min(...C.curveList().map(q => q.t)) < 2.9, 'silnice v oblouku ho nezmenší ' + C.curveList().map(q => q.t));
    { let worst = 0, n = 0; clean(); rl([10, 10], [26, 26], [26, 10]); rl([26, 26], [40, 40], [26, 40]); sync(); const list = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = S.rail[y][x] && C.curveTile(x, y); if (c) list.push([0, c.len].map(q => { const a = c.at(q); return [x + a[0], y + a[1], a[2], a[3]]; })); }
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) for (const a of list[i]) for (const z of list[j]) { const d = Math.hypot(a[0] - z[0], a[1] - z[1]); if (d < 0.3) { n++; worst = Math.max(worst, d, Math.abs(a[2] * z[3] - a[3] * z[2])); } } ok(n > 10 && worst < 1e-3, 'pásy sousedních polí nenavazují ' + [n, worst]); }

    // ---- 4) dlouhé stoupání ----
    const slope = n => x => Math.max(0, Math.min(n, x - 28));
    clean(slope(2)); r = drag(pt(20, 30), pt(40, 30)); ok(r.plan.ok === 21 && !r.plan.fill && !r.plan.steep, 'dvě pole svahu za sebou mají jít bez náspu: ' + r.msg);
    clean(slope(5)); r = drag(pt(20, 30), pt(40, 30)); ok(!r.plan.steep && r.plan.fill > 0, 'pět výšek s místem před svahem: ' + r.msg); { let run = 0, top = 0; for (let x = 20; x <= 40; x++) { const c = W.tileCorners(x, 30), d = c[1] - c[0]; run = d ? run + Math.abs(d) : 0; top = Math.max(top, run); } ok(top <= 2, 'trať stoupá v kuse o ' + top); info.stoupani = r.msg; }
    clean(slope(9)); r = drag(pt(20, 30), pt(45, 30)); ok(r.plan.steep && r.plan.why === 'moc dlouhé stoupání' && /tunel/.test(r.plan.msg) && /rovné pole/.test(r.plan.msg) && r.plan.ok < 21, 'devět výšek v kuse prošlo ' + r.msg); ok(!way(pt(20, 30), pt(45, 30)), 'moc prudká trať je průjezdná');
    clean(slope(9)); r = drag(pt(20, 22), pt(37, 39)); ok(r.plan.steep && r.plan.why === 'moc dlouhé stoupání', 'šikmo devět výšek ' + r.msg);
    clean(slope(9)); const taps = []; for (let x = 27; x < 34; x++) taps.push(/dlouhé/.test(B.tryRail(pt(x, 30)))); ok(taps.indexOf(true) === 3, 'po jednom poli jde pravidlo obejít ' + taps); clean(slope(9)); rl([20, 30], [29, 30]); r = drag(pt(29, 30), pt(33, 30)); ok(r.plan.steep && !way(pt(20, 30), pt(33, 30)), 'po kouskách jde pravidlo obejít ' + r.msg);
    clean(slope(9)); for (let x = 20; x <= 45; x++) S.rail[30][x] = 1; { const t = V.gameText(); ok(V.loadText(t) === null && way(pt(20, 30), pt(45, 30)), 'trať ze starší hry zmizela'); r = drag(pt(45, 30), pt(50, 30)); ok(way(pt(20, 30), pt(50, 30)), 'na starou trať nejde navázat rovinou: ' + r.msg); }
    clean(slope(9)); r = B.commitLine('road', pt(20, 30), pt(45, 30)); ok(S.road[30][44], 'silnice se nesmí změnit ' + r);
    return { out, info };
  });
  bad.push(...run.out); console.log(JSON.stringify(run.info));

  // ---- 2) otočení soupravy: 3D polohy všech vozů po každém kroku ----
  const ride = await p.evaluate(async () => {
    const { clean, S, B, T, K, L, C, CF, pt, rl, st, sync, W } = R2, F = SVET.fleet, out = [], info = {}, ways = await import('/lab/world3d/ways.js'), posesOf = (await import('/src/cabcars.js')).posesOf, loco = CF.LOCOS.findIndex(l => l.power >= 5 && l.kind !== 'electric');
    const test = (name, dep, wag, steps, hook) => {
      sync(); S.startYear = CF.LOCOS[loco].year; B.startGhost('railDepot', pt(...dep)); const g = B.confirmGhost(), d = S.depots.find(q => q.rail); if (!d) return out.push(name + ': ' + g); const m = K.buyTrain(d, loco, Array(wag).fill('coal')), k = S.trucks[0]; if (!k) return out.push(name + ': ' + m);
      k.orders = S.stations.filter(q => q.rail).slice(0, 2).map(q => ({ id: q.id, full: false })); if (k.orders.length < 2) k.orders = []; delete k.auto; K.dispatchTruck(k); S.paused = false; let now = performance.now(), last = null, hist = k.hist; const w = { otoceni: 0, posun: 0, skok: 0, blizko: 9, lom: 0, mimo: 0, cab: 9, prijezdu: 0 }; let oi = k.oi;
      const lines = []; for (let y = 0; y < S.map.length; y++) for (let x = 0; x < S.map.length; x++) if (S.rail[y][x] || S.bld[y][x]) for (const l of ways.trackLines(x, y)) for (let i = 1; i < l.length; i++) lines.push([l[i - 1][0], l[i - 1][2], l[i][0], l[i][2]]);
      const off = (x, z) => { let d = 9; for (const q of lines) { if (Math.abs(q[0] - x) > 20 || Math.abs(q[1] - z) > 20) continue; const X = q[2] - q[0], Z = q[3] - q[1], u = Math.max(0, Math.min(1, ((x - q[0]) * X + (z - q[1]) * Z) / (X * X + Z * Z || 1))); d = Math.min(d, Math.hypot(q[0] + X * u - x, q[1] + Z * u - z)); } return d; };
      for (let i = 0; i < steps; i++) {
        S.speedIndex = 0; if (hook) hook(k, i); const was = T.trainPoints(k); L.simStep(); k.cond = 100; if (S.wrecks.length) { out.push(name + ': srážka'); break; } F.tick(now += 50); if (k.oi !== oi) { oi = k.oi; w.prijezdu++; }
        const r = F.rec.get(k), cars = []; if (!k.out || !r || !r.n) { last = null; hist = k.hist; continue; } for (let j = 0; j < r.n; j++) cars.push([r.b[j * 6], r.b[j * 6 + 2], r.b[j * 6 + 3]]);
        const flip = k.hist !== hist; hist = k.hist; const pts = T.trainPoints(k);
        if (flip) { w.otoceni++; for (let j = 0; j < r.n * 6; j++) if (r.a[j] !== r.b[j]) { out.push(name + ': vozy se při otočení přesouvají plynule'); break; } if (last && last.length === cars.length) for (const c of [cars[0], cars[cars.length - 1]]) w.posun = Math.max(w.posun, Math.min(...last.map(q => Math.hypot(q[0] - c[0], q[1] - c[1]))) / 12); }
        else { pts.forEach((c, j) => { if (was[j]) w.skok = Math.max(w.skok, Math.hypot(c.x - was[j].x, c.y - was[j].y)); }); }
        for (let a = 0; a < cars.length; a++) { for (let z = a + 1; z < cars.length; z++) w.blizko = Math.min(w.blizko, Math.hypot(cars[a][0] - cars[z][0], cars[a][1] - cars[z][1]) / 12); if (a) w.lom = Math.max(w.lom, Math.abs(Math.atan2(Math.sin(cars[a][2] - cars[a - 1][2]), Math.cos(cars[a][2] - cars[a - 1][2])))); }
        if (i % 7 === 0) for (const c of cars) if (S.bld[Math.floor(c[1] / 12)][Math.floor(c[0] / 12)] !== CF.B.RDEPOT && c[0] > 23 * 12 && c[0] < 35 * 12 && c[1] > 18 * 12 && c[1] < 36 * 12) w.mimo = Math.max(w.mimo, off(c[0], c[1]));
        { const q = posesOf(k, 0.05, (x, y) => C.curvePoint(x, y) || { x, y }); for (let a = 0; a < q.length; a++) for (let z = a + 1; z < q.length; z++) w.cab = Math.min(w.cab, Math.hypot(q[a].x - q[z].x, q[a].y - q[z].y)); } last = cars;
      }
      S.paused = true; for (const q in w) w[q] = +w[q].toFixed(3); info[name] = w; const ok = (c, t) => { if (!c) out.push(name + ': ' + t + ' ' + JSON.stringify(w)); };
      ok(w.otoceni >= 2, 'vlak se neotočil'); ok(w.skok < 0.12, 'vagóny skáčou mimo otočení'); ok(w.blizko > 0.8 && w.cab > 0.8, 'vozy se prolínají'); ok(w.lom < 1.7, 'sousední vozy míří proti sobě'); ok(w.posun < 0.75, 'souprava se při otočení přesunula'); return k;
    };
    clean(); rl([10, 20], [50, 20]); st([10, 20], [15, 20]); st([45, 20], [50, 20]); test('konečná', [30, 21], 4, 7000);
    clean(); rl([10, 20], [34, 44], [34, 20]); st([10, 20], [15, 20]); st([34, 38], [34, 44]); test('oblouk', [20, 21], 4, 7000); if (info.oblouk.mimo > 0.35) out.push('vagóny nejedou po oblouku koleje ' + info.oblouk.mimo);
    clean(); rl([10, 20], [40, 20]); test('slepá kolej', [20, 21], 3, 6000);   // bez trasy: jezdí volně a obrací se na konci
    clean(); rl([10, 20], [40, 20]); st([10, 20], [15, 20]); st([33, 20], [38, 20]); { const s0 = Math.random; test('depo', [41, 20], 3, 7000, (k, i) => { if (k.out && i % 900 === 600) K.recallTruck(k); if (!k.out) K.dispatchTruck(k); }); Math.random = s0; }
    clean(); rl([10, 20], [50, 20]); rl([16, 20], [16, 30]); st([10, 20], [15, 20]); st([16, 25], [16, 30]); test('výhybka u nádraží', [30, 21], 3, 5000);
    // výhybna: jeden vlak couvne před druhým, vagóny přitom nikam neskočí a nesrazí se
    { clean(); rl([10, 20], [60, 20]); rl([30, 22], [36, 22]); rl([30, 20], [30, 22]); rl([36, 20], [36, 22]); st([10, 20], [13, 20]); st([57, 20], [60, 20]); S.sigType = 'block'; for (const x of [26, 40]) B.commitLine('signal', pt(x, 20), pt(x, 20)); B.startGhost('railDepot', pt(20, 21)); B.confirmGhost(); B.startGhost('railDepot', pt(50, 21)); B.confirmGhost(); sync(); S.startYear = CF.LOCOS[loco].year;
      const ds = S.depots.filter(q => q.rail), say = ds.map(d => K.buyTrain(d, loco, ['coal', 'coal'])), ks = S.trucks, s = S.stations; if (ks.length !== 2) out.push('výhybna: ' + say); else {
        ks[0].orders = [{ id: s[1].id }, { id: s[0].id }]; ks[1].orders = [{ id: s[0].id }, { id: s[1].id }]; ks.forEach(k => { delete k.auto; K.dispatchTruck(k); }); S.paused = false; const w = { couvani: 0, skok: 0, blizko: 9, prijezdu: 0, otoceni: 0 }, h = ks.map(k => k.hist), oi = ks.map(k => k.oi), rev = [0, 0];
        for (let i = 0; i < 20000; i++) { const was = ks.map(k => T.trainPoints(k)); S.speedIndex = 0; L.simStep(); if (S.wrecks.length || S.trucks.length < 2) { out.push('výhybna: srážka v kroku ' + i); break; } ks.forEach((k, j) => { k.cond = 100; const p = T.trainPoints(k); if (!!k.rev !== !!rev[j]) { if (k.rev) w.couvani++; rev[j] = k.rev; } if (k.oi !== oi[j]) { oi[j] = k.oi; w.prijezdu++; } if (k.hist !== h[j]) { h[j] = k.hist; w.otoceni++; } else p.forEach((c, z) => { if (was[j][z]) w.skok = Math.max(w.skok, Math.hypot(c.x - was[j][z].x, c.y - was[j][z].y)); }); for (let a = 0; a + 1 < p.length; a++) if (S.bld[Math.round(p[a + 1].y)][Math.round(p[a + 1].x)] !== CF.B.RDEPOT) w.blizko = Math.min(w.blizko, Math.hypot(p[a].x - p[a + 1].x, p[a].y - p[a + 1].y)); }); }
        S.paused = true; info.výhybna = w; if (w.prijezdu < 8 || w.couvani < 3 || w.skok > 0.2 || w.blizko < 0.8) out.push('výhybna: ' + JSON.stringify(w)); } }
    return { out, info };
  });
  bad.push(...ride.out); console.log(JSON.stringify(ride.info));
  if (OUT) {
    await p.addStyleTag({ content: 'body>*:not(canvas){visibility:hidden}' });
    const shot = async (n, x, y, d, az, tilt) => { await p.evaluate(async a => { SVET.world.reset(); SVET.rig.follow = null; SVET.rig.look(...a, true); }, [x, y, d, az, tilt]); await p.waitForTimeout(400); await p.waitForFunction(() => !SVET.world.list.some(c => c.dirty && c.d < 500), null, { timeout: 40000, polling: 200 }).catch(() => {}); await p.waitForTimeout(700); await p.screenshot({ path: OUT + '/' + n + '.png' }); };
    await p.evaluate(() => { const { clean, rl, drag, pt } = R2; clean((x, y) => x + y > 60 ? 1 : 0); rl([36, 33], [44, 33]); drag(pt(24, 24), pt(36, 33)); }); await shot('napojeni', 33, 32, 110, -1.2, 0.7);
    await p.evaluate(() => { const { clean, rl } = R2; clean(); rl([20, 20], [36, 36], [36, 20]); rl([24, 27], [28, 31], [28, 27]); }); await shot('oblouky', 32, 27, 200, -0.9, 1.1);
    await p.evaluate(() => { const { clean, drag, pt } = R2; clean(x => Math.max(0, Math.min(5, x - 28))); drag(pt(20, 30), pt(42, 30)); }); await shot('stoupani', 30, 30, 130, 2.3, 0.4);
    for (const n of ['pred', 'po']) { await p.evaluate(n => { const { clean, rl, st, S, B, K, L, CF, pt, sync, C } = R2, i = CF.LOCOS.findIndex(l => l.power >= 5 && l.kind !== 'electric'); if (n === 'pred') { clean(); rl([10, 20], [34, 44], [34, 20]); st([10, 20], [15, 20]); st([34, 38], [34, 44]); B.startGhost('railDepot', pt(20, 21)); B.confirmGhost(); sync(); S.startYear = CF.LOCOS[i].year; K.buyTrain(S.depots[0], i, ['coal', 'coal', 'coal', 'coal']); const k = S.trucks[0]; k.orders = S.stations.map(q => ({ id: q.id, full: false })); K.dispatchTruck(k); }
      const k = S.trucks[0]; S.paused = false; S.speedIndex = 0; let h = k.hist; for (let q = 0; q < 9000; q++) { const o = k.path.length; if (n === 'pred' && k.y > 43.9 && !o) break; L.simStep(); if (n === 'po' && k.hist !== h) break; } S.paused = true; SVET.fleet.tick(performance.now()); }, n); await shot('otoceni-' + n, 34, 42, 75, 0.5, 0.6); }
    await p.evaluate(() => { const { S, L, C } = R2, k = S.trucks[0]; S.paused = false; S.speedIndex = 0; for (let q = 0; q < 4000 && !(C.curvePoint(k.x, k.y) && k.x < 31.5 && k.x > 28); q++) L.simStep(); S.paused = true; SVET.fleet.tick(performance.now()); }); await shot('vlak-v-oblouku', 31, 23, 85, -0.9, 0.9);
  }
  console.log(bad.length ? 'CHYBA: ' + bad.join('\n  ') : 'OK: koleje 2 (napojení, otáčení, oblouky, stoupání)'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
