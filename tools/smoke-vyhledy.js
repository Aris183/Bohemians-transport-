// Výhledy z věží: tlačítko je v okně stavby a po klepnutí se kamera postaví na ochoz.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true })).newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 60000 });
  let bad = 0; const ok = (c, t) => { console.log((c ? 'ok  ' : 'CHYBA ') + t); if (!c) bad++; };
  await p.evaluate(async () => { const { state } = await import('/src/state.js'); state.paused = true; state.day += (2000 - state.startYear) * 360 - state.day; });
  const kinds = await p.evaluate(async () => { const { state } = await import('/src/state.js'), I = await import('/src/sightinfo.js'), S = await import('/src/sights.js'); return [...new Set(state.sights.filter(s => !S.isCastle(s) && /věž|rozhledn|zvonic|brána|vysíla/i.test(S.sightDef(s).name + ' ' + S.sightDef(s).text)).map(s => s.k))]; });
  console.log(kinds.join(' ')); ok(kinds.length > 15, 'věží v Testovacím světě ' + kinds.length);
  for (const k of kinds) {
    const r = await p.evaluate(async k => { const { state } = await import('/src/state.js'), I = await import('/src/sightinfo.js'), T = await import('/lab/world3d/rozhled3d.js'); const s = state.sights.find(q => q.k === k); if (!s) return null;
      const btn = I.sightInfo(s.x, s.y).lines.join('').includes('data-view'), seen = T.towerView(s.id); return { btn, seen: !!seen }; }, k);
    ok(r && r.btn && r.seen, 'výhled: ' + k + ' ' + JSON.stringify(r));
    await p.waitForTimeout(700); await p.screenshot({ path: (process.env.SNIMKY || '/tmp') + '/vyhled-' + k + '.png' });
    await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === '✕' && b.offsetParent); if (x) x.click(); }); await p.waitForTimeout(500);
  }
  ok(!errors.length, 'bez chyb v konzoli ' + errors.slice(0, 3).join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})();
