// Kontrola větrných a solárních elektráren a úložiště: počasí, stavba klepnutím, zámek roku, propojení, nabíjení a vybíjení, vlaky, prodej, bourání, uložení. Použití: python3 -m http.server 8765 & a node tools/smoke-renew.js [kabina.png]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1000, height: 560 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(400);
  for (const t of ['Nová hra', 'Testovací', 'Testovací']) await p.evaluate(t => [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)).click(), t); await p.waitForTimeout(900);
  await p.evaluate(() => [...document.querySelectorAll('#bar button')].find(x => /Infrastruktura/.test(x.textContent)).click()); const lock = [];
  for (const [n, y, k] of [['Větrná elektrárna', 1993, 'wind'], ['Solární elektrárna', 1998, 'solar'], ['Úložiště', 2017, 'store']]) { const tap = async year => { await p.evaluate(async y => { const { state: s } = await import('/src/state.js'); s.startYear = y; s.day = 1; }, year); await p.click('#tb button[aria-label="' + n + '"]'); return p.evaluate(async () => (await import('/src/state.js')).state.mode); }; const a = await tap(y - 1), c = await tap(y); lock.push(a !== k && c === k); }
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), { state: s } = await im('state'), W = await im('power'), R = await im('renew'), U = await im('buildings'), C = await im('config'), S = await im('saves'), E = await im('economy'), { B, N, RENEW, COST } = C, out = {}, ok = (n, v, i) => { out[n] = [!!v, i]; }, near = (a, b, e = 0.02) => Math.abs(a - b) < e, clean = t => String(t).replace(/<[^>]+>/g, '');
    s.startYear = 2020; s.money = 1e7; s.inds.nuclear.length = 0; s.trucks.forEach(k => { k.out = false; });
    // louka místo řetězce pivovaru (x 1–33, y 16–30), ať je na zkoušku volno
    { const inn = o => o.x <= 33 && o.y >= 16 && o.y <= 30; ['well', 'hopyard', 'farm', 'brewery', 'vineyard'].forEach(k => { s.inds[k] = s.inds[k].filter(o => !inn(o)); }); s.trucks = s.trucks.filter(k => !(k.home && inn(k.home))); s.stations = s.stations.filter(o => !inn(o)); s.depots = s.depots.filter(o => !inn(o)); for (let y = 16; y <= 30; y++) for (let x = 1; x <= 33; x++) { s.bld[y][x] = 0; s.road[y][x] = 0; s.org[y][x] = null; } }
    const step = n => { for (let i = 0; i < n * 20; i++) W.powerStep(); }, put = (k, x, y) => { s.mode = k; U.startGhost(k, { x, y }); const c = U.canPlace(k, x, y), m = clean(U.confirmGhost()); if (!c.ok) U.cancelGhost(); return m; }, at = (x, y) => s.renew.find(q => q.x === x && q.y === y), isl = o => W.powerNet().termAt(o);
    // počasí: průměry, sezóna, plynulost a stejný průběh po nahrání
    let w = 0, q = 0, jump = 0, winter = 0, summer = 0; for (let d = 0; d < 7200; d++) { const a = R.windNow(d), c = R.sunNow(d); w += a / 7200; q += c / 7200; jump = Math.max(jump, Math.abs(a - R.windNow(d + 1)), Math.abs(c - R.sunNow(d + 1))); if (d % 360 < 30) winter += c / 600; if (d % 360 >= 180 && d % 360 < 210) summer += c / 600; }
    ok('pocasi', w > 0.3 && w < 0.5 && q > 0.25 && q < 0.4 && jump < 0.4 && summer > winter * 2.5, [w, q, jump, winter, summer]);
    // stavba: cena, rozestup, voda, svah a kopec, solární pole jen na rovině
    s.renew.slice().forEach(o => U.demolish(o)); ok('bourani', !s.renew.length && s.bld.every(l => l.every(v => ![B.WIND, B.SOLAR, B.STORE].includes(v))), s.renew.length);
    const m0 = s.money, a = put('wind', 6, 26), cost = m0 - s.money; ok('stavba', cost === COST.wind && at(6, 26) && s.bld[26][6] === B.WIND && /dotáhni k podniku/.test(a), [cost, a]);
    ok('stineni', !U.canPlace('wind', 8, 26).ok && /stínily/.test(U.canPlace('wind', 8, 26).msg) && U.canPlace('wind', 9, 26).ok); ok('mimo', !U.canPlace('wind', 61, 26).ok && !U.canPlace('solar', 66, 81).ok && !U.canPlace('solar', N - 2, 26).ok);
    put('wind', 74, 83); ok('kopec', near(R.renewMax(at(74, 83)), RENEW.wind.mw * 1.1) && near(R.renewMax(at(6, 26)), RENEW.wind.mw * 0.8), [R.renewMax(at(74, 83)), R.renewMax(at(6, 26))]);
    // blízké se propojí samy, vzdálené ne; vedení k dolu
    put('solar', 8, 28); put('store', 6, 30); put('wind', 16, 30); const g = isl(at(6, 26)); ok('propojeni', g === isl(at(8, 28)) && g === isl(at(6, 30)) && g !== isl(at(16, 30)) && g.plants.length === 2 && g.stores.length === 1, [g.plants.length, g.stores.length]);
    const coal = s.inds.coal[0]; const line = clean(U.commitLine('pline', { x: 6, y: 26 }, { x: coal.x, y: coal.y })); ok('vedeni', isl(at(6, 26)).inds.includes(coal), line);
    // den s největším a nejmenším výkonem: nabíjení a vybíjení, zákon zachování
    const wd = at(6, 26), so = at(8, 28), st = at(6, 30), gen = d => { const k = s.day; s.day = d; const v = R.renewMW(wd) + R.renewMW(so); s.day = k; return v; }, days = Array.from({ length: 720 }, (_, d) => d), best = days.reduce((x, d) => gen(d) > gen(x) ? d : x, 0), worst = days.reduce((x, d) => gen(d) < gen(x) ? d : x, 0);
    s.day = best; st.charge = 0; coal.work = 1e6; s.powerFrom = 1950; step(1); let i = isl(wd); const G = gen(best), exp = Math.min(RENEW.store.mw, G - i.indUsed); ok('nabijeni', near(i.gen, G) && near(i.take, exp) && near(st.charge, exp * RENEW.store.eff) && st.out < 0 && near(i.indUsed, 1.5) && W.workRate(coal) === 1, [i.gen, i.take, st.charge, i.indUsed]);
    step(60); ok('plne', near(st.charge, RENEW.store.mwh, 0.05) && isl(wd).take < 0.1, [st.charge, isl(wd).take]);
    s.day = worst; step(1); i = isl(wd); const low = gen(worst); ok('vybijeni', low < 1.5 && near(i.give, 1.5 - low) && near(i.indUsed, 1.5) && near(st.charge, RENEW.store.mwh - i.give, 0.05) && W.workRate(coal) === 1 && /dává/.test(W.renewLines(st).join()), [low, i.give, st.charge]);
    let n = 0; while (st.charge > 0.01 && n < 500) { step(1); n++; } step(1); i = isl(wd); ok('prazdne', n > 20 && st.charge < 0.02 && W.workRate(coal) < 1 && W.workRate(coal) >= 0.7 && near(i.indUsed, low, 0.05), [n, W.workRate(coal), i.indUsed]);
    // úložiště udrží trolej: vlak v síti bez větru jede naplno, dokud je nabito, potom pomaleji
    put('subst', 33, 61); const sub = s.subs[0], loco = C.LOCOS.filter(l => l.kind === 'electric').pop(), keep = s.trucks, sx = s.subs.find(z => z.y === 79);
    const far = isl(sx), wind = at(74, 83); U.commitLine('pline', { x: 74, y: 83 }, { x: sx.x, y: sx.y }); put('store', 72, 82); const mix = isl(wind); ok('s uhelnou', mix.plants.length === 2 && mix.stores.length === 1 && mix.plants.includes(s.inds.power[0]), [mix.plants.length]);
    const pl = s.inds.power[0], bat = at(72, 82); pl.heat = 0; pl.coal = 0; bat.charge = 60; step(1); s.trucks = [1].map(() => ({ out: true, type: 'train', loco: loco.id, wagons: [], x: 72, y: 80, v: 0.1 })); step(30); bat.charge = 60; step(1); const lv = isl(wind), full = [lv.level, lv.demand, lv.give]; bat.charge = 0; step(1); const emp = isl(wind).level; ok('vlaky z uloziste', full[0] === 'ok' && full[2] > 1 && emp === 'weak', [full, emp]);
    bat.charge = 0; step(20); ok('zaloha se nenabiji', isl(wind).level === 'weak' && bat.charge === 0, bat.charge); s.trucks = keep;
    // prodej: nejdřív se nabíjí, potom prodává; úložiště se kvůli prodeji nevybíjí
    U.demolish({ x: 72, y: 82 }); put('exportSub', 0, 30); const ex = s.exports.find(e => e.x === 0); U.commitLine('pline', { x: 0, y: 30 }, { x: 6, y: 26 }); s.day = best; coal.work = 0; st.charge = 0; step(1); const s1 = isl(wd).sale; st.charge = RENEW.store.mwh; step(1); const s2 = isl(wd).sale; s.day = worst; step(3); ok('prodej', near(s1, Math.max(0, gen(best) - RENEW.store.mw)) && near(s2, gen(best)) && st.charge === RENEW.store.mwh, [s1, s2, st.charge]);
    ok('udrzba', near(W.powerUpkeepTiles() - (() => { const k = s.renew; s.renew = []; const v = W.powerUpkeepTiles(); s.renew = k; return v; })(), s.renew.reduce((z, o) => z + RENEW[o.kind].upkeep, 0)), 0);
    ok('panel', /Vítr: \d+ %/.test(clean(U.buildingInfo(wd).lines)) && /Slunce: \d+ %/.test(clean(U.buildingInfo(so).lines)) && /Nabito: 60 z 60 MWh/.test(clean(U.buildingInfo(st).lines)), clean(U.buildingInfo(st).lines));
    // uložení, nahrání a hra ze starší verze
    const snap = () => JSON.stringify([s.renew, R.windNow(), R.sunNow()]), before = snap(); S.saveGame(3); s.renew = []; const e1 = S.loadGame(3); ok('ulozeni', !e1 && snap() === before && isl(s.renew.find(o => o.kind === 'store')).plants.length === 2, e1);
    const key = Object.keys(localStorage).find(k => /-3$/.test(k)), saved = localStorage[key], d = JSON.parse(saved); d.version = 47; delete d.renew; localStorage[key] = JSON.stringify(d); const e2 = S.loadGame(3); ok('stara hra', !e2 && s.renew.length === 0, e2); localStorage[key] = saved; S.loadGame(3);
    // návratnost: rok prodeje sousedům proti ceně (jen výpis a hrubé meze)
    const yr = k => { let v = 0; for (let x = 0; x < 3600; x++) v += (k === 'wind' ? RENEW.wind.mw * R.windNow(x) : RENEW.solar.mw * R.sunNow(x)) * 2 * C.RATE.power / 10; return v - RENEW[k].upkeep / 10 * 2 * 12 * C.RATE.power / 0.75; }, back = ['wind', 'solar'].map(k => Math.round(COST[k] / yr(k) * 10) / 10); ok('navratnost', back.every(v => v > 20 && v < 35), back);
    // kabina: větrník u trati
    s.day = best; put('wind', 30, 66); put('solar', 15, 58); put('store', 18, 63); const rd = s.depots.find(o => o.rail), T = await im('trucks'), V = await im('cabview'); T.buyTrain(rd, C.LOCOS.find(l => l.kind === 'diesel').id, ['pax']); const k = s.trucks[s.trucks.length - 1]; Object.assign(k, { out: true, x: 9, y: 62, v: 0, path: [{ x: 10, y: 62 }, { x: 22, y: 62 }], dir: 0 }); V.openCab(k); return out;
  });
  r['zamek roku'] = [lock.every(Boolean), lock]; await p.waitForTimeout(900); if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  const bad = Object.entries(r).filter(([, v]) => !v[0]).map(([n, v]) => n + ' ' + JSON.stringify(v[1])); Object.entries(r).forEach(([n, v]) => console.log(v[0] ? 'ok' : 'CHYBA', n, JSON.stringify(v[1])));
  console.log(bad.length || errs.length ? 'CHYBA vítr a slunce: ' + bad.join('; ') + ' ' + errs.join('; ') : 'OK: vítr, slunce a úložiště'); await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
