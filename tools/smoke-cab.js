// Kontrola pohledu z kabiny: tunely, mosty všech tří typů, cizí vozidla (protijedoucí auto a autobus, vlak na sousední koleji, vlak v zatáčce a na mostě) a kabina letadla
// (na zemi, stoupání, zatáčka, nad městem, přistání). Nepovinný 1. argument = složka pro snímky, 2. argument = jen záběry, jejichž název obsahuje tento text.
const { chromium } = require('playwright');
const dir = process.argv[2], only = process.argv[3];
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); require('./oldlocos.js')(p);
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  await p.evaluate(async () => {
    const { state } = await import('/src/state.js'); const T = await import('/src/trucks.js'), B = await import('/src/buildings.js'); state.money = 1e7; state.startYear = 1965; state.day = 1; state.paused = true;
    window.S = state; window.T = T; window.C = await import('/src/cabview.js');
    B.commitLine('rail', { x: 10, y: 46 }, { x: 24, y: 46 }); B.commitLine('rail', { x: 24, y: 46 }, { x: 24, y: 58 }); B.commitLine('rail', { x: 10, y: 48 }, { x: 22, y: 48 });   // zatáčka a souběžná kolej
    const rd = state.depots.find(q => q.rail), cd = state.depots.find(q => !q.rail && !q.air), buy = fn => { const n = state.trucks.length; const m = fn(); if (state.trucks.length === n) throw new Error('nákup: ' + m); return state.trucks[n]; };
    window.V = { diesel: buy(() => T.buyTrain(rd, 5, ['pax'])), bus: buy(() => T.buyBus(cd)), steam: buy(() => T.buyTrain(rd, 3, ['pax', 'pax', 'mail', 'coal', 'wood', 'water'])), steam2: buy(() => T.buyTrain(rd, 1, ['coal', 'stone', 'wood'])),
      truck: buy(() => T.buyCoalTruck(cd)), wood: buy(() => T.buyTruck(cd)), mail: buy(() => T.buyMailTruck(cd)), bus2: buy(() => T.buyBus(cd)) };
    const ap = state.depots.find(d => d.air); if (ap) V.plane = buy(() => T.buyPlane(ap));
    state.trucks.forEach(k => { (k.wagons || []).forEach(w => { w.load = 18; }); if (!k.air && k.type !== 'train') k.load = 15; k.orders = []; k.out = false; });   // bez trasy: počet vagónů neomezí délka nástupišť
    // Postaví vozidlo na trasu: route = body od konce vlaku dopředu, d = kolik polí před koncem trasy lokomotiva stojí.
    window.place = (k, route, d = 0) => {
      const pts = []; for (let i = 0; i + 1 < route.length; i++) { const [ax, ay] = route[i], [bx, by] = route[i + 1], l = Math.hypot(bx - ax, by - ay), m = Math.round(l * 10); for (let j = 0; j < m; j++) pts.push({ x: ax + (bx - ax) * j / m, y: ay + (by - ay) * j / m }); } pts.push({ x: route.at(-1)[0], y: route.at(-1)[1] });
      const at = pts.length - 1 - Math.round(d * 10), q = pts[at], r = pts[Math.max(0, at - 1)], dx = q.x - r.x, dy = q.y - r.y;
      Object.assign(k, { x: q.x, y: q.y, out: true, v: 0.05, face: Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3), rot: 0, rev: false, path: pts.slice(at + 1).filter(t => Number.isInteger(t.x) && Number.isInteger(t.y)) });
      Object.defineProperty(k, 'hist', { value: pts.slice(0, at + 1), writable: true, enumerable: false, configurable: true });
    };
  });
  const cost = {};
  // others = [[vozidlo, trasa, d], …]; look = rozhlédnutí v radiánech; set = další hodnoty (letadlo)
  const shoot = async (name, who, route, o = {}) => {
    if (only && !name.includes(only)) return;
    await p.evaluate(([who, route, o]) => {
      C.closeCab(); S.trucks.forEach(k => { k.out = false; }); if (o.plane) Object.assign(V.plane, { out: true, fp: [] }, o.plane); (o.others || []).forEach(([v, r, d]) => place(V[v], r, d)); const k = V[who];
      if (route) place(k, route, o.d ?? 3); if (o.set) Object.assign(k, { out: true }, o.set); k.v = o.v || 0; C.openCab(k);
      if (o.look) { const r = document.getElementById('cab'), ev = (t, cx) => r.dispatchEvent(new PointerEvent(t, { clientX: cx, clientY: 200, pointerId: 1, bubbles: true })); ev('pointerdown', 600); ev('pointermove', 600 - o.look / 2.6 * innerWidth); }
      if (o.then) Object.assign(k, o.then);
    }, [who, route, o]);
    await p.waitForTimeout(o.wait || 450); const c = []; for (let i = 0; i < 9; i++) { c.push(await p.evaluate(() => C.cabCost)); await p.waitForTimeout(40); } c.sort((a, b) => a - b); cost[name] = c[1].toFixed(1) + '/' + c[4].toFixed(1);   // druhý nejlepší / prostřední z 9 snímků (prostřední zvedá zátěž počítače)
    if (dir) await p.screenshot({ path: dir + '/' + name + '.png' });
    await p.evaluate(() => document.getElementById('cab').dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true })));
  };
  const E = (x, y, l = 3) => [[x - 6, y], [x + l, y]];   // jízda po ose +x, vozidlo stojí v x
  const tun = [['tunel-pred', 9.2], ['tunel-vjezd', 11.9], ['tunel-uvnitr', 14], ['tunel-bok', 14, 0.8], ['tunel-vyjezd', 17.6], ['tunel-ven', 19.8]];
  for (const [nm, x, look] of tun) await shoot(nm, 'diesel', E(x, 86), { look });
  await shoot('tunel-zpet', 'diesel', [[21, 86], [12, 86]]);
  await shoot('silnicni-tunel', 'bus', E(43, 86), { others: [['truck', [[53, 86], [40, 86]], 5.5]] });
  await shoot('most-pred', 'diesel', E(57, 40)); await shoot('most-na', 'diesel', E(60, 40)); await shoot('most-bok', 'diesel', E(60, 40), { look: 0.8 });
  await shoot('silnicni-most', 'bus', E(58, 14), { others: [['wood', [[70, 14], [56, 14]], 4.6]] });
  await shoot('prejezd-vlak', 'diesel', E(33.4, 62)); await shoot('prejezd-auto', 'bus', [[36, 50], [36, 62]], { d: 3.4, others: [['steam', [[20, 62], [42, 62]], 3.5]], close: [36, 62] });
  // most za kopcem: obraz krajiny musí být stejný, ať je za kopcem most ocelový, nebo lanový; bez kopce se musí lišit
  if (!only) {
    const same = hill => p.evaluate(async hill => {
      const h0 = S.hgt.map(r => r.slice()), b0 = S.bridge.map(r => r.slice()), W = await import('/src/world.js'), out = []; S.trucks.forEach(k => { k.out = false; });
      if (hill) for (let y = 30; y < 52; y++) for (let x = 54; x < 57; x++) S.hgt[y][x] = 6; W.heightsChanged();
      for (const type of [5, 6]) { S.bridge.forEach(r => r.forEach((v, x) => { if (v > 3) r[x] = type; })); C.closeCab(); place(V.diesel, [[42, 40], [51, 40]], 3); V.diesel.v = 0; C.openCab(V.diesel); await new Promise(r => setTimeout(r, 500)); const c = document.querySelectorAll('#cab canvas')[1]; out.push(c.toDataURL()); }
      C.closeCab(); S.hgt.splice(0, S.hgt.length, ...h0); S.bridge.splice(0, S.bridge.length, ...b0); W.heightsChanged(); return out[0] === out[1];
    }, hill);
    if (!await same(true)) errs.push('most je vidět skrz kopec'); if (await same(false)) errs.push('kontrola mostu za kopcem nic neměří');
  }
  // vozidla
  await shoot('auto-proti', 'bus', E(24, 14), { others: [['truck', [[40, 14], [20, 14]], 6.3], ['bus2', [[40, 14], [20, 14]], 9], ['wood', [[20, 14], [40, 14]], 11.5], ['mail', [[40, 14], [20, 14]], 13]] });
  await shoot('auto-mijeni', 'truck', E(24, 14), { others: [['bus2', [[40, 14], [20, 14]], 5.2], ['wood', [[20, 14], [40, 14]], 14.7]] });
  await shoot('auto-krizovatka', 'bus', [[36, 50], [36, 62]], { d: 6, others: [['steam', [[20, 62], [42, 62]], 3.5]] });
  await shoot('vlak-soused', 'diesel', E(12, 46), { others: [['steam', [[4, 48], [22, 48]], 2]] });
  await shoot('vlak-soused-proti', 'diesel', E(12, 46), { others: [['steam2', [[24, 48], [12, 48]], 2.6]] });
  await shoot('vlak-soused-bok', 'diesel', E(14, 46), { look: 1.1, others: [['steam', [[10, 48], [22, 48]], 5]] });
  await shoot('vlak-zatacka', 'diesel', E(14, 46), { others: [['steam', [[10, 46], [24, 46], [24, 56]], 5.5]] });
  await shoot('vlak-zatacka-proti', 'diesel', E(17, 46), { others: [['steam2', [[24, 58], [24, 46], [14, 46]], 7.6]] });
  await shoot('vlak-v-zatacce-vlastni', 'steam', [[10, 46], [24, 46], [24, 56]], { d: 9.4, look: 1.6 });
  await shoot('vlak-nadrazi', 'diesel', E(17, 69), { others: [['steam', [[28, 68], [18, 68]], 3], ['steam2', [[18, 70], [28, 70]], 1]] });
  await shoot('vlak-na-moste', 'diesel', E(56, 40), { others: [['steam2', [[72, 40], [50, 40]], 10]] });
  await shoot('vlak-svah', 'diesel', E(63, 80), { others: [['steam2', [[62, 80], [78, 80]], 8]] });
  await shoot('mesto', 'bus', E(9, 14), { others: [['truck', [[20, 14], [8, 14]], 9.6]] });
  await shoot('les-silnice', 'bus', null, { set: { x: 62.5, y: 33, face: 0, path: [{ x: 70, y: 33 }] } });
  await shoot('les-okraj', 'diesel', E(64, 40), { look: -0.6 }); await shoot('les-stin', 'bus', null, { set: { x: 73, y: 33, face: 2, path: [{ x: 60, y: 33 }] } });
  // letadlo: A = první, B = druhé letiště; fp = body letu jako v air.js
  const ap = await p.evaluate(() => S.stations.filter(s => s.air).map(s => ({ x: s.x, y: s.y, big: !!s.big }))), [A, Bp] = ap.filter(s => s.big), M = ap.find(s => !s.big);   // A, Bp = velká letiště, M = malé
  if (!Bp || !M) errs.push('chybí letiště'); else {
    const pl = (name, model, set, o = {}) => shoot(name, 'plane', null, { v: 0.2, ...o, set: { fp: [], z: 0, hd: 0, model, ...set } }), up = (x, y, z, fp, hd = 0) => ({ x, y, z, hd, fp });
    await pl('letadlo-stojanka', 'plane_a10', up(M.x + 0.3, M.y + 1.05, 0, [], -Math.PI / 2), { v: 0 }); await pl('letadlo-stojanka-velke', 'plane_a320', up(A.x + 3.05, A.y + 1.45, 0, [], -Math.PI / 2), { v: 0 }); await pl('letadlo-pojezd', 'plane_il18', up(A.x + 6, A.y + 2.7, 0, [{ x: A.x + 1, y: A.y + 2.7, z: 0 }], Math.PI));
    await pl('letadlo-draha', 'plane_f7', up(M.x, M.y + 2.85, 0, [{ x: M.x + 3.4, y: M.y + 2.85, z: 0.12 }]));
    await pl('letadlo-stoupani', 'plane_dc3', up(A.x + 8.6, A.y + 3.85, 0.9, [{ x: A.x + 12, y: A.y + 3.85, z: 3 }]));
    await pl('letadlo-zatacka', 'plane_goliath', up(30, 30, 3, [{ x: 60, y: 30, z: 3 }]), { then: { hd: 2.4 }, wait: 700 });
    await pl('letadlo-mesto', 'plane_il18', up(34, 17, 3, [{ x: 70, y: 16, z: 3 }]));
    await pl('letadlo-nad-mestem', 'plane_a320', up(8, 14, 2.2, [{ x: 70, y: 14, z: 3 }]));
    await pl('letadlo-les', 'plane_f7', up(60, 33, 1.6, [{ x: 80, y: 33, z: 1.6 }]));
    await pl('letadlo-klesani', 'plane_b737', up(Bp.x - 5.6, Bp.y + 3.85, 1.7, [{ x: Bp.x + 0.4, y: Bp.y + 3.85, z: 0 }]));
    await pl('letadlo-pristani', 'plane_dc3', up(Bp.x - 2, Bp.y + 3.85, 0.5, [{ x: Bp.x + 0.4, y: Bp.y + 3.85, z: 0 }]));
    await pl('letadlo-kridlo', 'plane_f7', up(30, 30, 3, [{ x: 60, y: 30, z: 3 }]), { look: 1.9 }); await pl('letadlo-kridlo-proud', 'plane_a310', up(30, 30, 3, [{ x: 60, y: 30, z: 3 }]), { look: -1.9 });
    // cizí letadlo: z autobusu je vidět stojící i startující stroj
    await shoot('letadlo-zvenci', 'bus', null, { set: { x: M.x + 1.2, y: M.y + 4.3, face: 3, path: [] }, look: -0.1, plane: { x: M.x + 0.4, y: M.y + 1.9, z: 0, hd: 0.5, model: 'plane_dc3' } });
    await shoot('letadlo-zvenci-start', 'bus', null, { set: { x: M.x + 1.5, y: M.y + 5.2, face: 3, path: [] }, plane: { x: M.x + 1.6, y: M.y + 2.85, z: 0.45, hd: 0, model: 'plane_a10', v: 0.2 } });
  }
  for (const type of [4, 6]) { await p.evaluate(t => { [60, 61].forEach(x => { S.bridge[40][x] = t; }); }, type); await shoot('most-typ' + (type - 3), 'diesel', E(58.6, 40), { others: [['steam2', [[72, 40], [50, 40]], 12.2]] }); }
  console.log('ms na snímek (nejlepší/prostřední):', JSON.stringify(cost).replace(/"/g, '')); console.log(errs.length ? 'CHYBA kabina: ' + errs.join('; ') : 'OK: kabina'); await b.close(); })();
