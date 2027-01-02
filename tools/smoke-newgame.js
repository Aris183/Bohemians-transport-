// Nová hra: okno s tabulkou (volby se opravdu použijí), všechny druhy podniků při každé vodě a množství průmyslu, automatické ukládání na Nový rok.
const { chromium } = require('playwright');
const shot = process.argv[2];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 740, height: 320 } }), bad = [], ok = (v, m) => { if (!v) bad.push(m); };
  p.on('pageerror', e => bad.push(e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(400);
  const go = async re => { const l = p.locator('#menu button', { hasText: re }).first(); await l.click(); await p.waitForTimeout(80); };   // skutečné klepnutí
  await go(/Nová hra/); ok(await p.locator('#menu button', { hasText: 'Příběh' }).isDisabled(), 'Příběh má být na 2D mapě vypnutý');
  await go(/Volná hra/); for (const r of [/^256 × 256/, /^Hory/, /^Ostrovy/]) await go(r);
  const on = await p.evaluate(() => [...document.querySelectorAll('#menu .setup .on')].map(x => x.textContent).join()); ok(on.split(',').length === 8, 'zvýrazněné volby: ' + on);
  const rok = p.locator('#menu .setup .rok'); ok(/1918/.test(await rok.textContent()), 'rok na začátku'); for (let i = 0; i < 8; i++) await rok.click(); ok(/1918/.test(await rok.textContent()), 'rok se střídá dokola');
  const box = await p.locator('#menu .setup').boundingBox();  ok(box.y >= 0 && box.height <= 320, 'okno se nevejde na telefon: ' + box.height); console.log('okno', JSON.stringify(box)); if (shot) await p.screenshot({ path: shot });
  await go(/Začít/); await p.waitForTimeout(900);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'), S = await import('/src/saves.js'), L = await import('/src/gameLoop.js'), { settings } = await import('/src/settings.js'), wait = t => new Promise(f => setTimeout(f, t)), KEY = 'bohemian-transport-save-auto';
    const o = { size: state.map.length, before: S.slotInfo('auto').empty }; L.newYear(); await wait(400); o.saved = !S.slotInfo('auto').empty; o.water = state.map.flat().filter(t => t === 2).length / 65536;
    settings.autosave = false; localStorage.removeItem(KEY); L.newYear(); await wait(400); o.off = S.slotInfo('auto').empty; settings.autosave = true; L.newYear(); await wait(400); return o;
  });
  console.log(JSON.stringify(r)); ok(r.size === 256 && r.water > 0.25, 'volby z okna se nepoužily'); ok(r.before && r.saved && r.off, 'automatické ukládání');
  await p.reload(); await p.waitForTimeout(400); await go(/Nahrát hru/); await go(/Automaticky/); await p.waitForTimeout(500);
  ok(await p.evaluate(async () => (await import('/src/state.js')).state.map.length === 256 && document.getElementById('menu').style.display === 'none'), 'automaticky uložená hra se nenahrála');
  // Testovací svět rozehranou hru nepřepíše
  await p.reload(); await p.waitForTimeout(400); await go(/Nová hra/); await go(/Testovací/); await go(/Spustit/); await p.waitForTimeout(800);
  ok(await p.evaluate(async () => { const L = await import('/src/gameLoop.js'), S = await import('/src/saves.js'); L.newYear(); await new Promise(f => setTimeout(f, 400)); return S.slotInfo('auto').size === 256; }), 'Testovací svět přepsal automatické uložení');
  // každý druh podniku aspoň jednou
  const miss = await p.evaluate(async () => { const G = await import('/src/generation.js'), C = await import('/src/config.js'), { state, resetGame } = await import('/src/state.js'), m = [];
    for (const w of Object.keys(C.WATER_COUNTS)) for (const i of Object.keys(C.INDUSTRY_COUNTS)) for (const n of [64, 128]) for (let k = 1; k < 5; k++) { C.setMapSize(n); resetGame(); G.generateWorld(k, ['flat', 'hills', 'mountains'][k % 3], 'mid', i, w); for (const [t, v] of Object.entries(state.inds)) if (!v.length && !/tower|border|nuclear/.test(t)) m.push([w, i, n, k, t].join('/')); if (!state.towns.length) m.push([w, i, n, k, 'bez města'].join('/')); }
    return m; });
  ok(!miss.length, 'chybí na mapě: ' + miss.join(' '));
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: nová hra'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
