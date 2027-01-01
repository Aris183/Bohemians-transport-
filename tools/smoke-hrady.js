// Další české hrady (hrady.js, 3D tvary hrady3d.js): na skutečné mapě stojí všechny blízko svých míst, na náhodných žádný; tvary, texty panelu, uložení a turisté.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-hrady.js [složka na snímky]
const { chromium } = require('playwright'); const OUT = process.argv[2], bad = [], ok = (v, t) => { console.log(v ? 'ok   ' : 'CHYBA', t); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); p.on('pageerror', e => ok(false, 'chyba stránky: ' + e.message));
  await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(400);
  const im = "const im = n => import('/src/' + n + '.js'), G = await im('generation'), C = await im('config'), X = await im('cesko'), S = await im('state'), s = S.state, Q = await im('sights'), H = (await im('hrady')).REAL_CASTLES, K = await im('castles');";
  // náhodné mapy: jen původní druhy a nejvýš tolik jako dřív
  const r = await p.evaluate(`(async () => { ${im} return [[21, 64, 'flat'], [22, 128, 'hills'], [23, 256, 'mountains']].map(([seed, size, t]) => { C.setMapSize(size); S.resetGame(); G.generateWorld(seed, t, 'mid', 'mid', 'mid'); return [Q.castles().filter(c => H[c.k]).length, Q.castles().length, K.castleCount()]; }); })()`);
  ok(r.every(q => !q[0] && q[1] <= q[2]), 'náhodné mapy beze změny ' + JSON.stringify(r));
  for (const [map, year, seed] of [['cesko', 1918, 5], ['csr', 1995, 4]]) {
    const o = await p.evaluate(`(async () => { ${im} const V = await im('saves'), I = await im('sightinfo'); await X.loadReal('${map}'); C.setMapSize(X.REAL_MAPS.${map}.size); S.resetGame(); s.startYear = ${year}; G.generateWorld(${seed}, '${map}', 'mid', 'mid'); const l = Q.castles().filter(c => H[c.k]);
      const water = c => { for (let j = -6; j < 9; j++) for (let i = -6; i < 9; i++) if (s.map[c.y + j] && s.map[c.y + j][c.x + i] === C.T.WATER) return true; return false; }, first = l[0];
      const o = { mist: Object.keys(H).filter(k => C.N >= (H[k].resort || H[k].min || 0) && l.filter(c => c.k === k).length !== 1), dal: l.map(c => { const [x, y] = X.tileAt(...H[c.k].geo); return Math.round(Math.hypot(c.x + c.w / 2 - x, c.y + c.h / 2 - y)); }), doma: l.every(c => X.home(c.x, c.y)), stop: l.every(c => K.stopRoom(c)), voda: ['zvikov', 'orlik'].map(k => water(l.find(c => c.k === k))), old: Q.castles().length - l.length,
        text: l.every(c => { const i = I.sightInfo(c.x, c.y); return i.title === H[c.k].name && /Turisté/.test(i.lines.join()); }), tur: Math.round(K.touristsPerMonth(first)) };
      const cut = t => t.replace(/"time":\\d+/, ''), t0 = cut(V.gameText()); o.err = V.loadText(V.gameText()); o.same = cut(V.gameText()) === t0; return o; })()`);
    console.log(map, JSON.stringify(o)); ok(!o.mist.length && o.old >= 6, map + ': všechny hrady právě jednou, k tomu původní ' + o.old + ' ' + o.mist); ok(o.dal.every(d => d <= 24) && o.doma, map + ': blízko svých míst (polí: ' + o.dal + ')'); ok(o.stop && o.voda.every(Boolean), map + ': u každého místo na zastávku, Zvíkov a Orlík u řeky'); ok(o.text && o.tur >= 0 && !o.err && o.same, map + ': texty panelu, turisté, uložení a načtení');
  }
  await p.addInitScript(() => { sessionStorage.setItem('bt-uvod', '1'); localStorage.setItem('bohemian-transport-settings', JSON.stringify({ freeOk: true, news: 'off' })); });
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 60000 });
  const t = await p.evaluate(async () => { const H = (await import('/src/hrady.js')).REAL_CASTLES, { sightModel } = await import('/lab/world3d/sights3d.js'), { REAL3D } = await import('/lab/world3d/hrady3d.js'), s = SVET.state; return { chybi: Object.keys(H).filter(k => !REAL3D[k]), navic: Object.keys(REAL3D).filter(k => !H[k]), tri: Object.keys(H).map(k => { const m = sightModel({ k, id: 1 }, 1970); return [k, m.idx.filter(Boolean).reduce((n, i) => n + i.length / 3, 0), Math.round(m.H)]; }), svet: s.sights.filter(q => H[q.k]).map(q => [q.k, q.x, q.y, q.w]) }; });
  console.log(JSON.stringify(t)); ok(!t.chybi.length && !t.navic.length, 'každý hrad má 3D tvar'); ok(t.tri.every(q => q[1] > 150 && q[1] < 2300 && q[2] > (q[0] === 'pec' ? 9 : 14) && q[2] < 55), 'tvary jsou úsporné'); ok(t.svet.length === 4, 'dva hrady, Valtice a Pec v Testovacím světě');
  if (OUT) { require('fs').mkdirSync(OUT, { recursive: true }); await p.evaluate(() => { SVET.state.paused = true; SVET.view.fixed = true; SVET.rig.look(6, 91.5, 110, 0.9, 0.35, true); }); await p.waitForTimeout(2500); await p.screenshot({ path: OUT + '/hrady-test.png' }); }
  await b.close(); console.log(bad.length ? 'CHYB: ' + bad.length : 'Vše v pořádku'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('CHYBA', e); process.exit(1); });
