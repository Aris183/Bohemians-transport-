// Zátěžová zkouška (src/stress.js, lab/world3d/zatez3.js): volba v menu, stavba na menší skutečné mapě, všechna vozidla na trasách, okno s výsledkem a žádné ukládání přes hráčovy hry.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-zatez.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2], WANT = 100;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], ok = (c, t) => { if (!c) bad.push(t); };
  const menu = async () => {
    const p = await b.newPage({ viewport: { width: 800, height: 360 } }); p.on('pageerror', e => bad.push('menu: ' + e.message)); await p.route('**/lab/svet.html*', r => r.fulfill({ contentType: 'text/html', body: '<p>svet</p>' }));
    await p.goto('http://localhost:8765/'); await p.waitForSelector('#menu button', { state: 'attached' }); await p.evaluate(() => document.documentElement.classList.remove('intro')); const go = t => p.evaluate(t => { const q = [...document.querySelectorAll('#menu button')].find(e => e.textContent.includes(t)); if (q) q.click(); return !!q; }, t);
    ok(await go('Nová hra') && await go('Testovací svět') && await go('500 vozidel'), 'menu: cesta k volbě'); ok(/Velké Československo/.test(await p.textContent('#menu')), 'menu: vysvětlivka'); if (OUT) await p.screenshot({ path: OUT + '/menu.png' });
    const fit = await p.evaluate(() => { const q = document.querySelector('#menu .go').getBoundingClientRect(); return q.bottom <= innerHeight + 1; }); ok(fit, 'menu: tlačítko Spustit není vidět'); await go('Spustit'); await p.waitForURL(/zatez=500/, { timeout: 8000 }).catch(() => bad.push('menu: adresa ' + p.url())); await p.close();
  };
  const world = async () => {
    const p = await b.newPage({ viewport: { width: 800, height: 360 } }); p.on('pageerror', e => bad.push('svět: ' + e.message)); await p.addInitScript(() => { localStorage.setItem('bohemian-transport-svet-view', JSON.stringify({ quality: 'low', fixed: true })); if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('zkouska', '1'); } });
    await p.goto('http://localhost:8765/lab/svet.html?zatez=' + WANT + '&terrain=cesko&doba=4'); await p.waitForFunction(() => window.SVET && SVET.view.ready && SVET.state.stress, null, { timeout: 80000 });
    const r = await p.evaluate(() => { const s = SVET.state, id = new Set(s.stations.map(q => q.id)); return { n: s.stress.n, all: s.trucks.length, out: s.trucks.filter(k => k.out).length, lost: s.trucks.filter(k => k.noRoute).length, foreign: s.trucks.some(k => k.co) || s.stations.some(q => q.co) || s.depots.some(q => q.co), orders: s.trucks.every(k => k.orders.length > 1 && k.orders.every(o => id.has(o.id))), rivals: s.rivals, own: s.asCo || 0 }; });
    ok(r.all >= WANT * 0.95 && r.out === r.all && r.orders && r.lost <= WANT * 0.05 && !r.foreign && r.rivals === null && !r.own, 'vozidla ' + JSON.stringify(r)); ok(Object.values(r.n).every(v => v > 0), 'chybí druh ' + JSON.stringify(r.n));
    await p.waitForSelector('#ov .probe', { timeout: 60000 }); const w = await p.evaluate(() => ({ t: document.querySelector('#ov').textContent, wide: document.documentElement.scrollWidth - innerWidth, nan: /NaN|undefined|Infinity/.test(document.querySelector('#ov').textContent) })); ok(/Snímků za sekundu/.test(w.t) && /Výpočet dopravy/.test(w.t) && !w.nan && w.wide <= 0, 'okno ' + w.t.slice(0, 300)); if (OUT) await p.screenshot({ path: OUT + '/vysledek.png' });
    await p.evaluate(() => { [...document.querySelectorAll('#ov button')].find(e => /Hrát dál/.test(e.textContent)).click(); SVET.state.day += 60; document.querySelector('#menuB').click(); }); ok(await p.evaluate(() => [...document.querySelectorAll('#ov button')].some(e => /neukládá/.test(e.textContent) && e.disabled)), 'uložení má být vypnuté');
    await p.evaluate(() => dispatchEvent(new Event('pagehide'))); const keys = await p.evaluate(() => Object.keys(localStorage).filter(k => /odchod|auto|-d3|save/.test(k))); ok(!keys.length, 'zkouška se uložila: ' + keys); await p.close();
  };
  try { await Promise.all([menu(), world()]); } catch (e) { bad.push(e.message.slice(0, 400)); }
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: zátěžová zkouška'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
