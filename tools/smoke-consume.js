// Kontrola spotřeby proudu v podnicích a městech: rychlost podle roku, pořadí odběratelů, platba města, růst, uložení a staré hry. Použití: python3 -m http.server 8765 & a node tools/smoke-consume.js [obrazek.png]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1000, height: 560 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(400);
  for (const t of ['Nová hra', 'Testovací', 'Testovací']) await p.evaluate(t => [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)).click(), t); await p.waitForTimeout(900);
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), { state: s } = await im('state'), W = await im('power'), P = await im('production'), G = await im('growth'), B = await im('buildings'), C = await im('config'), S = await im('saves'), out = {}, ok = (n, v, i) => { out[n] = [!!v, i]; }, near = (a, b, e = 0.011) => Math.abs(a - b) < e, clean = l => l.join(' | ').replace(/<[^>]+>/g, '');
    s.speedIndex = 3; s.day = 1; s.money = 1e7; s.trucks.forEach(k => { k.out = false; });
    const I = s.inds, fac = I.factory[0], brick = I.brick[0], plant = I.power[0], town = s.towns.find(t => t.id === 2), alone = s.towns.find(t => t.id === 1), info = m => clean(B.buildingInfo(m).lines);
    // jeden krok: výroba a odběr; vedení k Dukovanům se přestřihne, ať síť napájí jen uhelná elektrárna
    const step = n => { for (let i = 0; i < n; i++) { fac.goods = brick.bricks = 0; P.dailyProduction(); for (let q = 0; q < 20; q++) W.powerStep(); } };
    const feed = () => { plant.coal = 1e5; fac.steel = brick.stone = 1e5; fac.goods = brick.bricks = 0; }, make = n => { feed(); const a = fac.steel, c = brick.stone; step(n); return [(a - fac.steel) / n, (c - brick.stone) / n]; };
    I.nuclear.forEach(q => { q.fuel = 0; q.heat = 0; }); I.nuclear.length = 0; W.touchPower();
    s.startYear = 1949; ok('pred elektrizaci', (v => near(v[0], 2.2, 0.06) && v[1] === 2)(make(20)) && /Proud: ⚪ nepotřebuje/.test(info(brick)) && G.growthLines(town).join().includes('Elektřina'), info(brick));
    s.startYear = 1955; ok('v pulce', near(W.bareRate(), 0.85) && /nepřipojeno, pracuje na 85 % \(do roku 1960 klesne na 70 %\)/.test(info(brick)), info(brick));
    s.startYear = 1990; const m = make(200); ok('rychlost', m[0] === 2 && near(m[1], 1.4) , m); ok('nezastavi se', W.workRate(brick) === 0.7, W.workRate(brick));
    const isl = W.powerNet().termAt(fac); ok('sit', isl.inds.includes(fac) && isl.towns.includes(town) && !isl.towns.includes(alone) && isl === W.powerNet().termAt(plant) && isl.level === 'ok', [isl.inds.length, isl.towns.length, isl.supply]);
    ok('panel podniku', /připojeno, bere 2 MW a pracuje naplno/.test(info(fac)), info(fac));
    // město: proud, platba a růst
    town.mwh = 0; const need = W.townMW(town), money = s.money, iv = G.growthInterval(town); step(60); const mwh = town.mwh; W.payExport(); const paid = s.money - money;
    ok('mesto plati', near(mwh, need * 60, 0.3) && town.paid === Math.round(mwh * C.RATE.power) && paid === s.towns.reduce((a, t) => a + (t.paid || 0), 0) + s.exports.reduce((a, e) => a + (e.last ? e.last.kc : 0), 0) && town.paid > 0 && !alone.paid, [need, mwh, paid, town.paid]);
    ok('mesto roste', G.served(town, 'power') && G.growthInterval(town) < iv && !G.served(alone, 'power') && /🟢 ⚡ <b>Elektřina/.test(G.growthLines(town).join()) && /⚪ ⚡ <b>Elektřina/.test(G.growthLines(alone).join()), [iv, G.growthInterval(town)]);
    // pořadí: vlaky, podniky, města, sousedé; bez uhlí město nedostane (a nezaplatí) nic
    const pop = town.pop; town.pop = 5000; step(3); ok('mesta az po podnicich', near(isl.indUsed, isl.indNeed) && isl.townUsed < isl.townNeed && isl.townUsed > 1 && isl.sale < 0.05 && W.workRate(fac) === 1, [isl.supply, isl.indUsed, isl.townUsed, isl.sale]);
    town.pop = pop; plant.coal = 0; plant.heat = 0; step(3); feed(); plant.coal = 0; step(1); ok('bez uhli', near(isl.supply, C.POWER.base) && isl.townUsed === 0 && isl.indUsed > 0 && W.workRate(fac) >= 0.7 && /na město nic nezbývá/.test(clean(W.townPower(town))), [isl.supply, isl.indUsed, W.workRate(fac), clean(W.townPower(town))]);
    // vlaky mají přednost: odběr vlaku podniku proud vezme, naopak ne
    feed(); step(60); const sub = s.subs.find(q => q.y === 39), keep = s.trucks, el = C.LOCOS.filter(l => l.kind === 'electric').pop(); let w; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (s.wire[sub.y + c][sub.x + a]) w = [sub.x + a, sub.y + c];
    const run = n => { s.trucks = Array.from({ length: n }, () => ({ out: true, type: 'train', loco: el.id, wagons: [], x: w[0], y: w[1], v: 0.1 })); step(30); return [isl.level, Math.round(isl.demand * 10) / 10, isl.indUsed, Math.round(isl.townUsed * 10) / 10, W.workRate(fac)]; }, one = run(1), many = run(12); s.trucks = keep; step(30);
    ok('vlaky prednost', one[0] === 'ok' && one[4] === 1 && many[0] === 'weak' && many[2] === 0 && many[3] === 0 && many[4] === 0.7 && isl.level === 'ok' && W.workRate(fac) === 1, [one, many]);
    // stavba tahem: od elektrárny k domu a k podniku, podruhé „už spojené“
    const home = id => { for (let y = 0; y < C.N; y++) for (let x = 0; x < C.N; x++) if (s.bld[y][x] === C.B.HOUSE && Math.floor(s.house[y][x] / 8) === id) return { x, y }; }, c = { x: plant.x + 1, y: plant.y }, plan = W.planPline(c, home(1));
    const msg = W.commitPline(c, home(1)); ok('tah k domu', plan.ok && /město Alfov/.test(plan.msg) && W.powerNet().termAt(alone) === W.powerNet().termAt(plant), [plan.msg, msg].map(q => q.replace(/<[^>]+>/g, '')));
    ok('uz spojene', /spojuje/.test(W.planPline(c, home(1)).msg), W.planPline(c, home(1)).msg); const bm = W.commitPline(c, { x: brick.x, y: brick.y }); step(2); ok('tah k cihelne', W.workRate(brick) === 1, bm.replace(/<[^>]+>/g, ''));
    // uložení a hra ze starší verze: elektrizace v ní začne až od chvíle nahrání
    S.saveGame(3); const key = Object.keys(localStorage).find(k => /-3$/.test(k)), d = JSON.parse(localStorage[key]); S.loadGame(3); ok('ulozeni', s.powerFrom === 1950 && s.inds.brick[0].work > 0 && W.powerNet().termAt(s.towns[0]).towns.length > 1, s.powerFrom);
    d.version = 46; delete d.powerFrom; localStorage[key] = JSON.stringify(d); const er = S.loadGame(3); ok('stara hra', !er && s.powerFrom === 1990 && W.bareRate() > 0.99, [er, s.powerFrom]);
    s.powerFrom = 1950; s.pops = []; s.notice = null; const cm = (await im('camera')).cam, h = home(2); cm.z = 1.6; cm.x = 500 - (h.x - h.y) * 25.6; cm.y = 220 - (h.x + h.y) * 12.8; s.redraw = true; return out;
  });
  if (process.argv[2]) { await p.waitForTimeout(500); await p.screenshot({ path: process.argv[2] }); }
  const bad = Object.entries(r).filter(([, v]) => !v[0]).map(([n, v]) => n + ' ' + JSON.stringify(v[1])); console.log(JSON.stringify(r, null, 1)); console.log(bad.length || errs.length ? 'CHYBA spotřeba: ' + bad.join('; ') + ' ' + errs.join('; ') : 'OK: spotřeba podniků a měst'); await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
