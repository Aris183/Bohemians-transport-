// Rozjezdy a brzdění: auto, autobus a vlaky se rozjíždějí postupně, naložené pomaleji, před zastávkou, semaforem i v koloně přibrzdí a na místo vždy dojedou.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-motion.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); require('./oldlocos.js')(p);
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(400); await p.click('#menu button'); await p.waitForTimeout(200);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000); await require('./volno.js')(p);
  const r = await p.evaluate(async () => {
    const M = n => import('/src/' + n + '.js'), { state: s } = await M('state'), T = await M('trucks'), L = await M('gameLoop'), Tr = await M('traffic'), U = await M('buildings'), Mo = await M('motion'), { B } = await M('config'), out = {}, ok = (n, v, i) => { out[n] = [!!v, i]; };
    s.speedIndex = 3; s.startYear = 2015; s.money = 1e8; s.powerRule = false; const ring = s.signals; s.signals = []; s.trucks = [];
    const step = () => { Tr.trafficFrame(); L.simStep(); s.pops = []; s.trucks.forEach(k => { k.cond = 100; k.broken = 0; }); }, top = k => (T.isTrain(k) ? T.locoOf(k) : T.modelOf(k)).speed;
    // jízda z místa: za kolik sekund na 95 % rychlosti, největší skok rychlosti za krok (část plné rychlosti), rychlost při příjezdu
    const drive = (k, len) => { let t95 = 0, jump = 0, v = 0, n = 0, before = 0; while (k.path.length && n++ < 4000) { before = k.v; step(); if (!t95 && k.v >= top(k) * 0.95) t95 = n / 20; if (k.path.length) jump = Math.max(jump, Math.abs(k.v - v) / top(k)); v = k.v; } return { t95, jump: +jump.toFixed(3), arrive: +(before / top(k)).toFixed(2), left: k.path.length }; };
    const Y = 74, line = (m, a, c) => U.commitLine(m, { x: a, y: Y }, { x: c, y: Y }); line('rail', 2, 50); line('railStation', 2, 4); line('railStation', 48, 50); U.startGhost('railDepot', { x: 8, y: Y + 1 }); U.confirmGhost();
    const dep = s.depots.find(q => q.rail && q.y === Y + 1), A = s.stations.find(q => q.x === 2 && q.y === Y), E = s.stations.find(q => q.x === 48 && q.y === Y); for (let x = 0; x < s.rail.length; x++) if (s.rail[Y][x]) s.wire[Y][x] = 1;
    const train = (x, loco, wag, full) => { s.trucks = s.trucks.filter(k => k.keep); T.buyTrain(dep, loco, wag); const k = s.trucks[s.trucks.length - 1]; Object.assign(k, { out: true, x, y: Y, v: 0, path: [], hist: [], orders: [{ id: E.id }, { id: A.id }] }); if (full) k.wagons.forEach(w => { w.load = 20; }); let i = 0; while (!k.path.length && i++ < 50) step(); return k; };
    const all = { prazdny: drive(train(6, 2, ['coal', 'coal', 'coal'])), plny: drive(train(6, 2, ['coal', 'coal', 'coal', 'coal', 'coal'], true)), elektricka: drive(train(6, 10, ['pax', 'pax'])) };
    ok('vlak se rozjizdi postupne', Object.values(all).every(q => q.t95 > 1.5 && q.t95 < 15 && q.jump < 0.12 && !q.left), all); ok('nalozeny vlak se rozjizdi dele', all.plny.t95 > all.prazdny.t95 * 1.3); ok('do nadrazi vlak dobrzdi', Object.values(all).every(q => q.arrive < 0.35));
    // červený semafor: přibrzdí a zastaví před ním
    U.commitLine('signal', { x: 34, y: Y }, { x: 34, y: Y }); let k = train(42, 1, ['pax']); k.keep = 1; k.path = []; const wall = k; k = train(10, 10, ['pax', 'pax']); let hard = 0, v = 0, n = 0; while (n++ < 1500) { wall.x = 42; wall.path = []; wall.broken = 1e6; Tr.trafficFrame(); L.simStep(); if (!k.v && v > top(k) * 0.4) hard++; v = k.v; }
    ok('pred cervenou pribrzdi a stoji', !hard && k.x > 32 && k.x < 34 && !k.v, [k.x, hard]); wall.broken = 0; s.trucks = []; s.signals = [];
    // kolona aut na silnici: nikdo nenabourá, nikdo nezastaví z plné rychlosti
    // louka místo řetězce pivovaru (x 1–33, y 16–30), ať je na zkoušku volno
    { const inn = o => o.x <= 33 && o.y >= 16 && o.y <= 34; ['well', 'hopyard', 'farm', 'brewery', 'vineyard'].forEach(k => { s.inds[k] = s.inds[k].filter(o => !inn(o)); }); s.trucks = s.trucks.filter(k => !(k.home && inn(k.home))); s.stations = s.stations.filter(o => !inn(o)); s.depots = s.depots.filter(o => !inn(o)); for (let y = 16; y <= 34; y++) for (let x = 1; x <= 33; x++) { s.bld[y][x] = 0; s.road[y][x] = 0; s.org[y][x] = null; } }
    const y2 = [...Array(s.rail.length - 12).keys()].map(q => q + 5).find(q => { for (let x = 1; x < 53; x++) for (let j = -5; j < 4; j++) if (s.map[q + j][x] === 2 || s.bld[q + j][x] || s.rail[q + j][x] || s.road[q + j][x] || s.hgt[q + j][x] !== s.hgt[q][1] || (s.wire[q + j][x])) return false; return true; }); U.commitLine('road', { x: 2, y: y2 }, { x: 50, y: y2 }); const W = await M('world'); [3, 48].forEach(x => { s.inds.coal.push({ x, y: y2 - 4, lv: 1, coal: 0, reserve: 0, mined: 0 }); W.setBuilding(x, y2 - 4, B.COAL); });
    const msg = [3, 49].map(x => { const a = U.startGhost('stop', { x, y: y2 }); return [a, U.confirmGhost()]; }); U.startGhost('depot', { x: 8, y: y2 + 1 }); U.confirmGhost();
    const d = s.depots.find(q => !q.rail && !q.air && q.y === y2 + 1), S1 = s.stations.find(q => q.x === 3 && q.y === y2), S2 = s.stations.find(q => q.x === 49 && q.y === y2);
    if (!d || !S1 || !S2) throw Error('silnice ' + [y2, !!d, !!S1, !!S2, JSON.stringify(msg), JSON.stringify(s.stations.slice(-2))]); const say = []; for (let i = 0; i < 5; i++) { T.buyCoalTruck(d); const c = s.trucks[s.trucks.length - 1]; c.orders = [{ id: S1.id, act: 'drop' }, { id: S2.id, act: 'drop' }]; c.oi = 1; if (i) c.load = T.capOf(c); say.push(T.dispatchTruck(c)); }
    let near = 9, stops = 0; const vs = new Map(), lap = s.trucks.map(c => c.odo || 0); for (let i = 0; i < 6000; i++) { step(); for (const c of s.trucks) { if (!c.v && (vs.get(c) || 0) > top(c) * 0.6) stops++; vs.set(c, c.v); for (const e of s.trucks) if (e !== c && e.face === c.face && c.v && c.x > 11 && c.x < 47 && e.x > 11 && e.x < 47) near = Math.min(near, Math.abs(c.x - e.x)); } }
    ok('kolona aut', s.trucks.length === 5 && near > 0.55 && stops === 0 && s.trucks.every((c, i) => c.odo - lap[i] > 80), { near: +near.toFixed(2), stops, ujeto: s.trucks.map((c, i) => c.odo - lap[i]), say: say[0] });
    // plný provoz na okruhu se semafory: kolikrát vlak zastaví z více než poloviny rychlosti naráz
    s.trucks = []; s.signals = ring; const RW = s.stations.find(q => q.x === 4 && q.y === 50), RE = s.stations.find(q => q.x === 33 && q.y === 47), rd = s.depots.find(q => q.x === 30 && q.y === 54);
    for (let i = 0; i < 5; i++) { T.buyTrain(rd, [1, 2, 3, 4][i % 4], ['pax', 'coal']); const t = s.trucks[i]; t.orders = [{ id: RW.id }, { id: RE.id }]; t.oi = i % 2; T.dispatchTruck(t); }
    let slam = 0, halts = 0; vs.clear(); for (let i = 0; i < 12000; i++) { step(); for (const t of s.trucks) { const q = vs.get(t) || 0; if (!t.v && q) { halts++; if (q > top(t) * 0.5) slam++; } vs.set(t, t.v); } } ok('okruh: vlaky brzdi vcas', !s.wrecks.length && halts > 20 && slam <= halts * 0.05, { zastaveni: halts, naraz: slam });
    return out;
  });
  const bad = Object.entries(r).filter(([, v]) => !v[0]); Object.entries(r).forEach(([n, v]) => console.log((v[0] ? 'ok    ' : 'CHYBA ') + n + ' ' + JSON.stringify(v[1] ?? '')));
  console.log(bad.length || errs.length ? 'CHYBA rozjezdy: ' + [...bad.map(q => q[0]), ...errs].join('; ') : 'OK: rozjezdy a brzdění'); await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
