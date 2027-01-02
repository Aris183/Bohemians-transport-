// Příběh, kapitoly 5 a 6 (svoboda.js): start z menu, úvod, úkoly, zprávy, uložení, závěr, auta z garáže.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-kapitola56.js [složka na snímky]
const { chromium } = require('playwright'); const OUT = process.argv[2], bad = [], ok = (v, t, i) => { console.log(v ? 'ok   ' : 'CHYBA', t, i === undefined ? '' : JSON.stringify(i)); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [ch, y, start, gift, news] of [[5, 1989, '17. 11. 1989', 'skoda_octavia', '17. listopad'], [6, 2004, '1. 5. 2004', 'bohemia_elektro', 'Jsme v Unii']]) {
    const c = await b.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true }), p = await c.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => bad.push('chyba: ' + e.message)); const shot = q => OUT && p.screenshot({ path: OUT + '/k' + ch + '-' + q + '.png' });
    const fits = () => p.evaluate(() => { const w = document.querySelector('#ov .win'), r = w.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && w.scrollWidth <= w.clientWidth + 1; });
    await p.goto('http://localhost:8765/?nova'); await p.evaluate(() => localStorage.setItem('bohemian-transport-pribeh', '[1,2,3,4,5]')); await p.locator('button', { hasText: 'Příběh' }).click();
    const btn = p.locator('#menu button', { hasText: y + ' –' }); await btn.scrollIntoViewIfNeeded(); await shot('menu'); await btn.click();
    await p.waitForFunction(() => window.SVET && [...document.querySelectorAll('button')].some(q => q.textContent.includes('Začít hrát')));
    await p.evaluate(async () => { [...document.querySelectorAll('button')].find(q => q.textContent.includes('Začít hrát')).click(); const M = n => import('/src/' + n + '.js'); Object.assign(window, { S: SVET.state, St: await M('story'), Va: await M('valka'), Sv: await M('saves') }); });
    await p.waitForSelector('.front'); await p.waitForTimeout(600); await shot('uvod'); const at = await p.evaluate(() => [S.paused, St.chapter(), St.dateText(S.day)]); ok(await fits() && at[0] && at[1] === ch && at[2] === start, 'úvod kapitoly ' + ch, at);
    await p.locator('button', { hasText: 'Ukaž mi první' }).tap(); await p.waitForTimeout(300); ok(await fits(), 'úkoly se vejdou');
    const d = await p.evaluate(([y]) => {
      const o = {}, go = (...a) => { S.day = Va.dayAt(...a); St.storyDaily(); }; document.getElementById('ov').hidden || document.querySelector('#ov .x, #ov .main').click();
      o.in = St.inGame().length; St.storyDaily(); o.news = S.firm.story['said' + S.firm.story.ch];
      go(y === 1989 ? 2002 : 2020, 9, 1); o.now = St.activeTasks().map(t => t.id); o.texts = St.inGame().map(t => t.ask()).filter(q => /undefined|NaN/.test(q) || q.length > 175); o.prog = St.inGame().map(t => St.progress(t).part).filter(n => !(n >= 0)).length;
      const text = Sv.gameText(), was = JSON.stringify(S.firm.story); S.firm.story = { done: [] }; o.save = [Sv.loadText(text), JSON.stringify(S.firm.story) === was];
      for (const t of St.inGame().slice()) if (!S.firm.story.done.includes(t.id)) St.skipTask(t); go(y === 1989 ? 2003 : 2026, 12, 30); o.end = [St.chapterEnd(), St.gift()]; document.getElementById('ov').hidden || document.querySelector('#ov .x, #ov .main').click(); St.events.length = 0; S.paused = false; return o;
    }, [y]);
    ok(d.in >= 7, 'úkoly na mapě', d.in); ok(d.news >= 1, 'první zpráva (' + news + ') se ohlásila', d.news); ok(d.now.length > 0, 'nabídnuté úkoly', d.now); ok(!d.texts.length && !d.prog, 'zadání a postup', d.texts); ok(d.save[0] === null && d.save[1], 'uložení a načtení', d.save); ok(d.end[0] && d.end[1] === gift, 'konec kapitoly', d.end);
    await p.waitForSelector('.front'); await p.waitForTimeout(600); await shot('konec'); ok(await fits(), 'závěr se vejde');
    await c.close();
  }
  ok(!bad.some(q => q.startsWith('chyba:')), 'bez chyb v konzoli', bad.filter(q => q.startsWith('chyba:'))); await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: kapitoly 5 a 6'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('CHYBA', e.message.slice(0, 500)); process.exit(1); });
