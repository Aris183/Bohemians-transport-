// Rozestupy měst: na náhodných mapách od 256 polí mají města místo k růstu, menší mapy se nemění; skutečná mapa s volbou „Dál od sebe“.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-rozestupy.js
const { chromium } = require('playwright'), bad = [], ok = (v, t, i) => { console.log(v ? 'ok   ' : 'CHYBA', t, i === undefined ? '' : JSON.stringify(i)); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch(), make = async l => {
    const p = await (await b.newContext()).newPage(), out = []; p.on('pageerror', e => ok(false, 'chyba stránky: ' + e.message)); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(300);
    for (const q of l) out.push(await p.evaluate(async ([size, seed, terrain, towns]) => {
      const G = await import('/src/generation.js'), C = await import('/src/config.js'), X = await import('/src/cesko.js'), R = await import('/src/state.js'), s = R.state; if (X.REAL_MAPS[terrain]) await X.loadReal(terrain); C.setMapSize(size); R.resetGame(); G.generateWorld(seed, terrain, towns, 'mid', 'mid');
      const T = s.towns, g = T.map(t => Math.min(...T.filter(o => o !== t).map(o => Math.hypot(o.x - t.x, o.y - t.y) - o.r - t.r))).sort((a, b) => a - b), at = k => Math.round(g[Math.floor(g.length * k)]); return { n: T.length, min: at(0), pul: at(0.5), big: ['Praha', 'Brno', 'Ostrava', 'Plzeň'].filter(n => T.some(t => t.name === n)).length };
    }, q)); await p.context().close(); return out;
  };
  const [A, B] = await Promise.all([make([['256', 3, 'hills', 'mid'], ['512', 5, 'mountains', 'mid'], ['1024x512', 7, 'hills', 'mid'], ['1024x512', 8, 'mountains', 'many']]), make([['512', 7, 'cesko', 'mid'], ['512', 7, 'cesko', 'apart'], ['1024x512', 7, 'csr', 'mid'], ['1024x512', 7, 'csr', 'apart']])]);
  ok(A[0].n >= 28 && A[0].pul >= 18, '256: města rozestoupená', A[0]); ok(A[1].n >= 85 && A[1].pul >= 22, '512 hory: města rozestoupená', A[1]); ok(A[2].n >= 160 && A[2].min >= 8 && A[2].pul >= 25, '1024 × 512: každé město má místo', A[2]); ok(A[3].n >= 300 && A[3].pul >= 10, 'volba Hodně: měst je opravdu hodně', A[3]);
  for (const [n, i] of [['Česko', 0], ['Československo', 2]]) ok(B[i + 1].min >= 11 && B[i + 1].n > B[i].n * 0.25 && B[i + 1].n < B[i].n && B[i + 1].big === 4 && B[i].big === 4, n + ': Dál od sebe nechá velká města a vynechá těsné sousedy', [B[i], B[i + 1]]);
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: rozestupy měst'); process.exit(bad.length ? 1 : 0);
})();
