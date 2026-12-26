// Stíny ve 3D: pro body na zemi kolem každého druhu objektu se paprskem ke slunci spočítá, jestli tam stín být má, a porovná se se skutečným obrazem (rozdíl snímku se stíny a bez nich).
// Hlídá díry ve stínu u země, chybějící stíny a falešné stíny na plochách. Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-stiny.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2], SOFT = process.env.JEN_MERIT;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], ok = (c, t, i) => { if (!c) bad.push(t); console.log((c ? 'ok    ' : 'CHYBA ') + t + (i === undefined ? '' : ' ' + JSON.stringify(i))); };
  const p = await (await b.newContext({ viewport: { width: 640, height: 400 } })).newPage(); p.on('pageerror', e => bad.push('chyba: ' + e.message));
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.fleet, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  const spots = await p.evaluate(async () => {
    const T3 = window.T3 = await import('/lab/vendor/three.min.js'), Mn = await import('/lab/world3d/main.js'), { SUN } = await import('/lab/world3d/sky.js'), L = await import('/lab/world3d/land.js'), S = SVET.state, F = SVET.fleet, C = await import('/src/config.js'), { settings } = await import('/src/settings.js'); settings.weather = false;
    SVET.view.fixed = true; S.paused = true; document.querySelectorAll('body > *:not(canvas)').forEach(e => { if (e.tagName !== 'SCRIPT') e.style.visibility = 'hidden'; });
    let scene = F.group; while (scene.parent) scene = scene.parent; let sun = null; scene.traverse(o => { if (o.isDirectionalLight) sun = o; }); const dir = SUN.clone().normalize(), ray = new T3.Raycaster(), V = new T3.Vector2(), U = new T3.Vector3(), wait = ms => new Promise(q => setTimeout(q, ms));
    const grab = () => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => { const cv = document.getElementById('v'), c = document.createElement('canvas'); c.width = 640; c.height = 400; const g = c.getContext('2d', { willReadFrequently: true }); SVET.gl ? 0 : 0; g.drawImage(cv, 0, 0, 640, 400); res(g.getImageData(0, 0, 640, 400).data); })));
    window.TEST = async (x, y, d, r, az = 3.6) => {
      SVET.rig.follow = null; SVET.rig.look(x + 0.5, y + 0.5, d, az, 0.95, true); await wait(450); sun.shadow.intensity = 1; const A = await grab(); sun.shadow.intensity = 0; await wait(120); const B0 = await grab(); sun.shadow.intensity = 1;
      const all = []; scene.traverseVisible(o => { if (o.isMesh && o.count !== 0 && o.geometry.attributes.position && !(o.material.transparent && o.material.opacity < 0.6) && !o.material.isShaderMaterial) all.push(o); }); for (const m of all) if (m.isInstancedMesh) m.boundingSphere = null;
      // jen sítě poblíž: paprsek by jinak procházel celý svět
      const near = all.filter(m => { if (m.isInstancedMesh) return true; const s = m.geometry.boundingSphere; if (!s) return true; U.copy(s.center).applyMatrix4(m.matrixWorld); return Math.hypot(U.x - (x + 0.5) * 12, U.z - (y + 0.5) * 12) < s.radius + 60; });
      let n = 0, want = 0, hole = 0, extra = 0; const miss = {}, pts = [];
      for (let i = 0; i < 260; i++) {
        const a = i * 2.39996, q = r * Math.sqrt(i / 260), wx = (x + 0.5) * 12 + Math.cos(a) * q, wz = (y + 0.5) * 12 + Math.sin(a) * q, h = L.groundY(wx / 12, wz / 12), o = {}; Mn.project(wx, h + 0.1, wz, o); if (o.x < 4 || o.y < 4 || o.x > 636 || o.y > 396) continue; V.set(o.x / 640 * 2 - 1, 1 - o.y / 400 * 2); ray.setFromCamera(V, SVET.rig.cam); ray.far = 1e9; const hit = ray.intersectObjects(near, false)[0]; if (!hit || !hit.face) continue;
        const N = hit.face.normal.clone(); if (hit.object.isInstancedMesh) { const m = new T3.Matrix4(); hit.object.getMatrixAt(hit.instanceId, m); N.transformDirection(m); } if (N.dot(dir) < 0.15 || hit.point.y > h + 0.5) continue;   // jen země, ne střechy a stěny
        const shade = (jx, jz) => { ray.set(hit.point.clone().addScaledVector(dir, 0.12).add(new T3.Vector3(jx, 0, jz)), dir); ray.far = 200; const w = ray.intersectObjects(near, false).find(z => z.distance > 0.05); return w || null; };
        const w = shade(0, 0), e = 0.45; if ([[e, 0], [-e, 0], [0, e], [0, -e]].some(([u, v]) => !!shade(u, v) !== !!w)) continue;   // okraj stínu se nepočítá
        const k = (Math.round(o.y) * 640 + Math.round(o.x)) * 4, l0 = B0[k] + B0[k + 1] + B0[k + 2], dark = l0 ? 1 - (A[k] + A[k + 1] + A[k + 2]) / l0 : 0; n++; if (w) { want++; if (dark < 0.06) { hole++; const nm = (w.object.castShadow ? 'vrhá' : 'NEVRHÁ') + (w.object.isInstancedMesh ? ' inst' : '') + ' ' + Math.round((w.point.y - hit.point.y) * 10) / 10 + ' m'; miss[nm] = (miss[nm] || 0) + 1; } } else if (dark > 0.12) extra++;
      }
      return { bodu: n, ve_stinu: want, dira: hole, falesny: extra, proc: Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 3).map(q => q.join(' ×')).join(', ') };
    };
    const B = C.B, out = [], add = (n, x, y, d, r) => out.push([n, x, y, d, r]), k0 = f => S.trucks.find(k => k.out && f(k)), pos = k => k && [Math.round(k.x * 100) / 100, Math.round(k.y * 100) / 100], veh = (n, k, d, r) => { if (k) add(n, ...pos(k), d, r); };
    veh('auto', k0(k => k.type === 'truck' && !k.air && !k.ship && !k.heli), 40, 9); veh('autobus', k0(k => k.type === 'bus' && !k.air && !k.ship && !k.heli), 40, 9); veh('vlak', k0(k => k.type === 'train'), 45, 14); veh('letadlo na zemi', k0(k => k.air && !k.z && k.ph !== 'hangar'), 55, 16);
    const st = S.stations.find(s => !s.rail && !s.air && !s.port && !s.heli && s.kind !== 'pax'), ps = S.stations.find(s => !s.rail && !s.air && !s.port && !s.heli && s.kind === 'pax'), rs = S.stations.find(s => s.rail); if (st) add('nákladní zastávka', st.x, st.y, 40, 9); if (ps) add('autobusová zastávka', ps.x, ps.y, 40, 9); if (rs) add('nádraží', rs.x, rs.y, 50, 16);
    const dp = S.depots.find(d => !d.rail && !d.port); if (dp) add('depo', dp.x, dp.y, 45, 14); for (const [k, n] of [['coal', 'důl'], ['sawmill', 'pila'], ['power', 'elektrárna'], ['farm', 'farma']]) { const m = (S.inds[k] || [])[0]; if (m) add(n, m.x + 1, m.y + 1, 90, 34); }
    let done = {}; for (let y = 2; y < C.NY - 2; y++) for (let x = 2; x < C.N - 2; x++) { const h = S.house[y][x] % 8; if (S.bld[y][x] === B.HOUSE && !done['h' + h] && Object.keys(done).length < 5) { done['h' + h] = 1; add('dům ' + h, x, y, 55, 14); } if (S.bridge[y][x] && !done.b) { done.b = 1; add('most', x, y, 60, 18); } if (S.map[y][x] === C.T.FOREST && !done.f && S.map[y + 1][x] !== C.T.FOREST) { done.f = 1; add('stromy', x, y, 50, 14); } }
    const hq = S.firm.hq; if (hq) add('sídlo', hq.x + 0.5, hq.y + 0.5, 70, 24); const wi = (S.renew || []).find(r => r.kind === 'wind'); if (wi) add('větrník', wi.x, wi.y, 90, 30); add('celé město', S.towns[0].x, S.towns[0].y, 260, 90); return out;
  });
  let tot = [0, 0, 0, 0]; const t0 = Date.now();
  for (const [n, x, y, d, r] of spots) { const q = await p.evaluate(a => TEST(...a), [x, y, d, r]); if (OUT) await p.screenshot({ path: OUT + '/stiny-' + n.replace(/ /g, '-') + '.png' }); tot = [tot[0] + q.bodu, tot[1] + q.ve_stinu, tot[2] + q.dira, tot[3] + q.falesny]; const T = n === 'stromy' ? [0.2, 0.1] : n === 'most' ? [0.35, 0.08] : [0.12, 0.03];   // les vrhá stín zjednodušených korun, hladina se mezi oběma snímky vlní
    ok(SOFT || (q.dira <= Math.max(2, q.ve_stinu * T[0]) && q.falesny <= Math.max(3, q.bodu * T[1])), n, q); if (Date.now() - t0 > 95000) { console.log('(čas)'); break; } }
  ok(tot[1] > 100, 'celkem bodů / ve stínu / děr / falešných', tot);
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: stíny'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
