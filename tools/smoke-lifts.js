// Mosty nad plavební cestou (src/lift.js, lab/world3d/lifts3d.js, boats3d.js): druhy mostů a přirážka, hustý provoz lodí, aut a vlaků několik let bez průniku a bez uváznutí,
// prostorová kontrola každého vrcholu lodi proti mostovce a pilířům (zvedací, vysoký, dřevěný, ocelový i lanový most), starší uložená hra s lodí pod zavřeným mostem a ruční řízení.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-lifts.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(), bad = [];
  p.on('pageerror', e => bad.push('chyba: ' + e.message)); p.on('console', m => { if (m.type() === 'error') bad.push('konzole: ' + m.text().slice(0, 200)); });
  const ok = (c, t) => { if (!c) { bad.push(t); console.log('! ' + t); } };
  const ready = () => p.waitForFunction(() => window.SVET && SVET.view.ready && !SVET.world.list.some(c => c.dirty && c.d < 900), null, { timeout: 60000, polling: 200 });
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await ready();

  // 1. svět: řeka x 30–31, uprostřed (y 38–46) široká x 26–35; pět krátkých mostů (zvedací) a dva dlouhé (vysoké), silnice i kolej, všechny typy
  const made = await p.evaluate(async () => {
    const W = await import('/lab/world3d/main.js'), D = await import('/src/buildings.js'), C = await import('/src/config.js'), Tr = await import('/src/trucks.js'), L = await import('/src/lift.js'), Sh = await import('/src/ships.js'), Ec = await import('/src/economy.js'), S = SVET.state;
    W.start({ size: 64, seed: 3, terrain: 'flat', towns: 'none', industry: 'few', water: 'none', rivals: 'none', nova: true });
    for (const k of ['map', 'bld', 'org', 'house', 'road', 'rail', 'stock', 'hgt', 'fnd', 'bw', 'bridge', 'wire', 'tunnel', 'dg', 'cut', 'pline']) S[k].forEach(r => r.fill(k === 'org' ? null : 0)); S.towns.length = 0; for (const k in S.inds) S.inds[k] = [];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const w = y > 37 && y < 47 ? 4 : 0; if (x >= 30 - w && x <= 31 + w) S.map[y][x] = 2; } Sh.waterChanged(); S.startYear = 1920; Ec.syncPrices(); S.money = 1e8; S.paused = true;
    const out = {}, line = (m, a, b) => D.commitLine(m, { x: a[0], y: a[1] }, { x: b[0], y: b[1] }), put = (m, x, y) => { S.mode = m; D.startGhost(m, { x, y }); const r = D.confirmGhost(); S.mode = null; return r; }, plan = (y, a, b, rail) => D.planBridge(D.lineTiles({ x: a, y }, { x: b, y }), rail);
    const br = (y, a, b, rail, id) => { line(rail ? 'rail' : 'road', [8, y], [a, y]); line(rail ? 'rail' : 'road', [b, y], [54, y]); const q = plan(y, a, b, rail), m0 = S.money, r = q.ok ? D.buildBridge(q, id) : q.msg; return [q.kind, r, m0 - S.money]; };
    // bez přístavu je krátký most nízký a levnější, s přístavem zvedací; dlouhý je vždy vysoký
    line('road', [8, 16], [29, 16]); line('road', [32, 16], [54, 16]); const a = plan(16, 29, 32, false); put('port', 32, 4); put('port', 32, 57); const c = plan(16, 29, 32, false);
    out.low = [a.kind, a.options[0].total]; out.lift = [c.kind, c.options[0].total]; out.fee = C.COST.lift; out.note = [L.kindNote(c.kind, true), L.kindNote('high'), L.kindNote('low')];
    out.made = [br(16, 29, 32, false, 1), br(20, 29, 32, false, 2), br(24, 29, 32, false, 3), br(30, 29, 32, true, 2), br(51, 29, 32, true, 1), br(40, 25, 36, true, 3), br(44, 25, 36, false, 3)];
    out.kinds = [[30, 16], [31, 20], [30, 24], [30, 30], [30, 51], [30, 40], [30, 44]].map(([x, y]) => L.bridgeKind(x, y)); out.desc = [[30, 16], [30, 44]].map(([x, y]) => D.describeTile ? JSON.stringify(D.describeTile({ x, y })) : '');
    out.fit = [[0, 5, 0], [1, 5, 0], [2, 5, 0], [0, 2, 0], [0, 2, 2]].map(q => L.clearAt(...q));
    for (const y of [30, 40, 51]) { line('railStation', [10, y], [13, y]); line('railStation', [48, y], [51, y]); put('railDepot', 18, y + 1); }
    for (const y of [16, 20, 24, 44]) { put('paxStop', 12, y); put('paxStop', 48, y); put('depot', 20, y + 1); }
    const st = f => S.stations.filter(f).map(s => ({ id: s.id })), loco = C.LOCOS.find(l => l.kind === 'steam');
    for (const y of [16, 20, 24, 44]) for (let i = 0; i < 3; i++) { Tr.buyBus(S.depots.find(d => d.y === y + 1)); S.trucks.at(-1).orders = st(s => s.y === y && !s.port); }
    for (const y of [30, 40, 51]) { Tr.buyTrain(S.depots.find(d => d.rail && d.y === y + 1), loco.id, ['pax', 'pax']); S.trucks.at(-1).orders = st(s => s.y === y && !s.port); }
    const pd = S.depots.filter(d => d.port); S.startYear = 1965; Ec.syncPrices(); ['ship_vlecny', 'ship_motor', 'ship_tlacny', 'ship_parnik', 'ship_vyletni', 'ship_tlacny', 'ship_parnik', 'ship_motor', 'ship_vyletni', 'ship_vlecny'].forEach((m, i) => { Tr.buyShip(pd[i % 2], 'pax'); const k = S.trucks.at(-1); k.orders = st(s => s.port); k.look = m; });
    S.trucks.forEach(k => Tr.dispatchTruck(k)); SVET.view.fixed = true; SVET.view.quality = 'low'; W.applyQuality(); SVET.world.reset(); out.n = S.trucks.filter(k => k.out).length; return out;
  });
  console.log(JSON.stringify(made)); ok(made.low[0] === 'low' && made.lift[0] === 'lift' && made.lift[1] === made.low[1] + made.fee, 'přirážka za zvedací most'); ok(made.kinds.join() === 'lift,lift,lift,lift,lift,high,high', 'druhy mostů: ' + made.kinds);
  ok(made.fit.join() === 'false,false,true,false,true', 'podjezd: ' + made.fit); ok(made.made.every(q => /Postaven/.test(q[1])) && /zvedací/.test(made.made[0][1]) && !/zvedací/.test(made.made[5][1]), 'hlášky o stavbě'); ok(/Zvedací/.test(made.desc[0]) && /Vysoký/.test(made.desc[1]), 'popis pole: ' + made.desc); ok(made.n === 25, 'vyjelo ' + made.n + ' vozidel');

  // 2. čtyři roky provozu: loď není nikdy nad zavřeným mostem, na otevřeném mostě nikdy nikdo není a nic nestojí donekonečna
  const drive = (steps, o = {}) => p.evaluate(async ([steps, o]) => {
    const G = await import('/src/gameLoop.js'), L = await import('/src/lift.js'), T = await import('/src/traffic.js'), Tr = await import('/src/trucks.js'), S = SVET.state, W = window.LT = o.fresh || !window.LT ? { hull: 0, deck: 0, still: {}, last: new Map(), up: {}, n: 0, wait: { ship: 0, car: 0, train: 0 }, odo: new Map(), info: [] } : window.LT, spans = [];
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (S.bridge[y][x]) { const s = L.spanAt(x, y); if (!s.i && L.bridgeKind(x, y) === 'lift') spans.push([x, y, s.len]); }
    for (let i = 0; i < steps; i++) {
      if (i % 10) G.simStep(); else { S.speedIndex = 0; S.acc = 1; G.update(); } S.pops.length = 0; S.money = 1e8; W.n++;
      const cars = S.trucks.filter(k => k.out && !k.ship), up = spans.map(([x, y]) => L.liftUp(x, y));
      for (const k of S.trucks) {
        if (!k.out) continue; if (!W.odo.has(k.id)) W.odo.set(k.id, k.odo || 0); const g = k.ship ? 'ship' : k.type === 'train' ? 'train' : 'car', key = k.x + ',' + k.y, l = W.last.get(k.id); if (l && l[0] === key) { l[1]++; if (l[1] > (W.still[g] || 0)) W.still[g] = l[1]; } else W.last.set(k.id, [key, 0]); if (k.lift && !k.v) W.wait[g]++;
        if (k.ship) { const X = k.x + (k.ox || 0), Y = k.y + (k.oy || 0), c = Math.cos(k.hd), s = Math.sin(k.hd), H = 0.975; spans.forEach(([x0, y0, len], j) => { if (Math.abs(Y - y0) > 1.6) return; for (let a = -H; a <= H; a += H / 8) for (const q of [-0.18, 0.18]) { const y = Y + s * a + c * q, x = X + c * a - s * q; if (Math.abs(y - y0) < 0.4 && x > x0 - 0.5 && x < x0 + len - 0.5 && up[j] < 1) { W.hull++; if (W.info.length < 4) W.info.push(['loď', k.id, X, Y, up[j]]); return; } } }); }
      }
      spans.forEach(([x0, y0, len], j) => { if (up[j] > 0) { W.up[y0] = (W.up[y0] || 0) + 1; for (const k of cars) if (Math.abs(k.y - y0) < 9 && (k.type === 'train' ? T.trainPoints(k) : [k]).some(q => Math.abs(q.y - y0) < 0.4 && q.x > x0 - 0.62 && q.x < x0 + len - 0.38)) { W.deck++; if (W.info.length < 4) W.info.push(['vozidlo', k.id, k.x, k.y, up[j]]); } } });
    }
    const far = S.trucks.map(k => [k.ship ? 'ship' : k.type === 'train' ? 'train' : 'car', (k.odo || 0) - (W.odo.get(k.id) || 0)]); return { hull: W.hull, deck: W.deck, still: W.still, up: Object.values(W.up).map(v => +(v / W.n).toFixed(2)), wait: W.wait, min: ['ship', 'car', 'train'].map(g => Math.round(Math.min(...far.filter(q => q[0] === g).map(q => q[1])))), info: W.info, days: S.day };
  }, [steps, o]);
  let r; for (let i = 0; i < 12; i++) r = await drive(5000, { fresh: !i }); console.log('provoz', JSON.stringify(r));
  ok(!r.hull && !r.deck, 'průnik: ' + JSON.stringify(r.info)); ok(r.still.ship < 3000 && r.still.car < 3000 && r.still.train < 3000, 'nejdelší stání (kroků): ' + JSON.stringify(r.still)); ok(r.wait.car > 50 && r.wait.train > 10, 'vozidla nečekala: ' + JSON.stringify(r.wait)); ok(r.up.length === 5 && r.up.every(v => v > 0.05 && v < 0.85), 'podíl otevření: ' + r.up); ok(Math.min(...r.min) > 150, 'nejmenší ujetá vzdálenost: ' + r.min);

  // 3. prostorově: každý vrchol každé lodi proti spodku mostovky, pilířům a zvednutým mostům
  const space = await p.evaluate(async () => {
    const G = await import('/src/gameLoop.js'), L = await import('/src/lift.js'), W3 = await import('/lab/world3d/land.js'), LF = await import('/lab/world3d/lifts3d.js'), S = SVET.state, M = 12, F = SVET.fleet, out = { hits: 0, near: 99, seen: {}, bend: 0, fold: 0, info: [], under: 0 }; S.trucks.filter(k => k.ship).forEach(k => { k.model = k.look; k.load = k.id % 2 ? 0 : 1e6; });
    for (let i = 0; i < 6000; i++) {
      G.simStep(); F.tick(performance.now()); if (i % 4) continue; S.pops.length = 0;
      for (const r of F.list) { if (!r.k.ship) continue; out.bend = Math.max(out.bend, Math.abs(r.bend)); out.fold = Math.max(out.fold, r.fold);
        for (let u = 0; u < r.n; u++) { const o = u * 6, X = r.b[o], H = r.b[o + 1], Z = r.b[o + 2], y0 = Math.round(Z / M - 0.5); let near = false; for (let j = -1; j <= 1; j++) if (S.bridge[y0 + j] && S.bridge[y0 + j][31]) near = true; if (!near) continue;
          const c = Math.cos(r.b[o + 3]), s = Math.sin(r.b[o + 3]), cp = Math.cos(r.b[o + 4]), sp = Math.sin(r.b[o + 4]), P = r.kinds[u].t.pos; for (let q = 0; q < P.length; q += 9) {
            const a = P[q] * cp - P[q + 1] * sp, h = H + P[q] * sp + P[q + 1] * cp, x = (X + c * a - s * P[q + 2]) / M, z = (Z + s * a + c * P[q + 2]) / M, tx = Math.floor(x), tz = Math.floor(z); if (!S.bridge[tz] || !S.bridge[tz][tx] || Math.abs(z - tz - 0.5) > 0.37) continue;
            const e = L.liftUp(tx, tz), t = S.bridge[tz][tx], free = W3.deckY(tx, tz, x - tx) + LF.RISE * e * e * (3 - 2 * e) - ((t - 1) % 3 === 2 ? 0.9 : 0.55) - h; out.under++; if (r.k.model) out.seen[r.k.model] = 1; if (free < out.near) { out.near = +free.toFixed(2); out.who = [r.k.model, u, tz]; } if (free < 0) { out.hits++; if (out.info.length < 4) out.info.push([r.k.model, u, tz, +free.toFixed(2), e]); }
          } } }
    } return out;
  }); console.log('prostor', JSON.stringify(space)); ok(!space.hits && space.under > 5000, 'loď protíná most: ' + JSON.stringify(space.info)); ok(Object.keys(space.seen).length === 5, 'pod mosty nepropluly všechny typy'); ok(space.fold === 1, 'komín se nesklápí');
  if (OUT) { await p.evaluate(() => { const r = SVET.rig; r.follow = null; r.look(31, 22, 150, 0.8, 0.45, true); r.step(3); r.step(3); }); await ready(); await p.waitForTimeout(600); await p.screenshot({ path: OUT + '/mosty.png' }); }

  // 3b. auto na mostě v protisměru (dokončilo tam předjíždění) proti autu, které čeká u závor: musí z mostu odjet, jinak se most nikdy nezvedne a lodě stojí navždy
  const head = await p.evaluate(async () => {
    const G = await import('/src/gameLoop.js'), L = await import('/src/lift.js'), Sh = await import('/src/ships.js'), S = SVET.state, all = S.trucks, way = (a, b, y) => { const r = []; for (let x = a; x !== b; x += Math.sign(b - a)) r.push({ x: x + Math.sign(b - a), y }); return r; };
    const [a, c] = all.filter(k => k.type === 'bus' && !k.ship && Math.round(k.home.y) === 25), s = all.find(k => k.ship); S.trucks = [a, c, s]; L.resetLifts();
    Object.assign(a, { x: 30.05, y: 24, face: 2, side: 1, pass: 0, v: 0, wait: 0, queue: 0, path: way(30, 14, 24), broken: 0, service: false }); Object.assign(c, { x: 29.06, y: 24, face: 0, side: 0, pass: 0, v: 0, wait: 0, queue: 0, path: [{ x: 30, y: 24 }, ...way(30, 46, 24)], broken: 0, service: false }); Object.assign(s, { x: 31, y: 27, hd: -Math.PI / 2, ox: 0.2, oy: 0, moor: null, v: 0, path: Sh.waterPath(31, 27, 31, 12) });
    let up = 0, past = 0, met = 0; for (let i = 1; i <= 2500; i++) { G.simStep(); S.pops.length = 0; S.money = 1e8; if (a.queue > 0 || a.gateQ) met = 1; if (!up && L.liftUp(30, 24) >= 1) up = i; if (!past && s.y < 22) past = i; } S.trucks = all; L.resetLifts(); return { met, up, past };
  }); console.log('čelně na mostě', JSON.stringify(head)); ok(head.met && head.up && head.past, 'auto na mostě proti čekajícímu uvázlo: ' + JSON.stringify(head));

  // 4. uložení, načtení a starší hra: lodě pod zavřenými mosty a vozidla na nich se rozejdou, nic nezůstane stát
  const old = await p.evaluate(async () => {
    const V = await import('/src/saves.js'), T = await import('/src/traffic.js'), S = SVET.state; const ship = S.trucks.filter(k => k.ship), Sh = await import('/src/ships.js');
    ship.slice(0, 3).forEach((k, i) => { const y = [16, 20, 30][i]; k.x = 31; k.y = y; k.hd = Math.PI / 2; k.ox = -0.2; k.oy = 0; k.moor = null; k.v = 0.02; k.path = Sh.waterPath(31, y, 31, 55); }); const bus = S.trucks.find(k => k.type === 'bus' && !k.ship && k.out && Math.abs(k.y - 20) < 0.1); if (bus) bus.v = 0;
    const txt = V.gameText(), o = JSON.parse(txt); (o.trucks || (o.state && o.state.trucks) || []).forEach(k => { delete k.lift; delete k.liftOn; }); const m = V.loadText(JSON.stringify(o)); (await import('/src/economy.js')).syncPrices(); SVET.fleet.reset(); S.paused = true; return [String(m), S.trucks.length, S.trucks.filter(k => k.lift || k.liftOn).length];
  }); await drive(600, { fresh: true }); for (let i = 0; i < 4; i++) r = await drive(5000, { fresh: !i }); console.log('stará hra', JSON.stringify(old), JSON.stringify(r)); ok(old[1] === 25, 'po načtení chybí vozidla'); ok(!r.hull && !r.deck, 'po načtení průnik: ' + JSON.stringify(r.info)); ok(Math.max(r.still.ship, r.still.car, r.still.train) < 3000, 'po načtení něco stojí: ' + JSON.stringify(r.still)); ok(Math.min(...r.min) > 40, 'po načtení nejede: ' + r.min);

  // 5. zbourání přístavů: lodě zmizí z vody, mosty se zavřou a přestanou být zvedací
  const end = await p.evaluate(async () => { const G = await import('/src/gameLoop.js'), L = await import('/src/lift.js'), S = SVET.state; S.trucks = S.trucks.filter(k => !k.ship); S.stations = S.stations.filter(s => !s.port); S.depots = S.depots.filter(d => !d.port); (await import('/src/ships.js')).waterChanged(); for (let i = 0; i < 1500; i++) G.simStep(); return [L.bridgeKind(30, 16), L.liftUp(30, 16), L.liftShut(30, 16), L.bridgeKind(30, 40)]; }); console.log('bez přístavu', JSON.stringify(end)); ok(end.join() === 'low,0,false,high', 'bez přístavu: ' + end);

  await b.close(); if (bad.length) { console.log('CHYBY:\n' + bad.join('\n')); process.exit(1); } console.log('OK: zvedací a vysoké mosty, lodě pod nimi');
})();
