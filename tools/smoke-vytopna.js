// Dlouhé vlakové depo: kde je za ním místo, zabere tři pole; jinak se nepostaví. Klepnutí na zadní část otevře depo, bourání smaže vše, otočení halu přesune.
const { chromium } = require('playwright'); const OUT = process.env.OUT || '';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 60000 });
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'), C = await import('/src/config.js'), B = await import('/src/buildings.js'), W = await import('/src/world.js');
    state.paused = true; state.money = 5e6;
    const free = (x, y) => W.freeArea(x, y, 1, false) && state.map[y][x] !== C.T.FOREST && W.tileBase(x, y) === W.tileBase(x - 2, y);
    let at = null; for (let y = 8; y < 120 && !at; y++) for (let x = 12; x < 110 && !at; x++) { let ok = true; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (!free(x + i, y + j) || W.tileBase(x + i, y + j) !== W.tileBase(x, y)) ok = false; if (ok) at = [x, y]; }
    const [x, y] = at, shed = () => { const l = []; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (state.bld[y + j][x + i] === C.B.SHED) l.push(i + ',' + j); return l.sort().join(' '); };
    B.startGhost('railDepot', { x, y }); state.ghost.face = 0; const said = B.confirmGhost(), d = state.depots.find(q => q.x === x && q.y === y), long = d && d.long, first = shed();
    const name = B.buildingInfo(state.org[y - 0][x - 0] || { x, y }); const back = state.bld[y + (first.split(' ')[0] || '0,0').split(',')[1] * 1] ? true : false;
    const q = first.split(' ')[0].split(',').map(Number), bx = x + q[0], by = y + q[1], org = state.org[by][bx], dem = B.inspectDemolish({ x: bx, y: by });
    B.rotateDepot(d); const turned = shed();
    const other = B.inspectDemolish({ x, y }); B.demolishAt ? B.demolishAt({ x, y }) : B.razeBuilding(x, y); const after = shed(), gone = !state.depots.some(q => q.x === x && q.y === y);
    // bez místa za depem: krátké
    state.bld[y][x - 1] = C.B.HOUSE; state.org[y][x - 1] = { x: x - 1, y };
    B.startGhost('railDepot', { x, y }); state.ghost.face = 0; B.confirmGhost(); const s = state.depots.find(q => q.x === x && q.y === y), short = !s && !shed();
    state.bld[y][x - 1] = 0; state.org[y][x - 1] = null; if (s) B.razeBuilding(x, y);
    B.startGhost('railDepot', { x, y }); state.ghost.face = 0; B.confirmGhost(); SVET.rig.look(x - 1, y, 34, 2.35, 0.45, true); SVET.world.flush && SVET.world.flush(); for (let i = 0; i < 12; i++) SVET.rig.step(0.3);
    // depo soupeře vedle trati: rovná trať a na ní odbočka
    const R = await import('/src/rivalrail.js');
    const room = (x0, y0) => { for (let j = -3; j <= 3; j++) for (let i = 0; i <= 14; i++) if (!free(x0 + i, y0 + j) || W.tileBase(x0 + i, y0 + j) !== W.tileBase(x0, y0)) return false; return true; };
    let t = null; for (let yy = 6; yy < 118 && !t; yy++) for (let xx = 6; xx < 110 && !t; xx++) if (room(xx, yy)) t = [xx, yy];
    let side = null;
    if (t) { const [sx, sy] = t; B.layTrack(Array.from({ length: 15 }, (_, i) => ({ x: sx + i, y: sy })), 14); const plan = { way: Array.from({ length: 15 }, (_, i) => [sx + i, sy]).flat() }, n0 = state.depots.length, done = R.sideDepot(plan), dp = done === true && state.depots[state.depots.length - 1];
      side = { done, long: dp && dp.long, off: dp && Math.abs(dp.y - sy), reach: !!dp && !!(await import('/src/pathfinding.js')).bfs && !!(await import('/src/pathfinding.js')).bfs(dp.x, dp.y, (a, c) => a === sx && c === sy, true) && !!(await import('/src/pathfinding.js')).bfs(dp.x, dp.y, (a, c) => a === sx + 14 && c === sy, true) }; }
    return { at, long, first, org, x, y, dem: dem.kind, turned, after, gone, short, side };
  });
  let bad = 0; const ok = (c, t) => { console.log((c ? 'ok  ' : 'CHYBA ') + t); if (!c) bad++; };
  ok(r.long === true && r.first === '-1,0 -2,0', 'dlouhé depo zabere dvě pole za sebou ' + r.first);
  ok(r.org && r.org.x === r.x && r.org.y === r.y && r.dem === 'depot', 'zadní část patří k depu a jde z ní bourat');
  ok(r.turned === '0,-1 0,-2', 'otočení přesune halu ' + r.turned);
  ok(r.gone && r.after === '', 'zbourání smaže i halu');
  ok(r.short, 'bez místa za vraty se depo nepostaví');
  ok(r.side && r.side.done === true && r.side.long && r.side.off === 2 && r.side.reach, 'soupeř postaví depo vedle trati a vlak z něj dojede na oba konce ' + JSON.stringify(r.side));
  if (OUT) { await p.waitForTimeout(6000); await p.screenshot({ path: OUT, timeout: 90000 }); }
  ok(!errors.length, 'bez chyb v konzoli ' + errors.slice(0, 3).join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
