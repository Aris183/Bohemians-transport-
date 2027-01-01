// Velké Československo 2048 × 1024: vznik, města na svých místech, řeky níž, krok hry, uložení a načtení, nabídka v menu a 3D svět na počítači.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-velkecsr.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2], bad = [], ok = (v, t, i) => { console.log((v ? 'ok    ' : 'CHYBA ') + t, i === undefined ? '' : JSON.stringify(i)); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
  const rules = async () => {
    const p = await (await b.newContext()).newPage(); p.on('pageerror', e => ok(false, 'chyba stránky ' + String(e.stack).slice(0, 900))); await p.goto('http://localhost:8765/?2d');
    const r = await p.evaluate(async () => {
      const I = n => import('/src/' + n + '.js'), C = await I('config'), G = await I('generation'), Z = await I('cesko'), V = await I('saves'), L = await I('gameLoop'), { state: s, resetGame } = await I('state'), o = {}, cut = t => t.replace(/"time":\d+/, '');
      await Z.loadReal('csr2'); C.setMapSize('2048x1024'); resetGame(); s.startYear = 1918; let t = performance.now(); G.generateWorld(7, 'csr2', 'mid', 'mid', 'mid'); o.ms = Math.round(performance.now() - t); o.size = [C.N, C.NY, s.real]; o.towns = s.towns.length;
      o.far = s.towns.filter(q => { const p = Z.REAL_MAPS.csr2.places.find(w => w.name === q.name); if (!p) return true; const [x, y] = Z.tileAt(p.lat, p.lon); const d = Math.round(Math.hypot(q.x - x, q.y - y)); q.off = d; return d > (/^Praha|^Suchdol/.test(q.name) ? 24 : 10); }).map(q => q.name + ' ' + q.off); o.big = s.towns.filter(q => /^Praha|^Suchdol/.test(q.name)).map(q => q.name + ' ' + q.off); s.towns.forEach(q => { delete q.off; });
    const { wallAt, cragAt } = await import('/src/zones.js'), cliff = (x, y) => [-1, 0].some(a => [-1, 0].some(b => wallAt(x + a, y + b) || cragAt(x + a, y + b)));   // skok terénu smí být jen u hráze (hraze.js) a na skále v údolí (udoli.js)
      o.low = 0; o.steep = 0; for (let y = 0; y < C.NY; y++) for (let x = 0; x < C.N; x++) { if (s.map[y][x] === C.T.WATER) { if (new Set([s.hgt[y][x], s.hgt[y][x + 1], s.hgt[y + 1][x], s.hgt[y + 1][x + 1]]).size > 1) o.low++; } if (!cliff(x, y) && (Math.abs(s.hgt[y][x] - s.hgt[y][x + 1]) > 1 || Math.abs(s.hgt[y][x] - s.hgt[y + 1][x]) > 1)) o.steep++; } o.top = Math.max(...s.hgt.map(l => Math.max(...l))); o.dams = s.dams.length;
      const a = cut(V.gameText()); o.save = V.saveGame(2); o.zip = Math.max(...Object.keys(localStorage).map(k => localStorage[k].length)); t = performance.now(); o.load = V.loadGame(2) || ''; o.loadMs = Math.round(performance.now() - t); o.same = cut(V.gameText()) === a;
      s.paused = false; s.speedIndex = 0; let max = 0; t = performance.now(); for (let i = 0; i < 600; i++) { s.acc = 1; const q = performance.now(); L.update(); max = Math.max(max, performance.now() - q); } o.step = [Math.round((performance.now() - t) / 6) / 100, Math.round(max)]; return o;
    });
    ok(r.size.join() === '2048,1024,csr' && r.towns >= 270 && !r.far.length, 'mapa a města na svých místech', [r.size, r.towns, r.far, r.big, r.ms + ' ms']); ok(!r.low && !r.steep && r.top >= 12 && r.dams >= 10, 'řeky níž, svahy bez skoků, budoucí přehrady', [r.low, r.steep, r.top, r.dams]);
    ok(r.save && !r.load && r.same && r.zip < 2e6, 'uložení a načtení', [r.save, r.load, r.same, r.zip, r.loadMs + ' ms']); ok(r.step[0] < 12, 'krok hry (průměr, nejdelší ms)', r.step);
    const go = t => p.evaluate(t => { const q = [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)); if (q) q.click(); return !!q; }, t); await p.reload(); await p.waitForTimeout(800); await go('Nová hra'); await p.waitForTimeout(100); await go('Volná hra'); await p.waitForTimeout(100); const m = await go('Československo'); ok(m && await p.evaluate(() => /Největší mapa/.test(document.getElementById('menu').innerText)), 'nabídka v menu s upozorněním');
  };
  const world = async () => {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.on('pageerror', e => ok(false, 'chyba stránky 3D ' + String(e.stack).slice(0, 900))); const t = Date.now();
    await p.goto('http://localhost:8765/lab/svet.html?nova&terrain=csr2&size=2048x1024&towns=mid&industry=mid&rivals=off', { timeout: 90000 }); await p.waitForFunction(() => window.SVET && SVET.view.ready && SVET.state.map.length === 1024, null, { timeout: 170000 });
    const r = await p.evaluate(() => [SVET.state.map[0].length, SVET.state.real, Math.round(performance.memory.usedJSHeapSize / 1e6)]); ok(r[0] === 2048 && r[1] === 'csr' && r[2] < 1200, '3D svět naskočí (pole, mapa, MB paměti, s)', [...r, Math.round((Date.now() - t) / 1000)]);
    if (OUT) { await p.screenshot({ path: OUT + '/velke-praha.png' }); await p.evaluate(() => { const t = SVET.state.towns.find(q => q.name.startsWith('Suchdol')); SVET.view.fixed = true; SVET.rig.follow = null; SVET.rig.look(t.x, t.y, 900, Math.PI / 2, 0.75, true); }); await p.waitForTimeout(9000); await p.screenshot({ path: OUT + '/velke-jih.png' }); }
  };
  try { await Promise.all([rules(), world()]); } catch (e) { ok(false, e.message.slice(0, 600)); }
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: velké Československo'); process.exit(bad.length ? 1 : 0);
})();
