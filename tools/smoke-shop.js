// Kontrola obchodu (Nové vozidlo): v každém roce se po klepnutí otevře okno, i když ještě není co koupit; koupené letadlo se objeví v hangáru. Totéž v Testu 3D (auta a letadla bez 3D modelu).
const { chromium } = require('playwright');
const shot = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const bad = [], errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (v, n) => { if (!v) bad.push(n); };
  const open = (kind, year) => p.evaluate(async ([kind, year]) => {   // otevře panel depa nebo hangáru a klepne na Nové vozidlo
    const { state } = await import('/src/state.js'), I = await import('/src/interface.js'); state.startYear = year; state.day = 1; state.money = 5e6; state.speedIndex = 0; state.paused = true;
    I.openPanel(null); const o = kind === 'air' ? state.stations.find(s => s.air) : state.depots.find(d => !!d.rail === (kind === 'rail')); I.openPanel('info', o);
    const nv = document.getElementById('nv'); if (nv.getClientRects().length) [...nv.querySelectorAll('button')].find(q => q.textContent === '✕').click();
    const x = [...document.querySelectorAll('#bp button')].find(q => q.textContent.includes('Nové vozidlo')); if (x) x.click(); return nv.getClientRects().length ? nv.innerText : ''; }, [kind, year]);
  await p.goto('http://localhost:8765/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(400);
  await p.click('#menu button'); await p.waitForTimeout(300); await p.evaluate(() => [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click()); await p.waitForTimeout(900);
  const none = await open('air', 1918); ok(/ještě neprodávají/.test(none) && /1923/.test(none), 'hangár 1918: ' + none); if (shot) await p.screenshot({ path: shot });
  for (const y of [1918, 1921, 1930, 1945, 1950, 1975, 2000, 2025]) for (const k of ['road', 'rail', 'air']) { if (k === 'air' && y < 1923) continue; const t = await open(k, y); ok(/Postavit/.test(t), k + ' ' + y + ': okno bez tlačítka Postavit: ' + t.slice(0, 80)); }
  const n = () => p.evaluate(async () => (await import('/src/state.js')).state.trucks.filter(q => q.air).length);
  for (const y of [1930, 1960, 2000]) { await open('air', y); const a = await n(); await p.evaluate(() => [...document.querySelectorAll('#nv button')].find(q => /^Postavit/.test(q.textContent)).click()); await p.waitForTimeout(150); const list = await p.evaluate(() => document.getElementById('bp').innerText); ok(await n() === a + 1 && /Letadlo \d+/.test(list), 'letadlo ' + y + ' se po koupi neobjevilo'); }
  await p.goto('http://localhost:8765/lab/'); await p.waitForTimeout(2500); const t3 = await open('road', 1950); ok(/nemají 3D model/.test(t3), 'Test 3D, silniční depo: ' + t3); const a3 = await open('air', 1950); ok(/nemají 3D model/.test(a3), 'Test 3D, hangár: ' + a3);
  const all = bad.concat(errs); console.log(all.length ? 'CHYBA obchod: ' + all.join('; ') : 'OK: obchod s vozidly'); await b.close(); process.exit(all.length ? 1 : 0); })();
