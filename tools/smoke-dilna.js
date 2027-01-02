// Otevřená dílna v silničním depu: dá se do ní vjet, zadní stěna auto zastaví a uvnitř jde opravit.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true })).newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 60000 });
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'), C = await import('/src/config.js'), D = await import('/src/drive.js'), T = await import('/src/trucks.js'), W = await import('/src/world.js');
    state.paused = true;
    const F = [[1, 0], [0, 1], [-1, 0], [0, -1]], d = state.depots.find(q => !q.rail && !q.air && !q.heli && !q.port && !q.yard && q.face >= 0 && W.isPassable(q.x + F[q.face][0], q.y + F[q.face][1]));
    const k = state.trucks.find(k => !k.loco && D.canDrive(k)); if (!d || !k) return { none: true, d: !!d, k: !!k };
    state.trucks.splice(0, state.trucks.length, k); const [c, s] = F[d.face];
    Object.assign(k, { x: d.x + c, y: d.y + s, out: true, cond: 60, v: 0, path: [], back: null, sink: null, drive: { hd: Math.atan2(-s, -c), sp: 0, free: true, wh: 0, sv: 0, steer: 0, gas: true } });
    const before = T.inWorkshop(k); let hit = null; for (let i = 0; i < 400 && !hit; i++) { D.driveStep(k); hit = k.drive.hit; }
    const deep = (d.x - k.x) * c + (d.y - k.y) * s, inside = T.inWorkshop(k), m0 = state.money; k.cond = 60; const msg = T.repairHere(k), paid = m0 - state.money;
    SVET.rig.look(d.x + 0.5 + c * 0.7, d.y + 0.5 + s * 0.7, 7, Math.atan2(c, s) + 0.5, 0.45, true); for (let i = 0; i < 10; i++) SVET.rig.step(0.3);
    return { before, hit, deep, inside, msg, paid, cond: k.cond, cost: C.COST.service };
  });
  await p.waitForTimeout(3000); await p.screenshot({ path: (process.env.SNIMKY || '/tmp') + '/dilna.png' });
  let bad = 0; const ok = (c, t) => { console.log((c ? 'ok  ' : 'CHYBA ') + t); if (!c) bad++; };
  console.log(JSON.stringify(r)); ok(!r.none, 'depo a vozidlo');
  if (!r.none) { ok(!r.before && r.inside, 'do dílny se dá vjet'); ok(r.hit === 'budova' && r.deep > -0.1 && r.deep < 0.3, 'zadní stěna auto zastaví uvnitř'); ok(r.cond === 100 && r.paid === r.cost, 'oprava stojí ' + r.cost + ' a dá 100 %'); }
  ok(!errors.length, 'bez chyb v konzoli ' + errors.slice(0, 3).join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
