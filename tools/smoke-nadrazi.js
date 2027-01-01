// Nádražní budovy: podoba podle roku a velikosti, kde smí stát, co se stane po stavbě na jejím místě, klepnutí a Testovací svět.
// Použití: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-nadrazi.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 844, height: 390 } }), bad = [];
  const ok = (c, t, i) => { if (!c) bad.push(t); console.log((c ? 'ok    ' : 'CHYBA ') + t + (i === undefined ? '' : ' ' + JSON.stringify(i))); };
  p.on('pageerror', e => bad.push('chyba: ' + e.message)); p.on('console', m => { if (m.type() === 'error') bad.push('konzole: ' + m.text().slice(0, 200)); });
  await p.goto('http://localhost:8765/README.md');
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), S = await im('state'), s = S.state, C = await im('config'), G = await im('generation'), Q = await im('nadrazi'), Bd = await im('buildings'), L = await im('countryside'), o = {};
    C.setMapSize(64); S.resetGame(); s.startYear = 1918; s.day = 1; G.generateWorld(3, 'flat', 'mid'); s.towns = []; for (let y = 0; y <= C.NY; y++) s.hgt[y].fill(1); for (const k of ['map', 'bld', 'road', 'rail', 'dg', 'bridge', 'tunnel', 'pline', 'hole', 'fnd']) for (let y = 0; y < C.NY; y++) for (let x = 0; x < C.N; x++) s[k][y][x] = 0; s.org.forEach(q => q.fill(null));
    const st = (x, y, len, tracks, built, axis = 'x') => { for (let j = 0; j < tracks; j++) for (let i = 0; i < len; i++) { const a = axis === 'x' ? x + i : x + j, c = axis === 'x' ? y + j : y + i; s.rail[c][a] = 1; s.bld[c][a] = C.B.RSTOP; s.org[c][a] = { x, y }; s.fnd[c][a] = 2; } const q = { id: s.stations.length + 1, x, y, kind: 'rail', size: 1, len, tracks, axis, rail: true, built, name: 'N' }; s.stations.push(q); return q; };
    const site = q => Q.sites.find(z => z.st === q) || null, key = q => { const z = site(q); return z && z.style + z.w + (z.mod ? 'm' : ''); };
    const A = [st(5, 5, 2, 1, 1900), st(12, 5, 4, 1, 1900), st(22, 5, 7, 2, 1900), st(5, 15, 2, 1, 1930), st(12, 15, 4, 1, 1930), st(22, 15, 7, 2, 1930), st(5, 25, 2, 1, 1965), st(12, 25, 4, 1, 1965), st(22, 25, 7, 2, 1965), st(45, 10, 4, 1, 1930, 'y'), st(45, 30, 5, 3, undefined, 'y')];
    Q.syncNad(); o.keys = A.map(key); o.parts = A.map(q => site(q).parts.length); o.in = Q.sites.every(z => z.tiles.every(([x, y]) => !s.bld[y][x] && !s.rail[y][x])); o.twice = Q.sites.reduce((n, z) => n + z.tiles.length, 0) === new Set(Q.sites.flatMap(z => z.tiles.map(String))).size;
    o.field = Q.sites.every(z => z.tiles.every(([x, y]) => { L.syncLand(); return !L.landAt(x, y); }));
    s.day = 80 * 360; Q.syncNad(); o.new = A.slice(0, 3).map(key); o.newParts = Q.sites.every(z => !z.parts.length); s.day = 1;
    // silnice na místě budovy: přesune se na druhou stranu; svah kolem: nestojí nikde
    Q.syncNad(); const q = A[1], z = site(q), side = z.side; z.tiles.forEach(([x, y]) => { s.road[y][x] = 1; }); Q.syncNad(); o.moved = [side, site(q).side]; for (let x = 10; x < 19; x++) for (let y = 3; y < 9; y++) s.hgt[y][x] = y % 2 + 1; Q.syncNad(); o.slope = site(q);
    // skutečná stavba si zapíše rok
    s.money = 1e7; s.day = 30 * 360; const n = s.stations.length; o.n = n; return o;
  });
  ok(r.keys.join() === 'rak1,rak2,rak4,rep1,rep2,rep4,soc1,soc2,soc4,rep2,rak4', 'podoba podle roku a velikosti (bez roku podle začátku hry)', r.keys); ok(r.parts[0] === 0 && r.parts[1] === 2 && r.in && r.twice && r.field, 'skladiště a vodárna jen u většího nádraží, na volných polích, bez pole s plodinou', r.parts);
  ok(r.new.join() === 'rak1m,rak2m,rak4m' && r.newParts, 'po roce 1991 opravené a bez skladiště a vodárny', r.new); ok(r.moved[0] === -r.moved[1] && r.slope === null, 'po stavbě silnice se přesune, ve svahu nestojí', r.moved);
  await p.goto('http://localhost:8765/lab/svet.html?hned', { timeout: 60000 }); const ready = () => p.waitForFunction(() => window.SVET && SVET.view.ready && !SVET.world.list.some(c => (c.dirty || c.tdirty) && c.d < 500), null, { timeout: 90000, polling: 200 }); await ready();
  const w = await p.evaluate(async () => { const Q = await import('/src/nadrazi.js'), M = await import('/lab/world3d/nadrazi3d.js'), Sv = await import('/src/saves.js'), s = SVET.state; s.paused = true; const tri = Q.sites.map(o => M.nadModel(o).idx.reduce((t, d) => t + (d ? d.length / 3 : 0), 0)), b = s.stations.filter(q => q.rail).map(q => q.built).join(), text = Sv.gameText(), err = Sv.loadText(text); return { n: Q.sites.length, all: s.stations.filter(q => q.rail).length, kinds: [...new Set(Q.sites.map(o => o.style))].length, max: Math.max(...tri), save: !err && SVET.state.stations.filter(q => q.rail).map(q => q.built).join() === b }; });
  ok(w.n >= 4 && w.kinds === 3 && w.max < 900, 'Testovací svět ukazuje všechny tři doby', w); ok(w.save, 'rok stavby přežije uložení'); await ready();
  const t = await p.evaluate(async () => { const Q = await import('/src/nadrazi.js'), s = SVET.state; s.paused = true; const o = Q.sites.find(o => o.w > 1) || Q.sites[0]; SVET.rig.follow = null; SVET.rig.look(o.x, o.y, 70, 0.7, 1.1, true); return o.st.name; }); await p.waitForTimeout(800); await ready(); if (OUT) await p.screenshot({ path: OUT + '/nadrazi.png' });
  const at = await p.evaluate(async () => { const O = await import('/lab/world3d/ops.js'), Q = await import('/src/nadrazi.js'); for (let y = 120; y < 300; y += 12) for (let x = 250; x < 600; x += 12) { O.pressed(x, y); O.tapped(x, y); const h = SVET.lastPick || O.lastPick; const b = document.getElementById('bp'); if (!b.hidden && h && Q.nadAt(h.x, h.y)) return b.textContent; } return ''; });
  ok(at.includes(t), 'klepnutí na budovu otevře nádraží', [t, at.slice(0, 60)]);
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: nádražní budovy'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('CHYBA', e.message.slice(0, 500)); process.exit(1); });
