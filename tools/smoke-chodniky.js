// Chodníky v centru města: jen u husté zástavby, přibývají s růstem města, které si staví i ulice; tvar leží nad terénem i ve svahu a nezasahuje do asfaltu.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-chodniky.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2], bad = [], ok = (v, t, i) => { console.log((v ? 'ok    ' : 'CHYBA ') + t, i === undefined ? '' : JSON.stringify(i)); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => ok(false, 'chyba stránky ' + e.message));
    await p.goto('http://localhost:8765/lab/svet.html?hned', { timeout: 90000 }); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 90000 });
    const r = await p.evaluate(async () => {
      const W = await import('/lab/world3d/main.js'), K = await import('/src/sidewalk.js'), G = await import('/src/growth.js'), V = await import('/lab/world3d/pavement.js'), L = await import('/lab/world3d/land.js'), U = await import('/lab/world3d/buf.js'), w = await import('/src/world.js'), S = window.S = SVET.state, o = {};
      W.start({ size: 128, seed: 6, terrain: 'hills', towns: 'mid', industry: 'mid', water: 'mid' }); S.paused = true; SVET.view.fixed = true;
      const list = () => { const l = []; S.road.forEach((q, y) => q.forEach((v, x) => { if (v && K.pavedAt(x, y)) l.push([x, y]); })); return l; }, streets = () => S.road.flat().filter(v => v === 2).length;
      o.start = [streets(), list().length]; const t0 = performance.now(); list(); o.ms = +(performance.now() - t0).toFixed(2);
      for (let i = 0; i < 120; i++) { S.day += 5; S.towns.forEach(t => { t.gp = 1; }); G.dailyGrowth(); } const l = list(); o.end = [streets(), l.length];
      // samota: silnice s pár domy chodník nemá
      const lone = l.length && S.road.flatMap((q, y) => q.map((v, x) => [x, y, v])).filter(q => q[2] && !K.pavedAt(q[0], q[1])).length; o.lone = lone;
      // tvar: nad terénem, uvnitř pole, mimo asfalt (rovné pole)
      let under = 0, out = 0, nan = 0, asphalt = 0, slope = 0, kinds = {}; const buf = new U.Buf(8192);
      for (const [x, y] of l) { buf.reset(); V.pavement(buf, x, y); const a = L.roadArms(x, y); kinds[a.length + (a.length === 2 && a[0][0] * a[1][0] + a[0][1] * a[1][1] === 0 ? 'roh' : '')] = 1; if (w.slopeAxis(x, y)) slope++; for (let i = 0; i < buf.n; i++) { const [X, Y, Z] = [0, 1, 2].map(k => buf.pos[i * 3 + k]), u = X / 12 - x, v = Z / 12 - y; if (![X, Y, Z].every(Number.isFinite)) nan++; if (u < -1e-4 || v < -1e-4 || u > 1.0001 || v > 1.0001) out++; if (Y < L.groundY(x + Math.min(0.9999, Math.max(1e-4, u)), y + Math.min(0.9999, Math.max(1e-4, v))) + 0.05) { under++; (o.kde ||= []).push([x, y, a.length, +u.toFixed(3), +v.toFixed(3), +(Y - L.groundY(x + Math.min(0.9999, Math.max(1e-4, u)), y + Math.min(0.9999, Math.max(1e-4, v)))).toFixed(3), w.slopeAxis(x, y), w.tileCorners(x, y).join(), S.fnd[y][x]]); } if (a.length === 2 && a[0][0] === -a[1][0] && a[0][1] === -a[1][1] && Math.abs((a[0][0] ? v : u) - 0.5) * 12 < 3.5) asphalt++; } }
      Object.assign(o, { under, out, nan, asphalt, slope, kinds });
      // otisk bloku se změní, když kvůli novému domu chodník přibude
      const c = SVET.world.list.find(c => l.some(([x, y]) => x > c.x0 + 2 && x < c.x1 - 3 && y > c.y0 + 2 && y < c.y1 - 3)), s0 = SVET.world.sign(c), q = l.find(([x, y]) => x > c.x0 + 2 && x < c.x1 - 3 && y > c.y0 + 2 && y < c.y1 - 3); const old = []; for (let y = q[1] - 2; y <= q[1] + 2; y++) for (let x = q[0] - 2; x <= q[0] + 2; x++) if (S.bld[y][x]) { old.push([x, y, S.bld[y][x]]); S.bld[y][x] = 0; } o.gone = !K.pavedAt(...q); o.sig = SVET.world.sign(c) !== s0; old.forEach(([x, y, v]) => { S.bld[y][x] = v; });
      const big = S.towns.slice().sort((a, b) => b.houses - a.houses)[0], cross = l.filter(([x, y]) => L.roadArms(x, y).length > 2).sort((a, b) => Math.hypot(a[0] - big.x, a[1] - big.y) - Math.hypot(b[0] - big.x, b[1] - big.y))[0], hill = l.find(([x, y]) => w.slopeAxis(x, y)), bend = l.find(([x, y]) => { const a = L.roadArms(x, y); return a.length === 2 && a[0][0] * a[1][0] + a[0][1] * a[1][1] === 0; }); o.see = [cross, hill, bend]; SVET.world.reset(); return o;
    });
    ok(r.end[0] > r.start[0] * 1.3, 'rostoucí město staví ulice', [r.start[0], r.end[0]]); ok(r.start[1] > 0 && r.start[1] < r.start[0] * 0.6 && r.end[1] > r.start[1] * 1.3, 'chodníky jsou jen v centru a s růstem přibývají', [r.start[1], r.end[1]]); ok(r.lone > 20, 'okraj města je bez chodníků', r.lone); ok(r.ms < 20, 'výpočet je rychlý', r.ms);
    ok(!r.under && !r.out && !r.nan && !r.asphalt, 'chodník leží nad terénem, v poli a mimo asfalt', [r.under, r.out, r.nan, r.asphalt, (r.kde || []).slice(0, 5)]); ok(r.kinds['2roh'] && r.kinds['3'] && r.kinds['2'] && r.slope > 0, 'vyzkoušené tvary', [r.kinds, r.slope]); ok(r.gone && r.sig, 'změna zástavby přestaví blok', [r.gone, r.sig]);
    if (OUT) await p.addStyleTag({ content: '#top, #tools, #ctl, #hint, #nt, #names, #jobB { display: none !important; }' });
    if (OUT) for (let i = 0; i < 3; i++) if (r.see[i]) { await p.evaluate(([x, y]) => { S.pops = []; const g = SVET.rig; g.follow = null; g.look(x + 0.5, y + 0.5, 34, 0.5, 0.85, true); }, r.see[i]); await p.waitForTimeout(2500); await p.screenshot({ path: OUT + '/chodnik' + i + '.png' }); }
  } catch (e) { ok(false, e.message.slice(0, 400)); }
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: chodníky'); process.exit(bad.length ? 1 : 0);
})();
