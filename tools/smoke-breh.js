// Voda aspoň o úroveň níž než krajina: nové mapy, nábřeží měst, most z roviny na rovinu, přístav ve břehu, kopání do břehu, zdymadlo k řece.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-breh.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2], bad = [], ok = (v, t, i) => { console.log((v ? 'ok    ' : 'CHYBA ') + t, i === undefined ? '' : JSON.stringify(i)); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const maps = async () => { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => ok(false, 'chyba stránky ' + String(e.stack).slice(0, 1600))); await p.goto('http://localhost:8765/?2d');
      const r = await p.evaluate(async () => {
        const I = n => import('/src/' + n + '.js'), { state: s, resetGame } = await I('state'), C = await I('config'), G = await I('generation'), W = await I('world'), Z = await I('cesko'), out = [];
        for (const [size, seed, ter] of [[128, 3, 'hills'], [128, 8, 'flat'], ['256x128', 5, 'mountains'], [256, 21, 'hills'], [512, 7, 'cesko']]) {
          if (Z.isRealKind(ter)) await Z.loadReal(ter); C.setMapSize(size); resetGame(); s.startYear = 1980; G.generateWorld(seed, ter, 'mid', 'mid', 'mid'); const o = { map: size + ' ' + ter, low: 0, quay: 0, tilt: 0, steep: 0, bridge: 0, apart: 0, towns: s.towns.length };
          const wet = (x, y) => W.inMap(x, y) && s.map[y][x] === C.T.WATER, dam = new Set((s.dams || []).flatMap(d => d.run.split(',').flatMap(t => { const [a, n] = t.split('+').map(Number); return Array.from({ length: n }, (_, i) => a + i); }))), w = (x, y) => wet(x, y) || dam.has(y * C.N + x);
          for (let y = 0; y <= C.NY; y++) for (let x = 0; x <= C.N; x++) { const near = w(x, y) || w(x - 1, y) || w(x, y - 1) || w(x - 1, y - 1); if (!s.hgt[y][x] && !near) o.low++; if (s.hgt[y][x] && (wet(x, y) || wet(x - 1, y))) o.tilt++; for (const [a, c] of [[1, 0], [0, 1], [1, 1], [1, -1]]) if (s.hgt[y + c] && s.hgt[y + c][x + a] !== undefined && Math.abs(s.hgt[y + c][x + a] - s.hgt[y][x]) > 1) o.steep++; }
          for (let y = 0; y < C.NY; y++) for (let x = 0; x < C.N; x++) { if (s.fnd[y][x] === 2 && !s.bridge[y][x]) o.quay++; if (s.bridge[y][x]) { o.bridge++; const ax = W.bridgeAxis(x, y), d = ax === 'x' ? [1, 0] : [0, 1]; for (const k of [1, -1]) if (!W.roadJoined(x, y, d[0] * k, d[1] * k)) o.apart++; if (W.bridgeBase(x, y) !== 1) o.apart++; } if (s.road[y][x] && W.slopeAxis(x, y) === 'bad') o.tilt++; }
          out.push(o); } return out; });
      for (const o of r) ok(!o.low && !o.tilt && !o.steep && !o.apart, o.map + ': voda níž než všechno okolo', o); };
    const play = async () => {
      const c = await b.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => ok(false, 'chyba stránky ' + String(e.stack).slice(0, 1600)));
      await p.goto('http://localhost:8765/lab/svet.html?hned', { timeout: 90000 }); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 90000 });
      const r = await p.evaluate(async () => {
        const I = n => import('/src/' + n + '.js'), W = await import('/lab/world3d/main.js'), B = window.B = await I('buildings'), P = await I('pathfinding'), G = await I('generation'), S = window.S = SVET.state, Sh = await I('ships'), Wd = await I('world'), { spanOf, buildSpan } = await import('/lab/world3d/spans.js'), o = {};
        SVET.view.fixed = true; SVET.view.quality = 'low'; W.applyQuality(); W.start({ size: 64, seed: 3, terrain: 'flat', towns: 'few', industry: 'few', water: 'none' }); S.paused = true; S.money = 1e6; S.towns = []; S.sights = []; for (const k in S.inds) S.inds[k] = []; for (const k of ['map', 'hgt', 'bld', 'road', 'rail', 'house', 'stock', 'fnd', 'bridge']) S[k].forEach(l => l.fill(0)); S.org.forEach(l => l.fill(null));
        for (let y = 0; y < 64; y++) { const m = 30 + Math.round(Math.sin(y / 9) * 2); for (let x = m; x < m + 3; x++) S.map[y][x] = 2; } const wt = (await I('config')).T.WATER, fo = (await I('config')).T.FOREST; S.map.forEach(l => l.forEach((v, i) => { if (v === 2) l[i] = wt; })); G.raiseLand(); Sh.waterChanged();
        const q = (x, y) => ({ x, y }); for (let x = 20; x < 45; x++) if (S.map[20][x] !== wt) S.map[20][x] = fo;
        const plan = B.planLine('road', B.lineTiles(q(22, 20), q(42, 20))), sp = spanOf('road', plan), m0 = S.money, total = sp.ok && sp.options[1].total; o.most = [sp.ok, sp.ok ? [sp.runs[0].len, sp.runs[0].base, sp.runs[0].kind] : sp.msg]; if (sp.ok) { o.msg = buildSpan(sp, 2).msg; o.cena = [total, m0 - S.money]; o.cesta = (P.bfs(22, 20, (x, y) => x === 42 && y === 20, false) || []).length; let up = 0; for (let x = 22; x <= 42; x++) if (!S.bridge[20][x] && Wd.tileBase(x, 20) !== 1) up++; o.nizko = up; }
        const w0 = S.map[26].indexOf(wt), rp = B.planBridge(B.lineTiles(q(w0 - 1, 26), q(w0 + 3, 26)), true); o.vlak = [rp.ok, rp.base, rp.ok ? B.buildBridge(rp, 2) : rp.msg];
        const port = (x, y) => { B.startGhost ? 0 : 0; S.mode = 'port'; const t = Sh.snapPort(q(x, y), (a, b) => !Sh.portSpot(a, b).msg), c = B.canPlace('port', t.x, t.y); if (!c.ok) return c.msg; S.ghost = { mode: 'port', x: t.x, y: t.y, size: 2 }; const m = S.money, msg = B.confirmGhost(), st = S.stations[S.stations.length - 1]; return [msg.slice(0, 30), m - S.money, st && st.port, [0, 1].every(i => [0, 1].every(j => Wd.isFlat(st.x + i, st.y + j) && !S.hgt[st.y][st.x]))]; }; o.pristav = [port(29, 8), port(34, 50)]; o.lode = Sh.portsReachable(S.stations[0]).length;
        const wet = () => S.map.reduce((n, l) => n + l.filter(v => v === wt).length, 0), n0 = wet(), y = 40, e = S.map[y].lastIndexOf(wt); const pl = B.planLine('dig', B.lineTiles(q(e + 1, y), q(e + 3, y))), m1 = S.money; const dm = B.commitLine('dig', q(e + 1, y), q(e + 3, y)); o.kop = [pl.ok, pl.cost, m1 - S.money, wet() - n0, dm];
        SVET.world.reset(); return o;
      });
      ok(r.most[0] && r.most[1][1] === 1 && r.cena[0] === r.cena[1] && r.cesta >= 20 && !r.nizko, 'most vede z roviny na rovinu a stojí, co ukázal', [r.most, r.cena, r.cesta, r.msg]); ok(r.vlak[0] && r.vlak[1] === 1, 'železniční most taky', r.vlak); ok(r.pristav.every(q => q[2] && q[3]) && r.lode === 1, 'přístav si břeh srovná', [r.pristav, r.lode]); ok(r.kop[0] === 3 && r.kop[1] === r.kop[2] && r.kop[3] === 3, 'Rozšířit vodu se zakousne do břehu', r.kop);
      if (OUT) for (const [n, a] of [['most', [32, 20, 90, 0.7, 0.55]], ['pristav', [31, 9, 70, 0.7, 0.6]]]) { await p.evaluate(a => { SVET.rig.follow = null; SVET.rig.look(...a, true); }, a); await p.waitForTimeout(3500); await p.screenshot({ path: OUT + '/breh-' + n + '.png' }); }
      if (OUT) { await p.evaluate(async () => { const W = await import('/lab/world3d/main.js'); W.start({ size: 128, seed: 3, terrain: 'hills', towns: 'mid', industry: 'mid', water: 'mid' }); S.paused = true; const t = S.towns.find(t => t.name === 'Praha') || S.towns[0]; SVET.rig.look(t.x, t.y, 190, 0.7, 0.7, true); }); await p.waitForTimeout(6000); await p.screenshot({ path: OUT + '/breh-praha.png' }); }
    };
    await Promise.all([maps(), play()]);
  } catch (e) { ok(false, e.message.slice(0, 600)); }
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: břehy'); process.exit(bad.length ? 1 : 0);
})();
