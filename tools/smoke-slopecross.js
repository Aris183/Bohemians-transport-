// Spojka ve svahu: dvě souběžné koleje do kopce, vlak přejede z jedné na druhou. Všechny směry svahu a obě úhlopříčky, dvojitá spojka (kříž), kraj svahu, zákazy, výšky ve 3D, bourání, uložení, trolej a jízda vlaku tam i zpět.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-slopecross.js [složka na snímky/]
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 700, height: 420 } }), bad = [];
  p.on('pageerror', e => bad.push('chyba: ' + e.message)); p.on('console', m => { if (m.type() === 'error') bad.push('konzole: ' + m.text().slice(0, 200)); });
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 90000, polling: 200 });
  const run = await p.evaluate(async () => {
    const S = SVET.state, imp = f => import('/src/' + f + '.js'), B = await imp('buildings'), W = await imp('world'), P = await imp('pathfinding'), T = await imp('traffic'), K = await imp('trucks'), V = await imp('saves'), L = await imp('gameLoop'), C = await imp('curves'), CF = await imp('config'), land = await import('/lab/world3d/land.js'), ways = await import('/lab/world3d/ways.js'), spans = await import('/lab/world3d/spans.js');
    S.paused = true; const N = S.map.length, out = [], info = { spojek: 0, zanoreni: 0, vznaseni: 0, schod: 0, jizdy: [] }, ok = (c, t) => { if (!c && out.length < 40) out.push(t); }, pt = (x, y) => ({ x, y });
    const clean = h => {
      for (const g of ['map', 'stock', 'bld', 'road', 'rail', 'dg', 'cut', 'wire', 'pline', 'bridge', 'tunnel', 'hole', 'fnd', 'house', 'hyr', 'hgt']) S[g].forEach(r => r.fill(0)); S.org.forEach(r => r.fill(null)); Object.keys(S.inds).forEach(k => { S.inds[k] = []; });
      Object.assign(S, { trucks: [], stations: [], depots: [], signals: [], towns: [], subs: [], exports: [], renew: [], wrecks: [], regrow: [], rivals: null, pops: [], money: 1e8 }); for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) S.hgt[y][x] = h(x, y); W.heightsChanged(); T.railsTouched(); T.trafficFrame();
    };
    const sync = () => C.syncCurves(land.railArmsAt);
    // ax = osa kolejí, u = podél, v = napříč
    const at = (ax, u, v) => ax === 'x' ? pt(u, v) : pt(v, u), ramp = { 'do kopce': u => Math.max(0, Math.min(6, u - 26)), 'z kopce': u => Math.max(0, Math.min(6, 32 - u)), schod: u => u > 28 ? 1 : 0, 'mírný': u => Math.max(0, Math.min(6, Math.floor((u - 20) / 2))) };
    const line = (ax, u0, v0, u1, v1) => B.commitLine('rail', at(ax, u0, v0), at(ax, u1, v1));
    const heights = (name, tiles) => {   // stejná výška z obou stran rohu; lože ani kolejnice nejsou pod trávou a neplavou nad ní
      sync(); for (const t of tiles) for (const [dx, dy] of W.dgLinks(t.x, t.y)) { const X = t.x + 0.5, Y = t.y + 0.5, e = 1e-4, g = W.groundAt, q = [g(X + dx * (0.5 - e), Y + dy * (0.5 - e)), g(X + dx / 2, Y + dy / 2), g(X + dx * (0.5 + e), Y + dy * (0.5 + e))]; info.schod = Math.max(info.schod, Math.max(...q) - Math.min(...q)); }
      for (const t of tiles) for (const l of ways.trackLines(t.x, t.y)) for (const q of l) for (const k of [-2.1, -0.72, 0, 0.72, 2.1]) { const d = q[1] + (q[k < 0 ? 5 : 6] || 0) * Math.abs(k) - land.groundY((q[0] + q[3] * k) / 12, (q[2] + q[4] * k) / 12); if (-d > info.zanoreni) { info.zanoreni = -d; info.kdeZ = name; } if (d > info.vznaseni) { info.vznaseni = d; info.kdeV = name; } }
    };
    const old = (ax, v) => { for (let u = 14; u <= 46; u++) { const t = at(ax, u, v); S.rail[t.y][t.x] = 1; } };   // trať ze starší hry: vede přímo po svahu, i když stoupá déle, než dnes stavba dovolí
    const track = (ax, h) => { clean((x, y) => h(ax === 'x' ? x : y)); old(ax, 30); old(ax, 31); for (let u = 14; u <= 46; u++) { const t = at(ax, u, 30); S.cut[t.y][t.x] |= ax === 'x' ? 2 : 1; } T.railsTouched(); };
    const way = (ax, a, z) => !!P.bfs(at(ax, 14, a).x, at(ax, 14, a).y, (x, y) => { const q = at(ax, 46, z); return x === q.x && y === q.y; }, true);
    for (const ax of ['x', 'y']) for (const [name, h] of Object.entries(ramp)) for (const d of [1, -1]) for (let u = 26; u <= 32; u++) {
      const id = [name, ax, u, d].join(' '); track(ax, h); ok(!way(ax, 30, 31), id + ': koleje jsou spojené už předem'); const m = S.money, a = at(ax, u, d > 0 ? 30 : 31), z = at(ax, u + 1, d > 0 ? 31 : 30), pl = B.planLine('rail', B.lineTiles(a, z, true)), sp = spans.spanOf('rail', pl), msg = B.commitLine('rail', a, z);
      ok(pl.ok === 2 && !pl.steep && !pl.cost && S.money === m && (!sp || sp.ok), id + ': náhled ' + JSON.stringify([pl.ok, pl.steep, pl.cost, sp && sp.msg])); ok(d > 0 ? way(ax, 30, 31) : way(ax, 31, 30), id + ': neprojede ' + msg); ok(!/prudk/.test(msg), id + ': ' + msg); ok(S.fnd.every(r => r.every(q => !q)), id + ': vznikl násep'); info.spojek++; heights(id, [a, z]);
    }
    // dvojitá spojka: kříž na stejném místě
    track('x', ramp['do kopce']); line('x', 28, 30, 29, 31); line('x', 28, 31, 29, 30); ok(way('x', 30, 31) && way('x', 31, 30), 'kříž neprojede'); heights('kříž', [pt(28, 30), pt(29, 31), pt(28, 31), pt(29, 30)]);
    { const s = () => JSON.stringify([S.rail, S.dg, S.fnd, S.cut, S.hgt]), was = s(), text = V.gameText(); ok(V.loadText(text) === null && s() === was, 'uložení změnilo spojku'); }
    B.demolish(pt(28, 30)); ok(!S.dg[30][28] && !W.dgLinks(29, 31).length && S.rail[31][29] === 1, 'bourání nechalo zbytek spojky'); ok(way('x', 31, 30) === true, 'druhá spojka po bourání nejede');
    track('x', ramp['do kopce']); line('x', 28, 30, 29, 31); B.commitLine('wire', pt(14, 30), pt(46, 30)); B.commitLine('wire', pt(14, 31), pt(46, 31)); ok(!!P.bfs(14, 30, (x, y) => x === 46 && y === 31, true, null, true), 'elektrický vlak spojkou neprojede');
    // zákazy zůstávají: odbočka ze svahu na nové pole, kolej o jednu dál
    clean(x => ramp['do kopce'](x)); old('x', 30); { const m = B.commitLine('rail', pt(28, 30), pt(30, 32)); ok(/Výhybka tu nejde/.test(m) && !S.dg[30][28], 'odbočka ze svahu na volné pole: ' + m); }
    clean(x => ramp['do kopce'](x)); old('x', 30); old('x', 32); { const m = B.commitLine('rail', pt(28, 30), pt(30, 32)); ok(!S.dg[30][28], 'spojka přes pole ve svahu: ' + m); }
    // jízda: nádraží na první koleji dole, na druhé nahoře; vlak musí přes spojku tam i zpět
    for (const ax of ['x', 'y']) for (const [name, d] of [['do kopce', 1], ['z kopce', -1]]) {
      track(ax, ramp[name]); const v0 = d > 0 ? 30 : 31, v1 = 61 - v0; line(ax, 28, v0, 29, v1); const st0 = B.commitLine('railStation', at(ax, 15, v0), at(ax, 18, v0)), st1 = B.commitLine('railStation', at(ax, 42, v1), at(ax, 45, v1)), dp = at(ax, 13, v0); B.startGhost('railDepot', dp); S.ghost.face = ax === 'x' ? 0 : 1; const dm = B.confirmGhost(), dep = S.depots[0], id = 'jízda ' + ax + ' ' + name; sync();
      if (!dep || S.stations.length !== 2) { out.push(id + ': stavba ' + [dm, st0, st1]); continue; }
      const i = CF.LOCOS.findIndex(l => l.power >= 4 && l.kind !== 'electric'); S.startYear = CF.LOCOS[i].year; const buy = K.buyTrain(dep, i, ['coal', 'coal', 'coal']), k = S.trucks[0]; if (!k) { out.push(id + ': vlak ' + buy); continue; } k.orders = S.stations.map(q => ({ id: q.id, full: false })); K.dispatchTruck(k); S.paused = false;
      const F = SVET.fleet, last = {}, w = { vozu: 0, mereno: 0, stanic: 0, spojkou: 0, skok: 0, sklon: 0 }; let now = performance.now(), at0 = -1, on = false;
      for (let n = 0; n < 9000; n++) {
        S.speedIndex = 0; L.simStep(); const s = S.stations.findIndex(q => Math.hypot(k.x - q.x, k.y - q.y) < 5); if (s >= 0 && s !== at0 && !k.path.length) { at0 = s; w.stanic++; } const x = k.x % 1, y = k.y % 1, dg = x > 0.1 && x < 0.9 && y > 0.1 && y < 0.9; if (dg && !on) w.spojkou++; on = dg;
        F.tick(now += 50); const r = F.rec.get(k); w.vozu = Math.max(w.vozu, r ? r.n : 0); if (!r || r.n < 2) { for (const q in last) delete last[q]; continue; } for (let j = 0; j < r.n; j++) { const o = j * 6, l = last[j], q = [r.b[o], r.b[o + 1], r.b[o + 2], r.b[o + 4]]; if (l) { const go = Math.hypot(q[0] - l[0], q[2] - l[2]); if (go < 3) { w.mereno++; w.skok = Math.max(w.skok, Math.abs(q[1] - l[1]) - go * 0.45); w.sklon = Math.max(w.sklon, Math.abs(q[3] - l[3])); } } last[j] = q; }
      }
      S.paused = true; info.jizdy.push({ id, ...w }); ok(w.mereno > 5000, id + ': výška vlaku se neměřila ' + w.mereno); ok(w.stanic >= 3, id + ': vlak nejezdí tam i zpět ' + w.stanic); ok(w.spojkou >= 2, id + ': nejel spojkou ' + w.spojkou); ok(w.skok < 0.12 && w.sklon < 0.15, id + ': vlak skáče ' + [w.skok, w.sklon]);
    }
    ok(info.schod < 1e-3, 'schod v rohu ' + info.schod); ok(info.zanoreni < 0.02, 'lože pod trávou ' + [info.zanoreni, info.kdeZ]);
    return { out, info };
  });
  bad.push(...run.out); console.log(JSON.stringify(run.info));
  if (OUT) for (const [n, az, tilt, d] of [['spojka-a', 2.4, 0.5, 60], ['spojka-b', -0.9, 0.45, 60], ['spojka-c', 1.57, 1.2, 60]]) {
    if (n === 'spojka-a') await p.evaluate(async () => { const S = SVET.state, B = await import('/src/buildings.js'); for (const t of [[33, 30, 34, 31]]) B.commitLine('rail', { x: t[1], y: t[0] }, { x: t[3], y: t[2] }); S.trucks = []; document.body.insertAdjacentHTML('beforeend', '<style>body>*:not(canvas){visibility:hidden}</style>'); });
    await p.evaluate(a => SVET.rig.look(31, 29.5, ...a, true), [d, az, tilt]); await p.waitForTimeout(3500); await p.screenshot({ path: OUT + '/' + n + '.png' });
  }
  console.log(bad.length ? 'CHYBA: ' + bad.join('\n  ') : 'OK: spojka ve svahu'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
