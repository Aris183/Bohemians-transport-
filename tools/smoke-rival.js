// Konkurence (rivals.js, rivalui.js): ekonomika firem, vypnutá konkurence nic nemění, ubírání a vytlačení, podíly po 10 %, žádný výdělek bez rizika, krach, uložení a načtení, determinismus, panel.
// Použití: python3 -m http.server 8765 &, pak NODE_PATH=$(npm root -g) node tools/smoke-rival.js   (SHOTDIR=/složka/ uloží snímky panelu)
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/', SHOTDIR = process.env.SHOTDIR;
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('CHYBA:', m); } };
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (width, height) => { const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true })).newPage(); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); await p.goto(URL + '?2d'); await p.waitForTimeout(400); return p; };
  const p = await open(844, 390);
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), S = await im('state'), s = S.state, C = await im('config'), G = await im('generation'), R = await im('rivals'), E = await im('economy'), V = await im('saves'), P = await im('passengers');
    const out = [], ok = (c, m) => { if (!c) out.push(m); }; s.paused = true;
    const world = (lv, seed) => { C.setMapSize(128); S.resetGame(); G.generateWorld(seed, 'flat', 'mid'); s.towns.forEach(t => { t.pop *= 3; }); R.initRivals(lv); if (s.rivals) s.rivals.paper = true; };   // jen odhad bez jízd, skutečné autobusy zkouší smoke-souper.js
    const month = () => { for (let i = 0; i < 30; i++) { s.day++; R.rivalsDaily(); } E.syncPrices(); R.rivalsMonthly(); }, finite = o => JSON.stringify(o, (k, v) => typeof v === 'number' && !Number.isFinite(v) ? 'NEČÍSLO' : v);
    // vypnutá konkurence: nic se nepočítá a náhoda hry se neposune
    world('off', 3); ok(s.rivals === null && !R.rivalsOn() && R.cutOf(1, 2) === 0 && R.firmNews(1919).length === 0, 'vypnutá konkurence něco dělá'); R.rivalsMonthly(); ok(R.whyNotSellOwn(), 'bez konkurence jde prodat podíl');
    // determinismus: stejné semínko = stejný vývoj
    const run = (lv, seed, n) => { world(lv, seed); for (let i = 0; i < n; i++) month(); return JSON.stringify(s.rivals); };
    ok(run('hard', 11, 240) === run('hard', 11, 240), 'stejné semínko dalo jiný vývoj'); ok(run('hard', 11, 240) !== run('hard', 29, 240), 'jiné semínko dalo stejný vývoj');
    // 50 let na 4 mapách a dvou obtížnostech: čísla, limity, růst i pád
    let crash = 0, down = 0, up = 0, founded = 0;
    for (const lv of ['calm', 'hard']) for (const seed of [3, 11, 60, 71]) {
      world(lv, seed); const L = R.RIVAL_LEVELS[lv]; let old = {};
      for (let m = 0; m < 600; m++) { month();
        s.rivals.firms.forEach(f => { ok(f.lines.length <= L.lines && f.lines.every(l => l.cars.length >= 1 && l.cars.length <= L.cars && l.share >= 0 && l.share <= 1), 'překročený limit linek ' + lv); const v = R.rivalValue(f); if (m % 60 === 0) { if (old[f.id] != null) v > old[f.id] ? up++ : down++; old[f.id] = v; } });
        ok(s.rivals.firms.length <= L.firms, 'příliš mnoho firem'); if (m === 22 && lv === 'calm') ok(!s.rivals.firms.length, 'klidná konkurence začala dřív než po dvou letech'); }
      ok(!finite(s.rivals).includes('NEČÍSLO'), 'v konkurenci není číslo'); founded += s.rivals.nextId - 1; crash += s.rivals.nextId - 1 - s.rivals.firms.length;
    }
    ok(crash > 0 && founded > 12 && up > 5 && down > 5, 'firmy neroste/nepadají: krachů ' + crash + ', vzniklo ' + founded + ', nahoru ' + up + ', dolů ' + down);
    // podíly
    world('calm', 3); while (!s.rivals.firms.length || !s.rivals.firms[0].lines.length) month(); const f = s.rivals.firms[0]; for (let i = 0; i < 12; i++) month();
    s.money = 1e7; let m0 = s.money, prev = 0, value = R.rivalValue(f);
    for (let i = 1; i <= 9; i++) { const pr = R.buyPrice(f); ok(pr > prev, 'další podíl nezdražil'); prev = pr; R.buyStake(f.id); ok(f.pct === i * 10 && R.controlled(f) === (i > 5), 'podíl ' + f.pct); }
    ok(R.operProfit({ pax: 1000, airport: -400 }) === 600, 'údržba letišť se nepočítá do zisku a hodnoty firmy'); ok(R.rivalValue(f) === value, 'nákup změnil hodnotu firmy'); for (let i = 0; i < 9; i++) R.sellStake(f.id); ok(f.pct === 0 && s.money < m0, 'nákup a prodej podílů vydělal ' + (s.money - m0));
    let worst = -1e9; for (const [money, loan] of [[0, 0], [-20000, 0], [-3000, 20000], [40000, 0], [500, 0]]) for (const from of [0, 5, 9]) {   // převzetí se nesmí vyplatit hned
      const keep = JSON.stringify(s.rivals); let g = s.rivals.firms[0]; g.money = money; g.loan = loan; for (let i = 0; i < from; i++) { R.buyStake(g.id); } for (let i = 0; i < from; i++) R.sellStake(g.id); m0 = s.money; for (let i = 0; i < 10; i++) R.buyStake(g.id); worst = Math.max(worst, s.money - m0); ok(!s.rivals.firms.length, 'po 100 % firma nezanikla'); s.rivals = JSON.parse(keep); }
    ok(worst < 0, 'okamžité převzetí vydělalo ' + worst);
    const g = s.rivals.firms[0]; g.crisis = 0; g.mood = 1; g.money = 20000; g.loan = 0; for (let i = 0; i < 4; i++) R.buyStake(g.id); s.fin.cur = {}; m0 = s.money; month(); if (s.rivals.firms.includes(g) && g.div) ok(s.fin.cur.divIn === g.div && s.money === m0 + g.div, 'dividenda nesedí');
    s.money = 10; ok(/nemáš dost/.test(R.buyStake(g.id)) && g.pct === 40, 'podíl šel koupit bez peněz');
    // vlastní firma: jen v nouzi, nejvýš 40 %, zpětný odkup je vždy dražší
    s.money = 50000; s.loan = 0; ok(R.whyNotSellOwn(), 'podíl vlastní firmy jde prodat bez nouze'); s.fin.total.build = -100000; s.fin.hist = [{ pax: 2000, run: -800 }]; s.money = -500; s.loan = 60000; const start = s.money, got = [];
    ok(R.ownPrice() > 0, 'zadlužená firma se stavbami nemá cenu'); for (let i = 0; i < 6; i++) { const a = s.money; R.sellOwn(g.id); got.push(s.money - a); if (s.money > 0) s.money = -500; } ok(R.ownSold() === 40 && got[3] > 0 && got[4] === 0 && got[5] === 0, 'prodalo se ' + R.ownSold() + ' %: ' + got);
    s.fin.cur = { pax: 1000 }; m0 = s.money; const mine = R.firmById(g.id); month(); ok(s.fin.cur.divOut === -200, 'konkurence má dostat 20 % zisku, dostala ' + s.fin.cur.divOut);
    s.fin.hist = []; s.fin.total = {}; s.money = 1e6; s.loan = 0; let paid = 0; for (let i = 0; i < 4; i++) { const a = s.money; R.buyBack(); paid += a - s.money; } ok(R.ownSold() === 0 && paid > got.reduce((a, b) => a + b, 0), 'odkup vyšel levněji než prodej');
    // zaniklá firma: podíl hráčovy firmy přejde na banku a jde odkoupit
    if (!s.rivals.firms.length) R.foundFirm(); s.money = -500; s.loan = 60000; s.fin.total = { build: -100000 }; const h = s.rivals.firms.find(q => q.pct <= 50); ok(h, 'není komu prodat'); if (h) { R.sellOwn(h.id); h.money = -1e7; h.loan = 1e6; h.lines = []; month(); month(); month(); ok(!R.firmById(h.id) && s.rivals.sold[0].id === 0 && R.ownerName(0) === 'bankovní dům', 'krach firmy nepřevedl podíl na banku'); ok(s.rivals.news.some(n => n.t.includes('zkrachovala')), 'krach není v novinách'); s.money = 1e6; R.buyBack(); ok(R.ownSold() === 0, 'podíl od banky nejde odkoupit'); }
    // uložení, načtení a převod starší hry
    const before = JSON.stringify(s.rivals), slot = 3, K = 'bohemian-transport-save-3'; V.saveGame(slot); s.rivals = null; ok(V.loadGame(slot) === null && JSON.stringify(s.rivals) === before, 'konkurence se neuložila'); ok(V.loadText(V.gameText()) === null && JSON.stringify(s.rivals) === before, 'konkurence neprošla souborem');
    const d = JSON.parse(localStorage.getItem(K)); d.version = 49; delete d.rivals; localStorage.setItem(K, JSON.stringify(d)); ok(V.loadGame(slot) === null && s.rivals === null, 'starší hra se nenačte bez konkurence'); localStorage.removeItem(K);
    return { out: [...new Set(out)], info: 'založeno ' + founded + ', zaniklo ' + crash + ', převzetí hned: ' + worst + ' Kč' };
  });
  r.out.forEach(m => ok(false, m)); console.log(r.info);
  // hra: jízda na lince konkurence, vytlačení dobrou obsluhou a ubírání při špatné
  const go = async (q, t) => { await q.evaluate(t => [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)).click(), t); await q.waitForTimeout(200); };
  await p.reload(); await p.waitForTimeout(400); await go(p, 'Nová hra'); await go(p, 'Volná hra'); ok((await p.locator('#menu .setup tr', { hasText: 'Konkurence' }).locator('.on').textContent()) === 'Vypnutá', 'v Nové hře chybí volba'); await go(p, 'Klidná');
  await go(p, 'Začít'); ok(await p.evaluate(async () => (await import('/src/state.js')).state.rivals.level === 'calm'), 'nová hra nezačala s konkurencí');
  await p.click('#mn'); await go(p, 'Hlavní menu'); await go(p, 'Nová hra'); await go(p, 'Testovací'); await go(p, 'Spustit'); await p.waitForTimeout(700);
  const t = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), { state: s } = await im('state'), R = await im('rivals'), T = await im('trucks'), P = await im('passengers'), out = {}; s.paused = true;
    s.rivals.paper = true;   // tady se nejezdí, výsledek linek je odhad
    s.trucks = s.trucks.filter(k => !k.co && !k.heli && !k.air && !k.ship && !(k.type === 'bus' && k.orders.length > 2));   // vrtulník, loď a autobusy se společnou trasou by mezi městy 2 a 3 dělaly obsluhu
    const f = s.rivals.firms[0], stop = id => s.stations.find(q => q.kind === 'pax' && !q.air && P.catchment(q.x, q.y, 1, 1).town === id), a = stop(1), c = stop(2);
    out.lines = f.lines.filter(l => !l.cargo).length; const share = () => (f.lines.find(l => l.a === 1 && l.b === 2) || { share: 0 }).share;
    T.buyBus(s.depots.find(d => !d.rail && !d.air)); const k = s.trucks[s.trucks.length - 1]; k.orders = [{ id: a.id }, { id: c.id }];
    const play = good => { for (let i = 0; i < 60; i++) { P.dailyPassengers(); if (good) { a.pax = {}; c.pax = {}; } } s.day += 30; R.rivalsMonthly(); f.crisis = 0; f.mood = 1; f.money = Math.max(f.money, 30000); };   // good = všichni hned odjedou, jinak nikdo
    for (let i = 0; i < 14; i++) play(false); out.badCut = R.cutOf(1, 2); out.stop = R.rivalStopLine(a).length; out.town = R.rivalTownLines(s.towns[0]).length;
    for (let i = 0; i < 20; i++) play(true); out.goodCut = R.cutOf(1, 2); out.left = !f.lines.some(l => l.a === 1 && l.b === 2); out.other = f.lines.some(l => l.a === 2 && l.b === 3); return out;
  });
  ok(t.lines === 2, 'v Testovacím světě nemá firma dvě linky'); ok(t.badCut > 0.1 && t.badCut <= 0.25 && t.stop && t.town, 'při špatné obsluze konkurence nebere: ' + JSON.stringify(t)); ok(t.goodCut === 0 && t.left && t.other, 'dobrá obsluha konkurenci nevytlačila: ' + JSON.stringify(t));
  // obrazovka bankrotu: prodej podílu firmu zachrání
  await p.evaluate(async () => { const { state: s } = await import('/src/state.js'), M = await import('/src/menu.js'); s.money = -500; s.loan = 80000; s.bankrupt = true; M.showBankrupt(); }); await go(p, 'Prodat 10 %');
  ok(await p.evaluate(async () => { const { state: s } = await import('/src/state.js'); return s.money > 0 && !s.bankrupt && s.rivals.sold.length === 1 && document.getElementById('menu').style.display === 'none'; }), 'prodej podílu při bankrotu firmu nezachránil');
  // panel a noviny
  for (const [w, h] of [[740, 320], [844, 390], [390, 844], [1280, 720]]) {
    const q = await open(w, h), tag = w + '×' + h + ' '; if (w < h) for (const ms of [0, 2300]) { await q.waitForTimeout(ms); await q.click('#rp', { timeout: 3000 }).catch(() => {}); }
    await go(q, 'Nová hra'); await go(q, 'Testovací'); await go(q, 'Spustit'); await q.waitForTimeout(700); await q.evaluate(async () => { (await import('/src/state.js')).state.paused = true; });
    await q.locator('#bar button', { hasText: 'Přehled' }).tap(); await q.locator('#fp .tabs button', { hasText: 'Konkurence' }).tap();
    const m = await q.evaluate(() => { const p = document.getElementById('fp'); return { wide: p.scrollWidth > p.clientWidth + 1, out: [...p.querySelectorAll('button')].some(e => e.getBoundingClientRect().right > p.getBoundingClientRect().right), t: p.textContent }; });
    ok(!m.wide && !m.out, tag + 'panel přetéká do šířky'); ok(/Modrá linka/.test(m.t) && !/undefined|NaN/.test(m.t), tag + 'panel: ' + m.t.slice(0, 200)); if (SHOTDIR) await q.screenshot({ path: SHOTDIR + 'rival-' + w + '.png' });
    await q.evaluate(async () => { const { state: s } = await import('/src/state.js'); s.money = 900000; s.hudDirty = true; });
    for (let i = 1; i <= 6; i++) { await q.locator('#fp .rv button', { hasText: '+10 %' }).first().tap(); } ok(/Tvůj podíl: 60 % \(rozhoduješ/.test(await q.locator('#fp').textContent()), tag + 'nákup z panelu nefunguje'); await q.locator('#fp .rv button', { hasText: '−10 %' }).first().tap(); ok(/Tvůj podíl: 50 %/.test(await q.locator('#fp').textContent()), tag + 'prodej z panelu nefunguje');
    await q.evaluate(async () => { const { state: s } = await import('/src/state.js'), R = await import('/src/rivals.js'); s.money = -2000; s.loan = 80000; for (let i = 0; i < 1; i++) R.sellStake(s.rivals.firms[0].id); s.money = -2000; }); await q.locator('#fp .tabs button', { hasText: 'Konkurence' }).tap();
    await q.locator('#fp .rv').last().locator('button').tap(); ok(/patří ti 100 %/.test(await q.locator('#fp').textContent()), tag + 'podíl vlastní firmy se prodal prvním klepnutím'); await q.locator('#fp .rv').last().locator('button', { hasText: 'Opravdu' }).tap(); ok(/patří ti 90 %/.test(await q.locator('#fp').textContent()), tag + 'prodej vlastního podílu nefunguje');
    if (SHOTDIR) { await q.evaluate(() => { const e = [...document.querySelectorAll('#fp .rv')].pop(); e.scrollIntoView({ block: 'center' }); }); await q.screenshot({ path: SHOTDIR + 'rival-own-' + w + '.png' }); }
    if (w === 844 || w === 740) for (const y of [1919, 1955, 1975, 1995, 2010]) {   // noviny s rubrikou o firmách se vejdou bez posouvání
      const n = await q.evaluate(async y => { const { state: s } = await import('/src/state.js'), N = await import('/src/newspaper.js'); s.startYear = 1918; s.day = (y - 1918) * 360; const f = s.rivals.firms[0].name; s.rivals.news = [1, 2, 3].map(i => ({ y: y - 1, n: f, t: 'nová autobusová linka Alfov – Betov.' })); await N.openNews(y); const e = document.querySelector('#nw .paper'), t = e.textContent; const r = { over: e.scrollHeight - e.clientHeight, has: t.includes('Z dopravních firem') }; return r; }, y);
      ok(n.has, tag + y + ': v novinách chybí firmy'); if (w === 844) ok(n.over <= 1, tag + y + ': noviny se musí posouvat o ' + n.over); if (SHOTDIR) await q.screenshot({ path: SHOTDIR + 'rival-news-' + w + '-' + y + '.png' }); await q.evaluate(async () => (await import('/src/newspaper.js')).closeNews());
    }
    await q.close();
  }
  // 3D svět otevře kopii uložené hry s konkurencí a běží v ní i měsíc hospodaření
  { const g = await (await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })).newPage({ viewport: { width: 844, height: 390 } }); await g.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); g.on('pageerror', e => errs.push('3D: ' + e.message));
    await g.goto(URL + '?2d'); await g.waitForTimeout(400); await go(g, 'Nová hra'); await go(g, 'Testovací'); await go(g, 'Spustit'); await g.waitForTimeout(800); const was = await g.evaluate(async () => { const { state: s } = await import('/src/state.js'); s.paused = true; s.rivals.firms[0].name = 'Zkušební'; (await import('/src/saves.js')).saveGame(1); return localStorage.getItem('bohemian-transport-save-1'); });
    const click = t => g.evaluate(t => { const q = [...document.querySelectorAll('button')].find(x => x.offsetParent && !x.disabled && x.textContent.includes(t)); if (q) q.click(); return !!q; }, t), ready = () => g.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 60000 });
    await g.goto(URL + '?hry'); await g.waitForTimeout(400); ok(await click('2D Pozice 1'), 'seznam her 2D hru nenabízí'); await g.waitForTimeout(200); ok(await click('Otevřít kopii'), '3D svět hru nenabízí'); await g.waitForURL('**/lab/svet.html*'); await g.waitForTimeout(800); await ready();
    const o = await g.evaluate(async () => { const s = SVET.state, R = await import('/src/rivals.js'), E = await import('/src/economy.js'); const f = s.rivals && s.rivals.firms[0], n = f && f.months; if (f) { s.day += 30; E.chargeRunningCosts(); } return { name: f && f.name, month: f && f.months === n + 1, v: f && Number.isFinite(R.rivalValue(f)) && Number.isFinite(R.playerValue()), same: localStorage.getItem('bohemian-transport-save-1') }; });
    ok(o.name === 'Zkušební' && o.month && o.v, '3D svět neotevřel hru s konkurencí: ' + o.name); ok(o.same === was, '3D svět změnil původní uložení'); await g.context().browser().close(); }
  ok(!errs.length, 'chyby v konzoli: ' + errs.join('; ')); console.log(bad ? 'CHYB: ' + bad : 'OK: konkurence'); await b.close(); process.exit(bad ? 1 : 0);
})();
