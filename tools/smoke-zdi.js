// Pevné zdi a kmeny ve 3D světě: dvorem podniku se projede, do zdi a do stromu auto nabourá, mezi stromy se projede.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 60000 });
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'), C = await import('/src/config.js'), D = await import('/src/drive.js'), W = await import('/src/world.js');
    state.paused = true;
    const k = state.trucks.find(k => k.out && !k.loco && D.canDrive(k)) || state.trucks.find(k => D.canDrive(k));
    if (!k) return { none: true };
    const clear = (x, y) => W.inMap(x, y) && !state.bld[y][x] && state.map[y][x] === C.T.GRASS && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x];
    // Volná rovná plocha 14 x 7 polí, na ní se postaví továrna a les.
    let spot = null; for (let y = 4; y < C.NY - 10 && !spot; y++) for (let x = 4; x < C.N - 18 && !spot; x++) { let ok = true; for (let j = 0; j < 7; j++) for (let i = 0; i < 16; i++) if (!clear(x + i, y + j)) ok = false; if (ok) spot = [x, y]; }
    if (!spot) { spot = [20, 20]; for (let j = 0; j < 7; j++) for (let i = 0; i < 16; i++) { const x = 20 + i, y = 20 + j; state.bld[y][x] = 0; state.org[y][x] = null; state.map[y][x] = C.T.GRASS; state.road[y][x] = 0; state.rail[y][x] = 0; state.bridge[y][x] = 0; state.tunnel[y][x] = 0; } }
    const [X, Y] = spot; for (let j = -1; j < 9; j++) for (let i = -1; i < 18; i++) { const x = X + i, y = Y + j; if (W.inMap(x, y)) { state.hgt[y][x] = state.hgt[Y][X]; } }
    const code = C.B.SAWMILL, s = C.SIZE[code], m = { x: X + 3, y: Y + 1, lv: 1 }; state.inds.sawmill.push(m); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { state.bld[m.y + j][m.x + i] = code; state.org[m.y + j][m.x + i] = { x: m.x, y: m.y }; }
    for (let j = 0; j < 7; j++) for (let i = 10; i < 14; i++) { state.map[Y + j][X + i] = C.T.FOREST; state.stock[Y + j][X + i] = 20; }
    state.others = null; state.trucks.splice(0, state.trucks.length, k);
    const run = (x, y, hd, steps) => {
      Object.assign(k, { x, y, out: true, dead: false, broken: 0, cond: 100, v: 0, path: [], back: null, sink: null, drive: { hd, sp: 0, free: true, wh: 0, sv: 0, steer: 0, gas: true } });
      let hit = null; for (let i = 0; i < steps; i++) { D.driveStep(k); if (!k.drive) break; if (k.drive.hit) { hit = k.drive.hit; break; } } return { hit, x: +k.x.toFixed(2), y: +k.y.toFixed(2) };
    };
    const rows = []; for (let t = -0.4; t <= s - 0.6; t += 0.2) rows.push(+(m.y + t).toFixed(2));
    const yard = rows.map(y => ({ row: y, ...run(m.x - 1.2, y, 0, 600) }));
    const trees = []; for (let t = 0; t < 12; t++) trees.push(run(X + 9, Y + t * 0.5 + 0.1, 0, 600));
    const T3 = await import('/src/trucks.js'); return { spot, m, yard, trees, half: T3.lenOf(k) * 0.47 };
  });
  let bad = 0; const ok = (c, t) => { console.log((c ? 'ok  ' : 'CHYBA ') + t); if (!c) bad++; };
  ok(!r.none, 'je vozidlo, které jde řídit');
  if (!r.none) {
    console.log(JSON.stringify(r));
    const nose = q => q.x + r.half, into = r.yard.filter(q => nose(q) > r.m.x - 0.5 + 0.25), walls = r.yard.filter(q => q.hit === 'budova');
    ok(into.length === r.yard.length, 'na pozemek podniku se dá vjet, nestojí se na jeho kraji');
    ok(walls.length > 0, 'do zdi auto narazí');
    ok(r.yard.some(q => q.x > r.m.x + 3), 'po volném dvoře se podnikem projede');
    ok(r.trees.some(q => q.hit === 'strom'), 'do kmene auto narazí');
    ok(r.trees.some(q => q.x > r.spot[0] + 10.2), 'mezi stromy se dá zajet do lesa');
  }
  ok(!errors.length, 'bez chyb v konzoli ' + errors.slice(0, 3).join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
