// Kontrola prodeje přebytečné elektřiny sousedům (hraniční rozvodna, power.js). Nepovinný argument = cesta ke snímku.
const { chromium } = require('playwright');
const shot = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: shot ? 2 : 1 })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), { state } = await im('state'), T = await im('trucks'), L = await im('gameLoop'), U = await im('buildings'), S = await im('saves'), W = await im('power'), E = await im('production'), { B, COST, EXPORT, POWER, MWH_PER_COAL, RATE } = await im('config'), log = (await im('testworld')).lastLog;
    const out = {}, clean = s => String(s).replace(/<[^>]+>/g, ''), ok = (n, v, info) => { out[n] = [!!v, info]; }, N = state.map.length, near = (a, c, d = 0.6) => Math.abs(a - c) < d;
    state.startYear = 1990; state.money = 1e7; state.speedIndex = 0; state.trucks.forEach(k => { k.out = false; k.path = []; });
    ok('testovaci svet ma rozvodny', state.exports.length === 2 && log.filter(l => /rozvodn/.test(l[0])).every(l => /postaven/.test(l[1])), log.filter(l => /rozvodn/.test(l[0])).map(l => clean(l[1])));
    // čistý stůl: bez měníren, vedení a rozvoden; plná elektrárna
    [...state.subs, ...state.exports].forEach(s => U.demolish({ x: s.x, y: s.y })); for (const row of state.pline) row.fill(0); W.touchPower();
    ok('bourani rozvodny', !state.exports.length && !state.bld.flat().includes(B.EXPORT));
    const plant = state.inds.power[0], edge = { x: plant.x, y: plant.y }, hours = (n, coal) => { for (let i = 0; i < n; i++) { plant.coal = coal; E.dailyProduction(); for (let j = 0; j < 20; j++) L.simStep(); state.trucks.forEach(q => { q.cond = 100; q.broken = 0; }); } };
    // jen okraj mapy; klepnutí poblíž okraje posune náhled
    ok('uprostred mapy nejde', !U.canPlace('exportSub', 40, 45).ok, clean(U.canPlace('exportSub', 40, 45).msg)); state.mode = 'exportSub';
    U.startGhost('exportSub', { x: 40, y: 45 }); ok('uprostred se neposune', state.ghost.x === 40 && /okraje/.test(clean(U.confirmGhost()))); U.cancelGhost();
    const put = (x, y) => { state.mode = 'exportSub'; U.startGhost('exportSub', { x, y }); const g = { ...state.ghost }, m0 = state.money, m = clean(U.confirmGhost()); return { x: g.x, y: g.y, m, cost: m0 - state.money }; };
    const e1 = put(52, N - 5); ok('stavba na okraji', e1.y === N - 1 && e1.cost === COST.exportSub && /spoj s elektrárnou/.test(e1.m), e1);
    const sides = [[2, 40], [40, 2], [20, N - 3], [70, N - 3], [N - 3, 70], [N - 3, 20]].map(([x, y]) => { const g = put(x, y), n = W.neighbour(g.x, g.y); state.startYear = 2000; const n2 = W.neighbour(g.x, g.y); state.startYear = 1990; U.demolish({ x: g.x, y: g.y }); return n + '/' + n2; }); ok('sousede podle stran', sides.join() === 'NDR/Německo,Polsko/Polsko,NSR/Německo,Rakousko/Rakousko,Rakousko/Rakousko,soused na východě/Slovensko', sides);
    const line = clean(U.commitLine('pline', edge, e1)), net = () => W.powerNet().termAt(state.exports[0]); ok('vedeni bez troleje', /prodává sousedům|neprodává/.test(line), line);
    // přebytek plné elektrárny bez vlaků: výkon z uhlí, bez záložního výkonu
    hours(200, 500); const full = plant.heat * MWH_PER_COAL; ok('prodava prebytek', near(net().sale, full) && near(full, 16), [net().sale, net().supply]);
    state.exports[0].mwh = 0; hours(10, 500); ok('MWh se scitaji prubezne', near(state.exports[0].mwh, 160, 2), state.exports[0].mwh);
    ok('panely', /Teď prodává/.test(U.buildingInfo(e1).lines.join()) && /Prodej sousedům/.test(U.buildingInfo(plant).lines.join()) && /k sousedům/.test(clean(U.describeTile([...W.powerNet().poles.values()].find(q => !q.term)))), [clean(U.buildingInfo(e1).lines.join(' | ')), clean(U.buildingInfo(plant).lines.join(' | '))]);
    // výplata: jednou za měsíc podle skutečně prodaného množství, i když v poslední chvíli dojde uhlí
    state.exports[0].mwh = 1000; const m0 = state.money, f0 = state.fin.cur.power || 0; W.payExport(); const kc = Math.round(1000 * RATE.power); ok('vyplata', state.money - m0 === kc && state.fin.cur.power - f0 === kc && state.exports[0].mwh === 0 && state.exports[0].last.kc === kc && state.pops.some(q => q.text.replace(/ K(č|čs)?$/, '') === '+' + kc), kc);
    // skutečný běh herní smyčky přes konec měsíce
    state.fin.hist = []; state.paused = false; let g = 0; while (!state.fin.hist.length && g++ < 5000) { plant.coal = 500; L.update(); } state.exports[0].mwh = 0; const h = state.fin.hist.length; g = 0; while (state.fin.hist.length === h && g++ < 5000) { plant.coal = 500; L.update(); }
    ok('cely mesic ve smycce', near(state.exports[0].last.mwh, 30 * (await import('/src/config.js')).DAY_TICKS * 16, 40) && state.fin.hist[0].power === state.exports[0].last.kc, [state.exports[0].last, state.fin.hist[0].power]);
    // strop a dvě rozvodny
    plant.lv = 3; hours(200, 500); ok('strop rozvodny', near(net().sale, EXPORT.cap) && net().supply > 40, [net().sale, net().supply]);
    const e2 = put(47, N - 2); U.commitLine('pline', e1, e2); hours(3, 500); const n2 = net(); ok('dve rozvodny se deli', n2.exports.length === 2 && near(n2.sale, 40), [n2.exports.length, n2.sale]);
    plant.lv = 1; hours(250, 500); state.exports.forEach(e => { e.mwh = 0; }); hours(10, 500); ok('dve rozvodny nezdvoji', near(state.exports[0].mwh + state.exports[1].mwh, 160, 3) && near(state.exports[0].mwh, state.exports[1].mwh), state.exports.map(e => e.mwh));
    // přednost vlaků: měnírna na trati 2, jedoucí lokomotivy; prodej nesmí změnit úroveň sítě
    const s = (() => { state.mode = 'subst'; U.startGhost('subst', { x: 33, y: 62 }); U.confirmGhost(); return state.subs[0]; })(), join = clean(U.commitLine('pline', edge, s)), rd = state.depots.find(d => d.rail && d.x === 30 && d.y === 63);
    const add = n => { for (let i = 0; i < n; i++) { T.buyTrain(rd, 9, ['pax']); const q = state.trucks.at(-1); Object.assign(q, { out: true, v: 0.2, x: 22 + i, y: 62, path: [{ x: 22 + i, y: 62 }], test: 1 }); } }, watt = () => { for (let i = 0; i < 40; i++) { state.trucks.forEach(q => { if (q.test) q.v = 0.2; }); for (let j = 0; j < 20; j++) W.powerStep(); } const i = W.powerNet().subAt(s); return [i.sale, i.supply, i.demand, i.level]; };
    add(3); const t3 = watt(); ok('vlaky maji prednost', near(t3[0], Math.min(16, t3[1] - t3[2])) && t3[2] > 9 && t3[3] === 'ok' && t3[0] < 9, [join, ...t3]);
    add(1); const t4 = watt(), lv1 = t4[3]; const keep = state.exports; state.exports = []; W.touchPower(); watt(); const lvNo = W.powerNet().subAt(s).level; state.exports = keep; W.touchPower(); ok('prodej neubere vlakum', lv1 === 'ok' && lvNo === 'ok', t4);
    add(3); const t7 = watt(); ok('pri nedostatku se neprodava', t7[0] === 0 && t7[3] === 'weak', t7); state.trucks = state.trucks.filter(q => !q.test);
    // bez uhlí
    for (let i = 0; i < 1500; i++) { plant.coal = 0; E.dailyProduction(); } for (let i = 0; i < 1000; i++) W.powerStep(); ok('bez uhli nic', net().supply === POWER.base && net().sale === 0 && /chybí uhlí/.test(U.buildingInfo(e1).lines.join()), [net().sale, clean(U.buildingInfo(e1).lines[1])]);
    // uložení, načtení a převod starší hry
    hours(100, 500); const snap = () => JSON.stringify(state.exports), a0 = snap(); S.saveGame('9'); state.exports = []; const lr = S.loadGame('9'); ok('ulozeni a nacteni', !lr && snap() === a0 && state.exports[0].mwh > 100 && net().sale > 5, a0);
    const key = Object.keys(localStorage).find(q => q.endsWith('9')), saved = localStorage[key], o = JSON.parse(saved); o.version = 43; delete o.exports; localStorage[key] = JSON.stringify(o); const l2 = S.loadGame('9'); ok('prevod hry verze 43', !l2 && Array.isArray(state.exports) && !state.exports.length && W.powerNet(), l2);
    localStorage[key] = saved; S.loadGame('9'); out.rok = [true, EXPORT.year]; state.pops = []; const c = (await im('camera')).cam, q = state.exports[0]; c.z = 3; c.x = 420 - (q.x - q.y) * 48; c.y = 230 - (q.x + q.y) * 24; state.startYear = EXPORT.year - 1; state.day = 0; state.speedIndex = 3; return out;
  });
  // zámek roku skutečným klepnutím na nástroj
  const tool = '#tb button[aria-label="Hraniční rozvodna"]'; await p.evaluate(() => [...document.querySelectorAll('#bar button')].find(x => /Infrastruktura/.test(x.textContent)).click());
  await p.click(tool); const mode = () => p.evaluate(async () => (await import('/src/state.js')).state.mode), before = await mode(); await p.evaluate(async y => { (await import('/src/state.js')).state.startYear = y; }, r.rok[1]); await p.click(tool); const after = await mode();
  r['zamek roku'] = [before !== 'exportSub' && after === 'exportSub', [before, after]];
  if (shot) { await p.waitForTimeout(500); await p.screenshot({ path: shot }); }
  const bad = Object.entries(r).filter(([, v]) => v[0] === false).map(([n]) => n); console.log(JSON.stringify(r, null, 1)); const good = !bad.length && !errs.length;
  console.log(good ? 'OK: prodej elektřiny' : 'CHYBA prodeje: ' + bad.join(', ') + ' ' + errs.join('; ')); await b.close(); process.exit(good ? 0 : 1); })();
