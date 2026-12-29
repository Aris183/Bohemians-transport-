// Nápověda: otevře ji ze všech míst, projde každou kapitolu a hlídá, že v ní nechybí žádný nástroj, podnik, zboží, vozidlo, semafor ani období ze hry.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-help.js [složka na snímky]
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(), bad = [], ok = (c, t) => { if (!c) bad.push(t); };
  for (const [w, h, port] of [[844, 390], [740, 320], [390, 844, 1], [1280, 720]]) {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true })).newPage(); p.on('pageerror', e => bad.push(w + ': ' + e.message));
    await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(300); if (port) for (const ms of [0, 2300]) { await p.waitForTimeout(ms); await p.click('#rp', { timeout: 3000 }).catch(() => {}); }   // Hrát, pak Hrát i na výšku
    const go = t => p.evaluate(t => { const q = [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)); if (q) q.click(); return !!q; }, t), shown = () => p.evaluate(() => { const e = document.getElementById('hl'); return e.style.display === 'flex' ? e.querySelector('h2').textContent : ''; });
    ok(await go('Nápověda') && await shown(), 'nejde z hlavního menu'); await p.click('#hl .hx'); ok(!await shown(), 'nejde zavřít');
    await go('Nová hra'); await go('Testovací'); await go('Testovací'); await p.waitForTimeout(900);
    for (const [cat, title] of [['Silnice', 'Silnice'], ['Železnice', 'Železnice'], ['Lodě', 'Lodě'], ['Letadla', 'Letadla'], ['Infrastruktura', 'Elektřina'], ['Krajina', 'Krajina']]) {   // ❓ otevře kapitolu k zapnuté nabídce a hra stojí
      await p.locator('#bar button', { hasText: cat }).tap(); await p.locator('#hb').tap(); ok((await shown()).includes(title), w + ': ❓ u ' + cat + ' ukáže ' + await shown());
      ok(await p.evaluate(async () => (await import('/src/state.js')).state.paused), 'hra při čtení běží'); await p.locator('#hl .hx').tap(); ok(!await p.evaluate(async () => (await import('/src/state.js')).state.paused), 'hra po zavření stojí');
    }
    await p.click('#mn'); await p.waitForTimeout(100); ok(await go('Nápověda'), 'chybí v pauze'); const n = await p.evaluate(() => document.querySelectorAll('#hl .hnav button').length);
    let all = ''; for (let i = 1; i < n; i++) {
      await p.locator('#hl .hnav button').nth(i).tap(); const r = await p.evaluate(() => { const e = document.querySelector('#hl .hbody'); return { t: e.textContent, wide: e.scrollWidth > e.clientWidth + 1, h: document.querySelector('#hl h2').textContent }; });
      all += ' ' + r.t; ok(!r.wide, w + ': kapitola přetéká do šířky: ' + r.h); ok(!/undefined|NaN|\[object|null/.test(r.t), 'chyba v textu: ' + r.h); if (OUT) await p.screenshot({ path: OUT + '/h' + w + '-' + i + '.png' });
    }
    if (w === 844) {   // co je ve hře, musí být v nápovědě
      const names = await p.evaluate(async () => { const M = n => import('/src/' + n + '.js'), c = await M('config'), e = await M('eras'), s = await M('signals'); return [...Object.values(c.INDUSTRY_TYPES).map(q => q.name), ...Object.values(c.CARGO).map(q => q.name), ...c.LOCOS.map(q => q.name), ...e.VEHICLES.map(q => q.name), ...c.NEEDS.filter(q => q.on).map(q => q.name), ...s.SIGNAL_TYPES.map(q => q.name), ...e.ERAS.map(q => q.name), ...c.BRIDGES.map(q => q.name)]; });
      await p.click('#hl .hx'); await p.evaluate(() => { document.getElementById('menu').style.display = 'none'; });
      for (const cat of await p.evaluate(() => [...document.querySelectorAll('#bar button')].map(q => q.querySelector('.tn').textContent))) { names.push(cat); if (cat === 'Přehled') continue; await p.evaluate(c => [...document.querySelectorAll('#bar button')].find(q => q.textContent.includes(c)).click(), cat); names.push(...await p.evaluate(() => [...document.querySelectorAll('#tb button')].map(q => q.title))); }
      const low = all.toLowerCase(), miss = [...new Set(names)].filter(q => !low.includes(q.toLowerCase())); ok(names.length > 60 && !miss.length, 'v nápovědě chybí: ' + miss.join(', ')); console.log('hlídaných názvů: ' + new Set(names).size + ', kapitol: ' + (n - 1));
    }
  }
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: nápověda'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
