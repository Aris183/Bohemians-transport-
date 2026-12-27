// Zastávka u cesty v rohu křižovatky: jediný vjezd (roadJoined ve world.js), dojede se na ni ze všech stran, jednosměrka vjezd nezavře, hra uložená s cestou přes starý vjezd se nezasekne. Snímek: node tools/smoke-roh.js složka/
const { chromium } = require('playwright'), OUT = process.argv[2]; const bad = [], ok = (v, t, x) => { console.log(v ? 'ok   ' : 'CHYBA', t, x === undefined ? '' : JSON.stringify(x)); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 844, height: 390 } }); p.on('pageerror', e => bad.push(e.message));
  await p.goto('http://localhost:' + (process.env.PORT || 8765) + '/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view && SVET.view.ready, null, { timeout: 60000 });
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), s = SVET.state, C = await im('config'), W = await im('world'), B = await im('buildings'), T = await im('trucks'), G = await im('gameLoop'), o = {}; s.paused = true; s.money = 1e7; let P = null; const S = 12;
    for (let y = 4; y < C.NY - S && !P; y++) for (let x = 4; x < C.N - S && !P; x++) { let good = true; for (let j = 0; j < S && good; j++) for (let i = 0; i < S && good; i++) { const a = x + i, c = y + j; if (s.bld[c][a] || s.road[c][a] || s.rail[c][a] || s.way[c][a] || !W.isFlat(a, c) || W.tileBase(a, c) !== W.tileBase(x, y) || s.map[c][a] === C.T.WATER) good = false; } if (good) P = { x, y }; }
    if (!P) return { none: true }; const { x, y } = P, J = (a, c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => +!!W.roadJoined(a, c, ...d)).join('');
    for (let i = 0; i < S - 1; i++) { s.road[y + 5][x + i] = 1; s.road[y + i][x + 5] = 1; }
    const put = (a, c) => { B.buildStops({ x: x + a, y: y + c }, { x: x + a, y: y + c }, true); return W.stationAtTile(x + a, y + c); };
    const A = put(4, 4), Z = put(9, 6), four = [put(6, 4), put(4, 6), put(6, 6)]; o.built = [A, Z, ...four].every(Boolean);
    o.corner = [J(x + 4, y + 4), J(x + 6, y + 4), J(x + 4, y + 6), J(x + 6, y + 6)]; o.plain = J(x + 9, y + 6); o.both = [W.roadJoined(x + 4, y + 5, 0, -1), W.roadJoined(x + 5, y + 4, -1, 0)].map(Boolean);
    s.way[y + 5][x + 4] = 1; o.way = J(x + 4, y + 4); s.way[y + 5][x + 4] = 0; s.road[y + 5][x + 5] = 0; o.gap = J(x + 4, y + 4); s.road[y + 5][x + 5] = 1;
    B.buildDepot && 0; const D = s.depots.find(d => !d.rail && !d.air && !d.co); T.buyBus(D); const k = s.trucks[s.trucks.length - 1]; Object.assign(k, { x: x + 1, y: y + 5, out: true, path: [], state: 'go', face: 0, orders: [{ id: A.id }, { id: Z.id }], oi: 0 }); s.trucks = [k]; s.rivals && (s.rivals.firms = []); o.state0 = Object.keys(k);
    const seen = new Set(), hop = new Set(); let lx = x + 1, ly = y + 5; const run = n => { for (let i = 0; i < n; i++) { G.simStep(); s.pops = []; const a = Math.round(k.x), c = Math.round(k.y); if (a !== lx || c !== ly) { hop.add([lx - x, ly - y, a - x, c - y].join()); lx = a; ly = c; } if (a === A.x && c === A.y) seen.add('A'); if (a === Z.x && c === Z.y) seen.add('Z'); } };
    run(4000); o.seen = [...seen].sort().join(''); o.old = hop.has('4,5,4,4') || hop.has('4,4,4,5'); o.used = hop.has('5,4,4,4');
    // uložená hra: vůz už má v cestě zrušený vjezd
    Object.assign(k, { x: x + 4, y: y + 5, path: [{ x: x + 4, y: y + 4 }], face: 3 }); k.v = 0; seen.clear(); run(4000); o.after = [...seen].sort().join(''); o.noRoute = !!k.noRoute;
    k.x = x + 5; k.y = y + 3; SVET.view.fixed = true; SVET.rig.look(x + 5.5, y + 5.5, 70, 0.6, 0.65, true); return o;
  });
  console.log(JSON.stringify(r)); ok(!r.none && r.built, 'místo a zastávky'); ok(r.corner.every(q => q === '1000' || q === '0100'), 'roh křižovatky má jeden vjezd', r.corner); ok(r.plain === '0001', 'zastávka jinde beze změny', r.plain); ok(!r.both[0] && r.both[1], 'silnice i zastávka se shodnou'); ok(r.way === '1010' && r.gap === '1010', 'jednosměrka a přerušená silnice nechají vjezdy oba', [r.way, r.gap]);
  ok(r.seen === 'AZ' && r.used && !r.old, 'autobus jezdí jen novým vjezdem', [r.seen, r.used, r.old]); ok(r.after === 'AZ' && !r.noRoute, 'cesta přes starý vjezd vůz nezasekne', r.after);
  if (OUT) { await p.waitForTimeout(3000); await p.screenshot({ path: OUT + 'roh.png' }); const q = await p.evaluate(() => { const s = SVET.state.stations.filter(z => z.more && z.more.length && SVET.state.bld[z.y][z.x] !== 0).sort((a, b) => b.more.length - a.more.length)[0]; if (s) SVET.rig.look(s.x + 1, s.y + 1, 60, 0.6, 0.65, true); return !!s; }); await p.waitForTimeout(2500); if (q) await p.screenshot({ path: OUT + 'roh2.png' }); }
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: zastávka v rohu křižovatky'); process.exit(bad.length ? 1 : 0);
})();
