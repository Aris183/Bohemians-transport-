// Soupeř na mapě (rivalbuild.js, owner.js, rivalinfo.js): postaví sídlo, zastávky, depo, silnice a mosty ze svých peněz, hráč je nezbourá ani neplatí, uložení, převzetí, krach a 3D svět s panelem.
// Použití: python3 -m http.server 8765 &, pak NODE_PATH=$(npm root -g) node tools/smoke-souper.js   (SHOTDIR=/složka/ uloží snímky)
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/', SHOTDIR = process.env.SHOTDIR;
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('CHYBA:', m); } };
(async () => {
  const b = await chromium.launch(), errs = [], open = async url => { const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); await p.goto(URL + url); return p; };
  const p = await open('?2d'); await p.waitForTimeout(400);
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), S = await im('state'), s = S.state, C = await im('config'), G = await im('generation'), R = await im('rivals'), B = await im('rivalbuild'), O = await im('owner'), I = await im('rivalinfo'), D = await im('buildings'), V = await im('saves'), E = await im('economy'), P = await im('pathfinding'), out = [], ok = (c, m) => { if (!c) out.push(m); }; s.paused = true;
    const world = (size, land, seed) => { C.setMapSize(size); S.resetGame(); G.generateWorld(seed, land, 'mid'); R.initRivals('hard'); s.fin = null; const f = R.foundFirm(); f.money = 1e6; return f; }, day = () => { s.day++; R.rivalsDaily(); };
    // na různých mapách se dá naprostá většina linek postavit
    let good = 0, all = 0, bridges = 0, slow = 0;
    for (const [size, land, seed] of [[128, 'flat', 3], [128, 'mountains', 21], [256, 'hills', 11], [256, 'mountains', 3]]) {
      const f = world(size, land, seed), T = s.towns.filter(t => !t.castle), m0 = s.money, near = []; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) if (Math.abs(T[i].x - T[j].x) + Math.abs(T[i].y - T[j].y) < 80) near.push([T[i], T[j]]);
      for (const [a, c] of near.slice(0, 6)) { const l = R.openRivalLine(f, a, c, 1); all++; for (let n = 0; n < 200 && f.lines.includes(l) && l.ready !== true; n++) { const t = performance.now(); day(); slow = Math.max(slow, performance.now() - t); } if (l.ready === true) good++; }
      ok(s.money === m0 && !(s.fin && Object.keys(s.fin.cur || {}).length), 'soupeř stavěl za peníze hráče ' + land); ok(E.roadTiles() === 0, 'hráč platí údržbu ' + E.roadTiles() + ' polí soupeře'); ok(f.infra > 2000 && f.money < 1e6, 'stavba nic nestála');
      ok(f.hq && s.bld[f.hq.y][f.hq.x] === C.B.HQ && B.firmDepot(f), 'chybí sídlo nebo depo ' + land); bridges += s.bridge.flat().filter(v => v).length;
      for (const l of f.lines) { const [q, w] = [l.a, l.b].map(i => B.gateOf(s.stations.find(z => z.id === f.stops[i]))), path = P.bfs(q.x, q.y, (x, y) => x === w.x && y === w.y); ok(path, 'hotová linka nemá silnici'); }
    }
    ok(good >= all * 0.9, 'postavilo se jen ' + good + ' z ' + all + ' linek'); ok(bridges > 0, 'soupeř nepostavil žádný most');
    // hráč stavby soupeře nezbourá, nezařadí do trasy a zastávky se nespojí
    const f = world(128, 'flat', 3), T = s.towns, l = R.openRivalLine(f, T[0], T[1], 1); let steps = 0; while (l.ready !== true && steps++ < 200) day(); ok(steps > 4, 'linka stála hned, ne postupně');
    const st = s.stations.find(q => q.co), dep = s.depots.find(q => q.co), key = +Object.keys(s.rivals.own).find(k => s.road[Math.floor(k / C.N)][k % C.N] === 1 && !s.bld[Math.floor(k / C.N)][k % C.N]), rd = { x: key % C.N, y: Math.floor(key / C.N) };
    s.money = 1e6; for (const [n, t] of [['zastávku', st], ['depo', dep], ['sídlo', f.hq], ['silnici', rd]]) { ok(D.inspectDemolish(t).ok === false && D.inspectDemolish(t).msg.includes(f.name), 'hráč smí zbourat ' + n + ' soupeře'); ok(I.rivalAt(t.x, t.y) === f, 'nepozná se majitel: ' + n); }
    for (const t of [st, dep, f.hq]) { const i = D.buildingInfo(t); ok(i && i.co === f.id && i.lines.join(' ').includes(f.name), 'panel stavby soupeře'); } ok(D.describeTile(rd).includes(f.name), 'u silnice není majitel'); ok(D.razeInfo([], st).text === '', 'náhled bourání nabízí cizí zastávku');
    const { orderStops } = await im('orders'), Tr = await im('trucks'); const all0 = Tr.stationsOf('pax', false); ok(!all0.includes(st), 'zastávka soupeře je v nabídce tras');
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => ({ x: st.x + i, y: st.y + j })).map(q => D.planStops(q, q, true)).filter(q => q.ok); ok(nb.every(q => !q.join.length), 'zastávka hráče se chce spojit se soupeřovou');
    // uložení a načtení
    const own = JSON.stringify(s.rivals.own), n = s.stations.filter(q => q.co).length; ok(V.loadText(V.gameText()) === null && JSON.stringify(s.rivals.own) === own && s.stations.filter(q => q.co).length === n && s.rivals.firms[0].hq, 'stavby soupeře se neuložily');
    // zbouraná zastávka se opraví, starší hra (linka bez ready) se dostaví zadarmo
    const g = s.rivals.firms[0], one = s.stations.find(q => q.co); D.razeBuilding(one.x, one.y); B.buildMonth(g); ok(g.lines[0].ready === false, 'chybějící zastávky si firma nevšimla'); for (let i = 0; i < 60; i++) day(); ok(g.lines[0].ready === true, 'zastávku firma neobnovila');
    delete s.rivals.own; s.rivals.firms = []; const h = R.foundFirm(), lo = R.openRivalLine(h, T[1], T[2], 1); delete lo.ready; h.money = 500; for (let i = 0; i < 80; i++) day(); ok(lo.ready === true && h.money === 500, 'linka ze starší hry: ' + lo.ready + ' ' + h.money);
    // krach: stavby zmizí, silnice zůstane bez majitele a hráč ji smí zbourat; převzetí: vše je hráče
    const own2 = Object.keys(s.rivals.own); ok(own2.length, 'druhá firma nepostavila silnici'); h.lines = []; h.money = -1e7; h.loan = 1e6; for (let i = 0; i < 4; i++) { s.day += 30; R.rivalsMonthly(); } ok(!R.firmById(h.id) && !s.stations.some(q => q.co === h.id) && !s.depots.some(q => q.co === h.id), 'po krachu zůstaly stavby'); { const k = own2.find(q => s.road[Math.floor(q / C.N)][q % C.N] === 1), t = { x: k % C.N, y: Math.floor(k / C.N) }; ok(s.rivals.own[k] === O.GONE && D.inspectDemolish(t).ok && D.describeTile(t).includes('zaniklé'), 'silnice po zaniklé firmě'); }
    s.rivals.firms = []; const z = R.foundFirm(); z.money = 1e6; const lz = R.openRivalLine(z, T[3], T[4], 1); for (let i = 0; i < 200 && lz.ready !== true; i++) day(); ok(lz.ready === true, 'třetí firma nepostavila'); const hq = z.hq, cnt = s.stations.filter(q => q.co === z.id).length, tiles = O.firmRoads(z.id), before = E.roadTiles(); s.money = 1e9; for (let i = 0; i < 10; i++) R.buyStake(z.id);
    ok(!R.firmById(z.id) && cnt === 2 && !s.stations.some(q => q.co === z.id) && s.stations.length >= 2 && s.bld[hq.y][hq.x] !== C.B.HQ && E.roadTiles() === before + tiles, 'převzaté stavby nemá hráč: ' + [!!R.firmById(z.id), cnt, s.stations.filter(q => q.co).length, s.bld[hq.y][hq.x], before, tiles, E.roadTiles(), s.stations.map(q => q.co)]); ok(O.playerOwn(s.stations[s.stations.length - 1]), 'převzatá zastávka není hráče');
    return { out: [...new Set(out)], info: 'linek ' + good + '/' + all + ', mostních polí ' + bridges + ', nejdelší krok ' + Math.round(slow) + ' ms, postupně za ' + steps + ' dní' };
  });
  r.out.forEach(m => ok(false, m)); console.log(r.info); await p.close();
  // 3D svět: sídlo i zastávka jsou vidět, po klepnutí se ukáže panel firmy
  const q = await open('lab/svet.html?hned'); await q.waitForFunction(() => window.SVET && SVET.state && SVET.state.rivals && SVET.state.trucks.length, null, { timeout: 60000 }); await q.waitForTimeout(1500);
  const w = await q.evaluate(async () => { const s = SVET.state, R = await import('/src/rivals.js'); s.paused = true; const f = s.rivals.firms[0]; f.money = Math.max(f.money, 60000); for (let i = 0; i < 200 && f.lines.some(l => l.ready !== true); i++) { s.day++; R.rivalsDaily(); } SVET.rig.look(f.hq.x + 1, f.hq.y + 1, 90, 0.7, 0.9, true); return { hq: f.hq, name: f.name, stops: s.stations.filter(z => z.co).length, ready: f.lines.every(l => l.ready) }; });
  ok(w.hq && w.stops >= 2 && w.ready, 'v Testovacím světě soupeř nestojí: ' + JSON.stringify(w)); await q.waitForTimeout(1500);
  await q.mouse.click(422, 190); await q.waitForTimeout(600); ok((await q.locator('#bp').textContent()).includes(w.name), 'po klepnutí na sídlo není panel firmy'); if (SHOTDIR) await q.screenshot({ path: SHOTDIR + 'souper-sidlo.png' });
  await b.close(); errs.forEach(e => ok(false, e)); console.log(bad ? 'CHYB: ' + bad : 'OK: soupeř na mapě'); process.exit(bad ? 1 : 0);
})();
