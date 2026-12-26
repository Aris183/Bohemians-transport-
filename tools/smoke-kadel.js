// Podněty testera (0.219): auto čekající na ocel pustí na zastávku auta s rudou a uhlím, znovu postavená zastávka převezme jméno a trasy zbourané, auto z garáže vyjede na silnici u sídla.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-kadel.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], ok = (c, t, i) => { if (!c) bad.push(t); console.log((c ? 'ok    ' : 'CHYBA ') + t + (i === undefined ? '' : ' ' + JSON.stringify(i))); };
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => bad.push('chyba: ' + e.message));
  await p.goto('http://localhost:8765/?2d');
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), C = await im('config'), { state: s, resetGame } = await im('state'), G = await im('generation'), U = await im('buildings'), W = await im('world'), T = await im('trucks'), L = await im('gameLoop'), Ga = await im('garage'), Rn = await im('stopname'), { settings } = await im('settings'), N = 64, B = C.B, out = {};
    Object.assign(settings, { inflation: 'off', costs: 'medium', breakdowns: 'off', holes: 'off' });
    const clean = () => { let q = 7; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; C.setMapSize(N); resetGame(); G.generateWorld(5, 'flat', 'none'); s.hgt.forEach(r => r.fill(0)); s.org.forEach(r => r.fill(null)); ['map', 'stock', 'bld', 'road', 'rail', 'house', 'bridge', 'hole', 'tunnel'].forEach(g => s[g].forEach(r => r.fill(0))); Object.keys(s.inds).forEach(k => { s.inds[k] = []; });
      Object.assign(s, { towns: [], trucks: [], stations: [], depots: [], sights: [], startYear: 1930, day: 1, money: 1e8, powerRule: false, powerFrom: 3000, rivals: null }); };
    const put = (m, x, y) => { s.mode = m; U.startGhost(m, { x, y }); return U.confirmGhost(); }, at = (x, y) => W.stationAtTile(x, y), run = n => { for (let i = 0; i < n; i++) { s.speedIndex = 0; s.acc = 1; L.update(); for (let j = 0; j < 19; j++) L.simStep(); s.pops = []; s.sfxQ = []; s.trucks.forEach(k => { k.cond = 100; k.broken = 0; }); } };
    const ind = (k, code, x, y, o) => { s.inds[k].push({ x, y, lv: 1, ...o }); W.setBuilding(x, y, code); return s.inds[k][s.inds[k].length - 1]; };
    // jedna zastávka u hutě: tři auta čekají na ocel, pak přijede ruda a uhlí
    for (const mode of ['stop', 'station']) {
      clean(); const S = ind('smelter', B.SMELTER, 30, 14, { ore: 0, coal: 0, steel: 0, n: 0 }), O = ind('iron', B.IRON, 4, 16, { ore: 300, mined: 0 }), K = ind('coal', B.COAL, 10, 16, { coal: 300, reserve: 1e7, mined: 0 }), F = ind('factory', B.FACTORY, 52, 14, { steel: 0, goods: 0, n: 0 }), y = 20;
      U.commitLine('road', { x: 2, y }, { x: 61, y }); const sy = mode === 'stop' ? y : y - 1; put(mode, 31, sy); put('stop', 6, y); put('stop', 12, y); put('stop', 54, y); put('depot', 40, y + 1); put('depot', 20, y + 1);
      const h = at(31, sy), o = at(6, y), c = at(12, y), f = at(54, y), [d1, d2] = s.depots; if (!h || !o || !c || !f || !d2) { out[mode] = ['stavba', !!h, !!o, !!c, !!f, s.depots.length]; continue; }
      const buy = (d, cargo, l) => { T[{ steel: 'buySteelTruck', ore: 'buyOreTruck', coal: 'buyCoalTruck' }[cargo]](d); const k = s.trucks[s.trucks.length - 1]; k.orders = l; T.dispatchTruck(k); return k; };
      const steel = [0, 1, 2].map(() => buy(d1, 'steel', [{ id: h.id, full: true }, { id: f.id }])); run(60); const wait = steel.filter(k => !k.path.length).length, ore = [0, 1].map(() => buy(d2, 'ore', [{ id: o.id }, { id: h.id }])), coal = [0, 1].map(() => buy(d2, 'coal', [{ id: c.id }, { id: h.id }]));
      run(700); out[mode] = { ceka: wait, dodano: S.n, oceli: F.n || F.goods + F.steel, vydelek: steel.map(k => k.earned) };
    }
    // jméno a trasa zbourané zastávky
    clean(); U.commitLine('road', { x: 4, y: 20 }, { x: 50, y: 20 }); for (const x of [7, 16, 28, 38]) ind('coal', B.COAL, x, 15, { coal: 0, reserve: 1e6, mined: 0 }); put('stop', 10, 20); put('stop', 40, 20); put('depot', 25, 21); const a = at(10, 20), z = at(40, 20); Rn.renameStop(a, 'U Kovárny'); T.buyCoalTruck(s.depots[0]); const k = s.trucks[0]; k.orders = [{ id: a.id, full: true }, { id: z.id }]; const aid = a.id;
    U.commitLine('bulldoze', { x: 10, y: 20 }, { x: 10, y: 20 }); U.commitLine('road', { x: 9, y: 20 }, { x: 11, y: 20 }); out.gone = [!!at(10, 20), k.orders.length]; put('stop', 14, 20); const n = at(14, 20); out.heir = [n && n.name, k.orders.map(q => q.id === z.id ? 'z' : q.id === n.id ? 'n' : '?').join(''), k.orders[0].full, n && n.id !== aid];
    put('stop', 8, 20); out.second = at(8, 20).name; U.commitLine('bulldoze', { x: 14, y: 20 }, { x: 14, y: 20 }); U.commitLine('road', { x: 13, y: 20 }, { x: 15, y: 20 }); put('stop', 30, 20); out.far = at(30, 20).name; s.day += 400; put('stop', 17, 20); out.late = at(17, 20).name;
    // garáž
    const go = (hx, hy, roads, cars) => { clean(); s.firm.hq = null; roads.forEach(([a, b, c, d]) => U.commitLine('road', { x: a, y: b }, { x: c, y: d })); put('hq', hx, hy); const q = s.firm.hq; s.firm.garage = { own: ['praga_alfa'] }; const g = Ga.startCar('praga_alfa'); if (!q || !g) return [!!q, !!g]; const x = Math.round(g.x), y = Math.round(g.y); return { silnice: s.road[y][x] > 0, dal: Math.max(q.x - x, x - q.x - 1, 0) + Math.max(q.y - y, y - q.y - 1, 0), hd: Math.round(g.drive.hd * 100) / 100, vpravo: [Math.round((g.x - x) * 100) / 100, Math.round((g.y - y) * 100) / 100] }; };
    out.garaz = { vedle: go(20, 17, [[4, 20, 50, 20], [30, 4, 30, 40]]), svisle: go(20, 17, [[23, 4, 23, 40]]), daleko: go(20, 30, [[4, 20, 50, 20]]), bez: go(20, 30, []) };
    return out;
  });
  console.log(JSON.stringify(r));
  for (const m of ['stop', 'station']) ok(r[m].dodano > 80 && r[m].vydelek && r[m].vydelek.every(v => v > 0), 'zastávka u hutě (' + (m === 'stop' ? 'průjezdná' : 'u cesty') + '): auta na ocel nezablokují rudu a uhlí', r[m]);
  ok(r.heir[0] === 'U Kovárny' && r.heir[1] === 'nz' && r.heir[2] === true, 'zastávka postavená poblíž převezme jméno, místo v trase i čekání na plný náklad', r.heir);
  ok(r.second !== 'U Kovárny' && r.far !== 'U Kovárny' && r.late !== 'U Kovárny', 'jméno dostane jen jedna, nedaleko a do půl roku', [r.second, r.far, r.late]);
  const g = r.garaz; ok(g.vedle.silnice && g.vedle.dal <= 3 && g.svisle.silnice && g.svisle.dal <= 3 && g.daleko.silnice, 'auto z garáže vyjede na nejbližší silnici u sídla', g); ok(g.bez.silnice === false, 'bez silnice vyjede vedle sídla', g.bez);
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: podněty testera'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
