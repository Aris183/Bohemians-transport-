// Ruční řízení: osobní auto z garáže skáče na hraně kopce a zatáčí ochotněji než nákladní auto.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 844, height: 390 } }); const err = []; p.on('pageerror', e => err.push(e.message));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(500);
  const r = await p.evaluate(async () => {
    const S = (await import('/src/state.js')).state, D = await import('/src/drive.js'), W = await import('/src/world.js'), C = await import('/src/config.js'), M = await import('/src/motion.js');
    (await import('/src/gameLoop.js')); const out = {};
    for (let y = 0; y < C.NY; y++) for (let x = 0; x < C.N; x++) { S.map[y][x] = C.T.GRASS; S.road[y][x] = 0; S.bld[y][x] = 0; S.rail[y][x] = 0; S.bridge[y][x] = 0; S.tunnel[y][x] = 0; S.org[y][x] = null; }
    const flat = () => { for (let x = 0; x < C.N; x++) S.road[20][x] = 1; S.hgt.forEach(r => r.fill(0)); W.heightsChanged(); if (S.fnd) S.fnd.forEach(r => r.fill(0)); }; flat();
    // rovina, pak schod dolů: kopec vysoký 2 hladiny končící na x = 30
    const run = (fun, model, ridge) => { flat(); if (ridge) for (let y = 0; y <= C.NY; y++) for (let x = 0; x <= C.N; x++) if (S.hgt[y]) S.hgt[y][x] = x >= 22 && x <= 28 ? 2 : x === 21 || x === 29 ? 1 : 0;
      const k = { id: 900, type: 'truck', cargo: 'wood', fun, model, x: 12, y: 20, v: 0, face: 0, path: [], wait: 0, load: 0, orders: [], oi: 0, out: true, cond: 100, home: { x: 2, y: 2 } }; S.trucks = [k]; D.takeFree(k); k.drive.gas = 1; let max = 0, n = 0, hops = 0, was = false;
      for (let i = 0; i < 600 && k.x < 45; i++) { D.driveStep(k); const up = (k.drive.up || 0); if (up > 0) n++; if (up > 0 && !was) hops++; was = up > 0; max = Math.max(max, up); } return { x: +k.x.toFixed(1), v: +k.v.toFixed(3), max: +max.toFixed(2), n, hops, cond: k.cond }; };
    const turn = (fun, model) => { flat(); for (let y = 0; y < C.NY; y++) for (let x = 0; x < C.N; x++) S.road[y][x] = 1;
      const k = { id: 901, type: 'truck', cargo: 'wood', fun, model, x: 20, y: 20, v: 0, face: 0, path: [], wait: 0, load: 0, orders: [], oi: 0, out: true, cond: 100, home: { x: 2, y: 2 } }; S.trucks = [k]; D.takeFree(k); k.drive.gas = 1; for (let i = 0; i < 300; i++) { D.driveStep(k); if (k.x > 40) k.x = 20; }
      k.drive.sv = k.v = 0.03; const h = k.drive.hd; k.drive.steer = 1; for (let i = 0; i < 15; i++) D.driveStep(k); for (let y = 0; y < C.NY; y++) S.road[y].fill(0); return +(k.drive.hd - h).toFixed(2); };
    try { out.fun = run(true, 'skoda_120', true); out.work = run(false, undefined, true); out.flat = run(true, 'skoda_120', false); out.turnFun = turn(true, 'skoda_120'); out.turnWork = turn(false, undefined); } catch (e) { out.err = e.message; }
    return out; });
  const bad = [];
  if (r.err) bad.push(r.err);
  else { if (!(r.fun.hops >= 1 && r.fun.max > 0.2 && r.fun.max < 1.5)) bad.push('osobní auto na hraně kopce má vyskočit'); if (r.flat.hops) bad.push('na rovině se neskáče'); if (r.work.hops) bad.push('náklaďák neskáče');
    if (r.fun.cond !== 100) bad.push('dopad nesmí poškodit'); if (!(Math.abs(r.turnFun) > Math.abs(r.turnWork) * 1.1)) bad.push('osobní auto má zatáčet ochotněji'); }
  if (err.length) bad.push('chyby na stránce: ' + err[0]);
  console.log(JSON.stringify(r)); console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: skoky a zatáčení'); await b.close(); process.exit(bad.length ? 1 : 0); })();
