// Vzhled 2: sídliště (pravidla růstu, starší hry, ukázka v Testovacím světě) a další kapitoly níž.
// Použití: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-vzhled2.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 844, height: 390 } }), bad = [];
  const ok = (c, t, i) => { if (!c) bad.push(t); console.log((c ? 'ok    ' : 'CHYBA ') + t + (i === undefined ? '' : ' ' + JSON.stringify(i))); };
  p.on('pageerror', e => bad.push('chyba: ' + e.message)); p.on('console', m => { if (m.type() === 'error') bad.push('konzole: ' + m.text().slice(0, 200)); });
  await p.goto('http://localhost:8765/README.md');
  // ---------- sídliště ----------
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), S = await im('state'), s = S.state, C = await im('config'), G = await im('generation'), W = await im('growth'), E = await im('estates'), T = await im('towns'), real = Math.random;
    let q = 5; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; C.setMapSize(64); S.resetGame(); s.startYear = 1956; G.generateWorld(3, 'flat', 'mid');
    const grow = (from, to) => { for (let d = from; d < to; d++) { s.day = d; if (d % 30 === 0) W.rollGrowthMonth(); if (d % 30 === 15) s.towns.forEach(t => Object.entries({ pax: 150, planks: 60, food: 60 }).forEach(([k, v]) => W.noteTown(t.id, k, v))); for (let i = 0; i < C.DAY_TICKS; i++) W.dailyGrowth(); } };
    const all = f => { for (let y = 0; y < C.NY; y++) for (let x = 0; x < C.N; x++) if (s.bld[y][x] === C.B.HOUSE) f(x, y, s.house[y][x] % 8, s.hyr[y][x] + 1700, s.towns.find(t => t.id === Math.floor(s.house[y][x] / 8))); };
    grow(1, 14 * 360); const o = { out: 0, inn: 0, low: 0, max: 0, green: 0, run: 0, kinds: new Set() };
    all((x, y, t, yr, town) => { const e = E.inEstate(town, x, y), k = E.panelAt(x, y, t, yr); if (k) { o.kinds.add(k.id); e ? o.inn++ : o.out++; if (e && E.greenAt(x, y)) o.green++; for (const [i, j] of [[1, 0], [0, 1]]) { let n = 1; while (s.bld[y + j * n]?.[x + i * n] === C.B.HOUSE && E.panelAt(x + i * n, y + j * n, s.house[y + j * n][x + i * n] % 8, s.hyr[y + j * n][x + i * n] + 1700) === k) n++; o.run = Math.max(o.run, n); } } else if (t < 5 && yr >= 1957) o.low++; }); o.max = Math.max(...s.towns.map(t => (t.est || []).length)); o.kinds = o.kinds.size;
    // starší hra: panelák stojí mimo čtvrti; nezbourá se a počet lidí se nezmění
    const old = s.towns.find(t => t.kind >= 2); let hit = null; all((x, y, t, yr, w) => { if (!hit && w === old && t === 3 && !E.inEstate(w, x, y)) hit = [x, y]; }); s.house[hit[1]][hit[0]] = old.id * 8 + 4; T.setHouseYear(...hit, 1968); o.pop = T.housePop(...hit, 4); grow(14 * 360, 17 * 360); o.stays = s.house[hit[1]][hit[0]] % 8 === 4 && s.hyr[hit[1]][hit[0]] === 268; o.sum = old.pop;
    Math.random = real; return o;
  });
  ok(r.inn > 8 && !r.out && !r.green, 'paneláky jen v sídlištích a ne na volných polích', r); ok(r.max >= 1 && r.max <= 3 && r.low > 10 && r.kinds >= 3, 'nejvýš tři čtvrti, jinde běžné domy', [r.max, r.low, r.kinds]); ok(r.run <= 2, 'nejvýš dva stejné vedle sebe', r.run); ok(r.stays && r.pop >= 48 && r.pop <= 72, 'starý panelák zůstane i se svými obyvateli', r.pop);
  await p.goto('http://localhost:8765/lab/svet.html?hned'); const ready = async () => { await p.waitForFunction(() => window.SVET && SVET.view.ready && !SVET.world.list.some(c => (c.dirty || c.tdirty) && c.d < 500), null, { timeout: 60000, polling: 200 }); };
  await ready(); const shot = async (n, x, y, d, tilt, az) => { await p.evaluate(q => { SVET.state.paused = true; SVET.rig.follow = null; SVET.rig.look(...q, true); }, [x, y, d, az, tilt]); await p.waitForTimeout(400); await ready(); if (OUT) { await p.waitForTimeout(500); await p.screenshot({ path: OUT + '/vzhled-' + n + '.png' }); } };
  const e = await p.evaluate(async () => { const E = await import('/src/estates.js'), s = SVET.state, t = s.towns.find(t => t.est); if (!t) return null; let n = 0; const k = new Set(); for (let y = 0; y < s.bld.length; y++) for (let x = 0; x < s.bld[0].length; x++) { if (E.lawnAt(x, y)) n++; const q = E.inEstate(t, x, y) && E.panelAt(x, y, s.house[y][x] % 8, s.hyr[y][x] + 1700); if (q) k.add(q.id); } return { x: t.est[0].x, y: t.est[0].y, n, k: k.size }; });
  ok(e && e.k === 5 && e.n >= 3, 'Testovací svět ukazuje všech pět druhů i volná pole', e); if (e) await shot('sidliste', e.x, e.y, 130, 0.6, 0.8);
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: vzhled 2'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('CHYBA', e.message.slice(0, 500)); process.exit(1); });
