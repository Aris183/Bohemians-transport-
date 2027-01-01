// Kontrola ovládání: zbouraná a znovu postavená zastávka v trase, výkup kolejí v mínusu, hláška nezakrývá tlačítka panelu, trasa a délka hotového vlaku, nechtěný oblouk.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-controls.js [složka na snímky]
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(), bad = [], ok = (c, t) => { if (!c) bad.push(t); }, p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage(); p.setDefaultTimeout(5000); require('./oldlocos.js')(p);
  p.on('pageerror', e => bad.push(e.message)); await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(400);
  for (const t of ['Nová hra', 'Testovací', 'Testovací']) await p.evaluate(t => [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)).click(), t); await p.waitForTimeout(900); await require('./volno.js')(p);
  // vlastní trať na y = 80: depo, nádraží u ničeho, u dolu, u elektrárny
  const r = await p.evaluate(async () => {
    const M = q => import('/src/' + q + '.js'), { state: s } = await M('state'), B = await M('buildings'), T = await M('trucks'), G = await M('gameLoop'), C = await M('config'), out = {}; Object.assign(window, { s, B, T, C }); s.paused = true; s.money = 1e6; s.startYear = 1960;
    s.trucks = []; const Y = 80; for (let y = Y - 7; y < Y + 6; y++) for (let x = 5; x < 46; x++) { s.map[y][x] = C.T.GRASS; s.hgt[y][x] = s.hgt[y + 1][x] = s.hgt[y][x + 1] = s.hgt[y + 1][x + 1] = 0; if (s.bld[y][x] || s.road[y][x] || s.rail[y][x]) throw new Error('obsazeno ' + x + ',' + y + ' ' + s.bld[y][x]); }
    const W = await M('world'); W.heightsChanged();
    B.commitLine('rail', { x: 8, y: Y }, { x: 44, y: Y }); const st = (x0, x1) => { const m = B.commitLine('railStation', { x: x0, y: Y }, { x: x1, y: Y }); if (!/Postaveno/.test(m)) throw new Error(m); return s.stations[s.stations.length - 1]; };
    const near = (key, code, x) => { W.setBuilding(x, Y + 1, code); s.inds[key].push({ x, y: Y + 1, lv: 1, reserve: 9999, mined: 0, coal: 0, n: 0, mwh: 0 }); };
    out.none = st(10, 12); out.none = out.none.id; const a = st(19, 21), c = st(34, 36); near('coal', C.B.COAL, 19); near('power', C.B.POWER, 34);
    s.ghost = null; W.setBuilding(7, Y, C.B.RDEPOT); s.depots.push({ x: 7, y: Y, rail: true, face: 0 }); const d = s.depots[s.depots.length - 1]; window.d = d;
    const loco = C.LOCOS.find(l => l.year <= 1960 && l.power >= 5), coal = C.WAGONS.find(w => w.cargo === 'coal').id;
    const q = T.suggestRoute(d, ['coal']); out.route = q && [q.a.id, q.b.id].join() === [a.id, c.id].join(); out.fit = T.wagonsForRoute(loco, q); out.max = C.wagonsFit(3, loco); out.noRoute = T.suggestRoute(d, ['grain']) === null;
    out.buy = T.buyTrain(d, loco.id, Array(out.fit).fill(coal)); const k = window.k = s.trucks[s.trucks.length - 1]; out.orders = k.orders.map(o => o.id).join() === a.id + ',' + c.id;
    out.grain = T.buyTrain(d, loco.id, [C.WAGONS.find(w => w.cargo === 'grain').id]); out.grainEmpty = s.trucks[s.trucks.length - 1].orders.length === 0; s.trucks.pop();
    T.buyTrain(d, loco.id, []); const e = s.trucks[s.trucks.length - 1]; const e0 = e.orders.length; T.addWagon(e, coal); out.later = e0 === 0 && e.orders.length === 2; (await import('/src/orders.js')).addOrder(e); T.removeWagon(e, 0); T.addWagon(e, C.WAGONS[0].id); out.keep = e.orders.length === 3; s.trucks.pop();
    // zbourání nádraží na trase a stavba na stejném místě
    T.dispatchTruck(k); for (let i = 0; i < 500 && !(k.v && k.x > 13 && k.x < 18); i++) T.stepTruck(k); out.moving = k.v > 0; k.orders[1].full = true; const m0 = s.money;
    B.commitLine('bulldoze', { x: 35, y: Y }, { x: 35, y: Y }); out.gone = s.notice; out.back = k.returning && k.orders.length === 1; s.notice = null; s.money = 1e6; B.commitLine('rail', { x: 33, y: Y }, { x: 38, y: Y }); const n = st(34, 37);
    out.again = k.orders.length === 2 && k.orders[1].id === n.id && k.orders[1].full && !k.returning && !k.lost; k.orders[1].full = false;
    let earned = 0; for (let i = 0; i < 40000 && !k.earned; i++) { T.stepTruck(k); s.inds.coal.forEach(q => { q.coal = 50; }); } out.earned = k.earned;
    for (let i = 0; i < 3000 && s.trucks.some(t => t.out && Math.round(t.x) >= n.x && Math.round(t.x) <= n.x + 3); i++) T.stepTruck(k);
    B.commitLine('bulldoze', { x: 35, y: Y }, { x: 35, y: Y }); B.commitLine('rail', { x: 33, y: Y }, { x: 38, y: Y }); for (let i = 0; i < 9000 && k.out; i++) T.stepTruck(k); out.home = !k.out; T.resolveOrders(k); out.stay = k.orders.length === 1; out.why = T.dispatchTruck(k); out.still = k.out; for (let i = 0; i < 400; i++) T.stepTruck(k); out.roam = /volně/.test(T.truckStatus(k)); T.recallTruck(k); for (let i = 0; i < 9000 && k.out; i++) T.stepTruck(k); (await import('/src/orders.js')).addOrder(k); out.edit = !k.lost && k.orders.length === 2; s.notice = null;
    // mínus
    s.money = -500; const p1 = B.planLine('bulldoze', B.rectTiles({ x: 40, y: Y }, { x: 42, y: Y })); out.sold = B.commitLine('bulldoze', { x: 40, y: Y }, { x: 42, y: Y }); out.plan = p1.ok; out.got = s.money; out.one = B.commitLine('bulldoze', { x: 43, y: Y }, { x: 43, y: Y }); out.got1 = s.money;
    s.money = 10; out.poor = B.commitLine('rail', { x: 10, y: Y - 6 }, { x: 18, y: Y - 2 }, { x: 18, y: Y - 6 }); s.money = 500; out.half = B.commitLine('rail', { x: 10, y: Y - 7 }, { x: 24, y: Y - 2 }, { x: 24, y: Y - 7 }); s.money = 1e6;
    return out;
  }).catch(e => ({ err: e.message }));
  if (process.env.DBG) console.log(r);
  if (r.err) { console.log('CHYBA: ' + r.err); process.exit(1); } {
    ok(r.route && r.noRoute, 'návrh trasy'); ok(r.fit === r.max && r.fit < 5 && r.fit > 0, 'počet vagónů ' + r.fit + ' / ' + r.max); ok(r.orders && /Trasa/.test(r.buy), 'trasa po nákupu: ' + r.buy); ok(r.grainEmpty && /potřebuje nádraží/.test(r.grain), 'bez vhodného nádraží: ' + r.grain); ok(r.later && r.keep, 'trasa podle prvního vagónu / ruční úprava zůstane');
    ok(r.moving && r.back && /vrací se do depa/.test(r.gone), 'zbourané nádraží: ' + r.gone); ok(r.again, 'znovu postavené nádraží se nevrátilo do trasy'); ok(r.earned > 0, 'vlak po opravě trasy nevydělal'); ok(r.home && r.stay && r.still && r.roam && /volně/.test(r.why), 'bez trasy: ' + r.why); ok(r.edit, 'ruční oprava trasy');
    ok(r.plan === 3 && r.got > -500 && r.got1 > r.got, 'výkup v mínusu: ' + r.sold + ' ' + r.one); ok(/Nemáš dost peněz/.test(r.poor), 'málo peněz: ' + r.poor); ok(/chybí peníze/.test(r.half) && !/s obloukem/.test(r.half), 'půl oblouku: ' + r.half);
  }
  // hláška a tlačítka panelu: poslední tlačítko jde po odrolování klepnout i pod třířádkovou zprávou
  await p.evaluate(() => document.fullscreenElement && document.exitFullscreen()); await p.waitForTimeout(200);
  for (const [w, h] of [[844, 390], [740, 360], [667, 330]]) {
    await p.setViewportSize({ width: w, height: h });
    const q = await p.evaluate(async () => { const I = await import('/src/interface.js'); s.infoSel = null; s.truckSel = k; I.refreshPanels(); I.say('Vlak <b>21</b> koupen za 12000 Kč. Trasa: Nádraží 1 → Nádraží 2 (jde změnit). Tohle je dlouhá zpráva přes několik řádků, aby zakryla spodek panelu, jak se to stávalo dřív po nákupu.'); await new Promise(r => setTimeout(r, 200)); const e = document.getElementById('tp'); e.scrollTop = 1e5; await new Promise(r => setTimeout(r, 100)); const l = [...e.querySelectorAll('button')].pop(), c = l.getBoundingClientRect(), at = y => document.elementFromPoint(c.x + c.width / 2, y); return { t: l.textContent, ok: at(c.top + 3) === l && at(c.bottom - 3) === l, i: document.getElementById('i').offsetHeight }; });
    ok(q.t === 'Zavřít' && q.ok && q.i > 40, w + '×' + h + ': hláška zakrývá Zavřít ' + JSON.stringify(q)); if (OUT) await p.screenshot({ path: OUT + '/ctl-' + w + '.png' });
  }
  // sestavovač
  await p.setViewportSize({ width: 844, height: 390 }); const nv = await p.evaluate(async () => { const I = await import('/src/interface.js'), D = await import('/src/depotui.js'); s.truckSel = null; s.money = 1e6; B.commitLine('rail', { x: 33, y: 80 }, { x: 44, y: 80 }); if (!s.stations.some(q => q.y === 80 && q.x === 34)) B.commitLine('railStation', { x: 34, y: 80 }, { x: 36, y: 80 }); s.infoSel = { x: d.x, y: d.y }; I.refreshPanels(); D.openNew(d); await new Promise(r => setTimeout(r, 200)); return document.getElementById('nv').textContent; });
  ok(/Pojede Nádraží [^→]+ → Nádraží [^(]+\(/.test(nv) && !/0×/.test(nv), 'sestavovač: ' + nv); if (OUT) await p.screenshot({ path: OUT + '/ctl-nv.png' });
  // tah: rovná kolej, na konci prst sjede o 3 pole; na oddálené mapě to oblouk není, záměrný roh 8 × 6 ano
  const drag = async (z, dx, dy) => p.evaluate(async ([z, dx, dy]) => {
    const { cam } = await import('/src/camera.js'), I = await import('/src/interface.js'); s.infoSel = null; I.refreshPanels(); (await import('/src/depotui.js')).closeNew(); s.mode = 'rail'; s.line = null; cam.z = z; const X = 22, Y = 74; cam.x = 422 - (X - Y) * 16 * z; cam.y = 150 - (X + Y) * 8 * z;
    const c = document.querySelector('canvas'), ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { clientX: (x - y) * 16 * z + cam.x, clientY: (x + y + 1) * 8 * z + cam.y, pointerId: 7, bubbles: true }));
    ev('pointerdown', X, Y); for (let i = 1; i <= dx; i++) ev('pointermove', X + i, Y); for (let i = 1; i <= dy; i++) ev('pointermove', X + dx, Y + i); const on = !!(s.line && s.line.corner); ev('pointercancel', X + dx, Y + dy); s.line = null; return on; }, [z, dx, dy]);
  ok(await drag(0.6, 10, 3) === false, 'oddálená mapa: nechtěný oblouk'); ok(await drag(0.6, 8, 6), 'oddálená mapa: záměrný oblouk nevznikl'); ok(await drag(1.2, 8, 3), 'běžné přiblížení: oblouk za rohem 3 pole nevznikl');
  // výmoly: vznikají, panel opraví jeden i všechny, města se starají sama
  const holes = await p.evaluate(async () => {
    const I = await import('/src/interface.js'), o = {}, rnd = Math.random; s.mode = null; s.truckSel = null; s.infoSel = null; s.money = 1e6; o.world = B.allHoles().length; s.hole.forEach(q => q.fill(0)); Math.random = () => 0; s.notice = null; { const UP = await import('/src/upkeep.js'); s.road.forEach((r, y) => r.forEach((v, x) => UP.roadPass(x, y))); const d0 = s.day; s.day = 30; UP.dailyUpkeep(); s.day = d0; } Math.random = rnd; const l = B.allHoles();
    o.made = l.length; o.town = l.some(t => s.road[t.y][t.x] !== 1); o.note = s.notice; s.notice = null; const click = n => { s.holeSel = l[0]; I.refreshPanels(); [...document.querySelectorAll('#hp button')].find(q => q.textContent.startsWith(n)).click(); };
    let m = s.money; click('Opravit ('); o.one = B.allHoles().length === l.length - 1 && m - s.money === C.COST.holeRepair; m = s.money; click('Opravit všechny'); o.all = !B.allHoles().length && m - s.money === (l.length - 1) * C.COST.holeRepair; return o; });
  ok(holes.world === 2 && holes.made > 10 && !holes.town && /výmol/.test(holes.note) && holes.one && holes.all, 'výmoly ' + JSON.stringify(holes));
  // výzva k otočení telefonu zastaví čas a po otočení ho pustí; co zastavil hráč, zůstane stát
  const paused = () => p.evaluate(() => s.paused); await p.evaluate(() => { s.paused = false; }); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(150); ok(await paused(), 'na výšku čas běží');
  await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(150); ok(!await paused(), 'po otočení hra stojí'); await p.evaluate(() => { s.paused = true; }); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(150); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(150); ok(await paused(), 'otočení pustilo hru zastavenou hráčem');
  // úzký sloupec ikon: všechny jsou vidět bez posouvání, název je v záhlaví nástrojů, nabídka vozidel nic nepřekrývá
  for (const [w, hh] of [[740, 320], [1280, 720], [844, 390]]) {
    await p.setViewportSize({ width: w, height: hh }); await p.waitForTimeout(100);
    const r = await p.evaluate(async () => {
      const I = await import('/src/interface.js'), $ = i => document.getElementById(i), q = n => [...document.querySelectorAll('#bar button')].find(x => x.textContent.includes(n)), box = e => e.getBoundingClientRect(), o = {}; I.syncUI(); s.notice = null; I.say('');
      const bar = $('bar'); o.n = bar.children.length; o.w = box(bar).width; o.seen = [...bar.children].every(e => box(e).top >= 0 && box(e).bottom <= box($('t')).top && box(e).height >= 34) && bar.scrollHeight <= bar.clientHeight + 1;
      q('Železnice').click(); o.head = $('tbh').textContent; document.querySelector('#tb button[title="Nádraží"]').click(); o.tool = $('tbh').textContent; o.tb = box($('tb')).right <= box(bar).left && $('tb').scrollHeight <= $('tb').clientHeight + 1;
      I.openInfo(s.depots.find(d => d.rail)); [...document.querySelectorAll('#bp button')].find(e => /Nové vozidlo/.test(e.textContent)).click(); o.nv = $('nv').style.display === 'flex' && box($('nv')).right <= box(bar).left && box($('nv')).left >= box($('bp')).right && box($('nv').querySelector('.nvrow')).height > 10;
      q('Přehled').click(); o.fleet = $('fp').style.display === 'flex' && $('nv').style.display === 'none'; q('Přehled').click(); o.closed = $('fp').style.display === 'none' && !q('Přehled').className;
      I.syncUI(); return o; });
    ok(r.n === 7 && r.w <= 56 && r.seen && r.head === 'Železnice' && r.tool === 'Nádraží' && r.tb && r.nv && r.fleet && r.closed, w + ': sloupec ikon ' + JSON.stringify(r));
  }
  // uložená hra ze staré verze: není „prázdná“ a přepíše se až po potvrzení
  await p.evaluate(() => { localStorage.setItem('bohemian-transport-save-2', JSON.stringify({ version: 23, money: 5 })); document.getElementById('mn').click(); });
  const menu = t => p.evaluate(t => { const q = [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)); q.click(); return document.getElementById('menu').textContent; }, t);
  ok(/Pozice 2 – stará hra/.test(await menu('Uložit')), 'stará hra není poznat'); ok(/přepíšeš/.test(await menu('Pozice 2')) && await p.evaluate(() => JSON.parse(localStorage.getItem('bohemian-transport-save-2')).version) === 23, 'stará hra se přepsala bez potvrzení'); ok(/Uloženo do pozice 2/.test(await menu('Pozice 2')), 'po potvrzení se neuložilo');
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: ovládání'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
