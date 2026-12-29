// Kontrola napájení, doplněk: zámek nástrojů podle roku, zapnutí napájení ve staré hře skutečným klepnutím, síť se dvěma elektrárnami.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const bad = [], errs = []; p.on('pageerror', e => errs.push(e.message)); const ok = (v, n, i) => { if (!v) bad.push(n + (i === undefined ? '' : ' ' + JSON.stringify(i))); };
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(400);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(900);
  const click = t => p.evaluate(t => { const x = [...document.querySelectorAll('button')].find(q => q.offsetParent && (q.textContent + q.title + (q.getAttribute('aria-label') || '')).includes(t)); if (x) x.click(); return !!x; }, t);
  const mode = () => p.evaluate(async () => (await import('/src/state.js')).state.mode), text = () => p.evaluate(() => document.body.innerText);
  const year = y => p.evaluate(async y => { const { state } = await import('/src/state.js'); state.startYear = y; state.day = 1; state.speedIndex = 0; (await import('/src/interface.js')).refreshButtons(); }, y);
  // 1) zámek roku
  const Y = await p.evaluate(async () => (await import('/src/config.js')).WIRE_YEAR); await year(Y - 1); await click('Infrastruktura'); await p.waitForTimeout(150);
  ok(await click('Měnírna'), 'chybí tlačítko Měnírna'); await p.waitForTimeout(80); ok(await mode() !== 'subst', 'měnírna jde vybrat před první elektrickou lokomotivou'); ok((await text()).includes('od roku ' + Y), 'Měnírna: chybí vysvětlení zámku');
  await year(1918); ok(await click('Vedení'), 'chybí tlačítko Vedení'); await p.waitForTimeout(80); ok(await mode() === 'pline', 'vedení nejde vybrat v roce 1918', await mode());
  await year(Y); await click('Měnírna'); await p.waitForTimeout(80); ok(await mode() === 'subst', 'měnírna po zavedení nejde vybrat', await mode());
  // 2) stará hra: pravidlo vypnuté, vlak jede i bez proudu; po klepnutí na tlačítko v panelu měnírny začne čekat
  const old = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'), T = await import('/src/trucks.js'), L = await import('/src/gameLoop.js'), I = await import('/src/interface.js'), W = await import('/src/power.js');
    window.go = n => { for (let i = 0; i < n; i++) { L.simStep(); state.trucks.forEach(q => { q.cond = 100; q.broken = 0; }); } };
    state.startYear = 1990; state.mode = null; state.money = 1e7; for (const r of state.pline) r.fill(0); W.touchPower(); state.powerRule = false;
    const st = x => state.stations.find(s => s.y === 62 && s.x <= x && s.x + (s.w || 3) > x), a = state.stations.filter(s => s.rail && s.y === 62), rd = state.depots.find(d => d.rail && d.x === 30 && d.y === 63);
    T.buyTrain(rd, 9, ['pax']); const k = window.k = state.trucks[state.trucks.length - 1]; k.orders = [{ id: a[0].id }, { id: a[a.length - 1].id }]; k.full = false; T.dispatchTruck(k); go(1500);
    const s = state.subs.find(q => Math.abs(q.y - 62) === 1); I.showPanel ? I.showPanel('info', s) : 0; return { odo: k.odo, stations: a.length, sub: s, ex: Object.keys(I) };
  });
  ok(old.odo > 20, 'stará hra: vlak nejede', old);
  await p.evaluate(async s => { const { state } = await import('/src/state.js'), C = await import('/src/camera.js'); state.mode = null; C.cam.z = 2; C.cam.x = 400 - (s.x - s.y) * 32; C.cam.y = 200 - (s.x + s.y + 1) * 16; }, old.sub); await click('Zpět'); await p.waitForTimeout(200);
  await p.mouse.click(400, 200); await p.waitForTimeout(250); ok(await click('Zapnout napájení'), 'v panelu měnírny chybí tlačítko', (await text()).slice(0, 200)); await p.waitForTimeout(100);
  const after = await p.evaluate(async () => { const { state } = await import('/src/state.js'), T = await import('/src/trucks.js'); go(4000); const o = k.odo; go(1500); return { rule: state.powerRule, moved: k.odo - o, st: T.truckStatus(k) }; });
  ok(after.rule === true && after.moved === 0 && /není připojená/.test(after.st), 'po zapnutí vlak nečeká', after); ok(!(await click('Zapnout napájení')), 'tlačítko po zapnutí nezmizelo');
  // 3) dvě elektrárny v jedné síti: výkon se sečte, po odpojení jedné síť dál funguje
  const two = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'), U = await import('/src/buildings.js'), W = await import('/src/power.js'), { B } = await import('/src/config.js'), I = await import('/src/industries.js');
    const s = state.subs.find(q => Math.abs(q.y - 62) === 1), p1 = state.inds.power[0], sz = 4; let spot = null;
    for (let y = 50; y < 80 && !spot; y++) for (let x = 5; x < 60 && !spot; x++) { let free = true; for (let j = -1; j <= sz; j++) for (let i = -1; i <= sz; i++) if (!state.map[y + j] || state.map[y + j][x + i] !== 0 || state.bld[y + j][x + i] || state.road[y + j][x + i] || state.rail[y + j][x + i] || state.pline[y + j][x + i] || state.hgt[y + j][x + i] !== state.hgt[y][x]) free = false; if (free) spot = { x, y }; }
    if (!spot) return { err: 'není místo' };
    for (let j = 0; j < sz; j++) for (let i = 0; i < sz; i++) { state.bld[spot.y + j][spot.x + i] = B.POWER; state.org[spot.y + j][spot.x + i] = { x: spot.x, y: spot.y }; }
    const p2 = { x: spot.x, y: spot.y, lv: 1, coal: 0, n: 0, mwh: 0, heat: 0 }; state.inds.power.push(p2); W.touchPower();
    const c = t => String(t).replace(/<[^>]+>/g, ''), m = [c(U.commitLine('pline', { x: p1.x, y: p1.y + 3 }, s))], n1 = { ...W.powerNet().subAt(s) }, one = [n1.plants.length, n1.supply];
    m.push(c(U.commitLine('pline', { x: p2.x, y: p2.y + 3 }, s))); let n = W.powerNet().subAt(s); const both = [n.plants.length, n.supply], same = W.powerNet().plantAt(p2) === n, panel = c(U.buildingInfo({ x: s.x, y: s.y }).lines.join(' | ')); const o0 = k.odo; go(1500); const moved = k.odo - o0;
    p2.heat = 1; for (let i = 0; i < 40; i++) W.powerStep(); const hot = W.powerNet().subAt(s).supply;
    // odpojení první elektrárny: zboř pole vedení hned u ní
    const pole = [...W.powerNet().poles.values()].filter(q => !q.term).sort((a, b) => Math.hypot(a.x - p1.x, a.y - p1.y) - Math.hypot(b.x - p1.x, b.y - p1.y))[0]; m.push(c(U.demolish({ x: pole.x, y: pole.y }))); n = W.powerNet().subAt(s);
    return { one, both, same, hot, moved, after: [n.plants.length, n.level], panel, m, spot, s };
  });
  ok(!two.err && two.one[0] === 1 && two.both[0] === 2 && two.both[1] > two.one[1] && two.same, 'dvě elektrárny se nesečtou', two); ok(two.hot > two.both[1], 'uhlí ve druhé elektrárně nepřidá výkon', two); ok(two.moved > 10, 'se dvěma elektrárnami vlak nejede', two); ok(two.after && two.after[0] === 1 && two.after[1] !== 'none', 'po odpojení jedné elektrárny síť nefunguje', two);
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  console.log(JSON.stringify({ old: old.odo, after, two })); const good = !bad.length && !errs.length; console.log(good ? 'OK: napájení ve staré hře' : 'CHYBA: ' + bad.join('; ') + ' ' + errs.join('; ')); await b.close(); process.exit(good ? 0 : 1);
})();
