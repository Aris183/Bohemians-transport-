// Noviny (newspaper.js, newsdata.js, newsart.js): data a obrázky pro roky 1918–2026, velikost na telefonu i počítači, volba v Nastavení, archiv, ×4.
// Použití: python3 -m http.server 8765 &, pak NODE_PATH=$(npm root -g) node tools/smoke-news.js   (SHOTDIR=/složka/ uloží snímky několika období)
const { setting, openSet, closeSet } = require('./nast.js');
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/', SHOTDIR = process.env.SHOTDIR;
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('CHYBA:', m); } };
(async () => {
  // ---- data ----
  const { NEWS } = await import('../src/newsdata.js'), { MOTIFS } = await import('../src/newsart.js');
  for (let y = 1918; y <= 2026; y++) { const l = NEWS[y] || []; ok(l.length >= 1 && l.length <= 3, 'rok ' + y + ' má ' + l.length + ' událostí'); l.forEach(e => ok(e.length === 4 && e.every(Boolean) && MOTIFS.includes(e[3]), 'vadná událost ' + y + ': ' + e[0] + ' / ' + e[3])); }
  // ---- hra ----
  const b = await chromium.launch(), errs = [];
  const start = async (width, height, deviceScaleFactor) => {
    const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor })).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const got = []; p.on('request', r => got.push(r.url())); p.got = got;
    await p.goto(URL + '?2d'); await p.click('#menu button'); await p.click('#menu button:has-text("Testovací")'); await p.click('#menu button:has-text("Testovací")'); await p.waitForTimeout(500); return p;
  };
  const setYear = (p, y) => p.evaluate(async y => { const { state } = await import('/src/state.js'); state.startYear = 1918; state.day = (y - 1918) * 360; }, y);
  const newYear = (p, y) => p.evaluate(async y => { const { state } = await import('/src/state.js'); const L = await import('/src/gameLoop.js'); state.startYear = 1918; state.day = (y - 1918) * 360; L.newYear(); }, y);
  const vis = (p, id) => p.evaluate(id => getComputedStyle(document.getElementById(id)).display !== 'none', id);
  for (const [w, h, dpr] of [[844, 390, 2.6], [1280, 720, 1]]) {
    const p = await start(w, h, dpr), tag = w + '×' + h + ' ';
    ok(!p.got.some(u => /newsdata|newsart/.test(u)), tag + 'data a obrázky se nesmějí stahovat při startu');
    await setYear(p, 2026);
    const bads = await p.evaluate(async () => {
      const N = await import('/src/newspaper.js'), out = []; let scroll = 0, slow = 0;
      for (let y = 1918; y <= 2026; y++) {
        const t = performance.now(); await N.openNews(y); slow = Math.max(slow, performance.now() - t);
        const nw = document.getElementById('nw'), paper = nw.querySelector('.paper'), cv = paper.querySelector('.nmain canvas');
        for (const e of nw.querySelectorAll('.paper, .nbar, .nbar > *')) { const r = e.getBoundingClientRect(); if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push(y + ': mimo okno ' + e.className); }
        if (paper.scrollWidth > paper.clientWidth) out.push(y + ': text přetéká do šířky'); if (paper.scrollHeight > paper.clientHeight + 1) { scroll++; out.push(y + ': noviny se musí posouvat o ' + (paper.scrollHeight - paper.clientHeight) + ' px'); }
        for (const e of paper.querySelectorAll('.nhead > *, h2, h3, p, .nbox')) if (e.scrollWidth > e.clientWidth + 1) out.push(y + ': přetéká ' + e.tagName + ' ' + e.className);
        const d = cv && cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let ink = 0; if (d) for (let i = 3; i < d.length; i += 400) if (d[i] > 60) ink++;
        if (!ink) out.push(y + ': prázdný obrázek'); if (cv && cv.clientWidth < 150) out.push(y + ': obrázek je moc malý');
        if (parseFloat(getComputedStyle(paper.querySelector('p')).fontSize) < 13) out.push(y + ': moc malé písmo');
      }
      return { out, scroll, slow: Math.round(slow) };
    });
    ok(!bads.out.length, tag + bads.out.length + ' potíží:\n  ' + bads.out.slice(0, 30).join('\n  ')); console.log(tag + '108 let otevřeno, nejpomalejší ' + bads.slow + ' ms, posouvat se musí ' + bads.scroll);
    if (SHOTDIR) for (const y of [1922, 1934, 1948, 1958, 1978, 1991, 2005, 2018]) { await p.evaluate(async y => (await import('/src/newspaper.js')).openNews(y), y); await p.screenshot({ path: SHOTDIR + 'noviny-' + w + '-' + y + '.png' }); }
    await p.evaluate(async () => (await import('/src/newspaper.js')).closeNews());
    if (w === 844) {
      // výchozí volba: jen upozornění, klepnutím se noviny otevřou, hra běží dál
      await newYear(p, 1947); await p.waitForTimeout(400);
      ok(await vis(p, 'nt') && !(await vis(p, 'nw')), 'výchozí volba ukáže jen upozornění'); ok(!/📰/.test(await p.textContent('#i')), 'hláška dole se neopakuje');
      if (SHOTDIR) await p.screenshot({ path: SHOTDIR + 'noviny-upozorneni.png' });
      ok(/1947/.test(await p.textContent('#nt')) && /Tatra 111/.test(await p.textContent('#nt')), 'upozornění má rok a nové stroje: ' + await p.textContent('#nt'));
      await p.click('#nt .nto'); await p.waitForTimeout(300); ok(await vis(p, 'nw') && !(await vis(p, 'nt')), 'klepnutí otevře noviny');
      const text = await p.textContent('#nw'); ok(/Nové stroje v prodeji/.test(text) && /Šlechtična/.test(text) && /Tatra 111/.test(text) && /706 RO/.test(text), 'rubrika s novými stroji: lokomotiva, auto i autobus');
      const d1 = await p.evaluate(async () => (await import('/src/state.js')).state.tick); await p.waitForTimeout(2500); ok(await p.evaluate(async () => (await import('/src/state.js')).state.tick) > d1, 'hra pod novinami běží dál');
      // rychlý sled roků (×4): nic se nehromadí a otevřené noviny se nepřepnou
      await newYear(p, 1948); await newYear(p, 1949); await p.waitForTimeout(300); ok(/1947/.test(await p.textContent('#nw h1 + div')), 'otevřené noviny se samy nepřepnou');
      ok(await p.locator('#nw .paper').count() === 1 && await p.locator('#nt .nto').count() === 1, 'jen jedny noviny a jedno upozornění'); await p.click('#nw .ok'); ok(!(await vis(p, 'nw')), 'tlačítko Zavřít'); await p.click('#nt .ntx'); ok(!(await vis(p, 'nt')), 'upozornění jde skrýt');
      // Nastavení: tři hodnoty, uloží se
      await p.click('#mn'); await p.click('#menu button:has-text("Nastavení")'); await p.click('#set [data-g=hra]'); ok(await p.textContent('#set [data-s=news] .on') === 'Upozornit', 'výchozí volba v Nastavení'); ok(await setting(p, 'hra', 'news', 'Vypnuto') === 'Vypnuto', 'volba vypnuto');
      const leave = async () => { await closeSet(p); await p.click('#menu button:has-text("Pokračovat")'); };
      await leave(); await newYear(p, 1951); await p.waitForTimeout(300); ok(!(await vis(p, 'nt')) && !(await vis(p, 'nw')) && /556\.0/.test(await p.textContent('#i')), 'vypnuto: jen hláška dole i s novou lokomotivou');
      await p.click('#mn'); await p.click('#menu button:has-text("Nastavení")'); ok(await setting(p, 'hra', 'news', 'Ukázat') === 'Ukázat', 'volba vždy ukázat'); ok(await p.evaluate(() => JSON.parse(localStorage.getItem('bohemian-transport-settings')).news) === 'full', 'volba se uloží');
      await leave(); await newYear(p, 1958); await p.waitForTimeout(400); ok(await vis(p, 'nw') && /1958/.test(await p.textContent('#nw h1 + div')), 'vždy ukázat: noviny se otevřou samy'); await p.keyboard.press('Escape'); ok(!(await vis(p, 'nw')), 'Escape zavírá');
      // archiv: od začátku hry do dneška
      await setYear(p, 1960); await p.click('#mn'); await p.click('#menu button:has-text("Archiv novin")'); await p.waitForTimeout(300);
      ok(await p.locator('#nw option').count() === 43 && /1960/.test(await p.textContent('#nw h1 + div')), 'archiv 1918–1960, otevře se poslední rok'); ok(await p.locator('#nw .nbar button').nth(1).isDisabled(), 'dopředu to nejde');
      await p.locator('#nw .nbar button').first().click(); ok(/1959/.test(await p.textContent('#nw h1 + div')), 'listování zpět'); await p.selectOption('#nw select', '1918'); await p.waitForTimeout(200); ok(/28\. října/.test(await p.textContent('#nw')), 'výběr roku'); ok(await p.locator('#nw .nbar button').first().isDisabled(), 'před začátek hry to nejde');
      await p.click('#nw .ok'); ok(await vis(p, 'menu'), 'po zavření archivu zůstane nabídka hry'); await p.click('#menu button:has-text("Pokračovat")');
      // po roce 2027 (maglev) nejsou události ani nové stroje: nic se neukáže a archiv končí rokem 2027
      await newYear(p, 2030); await p.waitForTimeout(300); ok(!(await vis(p, 'nw')) && !(await vis(p, 'nt')), 'rok 2030: nic'); await p.evaluate(async () => (await import('/src/newspaper.js')).openNews()); ok(/2027/.test(await p.textContent('#nw h1 + div')), 'archiv v roce 2030 končí rokem 2027');
    }
    await p.close();
  }
  ok(!errs.length, 'chyby v konzoli: ' + errs.join('; '));
  console.log(bad ? 'CHYBA: ' + bad + ' problémů' : 'OK: noviny'); await b.close(); process.exit(bad ? 1 : 0);
})();
