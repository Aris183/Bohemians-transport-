// Slovenské hrady (castles.js, slovensko.js, lab/world3d/castlessk3d.js) a jaderné elektrárny Bohunice a Mochovce (nuclear.js): stojí na svých místech jen na mapě Československa,
// česká a náhodná mapa je nemají, zastávka u hradu, texty, roky bloků, uložení a načtení a 3D tvary vedle českých hradů.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-slovensko.js [složka na snímky]
const { chromium } = require('playwright'); const OUT = process.argv[2], bad = [], ok = (v, t) => { console.log(v ? 'ok   ' : 'CHYBA', t); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 844, height: 480 } }); p.on('pageerror', e => ok(false, 'chyba stránky: ' + e.message));
  await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(400);
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), G = await im('generation'), C = await im('config'), X = await im('cesko'), SK = await im('slovensko'), Q = await im('sights'), K = await im('castles'), SI = await im('sightinfo'), NU = await im('nuclear'), SV = await im('saves'), { state: s, resetGame } = await im('state'), o = { maps: [] };
    const gen = async (kind, size, year, seed) => { if (X.isRealKind(kind)) await X.loadReal(kind); C.setMapSize(size); resetGame(); s.startYear = year; G.generateWorld(seed, kind, 'mid', 'mid'); }, sk = () => Q.castles().filter(c => Q.CASTLES[c.k].sk);
    for (const [year, seed] of [[1918, 7], [1995, 11]]) {
      await gen('csr', '1024x512', year, seed); const l = sk(); let hole = 0, slope = 0, water = 0; for (const c of l) for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) { if (Q.sightAt(x, y) !== c) hole++; if (s.map[y][x] === C.T.WATER || s.road[y][x]) water++; if ([s.hgt[y][x], s.hgt[y][x + 1], s.hgt[y + 1][x], s.hgt[y + 1][x + 1]].some(h => h !== s.hgt[c.y][c.x])) slope++; }
      let step = 0, wet = 0; for (let y = 0; y < C.NY; y++) for (let x = 0; x < C.N; x++) { if (Math.abs(s.hgt[y][x] - s.hgt[y][x + 1]) > 1 || Math.abs(s.hgt[y][x] - s.hgt[y + 1][x]) > 1) step++; if (s.map[y][x] === C.T.WATER && s.hgt[y][x]) wet++; }
      o.maps.push({ year, k: l.map(c => c.k).sort(), czech: Q.castles().length - l.length, far: l.map(c => { const [x, y] = X.tileAt(...SK.SLOVAK_CASTLES[c.k]); return Math.round(Math.hypot(c.x + c.w / 2 - x, c.y + c.h / 2 - y)); }), high: l.map(c => s.hgt[c.y][c.x]), bad: [hole, slope, water, step, wet], stop: l.every(c => K.stopRoom(c)), text: l.map(c => JSON.stringify(SI.sightInfo(c.x, c.y))),
        nuc: s.inds.nuclear.map(m => { const [x, y] = X.tileAt(...NU.PLANT_SITES[m.id].geo); return [m.id, m.run, Math.round(Math.hypot(m.x + 3 - x, m.y + 3 - y)), Math.round(NU.nuclearMax(m)), NU.plantTitle(m), X.home(m.x + 3, m.y + 3)]; }) });
    }
    const cut = t => t.replace(/"time":\d+/, ''), t0 = cut(SV.gameText()); o.load = String(SV.loadText(SV.gameText()) || '') + (cut(SV.gameText()) === t0 ? 'stejné' : 'jiné');
    // stavba za hry: 1. ledna 1972 začnou Bohunice, koncem roku 1978 dají první proud, v roce 1985 běží všechny bloky
    s.startYear = 1971; s.inds.nuclear = []; const at = y => { s.day = (y - 1971) * 360; NU.nuclearYear(); s.notice = null; NU.nuclearStep(); const m = s.inds.nuclear.find(q => q.id === 'bohunice'); return m ? m.run : -1; }; o.time = [1971, 1972, 1978, 1979, 1981, 1986].map(at);
    await gen('cesko', 512, 1995, 9); o.cz = [sk().length, Q.castles().length, s.inds.nuclear.map(m => m.id).join()]; o.rnd = []; for (const seed of [1, 2, 3, 4, 5, 6]) { await gen('hills', 128, 1995, seed); o.rnd.push(sk().length + s.inds.nuclear.filter(m => !['dukovany', 'temelin'].includes(m.id)).length); } resetGame(); return o;
  });
  for (const m of r.maps) {
    console.log(JSON.stringify(m)); ok(m.k.join() === 'blava,bojnice,devin,orava,spis' && m.czech === 15, m.year + ': pět slovenských a patnáct českých hradů'); ok(m.far.every(d => d <= 13), m.year + ': hrady nejvýš 13 polí (10 km) od skutečného místa ' + m.far);
    ok(m.bad.every(n => !n), m.year + ': stojí na rovině, ne ve vodě ani na silnici, terén bez skoků ' + m.bad); ok(m.stop, m.year + ': u každého hradu je místo na zastávku'); ok(m.text.every(t => /hrad|zámek|Děvín/i.test(t) && /Turist/i.test(t) && !/undefined|NaN/.test(t)), m.year + ': panely hradů');
  }
  ok(r.maps[0].nuc.length === 0 && r.maps[1].nuc.length === 4 && r.maps[1].nuc.every(n => n[2] <= 25 && n[5]), 'čtyři jaderné elektrárny doma a u svých míst ' + JSON.stringify(r.maps[1].nuc)); ok(r.maps[1].nuc.some(n => n[0] === 'bohunice' && n[1] === 4 && n[3] === 80 && /Jaslovské Bohunice/.test(n[4])) && r.maps[1].nuc.some(n => n[0] === 'mochovce' && !n[1]), '1995: Bohunice běží, Mochovce se staví');
  ok(r.time.join() === '-1,0,0,1,2,4', 'Bohunice za hry: staveniště 1972, bloky 1978 až 1985 ' + r.time); ok(r.load === 'stejné', 'uložení a načtení ' + r.load); ok(r.cz[0] === 0 && r.cz[1] === 15 && r.cz[2] === 'dukovany,temelin' && r.rnd.every(n => !n), 'Česko a náhodné mapy nic slovenského nemají ' + r.cz + ' | ' + r.rnd);
  // ---- 3D: slovenské hrady (zadní řada) vedle českých, na terasách na rovné louce ----
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 90000 });
  for (const year of [1930, 2005]) {
    const m = await p.evaluate(async year => {
      const M = await import('/lab/world3d/main.js'), Q = await import('/src/sights.js'), R = await import('/lab/world3d/sights3d.js'), { T } = await import('/src/config.js'); M.start({ seed: 3, size: 64, terrain: 'flat', towns: 'none', industry: 'few', water: 'none', rivals: 'none', year }); const s = SVET.state; s.startYear = year; s.day = 170; s.paused = true; s.sights = [];
      for (let y = 0; y <= 64; y++) for (let x = 0; x <= 64; x++) { s.hgt[y][x] = 1; if (x < 64 && y < 64) { s.map[y][x] = T.GRASS; s.stock[y][x] = 0; s.bld[y][x] = 0; } } for (const k in s.inds) s.inds[k] = [];
      ['karlstejn', 'krivoklat', 'hluboka', 'trosky', 'bezdez', 'spis', 'orava', 'bojnice', 'devin', 'blava'].forEach((k, i) => { const x = 11 + i % 5 * 9, y = i < 5 ? 24 : 34, [w, h] = Q.spanOf(k, 1), run = Q.terrace(x, y, w, h, 3, 300); if (run) run(); Q.placeSight(k, x, y, 1); });
      SVET.view.fixed = true; SVET.rig.follow = null; for (const c of SVET.world.list) c.dirty = c.tdirty = true;
      return s.sights.map(q => { const v = R.sightModel(q), half = [Q.CASTLES[q.k].dp * 6, Q.CASTLES[q.k].dl * 6]; let out = 0; for (let i = 0; i < v.n; i++) { const [a, l] = [v.pos[i * 3], v.pos[i * 3 + 2]]; if (Q.CASTLES[q.k].sk && v.pos[i * 3 + 1] > -0.5 && (Math.abs(l) > half[1] + 0.8 || a < -half[0] - 0.8 || a > half[0] + (year >= 1960 ? 3 : 0.8))) out = Math.max(out, Math.abs(l) - half[1], Math.abs(a) - half[0]); } return { k: q.k, sk: !!Q.CASTLES[q.k].sk, x: q.x + q.w / 2, y: q.y + q.h / 2, tri: v.idx.reduce((n, i) => n + (i ? i.length / 3 : 0), 0), H: Math.round(v.H), out: +out.toFixed(1), nan: v.pos.some(n => !Number.isFinite(n)) }; });
    }, year); const cz = Math.max(...m.filter(q => !q.sk).map(q => q.tri)); console.log(year, m.map(q => q.k + ' ' + q.tri + ' troj., ' + q.H + ' m, přesah ' + q.out).join(' | ')); ok(m.every(q => !q.nan && !q.out && q.H > 15 && q.H < 45) && m.filter(q => q.sk).every(q => q.tri < cz), year + ': tvary jsou celé, vejdou se na své pole a nejsou složitější než české (nejvíc ' + cz + ')');
    const look = async (...v) => { await p.evaluate(v => SVET.rig.look(...v, true), v); await p.waitForTimeout(600); await p.waitForFunction(() => SVET.view.ready, null, { timeout: 60000 }); await p.waitForTimeout(400); };
    await look(31, 31, 420, 1.2, 0.6); const i = await p.evaluate(() => SVET.gl && SVET.gl.info ? [SVET.gl.info.render.calls, SVET.gl.info.render.triangles] : null); if (i) ok(i[0] < 160 && i[1] < 400000, year + ': kreslení deseti hradů ' + i[0] + ' volání, ' + i[1] + ' trojúhelníků');
    if (OUT) { await p.addStyleTag({ content: 'body>*:not(canvas){visibility:hidden!important}' }); await p.screenshot({ path: OUT + '/hrady-' + year + '.png' }); for (const q of m) if (q.sk && (year > 2000 || q.k === 'blava')) { await look(q.x, q.y, 130, 2.2, 0.36); await p.screenshot({ path: OUT + '/hrad-' + q.k + '-' + year + '.png' }); } }
  }
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: slovenské hrady a elektrárny'); process.exit(bad.length ? 1 : 0);
})();
