// Klepání na vozidla ve 3D: podíl zásahů po celé ploše vozidla (pravdu dává paprsek proti skutečné síti modelu), jedoucí auto při ×4, chvějící se prst, tah dál posouvá mapu, prázdné místo nic nevybere.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-klepani.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], ok = (c, t, i) => { if (!c) bad.push(t); console.log((c ? 'ok    ' : 'CHYBA ') + t + (i === undefined ? '' : ' ' + JSON.stringify(i))); };
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => bad.push('chyba: ' + e.message));
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.fleet, null, { timeout: 60000 }); await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => {
    const T3 = await import('/lab/vendor/three.min.js'), { project } = await import('/lab/world3d/main.js'), S = SVET.state, F = SVET.fleet, out = {}; SVET.view.fixed = true; const wait = ms => new Promise(q => setTimeout(q, ms));
    const old = (px, py) => { let best = null, bd = 26; const o = { x: 0, y: 0, z: 0 }; for (const e of F.list) for (let i = 0; i < e.n; i++) { const q = i * 6; project(e.b[q], e.b[q + 1] + 2, e.b[q + 2], o); if (o.z > 1) continue; const d = Math.hypot(o.x - px, o.y - py); if (d < bd) { bd = d; best = e; } } return best; };   // pravidlo do verze 0.219
    const ray = new T3.Raycaster(), V = new T3.Vector2(); let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, gauss = () => (rnd() + rnd() + rnd() - 1.5) * 2;
    S.paused = true; await wait(400);
    const truth = (px, py) => { V.set(px / SVET.rig.w * 2 - 1, 1 - py / SVET.rig.h * 2); ray.setFromCamera(V, SVET.rig.cam); let best = null; for (const q of F.kinds.values()) if (q.mesh && q.mesh.visible) { q.mesh.boundingSphere = null; for (const h of ray.intersectObject(q.mesh, false)) if (!best || h.distance < best.d) { const m = new T3.Matrix4(); q.mesh.getMatrixAt(h.instanceId, m); best = { d: h.distance, x: m.elements[12], z: m.elements[14] }; } } if (!best) return null; let e = null, bd = 1; for (const r of F.list) for (let i = 0; i < r.n; i++) { const d = Math.hypot(r.b[i * 6] - best.x, r.b[i * 6 + 2] - best.z); if (d < bd) { bd = d; e = r; } } return e; };
    const pick = S.trucks.filter(k => k.out), of = {}; for (const k of pick) (of[k.type + (k.air ? 'air' : k.ship ? 'ship' : k.heli ? 'heli' : '')] ||= []).push(k); const some = Object.values(of).flatMap(l => l.slice(0, 2));
    for (const D of [40, 90, 200, 380]) {
      let n = 0, was = 0, now = 0, shaky = 0, shakyOld = 0; const miss = {};
      for (const k of some) { SVET.rig.look(k.x + 0.5, k.y + 0.5, D, 0.7, 0.85, true); await wait(260); const R = F.rec.get(k); if (!R || !R.n) continue;
        for (let i = 0, got = 0; i < 260 && got < 14; i++) { const o = {}, c = Math.floor(rnd() * R.n) * 6; project(R.b[c], R.b[c + 1] + 2, R.b[c + 2], o); const s = 2600 / D, px = o.x + (rnd() - 0.5) * 2 * s * 1.6, py = o.y + (rnd() - 0.5) * 2 * s; if (px < 5 || py < 5 || px > 839 || py > 385 || truth(px, py) !== R) continue; got++; n++; was += old(px, py) === R; const z = F.hit(px, py, 26, project) === R; now += z; if (!z) miss[k.type + (k.air ? 'air' : '')] = (miss[k.type + (k.air ? 'air' : '')] || 0) + 1; const a = px + gauss() * 8, b2 = py + gauss() * 8; shaky += F.hit(a, b2, 26, project) === R; shakyOld += old(a, b2) === R; } }
      out[D] = { bodu: n, drive: Math.round(was / n * 100), ted: Math.round(now / n * 100), prstDrive: Math.round(shakyOld / n * 100), prstTed: Math.round(shaky / n * 100), miss };
    }
    return out;
  });
  for (const D in r) ok(r[D].ted >= 93 && r[D].ted >= r[D].drive - 2 && r[D].prstTed >= r[D].prstDrive - 4, 'zásahy na vozidlo ze vzdálenosti ' + D + ' m (v %)', r[D]);
  // skutečné doteky: prst se zachvěje, auto jede ×4
  const cdp = await p.context().newCDPSession(p), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const sel = () => p.evaluate(() => SVET.state.truckSel ? SVET.state.truckSel.id : null), close = () => p.evaluate(async () => { (await import('/lab/world3d/ops.js')).closePanels(); SVET.state.truckSel = null; });
  // dotyk se posílá ve stejném snímku, ze kterého se vzala poloha auta (jako když hráč ťukne na to, co vidí); prst se pustí o 150 ms později
  let good = 0, tries = 0;
  for (let i = 0; i < 8; i++) {
    await close(); const o = await p.evaluate(async i => {
      const { project } = await import('/lab/world3d/main.js'), S = SVET.state, F = SVET.fleet, c = document.getElementById('v'), ms = t => new Promise(q => setTimeout(q, t)); S.paused = false; S.speedIndex = 2; const l = S.trucks.filter(k => k.out && k.v > 0.02 && !k.air && !k.heli && !k.ship), k = l[i * 3 % l.length]; if (!k) return null;
      SVET.rig.follow = null; SVET.rig.look(k.x + 0.5, k.y + 0.5, 150, 0.7, 0.9, true); await ms(200); const R = F.rec.get(k), o = {}; project(R.x, R.y + 1.5, R.z, o); if (o.x < 140 || o.x > 700 || o.y < 60 || o.y > 330 || document.elementFromPoint(o.x, o.y) !== c) return null;
      const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, button: 0, buttons: t === 'pointerup' ? 0 : 1, bubbles: true })); ev('pointerdown', o.x, o.y); ev('pointermove', o.x + 6, o.y + 5); ev('pointermove', o.x + 9, o.y + 4); await ms(150); ev('pointerup', o.x + 9, o.y + 4); await ms(60); return { hit: !!S.truckSel };
    }, i);
    if (!o) continue; tries++; good += o.hit;
  }
  ok(tries > 2 && good >= tries - 1, 'jedoucí auto při ×4 a chvějící se prst: panel se otevře', [good, tries]);
  await close(); const m0 = await p.evaluate(() => { SVET.state.paused = true; SVET.rig.follow = null; return [SVET.rig.gx, SVET.rig.gz]; }); await touch('touchStart', 420, 200); for (let i = 1; i < 9; i++) await touch('touchMove', 420 + i * 10, 200); await touch('touchEnd'); await p.waitForTimeout(150); const m1 = await p.evaluate(() => [SVET.rig.gx, SVET.rig.gz]); ok(Math.hypot(m1[0] - m0[0], m1[1] - m0[1]) > 3 && (await sel()) === null, 'tah dál posouvá mapu a nic nevybere');
  const free = await p.evaluate(async () => { const { project } = await import('/lab/world3d/main.js'); for (let y = 80; y < 330; y += 10) for (let x = 160; x < 690; x += 10) if (!SVET.fleet.hit(x, y, 60, project)) return { x, y }; return null; }); if (free) { await touch('touchStart', free.x, free.y); await touch('touchEnd'); await p.waitForTimeout(200); ok((await sel()) === null, 'klepnutí mimo vozidla žádné nevybere'); }
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: klepání na vozidla'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
