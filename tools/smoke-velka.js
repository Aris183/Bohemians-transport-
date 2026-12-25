// Velké mapy 512 × 512 a 1024 × 1024: vzniknou v rozumném čase, každé město má vlastní jméno, krok hry je rychlý, uložená hra se zhustí a načte přesně stejná, malé hry zůstávají obyčejný text.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-velka.js
const { chromium } = require('playwright'); const bad = [], ok = (v, t) => { console.log(v ? 'ok   ' : 'CHYBA', t); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch(); await Promise.all([[256], [512], [1024]].map(async ([n]) => {
    const p = await (await b.newContext()).newPage(); p.on('pageerror', e => ok(false, n + ' chyba stránky: ' + e.message)); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(300);
    const r = await p.evaluate(async n => {
      const G = await import('/src/generation.js'), C = await import('/src/config.js'), S = await import('/src/saves.js'), L = await import('/src/gameLoop.js'), K = await import('/src/gamelist.js'), Z = await import('/src/zip.js'), { state: s } = await import('/src/state.js'), o = {}; let t = performance.now();
      C.setMapSize(n); G.generateWorld(7, 'hills', 'mid', 'mid', 'mid'); o.gen = Math.round(performance.now() - t); s.fin = s.fin || undefined; const l = s.towns.map(q => q.name); o.towns = l.length; o.dup = l.length - new Set(l).size; o.inds = Object.values(s.inds).flat().length; o.few = Object.keys(s.inds).filter(k => !s.inds[k].length && !['tower', 'border', 'nuclear'].includes(k));
      s.paused = false; s.speedIndex = 0; const w = []; for (let i = 0; i < 70; i++) { s.acc = 1; t = performance.now(); L.update(); w.push(performance.now() - t); } o.step = +w.sort((a, b) => a - b)[35].toFixed(1);
      const cut = x => x.replace(/"time":\d+/, ''), text = S.gameText(); t = performance.now(); o.save = S.saveGame(2); o.saveMs = Math.round(performance.now() - t); const raw = localStorage.getItem(K.KEYS.d2 + 2); o.zip = raw.startsWith('LZ1'); o.kB = [Math.round(text.length / 1024), Math.round(raw.length / 1024)];
      const d = K.infoOf('d2', 2); o.info = d.size === n && !d.old; o.raw = cut(K.rawOf('d2', 2)) === cut(text); o.copy = K.copyTo3d(K.rawOf('d2', 2), 3) && cut(K.rawOf('d3', 3)) === cut(text); o.newest = (K.newest('d3') || {}).i === 3;
      C.setMapSize(64); o.err = S.loadGame(2); o.same = C.N === n && cut(S.gameText()) === cut(text); const bits = ['', 'a', 'aaaaaaaa', 'ababababab', 'Žďár "|" \\ 0*50,2']; o.z = bits.every(q => Z.fromStore(q) === q && (!q || Z.expand(Z.squeeze(q)) === q)); return o;
    }, n);
    console.log(n, JSON.stringify(r)); ok(!r.dup && r.towns > n * n / 2600, n + ': ' + r.towns + ' měst, každé s jiným jménem'); ok(!r.few.length, n + ': všechny druhy podniků ' + r.few); ok(r.step < 25, n + ': krok hry ' + r.step + ' ms'); ok(r.save && r.zip === (n > 256) && r.kB[1] < 700, n + ': uložení ' + r.kB.join(' → ') + ' kB'); ok(!r.err && r.same && r.raw && r.copy && r.info && r.newest && r.z, n + ': načtení i kopie do 3D jsou přesné'); ok(r.gen < 60000, n + ': vznik ' + r.gen + ' ms');
  })); await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: velké mapy'); process.exit(bad.length ? 1 : 0);
})();
