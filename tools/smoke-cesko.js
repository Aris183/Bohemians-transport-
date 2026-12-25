// Města s náměstím, Praha, hrady a turistická linka: pravidla umístění na nových mapách, sezóna, výdělek, uložení, bourání a výkon ve 3D.
// Použití: python3 -m http.server 8765 & a NODE_PATH=$(npm root -g) node tools/smoke-cesko.js [složka na snímky]
const { chromium } = require('playwright');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'CHYBA ') + t); if (!c) bad++; }, URL = 'http://localhost:8765', OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', e => ok(false, 'chyba stránky: ' + e.message)); await p.goto(URL + '/?2d'); await p.waitForTimeout(600);
  // ---- umístění na náhodných mapách ----
  for (const size of [64, 128, 256]) {
    const r = await p.evaluate(async size => {
      const im = n => import('/src/' + n + '.js'), C = await im('config'), { state: s, resetGame } = await im('state'), G = await im('generation'), K = await im('castles'), Q = await im('sights'), SQ = await im('squares'), { B } = C, out = [];
      s.paused = true; for (const [seed, terrain, water, towns] of [[11, 'flat', 'low', 'few'], [12, 'hills', 'mid', 'mid'], [13, 'mountains', 'high', 'many'], [14, 'hills', 'none', 'mid']]) {
        C.setMapSize(size); resetGame(); s.startYear = 1930; const t0 = performance.now(); G.generateWorld(seed, terrain, towns, 'mid', water); const N = C.N, ms = performance.now() - t0, pr = s.towns.filter(t => t.name === 'Praha'), own = s.sights.filter(q => pr[0] && q.town === pr[0].id).map(q => q.k), ca = Q.castles(); let steep = 0, lost = 0, blocked = 0;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const h = s.hgt[y][x]; if (Math.max(Math.abs(h - s.hgt[y][x + 1]), Math.abs(h - s.hgt[y + 1][x])) > 1) steep++; if (s.bld[y][x] === B.SIGHT && !Q.sightAt(x, y)) lost++; }
        for (const t of s.towns) for (const q of t.sq || []) for (let x = q.x - 1; x <= q.x + q.w; x++) for (const y of [q.y - 1, q.y + q.h]) if (!s.road[y][x]) blocked++;   // kolem náměstí vede ulice
        out.push({ size, seed, ms, prahy: pr.length, own, hrady: ca.length, chci: K.castleCount(), misto: ca.every(c => K.stopRoom(c)), steep, lost, blocked, praha: pr[0] && s.sights.filter(q => q.town === pr[0].id).reduce((a, q) => a + q.w * q.h, 0), sq: s.towns.filter(t => t.kind > 0 && t.sq).length, big: s.towns.filter(t => t.kind > 0).length, divn: ca.map(c => c.k).filter((k, i, l) => l.indexOf(k) !== i).length, u: ca.filter(c => c.town).length });
      }
      G.generateWorld(15, 'hills', 'none', 'mid', 'mid'); out.push({ none: s.towns.length + s.sights.length }); return out;
    }, size);
    const m = r.slice(0, -1); ok(m.every(q => q.prahy === 1), size + ': právě jedna Praha'); ok(m.every(q => ['tyn', 'orloj', 'hradcany'].every(k => q.own.includes(k))), size + ': Praha má Týn, radnici s orlojem a Hrad (' + m.map(q => q.own.length).join(', ') + ' staveb)');
    ok(m.every(q => q.hrady >= 1 && q.hrady <= q.chci && q.misto && !q.divn), size + ': hrady ' + m.map(q => q.hrady + '/' + q.chci + (q.u ? ' u města' : '')).join(', ') + ', každý s místem na zastávku'); ok(m.reduce((a, q) => a + q.hrady, 0) >= m.length * 2, size + ': průměrně aspoň dva hrady');
    ok(m.every(q => !q.steep && !q.lost && !q.blocked), size + ': terén bez skoků, kolem náměstí ulice'); ok(m.reduce((a, q) => a + q.sq, 0) >= 0.7 * m.reduce((a, q) => a + q.big, 0), size + ': náměstí ve městech ' + m.reduce((a, q) => a + q.sq, 0) + ' z ' + m.reduce((a, q) => a + q.big, 0));
    ok(m.every(q => q.praha <= 24), size + ': pražské památky zaberou nejvýš 24 polí (' + m.map(q => q.praha).join(', ') + ')'); ok(m.every(q => q.ms < 3000), size + ': mapa za ' + Math.max(...m.map(q => q.ms)).toFixed(0) + ' ms'); ok(r[r.length - 1].none === 0, size + ': bez měst není Praha ani hrad');
  }
  // ---- turistická linka v Testovacím světě ----
  const t = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), C = await im('config'), { state: s, resetGame } = await im('state'), W = await im('testworld'), T = await im('trucks'), L = await im('gameLoop'), K = await im('castles'), Q = await im('sights'), U = await im('buildings'), S = await im('saves'), E = await im('economy'), { settings } = await im('settings'), P = await im('passengers');
    settings.inflation = 'off'; settings.costs = 'medium'; settings.weather = false; C.setMapSize(96); resetGame(); (await im('generation')).generateWorld(1, 'flat', 'none'); s.startYear = 1965; let r = 7; const rnd = Math.random; Math.random = () => (r = r * 16807 % 2147483647) / 2147483647;
    const log = W.buildTestWorld().filter(q => /náměstí|hrad|památky/.test(q[0])).map(q => q.join(': ')); const c = Q.castles()[0], k = s.trucks.filter(q => q.type === 'bus' && q.orders.length === 2).pop(), st = k.orders.map(o => s.stations.find(z => z.id === o.id)), o = { log, bus: k.type, prob: T.busRouteProblem(k) || '' };
    s.trucks = [k]; s.day = 1; o.zima = K.touristsPerMonth(c); s.day = 200; o.leto = K.touristsPerMonth(c); s.day = 1; T.dispatchTruck(k); s.money = 1e6; s.paused = false;
    const days = n => { for (let i = 0; i < n * 2; i++) { s.speedIndex = 0; s.acc = 1; L.update(); for (let j = 0; j < 19; j++) L.simStep(); s.pops = []; s.sfxQ = []; k.cond = 100; k.broken = 0; } };
    days(90); o.jaro = k.carried || 0; days(180); o.sezona = (k.carried || 0) - o.jaro; days(90); o.v = K.visitsOf(c); o.zisk = (k.earned || 0) - (k.costs || 0); o.cena = k.price; o.zpet = Object.keys(st[1].pax || {}).every(id => +id > 0); o.text = P.waitingText(st[0]);
    const m0 = s.money; o.bour = String(U.demolish({ x: c.x, y: c.y })); o.stoji = s.bld[c.y][c.x] === C.B.SIGHT; const q = s.towns[3].sq[0]; o.bour2 = String(U.demolish({ x: q.x, y: q.y })); o.stoji2 = s.bld[q.y][q.x] === C.B.PLAZA; o.info = U.describeTile({ x: c.x, y: c.y }) + '';
    const txt = S.gameText(), n = s.sights.length, res = S.loadText(txt); o.load = String(res || ''); o.n = [n, s.sights.length, s.towns[3].sq.length, Q.castles()[0].total === c.total];
    const old = JSON.parse(txt); o.ver = old.version ?? old.v; delete old.sights; if (old.version) old.version = 53; else old.v = 53; const r2 = S.loadText(JSON.stringify(old)); o.old = [String(r2 || ''), s.sights.length]; Math.random = rnd; return o;
  });
  console.log(t); ok(t.log.length > 5 && !t.log.some(q => /nevešl|nejde\.|chybí/.test(q)), 'Testovací svět: město, hrad, linka'); ok(!t.prob, 'trasa hrad – město je platná'); ok(t.leto > 4 * t.zima, 'v létě mnohem víc turistů (' + t.zima.toFixed(0) + ' → ' + t.leto.toFixed(0) + ' za měsíc)'); ok(t.sezona > 3 * t.jaro, 'sezóna je vidět na odvezených (' + t.jaro + ' → ' + t.sezona + ')');
  ok(t.zisk > 0, 'linka za rok vydělala ' + Math.round(t.zisk) + ' Kč (autobus ' + t.cena + ' Kč)'); ok(t.v.now + t.v.last > 50 && t.zpet, 'návštěvníci přijeli a vracejí se do měst'); ok(t.stoji && t.stoji2, 'hrad ani náměstí nejde zbourat'); ok(/Karlštejn/.test(t.info), 'panel hradu'); ok(t.n[0] === t.n[1] && t.n[2] > 0 && t.n[3], 'uložení a načtení'); ok(t.old[1] === 0, 'starší uložená hra se načte bez nových staveb ' + t.old[0]);
  await p.close();
  // ---- 3D: chyby, letadla nad věžemi, výkon ----
  const g = await b.newPage({ viewport: { width: 800, height: 360 } }); g.on('pageerror', e => ok(false, 'chyba 3D: ' + e.message)); await g.goto(URL + '/lab/svet.html?hned'); await g.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 120000 });
  for (const year of [1920, 1965, 2010]) {
    const v = await g.evaluate(async year => { const m = await import('/lab/world3d/main.js'), Q = await import('/lab/world3d/sights3d.js'), L = await import('/lab/world3d/land.js'); m.start({ seed: 14, size: 128, terrain: 'hills', towns: 'mid', industry: 'mid', water: 'mid', rivals: 'none', year }); const s = SVET.state; s.startYear = year; s.day = 170; s.paused = true; SVET.view.fixed = true; for (const c of SVET.world.list) c.dirty = c.tdirty = true; const t = s.towns.find(q => q.name === 'Praha'); SVET.rig.follow = null; SVET.rig.look(t.x + 0.5, t.y + 0.5, 220, 0.7, 0.8, true);
      const h = s.sights.find(q => q.k === 'hradcany'), g0 = L.groundY(h.x + 1, h.y + 1), alt = g0 + 36; let jump = 0, last = Q.towerLift(h.x - 14, h.y, alt, 3); for (let x = h.x - 14; x < h.x + 18; x += 0.05) { const u = Q.towerLift(x, h.y, alt, 3); jump = Math.max(jump, Math.abs(u - last)); last = u; } return { lift: Q.towerLift(h.x + 2, h.y, alt, 3), ground: Q.towerLift(h.x + 2, h.y, g0, 0), jump }; }, year); console.log(v);
    await g.waitForTimeout(1500); await g.waitForFunction(() => SVET.view.ready, null, { timeout: 120000 }); await g.waitForTimeout(800); const q = await g.evaluate(() => { const i = SVET.gl && SVET.gl.info; return i ? { calls: i.render.calls, tris: i.render.triangles } : null; }); if (OUT) await g.screenshot({ path: OUT + '/cesko-' + year + '.png' });
    ok(v.lift > 5 && v.ground === 0 && v.jump < 1.5, year + ': letadlo nad Hradem nastoupá o ' + v.lift.toFixed(0) + ' m, plynule'); console.log(q); if (q) ok(q.calls < 160 && q.tris < 400000, year + ': kreslení Prahy ' + q.calls + ' volání, ' + q.tris + ' trojúhelníků');
  }
  await b.close(); console.log(bad ? 'CHYB: ' + bad : 'Vše v pořádku.'); process.exit(bad ? 1 : 0);
})();
