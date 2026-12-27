// Otáčení aut jako v TTD: ze zastávky dál ve směru jízdy, otočka na křižovatce nebo objezd bloku; na místě jen na konci silnice, s blinkrem a až když nikdo nejede kolem. Blinkry ve 3D.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-otaceni.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], ok = (c, t, v) => { console.log((c ? 'ok    ' : 'CHYBA ') + t + (v === undefined ? '' : ' ' + JSON.stringify(v))); if (!c) bad.push(t); };
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage(); p.on('pageerror', e => ok(false, 'chyba stránky: ' + e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-settings', JSON.stringify({ freeOk: true, news: 'off' })));
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 90000 });
  await p.evaluate(async () => {   // louka, silnice, huť s hromadou uhlí poblíž a stálý nedostatek oceli
    const M = q => import('/src/' + q + '.js'), S = window.S = SVET.state; S.paused = true; S.money = 1e7; window.T = await M('trucks'); window.Bu = await M('buildings'); window.C = await M('config'); window.L = await M('gameLoop'); window.Sv = await M('saves'); window.W = await M('world');
    S.trucks = []; for (const k in S.inds) S.inds[k] = S.inds[k].filter(m => m.x > 47 || m.y > 41); for (let y = 12; y < 38; y++) for (let x = 12; x < 46; x++) { for (const g of ['bld', 'rail', 'tunnel', 'bridge', 'hole', 'road', 'house', 'pline', 'stock', 'cut', 'dg', 'wire']) if (S[g]) S[g][y][x] = 0; S.org[y][x] = null; S.map[y][x] = 0; S.hgt[y][x] = 0; }
    const out = q => q.x < 12 || q.x > 45 || q.y < 12 || q.y > 37; S.stations = S.stations.filter(out); S.depots = S.depots.filter(out); S.towns = S.towns.map(t => t); for (let x = 14; x < 44; x++) S.road[24][x] = 1;
    window.ind = (t, c, x, y, o) => { const z = C.SIZE[c]; S.inds[t].push({ x, y, lv: 1, ...o }); for (let j = y; j < y + z; j++) for (let i = x; i < x + z; i++) { S.bld[j][i] = c; S.org[j][i] = { x, y }; } };
    ind('smelter', C.B.SMELTER, 34, 19, { n: 0, ore: 0, coal: 0, steel: 0 }); ind('coal', C.B.COAL, 17, 20, { coal: 9000, reserve: 90000, mined: 0 }); ind('factory', C.B.FACTORY, 17, 26, { n: 0, steel: 0, goods: 0 });
    window.put = (mode, x, y) => { S.mode = mode; S.ghost = { mode, x, y, size: 1 }; const note = Bu.canPlace(mode, x, y), m = Bu.confirmGhost(); S.mode = null; S.ghost = null; return m || note.msg; };
    window.truck = (n, cargo, x, face, to) => { const k = { id: 800 + n, type: 'truck', cargo, model: 'praga_l', x, y: 24, v: 0, face, path: [], wait: 0, load: 0, orders: to.map(s => ({ id: s.id })), oi: 0, out: true, firstOut: 0, home: { x: 14, y: 24 }, built: S.day, odo: 0, driven: 0, cond: 100, broken: 0, breaks: 0 }; S.trucks.push(k); return k; };
    window.go = (n, f) => { for (let i = 0; i < n; i++) { S.trucks.forEach(k => { k.cond = 100; k.broken = 0; T.stepTruck(k); }); if (f && f(i)) return i; } return -1; };
    window.at = (x, y) => S.stations.find(s => W.stopTiles(s).some(q => q.x === x && q.y === y)); window.still = s => S.trucks.filter(k => !k.path.length && W.stopTiles(s).some(q => Math.hypot(q.x - k.x, q.y - k.y) < 0.3));
    SVET.world.reset();
  });
  const r = await p.evaluate(async () => {
    const U = await import('/src/turnaround.js'), D = await import('/src/drive.js'), out = {}; put('stop', 19, 24); put('stop', 33, 24); let A = at(19, 24), H = at(33, 24);
    const ride = (k, n) => { const turns = [], sides = new Set(); let f = k.face, was = 0, east = 0; go(n, () => { const s = U.turnSide(k); if (s) sides.add(s); if (k.face !== f) { if ((k.face + 2) % 4 === f) turns.push([Math.round(k.x), Math.round(k.y), was]); f = k.face; } was = s; east = Math.max(east, k.x); return false; }); return { turns, sides: [...sides], east: +east.toFixed(1), odo: Math.round(k.odo) }; };
    // 1) křižovatka 3 pole za zastávkou
    S.road[23][36] = S.road[22][36] = 1; S.road[23][16] = S.road[22][16] = 1; let k = truck(1, 'coal', 25, 0, [H, A]); out.cross = ride(k, 2600);
    // 2) blok: silnice dokola, neotočí se nikde
    S.trucks = []; for (let x = 16; x <= 36; x++) S.road[30][x] = 1; for (let y = 25; y < 30; y++) S.road[y][16] = S.road[y][36] = 1; for (let y = 25; y < 30; y++) for (let x = 17; x < 36; x++) if (S.bld[y][x]) S.bld[y][x] = 0; S.stations = S.stations.filter(s => s !== A); S.bld[24][19] = 0; S.org[24][19] = null; ind('factory', C.B.FACTORY, 28, 26, { n: 0, steel: 0, goods: 0 }); out.q = put('stop', 29, 30); const Q = at(29, 30); if (!Q) return out; k = truck(2, 'coal', 25, 0, [H, Q]); out.loop = ride(k, 2600);
    // 3) zastávka na konci silnice: otočí se na místě, předtím bliká
    S.trucks = []; for (let y = 25; y < 31; y++) for (let x = 14; x < 44; x++) S.road[y][x] = 0; for (const q of [[36, 23], [36, 22]]) S.road[q[1]][q[0]] = 0; for (let x = 34; x < 44; x++) S.road[24][x] = 0; S.stations = S.stations.filter(s => s !== Q); if (Q) { S.bld[30][29] = 0; S.org[30][29] = null; } put('stop', 21, 24); A = at(21, 24); k = truck(3, 'coal', 25, 0, [H, A]);
    let n = 0, seen = 0, turned = -1; go(1500, i => { if (k.blinkN !== undefined) { n++; seen = U.turnSide(k); } if (n && k.face === 2) { turned = [i, Math.round(k.x)]; return true; } return false; }); out.end = { n, seen, turned };
    // 4) na konci silnice, ale kolem jede hráč: počká, až projede
    S.trucks = []; const w = truck(4, 'coal', 33, 0, [A, H]), me = truck(5, 'coal', 31, 0, [A, H]); w.path = [{ x: 32, y: 24 }]; me.drive = { hd: 0 }; me.v = 0.06; let waits = 0; w.blinkN = 0; for (let i = 0; i < 30; i++) waits += U.uTurnWaits(w, 2); me.v = 0; me.x = 40; const after = U.uTurnWaits(w, 2); out.pass = { waits, after };
    // 5) dlouhý provoz více aut se nezasekne
    S.trucks = []; for (let x = 34; x < 44; x++) S.road[24][x] = 1; S.road[23][36] = 1; S.road[23][16] = 1; [6, 7, 8, 9, 10].forEach((i, j) => truck(i, 'coal', 22 + j * 2, 0, [H, A])); go(9000); out.many = S.trucks.map(t => Math.round(t.odo)); return out;
  });
  if (r.q && !r.many) console.log(JSON.stringify(r));
  ok(r.cross.turns.length > 1 && r.cross.turns.every(t => [36, 16, 14, 43].includes(t[0])), 'za zastávkou jede dál a otočí se až na křižovatce', r.cross); ok(r.cross.sides.includes(-1), 'před otočkou bliká');
  ok(r.loop.turns && !r.loop.turns.length && r.loop.odo > 40, 'kde jde objet blok, neotáčí se vůbec', r.loop);
  ok(r.end.n >= 38 && r.end.seen === -1 && r.end.turned[1] === 33, 'na konci silnice se otočí na místě, 2 s předtím bliká', r.end); ok(r.pass.waits === 30 && !r.pass.after, 'pustí projíždějícího hráče', r.pass); ok(Math.min(...r.many) > 60, 'víc aut jezdí bez zaseknutí', r.many);
  const g = await p.evaluate(async () => { const B = await import('/lab/world3d/blinkers.js'); S.trucks = []; S.mode = null; const k = truck(20, 'coal', 33, 0, [at(21, 24), at(33, 24)]), q = truck(21, 'coal', 27, 0, [at(21, 24), at(33, 24)]); k.blinkN = 30; q.path = [{ x: 27, y: 24 }]; S.paused = true; SVET.fleet.tick(performance.now()); SVET.fleet.tick(performance.now()); SVET.world.reset(); SVET.view.fixed = true; SVET.rig.look(33.5, 24.5, 26, 2.2, 0.7, true); let max = 0; for (let i = 0; i < 40; i++) { await new Promise(z => setTimeout(z, 60)); max = Math.max(max, B.blinkInfo()); if (i > 25 && B.blinkInfo()) break; } return max; });
  ok(g === 2, 'blinkry se kreslí na straně otočky', g); if (OUT) for (let i = 0; i < 6; i++) { await p.waitForTimeout(150); await p.screenshot({ path: OUT + '/otaceni' + i + '.png' }); }
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: otáčení a blinkry'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
