// Kontrola stání silničních zastávek: dvě auta naráz na jednom poli (průjezdná i u cesty), rozšíření dalším polem, čekající auto neblokuje ostatní, bourání po polích, uložení a kreslení ve 3D.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-stani.js [složka na snímky]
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
  // jedno pole: dvě auta čekají na ocel vedle sebe
  const a = await p.evaluate(() => {
    const out = { m1: put('stop', 19, 24), m2: put('stop', 35, 24) }, A = at(19, 24), H = at(35, 24); if (!A || !H) return out; const k1 = truck(1, 'steel', 30, 0, [H, A]), k2 = truck(2, 'steel', 28, 0, [H, A]);
    out.t = go(1500, () => still(H).length > 1); out.n = still(H).length; out.lanes = [k1, k2].map(k => +T.laneOf(k).toFixed(2)); out.pos = [k1, k2].map(k => [+k.x.toFixed(2), k.y]); return out;
  });
  ok(a.n === 2 && a.lanes[0] * a.lanes[1] < 0, 'průjezdná zastávka: dvě auta stojí vedle sebe', a);
  // rozšíření: třetí auto s uhlím nezůstane stát za nimi
  const c = await p.evaluate(() => {
    const H = at(35, 24), A = at(19, 24), n = S.stations.length, out = { before: (Bu.canPlace('stop', 36, 24).join || [])[0] === H, msg: put('stop', 36, 24) }; out.same = S.stations.length === n && at(36, 24) === H && H.more.length === 1;
    const k = truck(3, 'coal', 19, 0, [A, H]), smelt = S.inds.smelter[S.inds.smelter.length - 1], c0 = smelt.coal; out.t = go(3000, () => smelt.coal > c0); out.coal = smelt.coal - c0; out.wait = still(H).length; out.st = S.trucks.map(k => [+k.x.toFixed(2), k.load]);
    const all = [4, 5, 6].map(i => truck(i, 'coal', 19 + i, 0, [A, H])); void all; const c1 = smelt.coal; go(6000); out.more = smelt.coal - c1; out.stuck = S.trucks.filter(k => k.cargo === 'coal' && !(k.odo > 20)).length; return out;
  });
  ok(c.before && c.same && /Rozšířeno/.test(c.msg), 'pole vedle zastávky ji rozšíří', c); ok(c.coal > 0, 'uhlí se složí, i když dvě auta čekají na ocel', [c.t, c.coal, c.wait]); ok(c.more > 60 && !c.stuck, 'víc aut s uhlím jezdí dál', [c.more, c.stuck]);
  if (OUT) { await p.evaluate(() => { SVET.world.reset(); SVET.view.fixed = true; SVET.rig.look(35.5, 24, 45, 0.5, 0.8, true); }); await p.waitForTimeout(2500); await p.screenshot({ path: OUT + '/stani1.png' }); }
  // zastávka u cesty: dvě auta na poli, druhé pole vedle, provoz bez zaseknutí
  const d = await p.evaluate(() => {
    S.trucks = []; const out = {}; for (const x of [35, 36]) Bu.commitLine('bulldoze', { x, y: 24 }, { x, y: 24 }); out.gone = !at(35, 24) && !at(36, 24) && !!S.road[24][35]; out.m = put('station', 35, 25); const H = at(35, 25), A = at(19, 24); if (!H) return out;
    const k1 = truck(1, 'steel', 30, 0, [H, A]), k2 = truck(2, 'steel', 28, 0, [H, A]); out.t = go(2500, () => still(H).length > 1); out.n = still(H).length; out.lanes = [k1, k2].map(k => +T.laneOf(k).toFixed(2)); out.pos = [k1, k2].map(k => [+k.x.toFixed(2), +k.y.toFixed(2), k.queue || 0]);
    out.join = put('station', 36, 25); out.tiles = W.stopTiles(H).length; const smelt = S.inds.smelter.at(-1), c0 = smelt.coal; [3, 4].forEach(i => truck(i, 'coal', 16 + i, 0, [A, H])); go(7000); out.coal = smelt.coal - c0;
    smelt.steel = 400; const f = S.inds.factory.at(-1), s0 = f.steel + f.n; go(6000); out.steel = f.steel + f.n - s0; out.odo = S.trucks.map(k => k.odo); return out;
  });
  ok(d.gone, 'rozšířenou zastávku jde zbourat po polích'); ok(d.n === 2 && d.lanes[0] * d.lanes[1] < 0, 'zastávka u cesty: dvě auta vedle sebe', d); ok(d.tiles === 2 && d.coal > 40, 'rozšířená zastávka u cesty: uhlí se vozí kolem čekajících', d.coal); ok(d.steel > 20, 'ocel se pak odveze', [d.steel, d.odo]);
  // bourání prvního pole, uložení, osobní a nákladní se nespojí, jediná zastávka na místě zmizí
  const e = await p.evaluate(() => {
    S.trucks = []; const H = at(35, 25), id = H.id, out = {}; Bu.commitLine('bulldoze', { x: 35, y: 25 }, { x: 35, y: 25 }); out.keep = at(36, 25) === H && H.x === 36 && !H.more && H.id === id && !at(35, 25); put('station', 35, 25); out.back = W.stopTiles(H).length;
    const n = S.stations.length; put('paxStop', 34, 24); put('stop', 33, 24); out.apart = S.stations.length - n; out.near = T.townOfStop ? 1 : 0; const txt = Sv.gameText(); out.saved = JSON.parse(txt).stations.find(s => s.id === id).more.length; for (let i = 0; i < 9; i++) put('station', 37 + i, 25); out.max = W.stopTiles(H).length; return out;
  });
  ok(e.keep && e.back === 2, 'zbourané první pole nechá zbytek stát', e); ok(e.apart === 2, 'osobní a nákladní se nespojí', e.apart); ok(e.saved === 1 && e.max === 8, 'uložení a nejvýš 8 polí na délku', [e.saved, e.max]);
  await p.evaluate(() => { SVET.world.reset(); SVET.view.fixed = true; SVET.rig.look(37.5, 25, 60, 0.5, 0.8, true); }); await p.waitForTimeout(1500); if (OUT) await p.screenshot({ path: OUT + '/stani2.png' });
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: stání zastávek'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
