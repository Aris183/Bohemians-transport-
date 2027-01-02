// Druhy stromů podle krajiny: na vymyšlené mapě podle výšky, na mapě Československa podle kraje. Nové druhy se postaví a nakreslí.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true })).newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 60000 });
  const r = await p.evaluate(async () => {
    const F = await import('/lab/world3d/forest.js'), T = await import('/lab/world3d/trees.js'), { state } = await import('/src/state.js'), C = await import('/src/config.js'), P = await import('/src/places.js'), Z = await import('/src/cesko.js');
    const names = T.SPECIES, sh = T.treeShapes(), tri = Object.fromEntries(names.map((n, i) => [n, sh.hero[i].index.count / 3]));
    const sums = Object.entries(F.MIX).filter(([, m]) => Math.abs(m.reduce((s, q) => s + q[1], 0) - 1) > 1e-6).map(q => q[0]);
    // místa na skutečné mapě: kraj se pozná ze zeměpisné polohy
    const was = state.real; state.real = 'csr'; const where = {};
    for (const [name, lat, lon] of [['Třeboň', 49.0, 14.77], ['Jihlava', 49.4, 15.6], ['Poděbrady', 50.14, 15.12], ['Břeclav', 48.76, 16.88], ['Lysá hora', 49.55, 18.45], ['Zvolen', 48.57, 19.13], ['Komárno', 47.9, 18.1]]) {
      const m = P.toMap(lat, lon, C.N, Z.realMap().view), x = Math.floor(m.x), y = Math.floor(m.y); where[name] = x >= 0 && y >= 0 && x < C.N && y < C.NY ? F.regionAt(x, y) : 'mimo';
    }
    state.real = was;
    return { tri, sums, where, n: names.length };
  });
  let bad = 0; const ok = (c, t) => { console.log((c ? 'ok  ' : 'CHYBA ') + t); if (!c) bad++; };
  console.log(JSON.stringify(r));
  ok(r.n === 11 && r.tri.beech > 100 && r.tri.fir > 100 && r.tri.larch > 60, 'buk, jedle a modřín mají podrobný tvar');
  ok(!r.sums.length, 'podíly v každém kraji dávají 100 % ' + r.sums);
  ok(r.where['Třeboň'] === 'trebonsko' && r.where['Jihlava'] === 'vysocina' && r.where['Poděbrady'] === 'polabi' && r.where['Břeclav'] === 'jizniMorava' && r.where['Zvolen'] === 'slovensko' && /podunaji|slovensko/.test(r.where['Komárno']), 'kraje se poznají ' + JSON.stringify(r.where));
  ok(!errors.length, 'bez chyb v konzoli ' + errors.slice(0, 3).join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
