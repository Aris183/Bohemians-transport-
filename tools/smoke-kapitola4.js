// Příběh, kapitola 4 Sídliště a dálnice (sidliste.js): start z menu, úvod, úkoly, materiál, zprávy, uložení, závěr a Tatra 613.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-kapitola4.js [složka na snímky]
const { chromium } = require('playwright'); const OUT = process.argv[2], bad = [], ok = (v, t, i) => { console.log(v ? 'ok   ' : 'CHYBA', t, i === undefined ? '' : JSON.stringify(i)); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true })).newPage(); p.setDefaultTimeout(120000);
  p.on('pageerror', e => bad.push('chyba: ' + e.message)); const shot = q => OUT && p.screenshot({ path: OUT + '/k4-' + q + '.png' });
  const fits = () => p.evaluate(() => { const w = document.querySelector('#ov .win'), r = w.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && w.scrollWidth <= w.clientWidth + 1; });
  await p.goto('http://localhost:8765/?nova'); await p.evaluate(() => localStorage.setItem('bohemian-transport-pribeh', '[3]')); await p.locator('button', { hasText: 'Příběh' }).click();
  ok(await p.evaluate(() => { const r = document.querySelector('#menu .panel').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'nabídka čtyř období se vejde'); await shot('menu'); await p.locator('button', { hasText: '1988' }).click();
  await p.waitForFunction(() => window.SVET && [...document.querySelectorAll('button')].some(q => q.textContent.includes('Začít hrát')));
  await p.evaluate(async () => { [...document.querySelectorAll('button')].find(q => q.textContent.includes('Začít hrát')).click(); const M = n => import('/src/' + n + '.js'); Object.assign(window, { S: SVET.state, St: await M('story'), Va: await M('valka'), Gr: await M('growth'), Sv: await M('saves'), Ta: await M('tally') }); });
  await p.waitForSelector('.front'); await p.waitForTimeout(600); await shot('uvod'); ok(await fits() && await p.evaluate(() => S.paused && St.chapter() === 4 && S.startYear === 1969 && St.dateText(S.day) === '1. 1. 1969'), 'úvod kapitoly 4');
  await p.locator('button', { hasText: 'Ukaž mi první' }).tap(); await p.waitForTimeout(300); await shot('ukoly'); ok(await fits(), 'úkoly se vejdou');
  const d = await p.evaluate(() => {
    const o = {}, one = id => St.activeTasks().find(t => t.id === id), go = (...a) => { S.day = Va.dayAt(...a); St.storyDaily(); };
    o.all = St.allTasks().filter(t => ['jizni', 'd1', 'metro', 'kostel', 'plyn', 'dukovany', 'spoje', 'dratky', 'temelin', 'flotila'].includes(t.id)).length; o.in = St.inGame().length;
    go(1969, 1, 3); o.none = St.activeTasks().map(t => t.id); St.events.length = 0; go(1971, 7, 12); o.news = St.events.filter(e => e.head).map(e => e.head); o.first = St.activeTasks().map(t => t.id);
    const P = S.towns.find(t => t.name === 'Praha'); for (const [g, n] of [['bricks', 150], ['planks', 60], ['goods', 60]]) Gr.noteTown(P.id, g, n); const m0 = S.money; St.storyDaily(); o.jizni = [S.firm.story.done.includes('jizni'), S.money > m0];
    o.texts = St.inGame().map(t => t.ask()).filter(q => /undefined|NaN/.test(q) || q.length > 175);
    const text = Sv.gameText(), was = JSON.stringify(S.firm.story); S.firm.story = { done: [] }; o.save = [Sv.loadText(text), JSON.stringify(S.firm.story) === was];
    go(1978, 1, 2); for (const t of St.inGame().slice()) if (!S.firm.story.done.includes(t.id)) St.skipTask(t); go(1988, 12, 30); o.end = [St.chapterEnd(), St.gift()]; document.getElementById('ov').hidden || document.querySelector('#ov .x, #ov .main').click(); St.events.length = 0; S.paused = false; return o;
  });
  ok(d.all === 10 && d.in >= 9, 'deset úkolů, na mapě aspoň devět', [d.all, d.in]); ok(d.news.includes('První dálnice') && d.first.includes('jizni'), 'zprávy a první úkoly', [d.news, d.first]);
  ok(d.jizni[0] && d.jizni[1], 'materiál do Prahy splní úkol', d.jizni); ok(!d.texts.length, 'zadání jsou celá a krátká', d.texts); ok(d.save[0] === null && d.save[1], 'uložení a načtení', d.save); ok(d.end[0] && d.end[1] === 'tatra_613', 'konec kapitoly', d.end);
  await p.waitForSelector('.front'); await p.waitForTimeout(600); await shot('konec'); ok(await fits(), 'závěr se vejde');
  const car = await p.evaluate(async () => { const { CAR_MODELS } = await import('/lab/models/cars3d.js'), T = await import('/lab/vendor/three.min.js'), g = CAR_MODELS.tatra_613.make(), q = new T.Box3().setFromObject(g.isObject3D ? g : new T.Mesh(g)); return [q.max.x - q.min.x, q.max.y, q.max.z - q.min.z].map(n => +n.toFixed(2)); }).catch(e => String(e.message).slice(0, 200));
  console.log('Tatra 613 rozměry', JSON.stringify(car)); ok(!bad.some(q => q.startsWith('chyba:')), 'bez chyb v konzoli', bad.filter(q => q.startsWith('chyba:')));
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: kapitola 4'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('CHYBA', e.message.slice(0, 500)); process.exit(1); });
