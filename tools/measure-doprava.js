// Měření dopravy na velké skutečné mapě: kolik času bere krok hry (simulace) s 0 až 300 vozidly. Není to kontrola, vypíše tabulku.
// Použití: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/measure-doprava.js [port] [mapa csr|cesko] [počty vozidel] [zpomalení procesoru] [profil]
// Autobusy a auta s poštou mezi sousedními městy, na každé lince 6 vozidel; vlaky na rovných volných úsecích. Časy v ms jsou se zpomaleným procesorem (4 = přibližně slabší telefon).
const { chromium } = require('playwright'), [port = 8765, kind = 'csr', counts = '0,50,150,300', rate = 4, prof] = process.argv.slice(2);
const build = async kind => {
  const im = n => import('/src/' + n + '.js'), C = await im('config'), G = await im('generation'), X = await im('cesko'), U = await im('buildings'), T = await im('trucks'), L = await im('gameLoop'), { state: s, resetGame } = await im('state'), { settings } = await im('settings');
  let q = 11; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; Object.assign(settings, { news: 'off', autosave: false, breakdowns: 'off', holes: 'off' });
  await X.loadReal(kind); C.setMapSize(X.REAL_MAPS[kind].size); resetGame(); s.startYear = 1968; G.generateWorld(7, kind, 'mid', 'mid'); s.money = 1e9; s.autosave = false;
  const put = (m, x, y) => { const n = s.stations.length, d = s.depots.length; s.mode = m; U.startGhost(m, { x, y }); U.confirmGhost(); s.ghost = null; s.mode = null; return s.stations[n] || s.depots[d]; };
  const stop = t => { for (let d = 0; d < 9; d++) for (let y = t.y - d; y <= t.y + d; y++) for (let x = t.x - d; x <= t.x + d; x++) if (s.road[y]?.[x] && U.canPlace('paxStop', x, y).ok) { const o = put('paxStop', x, y); if (o && o.kind === 'pax') return o; } return null; };
  const { bfs } = await im('pathfinding'), done = new Set(), M = window.M = { s, L, T, C, lines: [], fails: 0, why: { cesta: 0, zastavka: 0, depo: 0 }, km: 0 }, stops = new Map(), of = t => { if (!stops.has(t.id)) stops.set(t.id, stop(t)); return stops.get(t.id); };
  for (const a of [...s.towns].sort((a, b) => b.pop - a.pop)) { if (M.lines.length >= 50) break; for (const b of [...s.towns].sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y)).slice(1, 3)) {
    const id = [a.id, b.id].sort().join(); if (done.has(id) || M.lines.length >= 50) continue; done.add(id);
    // silnice obejde vodu, domy a prudké svahy (nejkratší cesta po volných polích, nejvýš 60 polí od středu), postaví se po rovných kusech
    const cx = (a.x + b.x) >> 1, cy = (a.y + b.y) >> 1, R = 60, key = (x, y) => y * C.N + x, ok = (x, y) => x > 1 && y > 1 && x < C.N - 2 && y < C.NY - 2 && Math.abs(x - cx) < R && Math.abs(y - cy) < R && (s.road[y][x] || U.canPlace('road', x, y).ok), from = new Map([[key(a.x, a.y), null]]), Q = [[a.x, a.y]];
    let near = null; for (let r = 0; r < 6 && !near; r++) for (let y = a.y - r; y <= a.y + r && !near; y++) for (let x = a.x - r; x <= a.x + r; x++) if (s.road[y][x] === 2) { near = [x, y]; break; } let goal = null; for (let r = 0; r < 6 && !goal; r++) for (let y = b.y - r; y <= b.y + r && !goal; y++) for (let x = b.x - r; x <= b.x + r; x++) if (s.road[y][x] === 2) { goal = [x, y]; break; }
    if (!near || !goal) { M.fails++; M.why.cesta++; continue; } from.clear(); from.set(key(...near), null); Q[0] = near; for (let q = 0; q < Q.length && !from.has(key(...goal)); q++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = Q[q][0] + dx, y = Q[q][1] + dy; if (!from.has(key(x, y)) && ok(x, y)) { from.set(key(x, y), Q[q]); Q.push([x, y]); } }
    let way = null; if (from.has(key(...goal))) { const l = []; for (let c = goal; c; c = from.get(key(...c))) l.push(c); let k = 0; for (let n = 1; n <= l.length; n++) if (n === l.length || n - k > 1 && l[n][0] !== l[k][0] && l[n][1] !== l[k][1]) { U.commitLine('road', { x: l[k][0], y: l[k][1] }, { x: l[n - 1][0], y: l[n - 1][1] }); k = n - 1; if (n === l.length) break; } way = bfs(...near, (x, y) => x === goal[0] && y === goal[1], false); }
    if (!way) { M.fails++; M.why.cesta++; continue; } const p = of(a), r = of(b); let d = null; for (let i = way.length >> 1; i < way.length - 3 && !d; i++) { const w = way[i]; if (s.road[w.y][w.x] === 1) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (!d && U.canPlace('depot', w.x + dx, w.y + dy).ok) d = put('depot', w.x + dx, w.y + dy); }
    if (p && r && d) { M.lines.push({ d, p, r }); M.km += way.length; } else { M.fails++; M.why[d ? 'zastavka' : 'depo']++; } } }
  return { mest: s.towns.length, linek: M.lines.length, nejde: M.why, delka: Math.round(M.km / M.lines.length) };
};
const grow = n => { const { s, T, lines } = M; let i = s.trucks.length, bad = 0; while (s.trucks.length < n && bad < 60) { const l = lines[i++ % lines.length], k0 = s.trucks.length, e = i % 6 === 5 ? T.buyMailTruck(l.d) : T.buyBus(l.d), k = s.trucks[k0]; if (!k) { bad++; window.why = e; continue; } k.orders = [{ id: l.p.id }, { id: l.r.id }]; T.dispatchTruck(k); } return s.trucks.length; };
// jeden herní den = 2× (update + 19 kroků); čas kroku a čas update (denní výpočty) zvlášť
const run = days => { const { s, L } = M, step = [], upd = []; const t = f => { const a = performance.now(); f(); return performance.now() - a; }; for (let d = 0; d < days * 2; d++) { s.speedIndex = 0; s.acc = 1; s.money = 1e9; s.pops = []; s.sfxQ = []; s.notice = null; for (const k of s.trucks) { k.cond = 100; k.broken = 0; } upd.push(t(() => L.update())); for (let i = 0; i < 19; i++) step.push(t(() => L.simStep())); }
  const st = l => { l.sort((a, b) => a - b); return [l.reduce((a, b) => a + b, 0) / l.length, l[l.length * 0.95 | 0], l[l.length - 1]].map(v => +v.toFixed(2)); }; return { krok: st(step), den: st(upd), jede: s.trucks.filter(k => k.out).length }; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 844, height: 390 } }), cdp = await p.context().newCDPSession(p); p.on('pageerror', e => console.log('CHYBA', e.message)); await p.goto('http://localhost:' + port + '/?2d'); await p.waitForTimeout(400);
  console.log(JSON.stringify(await p.evaluate(build, kind))); console.log('vozidel | krok: průměr, 95 %, nejvíc (ms) | denní výpočet: průměr, 95 %, nejvíc (ms) | při ×1 a ×4 zabere z procesoru');
  for (const n of String(counts).split(',').map(Number)) {
    const have = await p.evaluate(grow, n); await p.evaluate(run, 25);   // rozjezd
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: +rate }); if (prof) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.start'); } const r = await p.evaluate(run, 15), use = v => Math.round((r.krok[0] * 19 + r.den[0]) / 20 * 20 * v / 10) + ' %';
    console.log([have + ' (jede ' + r.jede + ')', r.krok.join(', '), r.den.join(', '), use(1) + ' a ' + use(4)].join(' | '));
    if (prof) { const { profile: f } = await cdp.send('Profiler.stop'), dt = f.timeDeltas, self = {}, m = new Map(f.nodes.map(q => [q.id, q])); f.samples.forEach((id, i) => { const c = m.get(id).callFrame, k = c.functionName + ' ' + c.url.split('/').pop() + ':' + c.lineNumber; self[k] = (self[k] || 0) + dt[i]; }); const all = dt.reduce((a, c) => a + c, 0); console.log('   ' + Object.entries(self).sort((a, c) => c[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + Math.round(v / all * 100) + ' %').join(' · ')); }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  }
  const why = await p.evaluate(() => window.why); if (why) console.log('koupit nešlo:', why); await b.close();
})();
