// Údržba a města: poruchy a výmoly podle volby, automatické opravy, konec prodeje starých modelů, elektřina od roku 1918, zamčené stavby, bourání městských ulic, reklama a dotace, stará uložená hra; telefon ve 2D i 3D.
// Nepovinný argument = složka na snímky.
const { chromium } = require('playwright'), { setting, openSet } = require('./nast.js');
const URL0 = 'http://localhost:8765', OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), ctx = await b.newContext({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(), bad = [], ok = (v, m) => { if (!v) bad.push(m); }, shot = n => OUT && p.screenshot({ path: OUT + '/' + n + '.png' });
  p.on('pageerror', e => bad.push(e.message)); p.on('console', m => m.type() === 'error' && bad.push(m.text()));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto(URL0 + '/?2d'); await p.waitForTimeout(500);
  const go = async t => { await p.locator('#menu button', { hasText: t }).first().tap(); await p.waitForTimeout(90); };
  await go('Nová hra'); await go('Volná hra'); ok(!/Poruchy|Výmoly/.test(await p.textContent('#menu')), 'nová hra: poruchy a výmoly patří do Nastavení'); await shot('nova-hra');
  ok(await p.evaluate(async () => { const { settings: s } = await import('/src/settings.js'); return s.breakdowns === 'low' && s.holes === 'low'; }), 'výchozí poruchy a výmoly'); await p.locator('#menu .setup .x').tap(); await go('Zpět'); ok(await openSet(p), 'nastavení se neotevřelo'); await setting(p, 'pravidla', 'breakdowns', 'Žádné'); await setting(p, 'pravidla', 'holes', 'Žádné');
  ok(await p.evaluate(async () => { const { settings: s } = await import('/src/settings.js'), r = s.breakdowns === 'off' && s.holes === 'off'; s.breakdowns = 'low'; s.holes = 'low'; return r; }), 'nastavení: volba se nepoužila');
  await p.reload(); await p.waitForTimeout(500); await go('Nová hra'); await go('Testovací'); await go('Testovací'); await p.waitForTimeout(900);

  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), bad = [], ok = (v, m) => { if (!v) bad.push(m); }, plain = t => String(t).replace(/<[^>]+>/g, ''), rnd = Math.random;
    const { state: s } = await im('state'), { settings } = await im('settings'), C = await im('config'), E = await im('eras'), K = await im('trucks'), U = await im('upkeep'), D = await im('buildings'), W = await im('power'), L = await im('gameLoop'), T = await im('townwork'), R = await im('rating'), P = await im('passengers'), S = await im('saves'), I = await im('interface');
    s.paused = true; s.money = 1e7;
    // 1) poruchy
    const wear = k => { settings.breakdowns = k; const v = s.trucks.filter(q => q.kind === 'truck' || !q.kind).slice(0, 3); return U.wearRule(); };
    ok(wear('off').wear === 0 && wear('low').wear < wear('normal').wear && wear('xx').wear === C.BREAKDOWNS.low.wear, 'volba poruch'); settings.breakdowns = 'low';
    // 2) výmoly podle provozu, volba, města a mosty nic, automatické opravy
    let own, town; for (let y = 0; y < C.N; y++) for (let x = 0; x < C.N; x++) { if (s.road[y][x] === 1 && !s.bld[y][x] && !s.rail[y][x] && !s.bridge[y][x] && !own) own = { x, y }; if (s.road[y][x] === 2 && !town) town = { x, y }; }
    s.holes = []; Math.random = () => 0; const holes = () => { let n = 0; for (let y = 0; y < C.N; y++) for (let x = 0; x < C.N; x++) if (s.hole && s.hole[y] && s.hole[y][x]) n++; return n; }; const key = Object.keys(s).filter(k => /hole/i.test(k));
    const cnt = () => D.holeCount ? D.holeCount() : key.reduce((a, k) => a + (Array.isArray(s[k]) ? s[k].flat().filter(Boolean).length : 0), 0), c0 = cnt();
    settings.holes = 'off'; U.roadPass(own.x, own.y); ok(cnt() === c0, 'výmol i při volbě Žádné'); settings.holes = 'low'; U.roadPass(town.x, town.y); ok(cnt() === c0, 'výmol na ulici města'); U.roadPass(own.x, own.y); ok(cnt() === c0 + 1, 'výmol z provozu nevznikl (' + key + ')'); Math.random = rnd;
    const m0 = s.money; U.setAuto(true); s.day = Math.ceil(s.day / 30) * 30; U.dailyUpkeep(); for (let i = 0; i < 12; i++) { s.day++; U.dailyUpkeep(); } ok(cnt() === 0 && m0 - s.money >= C.COST.autoRepair + C.COST.holeRepair, 'automatická oprava: zbývá ' + cnt() + ', stálo ' + (m0 - s.money)); U.setAuto(false);
    // 3) staré modely: v každém roce aspoň jeden od druhu, po doprodeji nejdou koupit
    const kinds = { truck: 1918, bus: 1918, loco: 1918, plane: C.AIR_YEAR, heli: C.HELI.year };
    for (let y = 1918; y <= 2060; y++) for (const [k, f] of Object.entries(kinds)) if (y >= f && !E.VEHICLES.some(v => v.kind === k && v.from <= y && (v.to == null || v.to + E.SELLOUT >= y))) bad.push('v roce ' + y + ' není ' + k);
    const old = C.LOCOS[0], end = E.VEHICLES.find(v => v.kind === 'loco' && v.to), rd = s.depots.find(d => d.rail) || s.depots.find(d => s.bld[d.y][d.x] === C.B.RDEPOT); s.day = 5; s.startYear = 1990; const n0 = s.trucks.length, msg = plain(K.buyTrain(rd, 0, ['coal'])); ok(end && s.trucks.length === n0, 'stará lokomotiva ' + old.name + ' jde v roce 1990 koupit: ' + msg);
    // 4) elektřina od začátku, trolej až s lokomotivou; 5) zamčené stavby
    s.startYear = 1918; ok(!I.lockedTill('pline') && !I.lockedTill('exportSub') && I.lockedTill('wire') === 1978 && I.lockedTill('subst') === 1978, 'zámky elektřiny'); ok(I.lockedTill('airport') === C.AIR_YEAR && I.lockedTill('heliport') === C.HELI.year && /neprodávají/.test(I.lockText('airport')), 'zámek letiště');
    s.startYear = C.AIR_YEAR; ok(!I.lockedTill('airport'), 'letiště nejde ani od ' + C.AIR_YEAR); s.startYear = 1918;
    ok(W.bareRate() === 1 && Math.abs(W.fullRate() - 1.1) < 1e-9, 'proud v roce 1918'); s.startYear = 1965; ok(Math.abs(W.bareRate() - 0.7) < 1e-9 && W.fullRate() === 1, 'proud v roce 1965'); s.startYear = 1918;
    // 6) ulice města
    const t = s.towns.slice().sort((a, b) => b.pop - a.pop)[0], str = []; for (let y = 0; y < C.N; y++) for (let x = 0; x < C.N; x++) if (s.road[y][x] === 2 && !s.bld[y][x] && !s.rail[y][x] && T.townOfStreet(x, y) === t && !(x === 89 && y >= 43 && y < 58) /* slepá ulice se stavbami Suchdola: tu město podle pravidel neobnovuje */) str.push({ x, y }); s.trucks.forEach(k => { k.out = false; });
    t.rate = -300; let d = D.demolish(str[0]); ok(s.road[str[0].y][str[0].x] === 2 && /nedovolí/.test(d), 'ulice při špatném hodnocení: ' + plain(d));
    t.rate = 0; const c1 = s.money; d = D.demolish(str[0]); ok(!s.road[str[0].y][str[0].x] && c1 - s.money === C.DEMOLISH_COST.street && t.rate === -C.RATING.street, 'ulice: ' + plain(d));
    t.rate = 900; let done = 1; for (const q of str.slice(1)) { D.demolish(q); if (!s.road[q.y][q.x]) done++; } ok(done === C.RATING.streetMax, 'zbouráno ulic: ' + done); ok(t.lost.length === done, 'zbourané ulice se nepamatují');
    const day = s.day; s.day += 700; T.monthlyTowns(); ok(t.lost.length === done, 'obnova moc brzy'); s.day += 40; for (let i = 0; i < 14; i++) { T.monthlyTowns(); s.day += 30; } const back = str.filter(q => s.road[q.y][q.x] === 2).length; ok(back > str.length - done && !t.lost, 'město ulice neobnovilo: ' + back + '/' + str.length);
    // rovný tah začatý na ulici ji bourá (náhled = stavba), obdélník ji nechá být
    s.day += 100; t.rate = 900; const isS = (x, y) => s.road[y][x] === 2 && !s.bld[y][x] && !s.rail[y][x] && !s.pline[y][x] && T.townOfStreet(x, y) === t; const g = str.find(a => [0, 1, 2].every(i => isS(a.x + i, a.y))); ok(g, 'není rovná ulice');
    if (g) { const e = { x: g.x + 2, y: g.y }, pl = D.planLine('bulldoze', D.rectTiles(g, e)), n = () => [0, 1, 2].filter(i => s.road[g.y][g.x + i] === 2).length; D.commitLine('bulldoze', { x: g.x, y: g.y }, { x: g.x + 2, y: g.y + 1 }); ok(n() === 3, 'obdélník zboural ulici'); const m2 = s.money, msg2 = D.commitLine('bulldoze', g, e); ok(n() === 0 && m2 - s.money === 3 * C.DEMOLISH_COST.street && pl.cost === m2 - s.money, 'tah po ulici: zbylo ' + n() + ', stálo ' + (m2 - s.money) + ', náhled ' + pl.cost + ' ' + plain(msg2)); s.day += 800; for (let i = 0; i < 5; i++) { T.monthlyTowns(); s.day += 30; } }
    // vozidlo na ulici ji chrání
    const q = str.find(a => s.road[a.y][a.x] === 2), k = s.trucks.find(a => !a.rail && !a.air && !a.ship && !a.heli); s.day += 400; const keep = [k.x, k.y, k.out]; k.out = true; k.path = [{ x: q.x, y: q.y }]; k.v = 0.05; D.demolish(q); ok(s.road[q.y][q.x] === 2, 'ulice zmizela pod vozidlem'); k.x = keep[0]; k.y = keep[1]; k.out = false; k.path = []; k.v = 0;
    // 7) reklama a dotace
    P.dailyPassengers();
    const st = s.stations.find(a => a.kind === 'pax' && s.towns.some(o => o.id === a.town)), h = s.towns.find(o => o.id === st.town); h.x = st.x; h.y = st.y;
    const flow = () => { const wt = JSON.stringify(st); let n = 0; for (let i = 0; i < 1; i++) P.dailyPassengers(); return n; };
    ok(T.adBoost(h, st) === 1, 'reklama bez kampaně'); const c2 = s.money, a = T.advertise(h, 0); ok(a.cost === T.adCost(h, 0) && Math.abs(T.adBoost(h, st) - 1.4) < 1e-9 && T.adShield(h, t) > 0, 'kampaň: ' + plain(a.msg)); ok(!T.advertise(h, 0).cost && T.advertise(h, 2).cost, 'opakovaná kampaň'); s.day = h.ad.to; T.monthlyTowns(); ok(!h.ad, 'kampaň neskončila'); flow();
    const G = await im('growth'), hs = h.houses, f = T.fundTown(h); ok(f.cost && h.fund && !T.fundTown(h).cost, 'dotace: ' + plain(f.msg)); let steps = 0; for (let i = 0; i < 200 && h.fund; i++) { s.day++; T.fundStep(h, () => { steps++; }); } ok(steps === C.FUND.steps, 'kroků dotace: ' + steps);
    // stará uložená hra: bez nových údajů se nahraje a běží
    h.ad = { lv: 1, to: s.day + 50 }; s.firm.auto = true; S.saveGame(2); const id = Object.keys(localStorage).find(x => /-2$/.test(x)); S.loadGame(2); ok(s.towns.find(o => o.id === h.id).ad && s.firm.auto, 'kampaň nebo opravy se neuložily');
    const o = JSON.parse(localStorage[id]); (o.towns || o.state?.towns || []).forEach(z => { delete z.ad; delete z.fund; delete z.lost; delete z.razed; }); const fm = o.firm || o.state?.firm; if (fm) { delete fm.auto; delete fm.fixed; } localStorage[id] = JSON.stringify(o); const e = S.loadGame(2); ok(!s.firm.auto && !s.towns.some(z => z.ad || z.lost), 'stará hra: ' + plain(e)); s.paused = false; s.speedIndex = 0; for (let i = 0; i < 1500; i++) L.simStep ? L.simStep() : L.update(); s.paused = true;
    localStorage.removeItem(id); return { bad, day: s.day };
  });
  bad.push(...r.bad);
  // telefon 2D: šedé letiště s rokem, panel města
  await p.evaluate(async () => { const { state: s } = await import('/src/state.js'), I = await import('/src/interface.js'); s.startYear = 1918; s.day = 5; s.money = 1e6; I.refreshButtons(); });
  await p.locator('#bar button', { hasText: 'Letadla' }).tap(); await p.waitForTimeout(200); ok(await p.locator('#tb button[data-till="1923"]').count() === 1, '2D: letiště bez roku'); await p.locator('#tb button[data-till="1923"]').tap(); ok(/od roku 1923/.test(await p.evaluate(() => document.body.innerText)), '2D: chybí důvod'); await shot('2d-letiste');
  const house = s => { let h; const n = s.map.length; for (let y = 0; y < n && !h; y++) for (let x = 0; x < n && !h; x++) if (s.house[y][x] && s.house[y][x] % 8 === 1 && s.towns.some(t => t.id === s.house[y][x] >> 3)) h = { x, y }; return h; };
  await p.evaluate(async f => { const { state: s } = await import('/src/state.js'), I = await import('/src/interface.js'), h = eval('(' + f + ')')(s); s.mode = null; s.infoSel = h; I.openPanel('info', h); I.showInfo && I.showInfo(); }, house.toString()); await p.waitForTimeout(250);
  const town = async w => { const t = await p.evaluate(() => document.getElementById('bp').innerText); for (const x of ['Reklama', 'kampaň', 'Vysadit stromy', 'Dotace na domy', 'Podplatit']) ok(t.includes(x), w + ': v panelu města chybí ' + x + ': ' + t.slice(0, 200)); if (bad.length) console.log(bad); await p.locator('#bp .twp button', { hasText: 'velká' }).tap(); await p.waitForTimeout(80); await p.locator('#bp .tact .iib').first().tap(); await p.waitForTimeout(80); ok(/do 20 polí/.test(await p.locator('#bp').innerText()), w + ': velká kampaň'); await p.locator('#bp .tact .iib').first().tap(); const o = await p.evaluate(() => { const e = document.getElementById('bp'), r = e.getBoundingClientRect(); return [e.scrollWidth - e.clientWidth, r.bottom - innerHeight]; }); ok(o[0] < 2 && o[1] < 1, w + ': panel přetéká ' + o); };
  await town('2D'); await shot('2d-mesto'); await p.evaluate(() => { document.getElementById('bp').scrollTop = 1e4; }); await shot('2d-mesto-dole');
  // telefon 3D
  await p.goto(URL0 + '/lab/svet.html?hned&test'); await p.waitForFunction(() => window.SVET && SVET.state && SVET.state.towns.length, null, { timeout: 90000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => { SVET.state.startYear = 1918; SVET.state.day = 5; SVET.state.paused = true; }); await p.waitForTimeout(600);
  await p.locator('#tools button', { hasText: 'Lety' }).tap(); await p.waitForTimeout(400); const lock = p.locator('#subtools button[data-k="airport"]'); ok(await lock.getAttribute('data-till') === '1923', '3D: letiště bez roku'); await lock.tap(); await p.waitForTimeout(200); ok(/od roku 1923/.test(await p.evaluate(() => document.body.innerText)) && !await p.evaluate(() => SVET.state.mode), '3D: chybí důvod'); await shot('3d-letiste');
  await p.evaluate(() => { SVET.state.startYear = 1923; }); await p.waitForTimeout(1500); ok(!await lock.getAttribute('data-till'), '3D: v roce 1923 se letiště samo neodemklo');
  await p.evaluate(async f => { const h = eval('(' + f + ')')(SVET.state), I = await import('/src/interface.js'); I.openPanel('info', h); }, house.toString()); await p.waitForTimeout(400); await town('3D'); await shot('3d-mesto');
  console.log(bad.length ? 'CHYBA: ' + bad.join('\n  ') : 'OK: údržba a města'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
