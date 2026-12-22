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
  // volba roku Testovacího světa: přepnout v nabídce, spustit, uložit a nahrát; běžná hra začíná dál v roce 1918
  const menu = re => p.evaluate(s => { const x = [...document.querySelectorAll('#menu button')].find(q => new RegExp(s).test(q.textContent)); if (x) x.click(); return x ? x.textContent : null; }, re);
  const st = () => p.evaluate(async () => { const { state } = await import('/src/state.js'); return { rok: state.startYear + Math.floor(state.day / 360), datum: document.body.innerText.match(/\d+\. \d+\. (\d{4})/)?.[1], noviny: state.newsYear }; });
  const lede = { 1950: /Il-12/, 1990: /Tupolev|Tu-134/, 2020: /A320/ };
  for (const y of [1950, 1990, 2020]) {
    await p.reload(); await p.waitForTimeout(400); await menu('Nová hra'); for (let i = 0; i < 9 && !(await p.evaluate(y => [...document.querySelectorAll('#menu button')].some(q => q.textContent.includes('Rok pro test: ' + y)), y)); i++) await menu('Rok pro test');
    if (y === 1990) {   // skutečné klepnutí na tlačítko pod okrajem: nabídka po něm nesmí odskočit nahoru
      const q = p.locator('#menu button', { hasText: 'Rok pro test' }); await q.scrollIntoViewIfNeeded(); const y0 = (await q.boundingBox()).y; for (let i = 0; i < 7; i++) await q.click(); ok(Math.abs((await q.boundingBox()).y - y0) < 2 && /1990/.test(await q.textContent()), 'nabídka po klepnutí odskočila');
      if (shot) await p.screenshot({ path: shot.replace('.png', '-menu.png') }); }
    await menu('Testovací'); await p.waitForTimeout(900); const a = await st(); ok(a.rok === y && +a.datum === y && !a.noviny, 'Testovací svět ' + y + ': ' + JSON.stringify(a));
    const t = await p.evaluate(async () => { const { state } = await import('/src/state.js'), I = await import('/src/interface.js'); I.openPanel('info', state.stations.find(s => s.air && s.big)); [...document.querySelectorAll('#bp button')].find(q => q.textContent.includes('Nové vozidlo')).click(); return document.getElementById('nv').innerText; });
    ok(lede[y].test(t), 'hangár ' + y + ' nabízí: ' + t.slice(0, 90));
    if (shot && y === 1990) await p.screenshot({ path: shot.replace('.png', '-1990.png') });
    const l = await p.evaluate(async () => { const S = await import('/src/saves.js'), { state } = await import('/src/state.js'); S.saveGame(2); state.startYear = 1; const m = S.loadGame(2); return [m, state.startYear]; }); ok(!l[0] && l[1] === y, 'uložení roku ' + y + ': ' + l);
  }
  await p.reload(); await p.waitForTimeout(400); await menu('Nová hra'); await menu('Začít'); await p.waitForTimeout(900); ok((await st()).rok === 1918, 'běžná hra nezačíná v roce 1918');
  await p.goto('http://localhost:8765/lab/'); await p.waitForTimeout(2500); const t3 = await open('road', 1950); ok(/nemají 3D model/.test(t3), 'Test 3D, silniční depo: ' + t3); const a3 = await open('air', 1950); ok(/nemají 3D model/.test(a3), 'Test 3D, hangár: ' + a3);
  const all = bad.concat(errs); console.log(all.length ? 'CHYBA obchod: ' + all.join('; ') : 'OK: obchod s vozidly'); await b.close(); process.exit(all.length ? 1 : 0); })();
