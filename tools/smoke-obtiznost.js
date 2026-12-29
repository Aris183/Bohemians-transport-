// Obtížnost (difficulty.js): každá úroveň zvolená v Nové hře 3D světa dá správné peníze, úrok a bankrot; výchozí je Střední, uloží se a hra bez údaje zůstává Těžká.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-obtiznost.js [složka na snímky]
const { chromium } = require('playwright'); const OUT = process.argv[2], bad = [], ok = (v, t, x) => { console.log(v ? 'ok   ' : 'CHYBA', t, x === undefined ? '' : JSON.stringify(x)); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 800, height: 360 }, hasTouch: true }); p.on('pageerror', e => ok(false, 'chyba stránky: ' + e.message));
  p.setDefaultTimeout(20000); await p.addInitScript(() => { try { sessionStorage.setItem('bt-uvod', 1); } catch (e) { /* prázdná stránka */ } });
  const go = async t => { await p.locator('#menu button', { hasText: t }).first().click(); await p.waitForTimeout(80); };
  for (const [key, name, money, rate, red] of [['mid', null, 25000, 200, 6], ['easy', /^Lehká$/, 50000, 100, 12], ['hard', /^Těžká$/, 25000, 400, 2]]) {
    await p.goto('http://localhost:8765/'); await p.waitForSelector('#menu button'); await go('Nová hra'); await go('Volná hra'); await go(/^256 × 256/); if (name) await go(name);
    const w = await p.evaluate(() => { const s = document.querySelector('#menu .setup'); return [[...s.querySelectorAll('tr')].find(t => /^Obtížnost/.test(t.textContent)).querySelector('small').textContent, s.scrollWidth <= s.clientWidth + 1]; }); ok(w[0].replace(/\s/g, '').includes(money + 'korunami') && w[0].includes('po ' + red + ' měs') && w[1], key + ': popis v okně', w); if (OUT) await p.screenshot({ path: OUT + '/obt-' + key + '.png' });
    await go('Začít hru'); await p.waitForURL('**/lab/svet.html'); await p.waitForFunction(() => window.SVET && SVET.state.map.length === 256 && SVET.view.ready, null, { timeout: 60000 });
    const r = await p.evaluate(async () => { const E = await import('/src/economy.js'), Sv = await import('/src/saves.js'), S = SVET.state, o = {}; S.paused = true; o.diff = S.diff; o.money = S.money; S.loan = 20000; o.rate = E.monthlyInterest(); S.money = -5; S.redMonths = 0; o.red = 0; S.notice = null; while (!S.bankrupt && o.red < 30) { E.checkBankruptcy(); o.red++; if (o.red === 1) o.note = S.notice; } S.bankrupt = false; S.redMonths = 0;
      const t = Sv.gameText(); S.diff = 'x'; o.err = Sv.loadText(t); o.back = S.diff; const d = JSON.parse(t); delete d.diff; Sv.loadText(JSON.stringify(d)); o.old = S.diff; d.diff = 'constructor'; Sv.loadText(JSON.stringify(d)); o.odd = S.diff; return o; });
    ok(r.diff === key && r.money === money && r.rate === rate && r.red === red, key + ': peníze, úrok, bankrot', r); ok(!r.err && r.back === key && r.old === 'hard' && r.odd === 'hard', key + ': uložení'); ok(r.note.includes('ještě ' + (red - 1) + ' měs'), key + ': varování', r.note);
  }
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: obtížnost'); process.exit(bad.length ? 1 : 0);
})();
