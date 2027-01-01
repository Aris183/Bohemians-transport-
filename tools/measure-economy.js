// Měření výdělků: na prázdné mapě postaví trasy různých délek (auto, autobus, nákladní a osobní vlak, 4 auta na jednom dole) a spočítá čistý roční zisk a návratnost.
// Není to kontrola, jen vypíše tabulku; hodí se před změnou rychlosti nebo cen a po ní. Použití: python3 -m http.server 8765 & a node tools/measure-economy.js [port] [sada]
// Letiště: node tools/measure-economy.js [port] air = malé, střední a velké město (100, 450 a 1500 obyvatel), trasy 20, 40 a 80 polí, všechna letadla prodávaná v daném roce, 1 až 4 letadla.
const { chromium } = require('playwright');
// Jeden rok letecké sady: na prázdné mapě vždy několik nezávislých linek pod sebou. zisk = příjem − provoz − údržba obou letišť, odpis = zisk po odpisu letišť (20 let), návrat = (letadla + obě letiště) ÷ zisk.
const airSet = async ([year, rows]) => {
  const im = n => import('/src/' + n + '.js'), { state: s } = await im('state'), S = await im('state'), C = await im('config'), U = await im('buildings'), T = await im('trucks'), L = await im('gameLoop'), E = await im('airecon'), V = await im('eras'), P = await im('passengers'), { settings } = await im('settings'), B = C.B, out = [];
  settings.inflation = 'off'; settings.costs = 'medium'; settings.weather = false; let q = 7; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let i0 = 0; i0 < rows.length; i0 += 5) {
    C.setMapSize(128); S.resetGame(); const N = C.N; for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) s.hgt[y][x] = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { s.map[y][x] = 0; s.stock[y][x] = 0; s.bld[y][x] = 0; s.road[y][x] = 0; s.rail[y][x] = 0; s.org[y][x] = null; s.house[y][x] = 0; s.bridge[y][x] = 0; }
    Object.keys(s.inds).forEach(k => { s.inds[k] = []; }); Object.assign(s, { sights: [], towns: [], trucks: [], stations: [], depots: [], startYear: year, day: 1, money: 1e8, powerRule: false, powerFrom: 3000, loan: 0 }); let tid = 1;
    // Město: domy v kruhu s hustotou jako u vygenerovaných měst, letiště stojí těsně na jeho jižním okraji.
    const town = (cx, bottom, pop) => { const id = tid++, r = pop < 200 ? 2.6 : pop < 800 ? 4.6 : 6.4, cy = bottom - Math.ceil(r), spots = []; for (let y = Math.ceil(cy - r); y <= bottom; y++) for (let x = Math.ceil(cx - r); x <= cx + r; x++) if ((x * 7 + y * 3) % 9 < 4 && Math.hypot(x - cx, y - cy) <= r) spots.push([x, y]); spots.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy)); const each = pop / spots.length; let sum = 0, h = 0;
      spots.forEach(([x, y], i) => { const want = each * (i + 1) - sum, t = [1, 2, 3, 4].reduce((a, b) => Math.abs(C.HOUSE_POP[b] - want) < Math.abs(C.HOUSE_POP[a] - want) ? b : a); sum += C.HOUSE_POP[t]; h++; s.bld[y][x] = B.HOUSE; s.org[y][x] = { x, y }; s.house[y][x] = id * 8 + t; }); s.towns.push({ id, name: 'T' + id, x: cx, y: cy, r: 5, pop: sum, kind: 1, houses: h }); };
    const lines = rows.slice(i0, i0 + 5).map((o, j) => { const y = 14 + j * 24, x0 = 12, mode = o.big ? 'airportBig' : 'airport', a = s.stations.length, w = o.big ? 8 : 4; [x0, x0 + o.D].forEach(x => { town(x, y, o.pop); s.mode = mode; U.startGhost(mode, { x: x - w / 2, y: y + 1 }); U.confirmGhost(); });
      const st = s.stations.slice(a); if (st.length !== 2) return { ...o, chyba: 'letiště ' + st.length }; const d = s.depots.find(d => d.x === st[0].x && d.y === st[0].y), t0 = s.trucks.length; for (let i = 0; i < o.n; i++) T.buyPlane(d, V.vehicleById(o.id)); const v = s.trucks.slice(t0); v.forEach(k => { k.orders = st.map(z => ({ id: z.id })); T.dispatchTruck(k); }); return { ...o, v, st }; });
    const days = n => { for (let i = 0; i < n * C.DAY_TICKS; i++) { s.speedIndex = 0; s.acc = 1; L.update(); for (let j = 0; j < 19; j++) L.simStep(); s.pops = []; s.sfxQ = []; s.towns.forEach(t => { t.gp = 0; }); s.trucks.forEach(k => { k.cond = 100; k.broken = 0; }); } }, sum = (o, f) => o.v.reduce((a, k) => a + (k[f] || 0), 0);
    const ok = lines.filter(o => o.v); days(120); ok.forEach(o => { o.e = sum(o, 'earned'); o.c = sum(o, 'costs'); o.p = sum(o, 'carried'); }); days(360);
    lines.forEach(o => { if (!o.v) { out.push(o); return; } const inc = sum(o, 'earned') - o.e, run = sum(o, 'costs') - o.c, up = 12 * o.st.reduce((a, z) => a + E.airportUpkeep(z), 0), price = o.v.reduce((a, k) => a + k.price, 0), port = 2 * C.COST[o.big ? 'airportBig' : 'airport'], net = inc - run - up;
      out.push({ let: o.id.slice(6) + (o.n > 1 ? ' ×' + o.n : ''), big: !!o.big, n: o.n, pop: o.pop, D: o.D, dosah: Math.round((P.townReach ? P.townReach(o.st[0]) : P.catchment(o.st[0].x, o.st[0].y, o.big ? 8 : 4, o.big ? 5 : 4)).pop), lidi: sum(o, 'carried') - o.p, prijem: Math.round(inc), provoz: Math.round(run), udrzba: up, zisk: Math.round(net), odpis: Math.round(net - port / 20), invest: price + port, navrat: net > 0 ? Math.round((price + port) / net * 10) / 10 : null }); });
  }
  return out;
};
const airYear = async (b, port, year) => {
  const p = await b.newPage(); p.on('pageerror', e => console.log('CHYBA', e.message)); await p.goto('http://localhost:' + port + '/?2d'); await p.waitForTimeout(400);
  const models = await p.evaluate(async year => { const V = await import('/src/eras.js'), A = await import('/src/airtraffic.js'); return A.planesIn ? A.planesIn({ big: true }, year).map(m => [m.id, !!m.big]) : [false, true].map(big => { const st = { x: 0, y: 0 }, l = V.VEHICLES.filter(v => v.kind === 'plane' && v.from <= year && !!v.big === big); return l.length && [l.pop().id, big]; }).filter(Boolean); }, year);
  const rows = []; for (const [id, needBig] of models) for (const pop of [100, 450, 1500]) for (const D of [20, 40, 80]) for (const n of D === 40 ? [1, 2, 4] : D === 80 && needBig ? [1, 4] : [1]) { if (!needBig) rows.push({ id, pop, D, n, big: 0 }); if (needBig && year >= 1937) rows.push({ id, pop, D, n, big: 1 }); }
  const r = await p.evaluate(airSet, [year, rows]); await p.close(); return r;
};
module.exports = { airSet };
if (require.main === module) (async () => {
  const b = await chromium.launch(), port = process.argv[2] || 8765, only = process.argv[3];   // druhý parametr: jen jedna sada (např. 3 = lodě)
  if (process.argv[3] === 'air') { for (const { year, r } of await Promise.all([1930, 1960, 1990, 2012].map(async y => ({ year: y, r: await airYear(b, port, y) })))) { console.log('== ' + year); r.forEach(o => console.log(o.chyba ? JSON.stringify(o) : [o.let, o.big ? 'velké' : 'malé', o.pop + ' ob.', o.D + ' polí', 'v dosahu ' + o.dosah, 'lidí ' + o.lidi, 'příjem ' + o.prijem, 'provoz ' + o.provoz, 'údržba ' + o.udrzba, 'zisk ' + o.zisk, 'po odpisu ' + o.odpis, 'návrat ' + (o.navrat || '–')].join(' | '))); } await b.close(); return; }
  const one = async (year, set) => {   // set: 3 = lodě, 0 = různé délky tras (plná nabídka), 1 = malá a větší města bez růstu, 2 = dvě vesnice, které díky autobusu rostou
    const p = await b.newPage(); p.on('pageerror', e => console.log('CHYBA', e.message)); await p.goto('http://localhost:' + port + '/?2d'); await p.waitForTimeout(400);
    const r = await p.evaluate(async ([year, set]) => {
      const im = n => import('/src/' + n + '.js'), { state: s } = await im('state'), S = await im('state'), C = await im('config'), W = await im('world'), U = await im('buildings'), T = await im('trucks'), L = await im('gameLoop'), E = await im('economy'), G = await im('generation'), { settings } = await im('settings'), WS = await im('ships');
      settings.inflation = 'off'; settings.costs = 'medium'; C.setMapSize(128); S.resetGame(); let q = 7; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; G.generateWorld(5, 'flat', 'mid'); const N = C.N, B = C.B;
      for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) s.hgt[y][x] = 0;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { s.map[y][x] = 0; s.stock[y][x] = 0; s.bld[y][x] = 0; s.road[y][x] = 0; s.rail[y][x] = 0; s.org[y][x] = null; s.house[y][x] = 0; s.bridge[y][x] = 0; }
      Object.keys(s.inds).forEach(k => { s.inds[k] = []; }); s.towns = []; s.trucks = []; s.stations = []; s.depots = []; s.startYear = year; s.day = 1; s.money = 1e8; s.powerRule = false; s.powerFrom = 3000; s.loan = 0;
      const loco = { 1930: [1, 3], 1960: [3, 5], 1990: [9, 8], 2012: [10, 10] }[year], out = [], put = (m, x, y) => { s.mode = m; U.startGhost(m, { x, y }); U.confirmGhost(); }; let y = 3, tid = 1;
      const town = (x, y, pop, houses = 12, type = 4) => { const id = tid++; s.towns.push({ id, name: 'T' + id, x, y, r: 3, pop, kind: 1, houses: 12 }); for (let i = 0; i < houses; i++) { const a = x + i % 6, c = y + Math.floor(i / 6); s.bld[c][a] = B.HOUSE; s.org[c][a] = { x: a, y: c }; s.house[c][a] = id * 8 + type; } };
      const row = (name, kind, D, n = 1, z = []) => {
        const rail = kind[0] === 'v', pax = kind.endsWith('o'), Y = y + 4, x0 = 3, len = rail ? 14 : 1, x1 = x0 + D;
        if (pax) { town(x0, y + 1, 400, ...z); town(x1, y + 1, 400, ...z); } else { s.inds.coal.push({ x: x0, y: y, lv: 1, coal: 0, reserve: 1e7, mined: 0 }); W.setBuilding(x0, y, B.COAL); s.inds.power.push({ x: x1, y: y - 1, lv: 1, coal: 0, n: 0, mwh: 0 }); W.setBuilding(x1, y - 1, B.POWER); }
        const line = rail ? 'rail' : 'road', a = s.stations.length; U.commitLine(line, { x: 1, y: Y }, { x: x1 + len + 1, y: Y });
        if (rail) { U.commitLine('railStation', { x: x0, y: Y }, { x: x0 + len - 1, y: Y }); U.commitLine('railStation', { x: x1, y: Y }, { x: x1 + len - 1, y: Y }); for (let x = 0; x < N; x++) if (s.rail[Y][x]) s.wire[Y][x] = 1; }
        else { put(pax ? 'paxStop' : 'stop', x0 + 1, Y); put(pax ? 'paxStop' : 'stop', x1 + 1, Y); }
        put(rail ? 'railDepot' : 'depot', x0 + Math.floor(D / 2) + 5, Y + 1); const d = s.depots[s.depots.length - 1], st = s.stations.slice(a); if (st.length !== 2) { out.push({ name, D, chyba: st.length }); y += 8; return; }
        const t0 = s.trucks.length; for (let i = 0; i < n; i++) { rail ? T.buyTrain(d, loco[0], Array(loco[1]).fill(pax ? 'pax' : 'coal')) : pax ? T.buyBus(d) : T.buyCoalTruck(d); }
        const v = s.trucks.slice(t0); v.forEach(k => { k.orders = st.map(o => ({ id: o.id })); T.dispatchTruck(k); }); out.push({ name, D, v }); y += 8;
      };
      const ship = (name, D, pax, n = 1) => {   // řeka 2 pole široká a dva přístavy na jejím břehu
        const x0 = 3, x1 = x0 + D, Y = y + 4, a = s.stations.length; for (let j = Y + 2; j < Y + 4; j++) for (let x = 0; x < N; x++) s.map[j][x] = C.T.WATER; WS.waterChanged();
        if (pax) { town(x0, y + 1, 400); town(x1, y + 1, 400); } else { s.inds.coal.push({ x: x0, y: y, lv: 1, coal: 0, reserve: 1e7, mined: 0 }); W.setBuilding(x0, y, B.COAL); s.inds.power.push({ x: x1, y: y - 1, lv: 1, coal: 0, n: 0, mwh: 0 }); W.setBuilding(x1, y - 1, B.POWER); }
        put('port', x0 + 1, Y); put('port', x1 + 1, Y); const st = s.stations.slice(a), t0 = s.trucks.length; if (st.length !== 2) { out.push({ name, D, chyba: st.length }); y += 9; return; } for (let i = 0; i < n; i++) T.buyShip(s.depots.find(d => d.x === st[0].x && d.y === st[0].y), pax ? 'pax' : 'coal');
        const v = s.trucks.slice(t0); v.forEach(k => { k.orders = st.map(o => ({ id: o.id })); T.dispatchTruck(k); }); out.push({ name, D, v }); y += 9;
      };
      if (set === 3) { ship('loď uhlí', 30); ship('loď uhlí', 60); ship('loď uhlí', 95); ship('3 lodě uhlí', 60, false, 3); ship('osobní loď', 20, true); ship('osobní loď', 30, true); ship('osobní loď', 60, true); ship('osobní loď', 95, true); }
      else if (set === 2) row('autobus', 'ao', 30, 1, [4, 1]);
      else if (set) { row('autobus, 6 chalup', 'ao', 30, 1, [6, 1]); row('autobus, 10 domků', 'ao', 30, 1, [10, 2]); row('autobus, 12 patrových', 'ao', 30, 1, [12, 3]); row('4 autobusy, 12 patrových', 'ao', 30, 4, [12, 3]); row('vlak osobní, 12 patrových', 'vo', 60, 1, [12, 3]); }
      else { row('auto', 'an', 15); row('auto', 'an', 30); row('auto', 'an', 60); row('4 auta', 'an', 30, 4); row('autobus', 'ao', 15); row('autobus', 'ao', 30); row('autobus', 'ao', 60); row('vlak zboží', 'vn', 30); row('vlak zboží', 'vn', 60); row('vlak zboží', 'vn', 95); row('vlak osobní', 'vo', 30); row('vlak osobní', 'vo', 60); row('vlak osobní', 'vo', 95); }
      let grow = false; const days = n => { for (let i = 0; i < n * C.DAY_TICKS; i++) { s.speedIndex = 0; s.acc = 1; L.update(); for (let j = 0; j < 19; j++) L.simStep(); s.pops = []; s.sfxQ = []; if (!grow) s.towns.forEach(t => { t.gp = 0; }); s.trucks.forEach(k => { k.cond = 100; k.broken = 0; }); } };
      const sum = o => o.v.reduce((a, k) => a + (k.earned || 0), 0), odo = o => o.v.reduce((a, k) => a + (k.odo || 0), 0); days(120); const rows = out.filter(o => o.v), e0 = rows.map(sum), d0 = rows.map(odo), F = E.running(), Y = 1; days(360 * Y);
      if (set === 2) {   // města smí růst: zisk rok po roku
        grow = true; const o = rows[0], l = []; let e = sum(o), q = odo(o); for (let y = 1; y <= 8; y++) { days(360); const e1 = sum(o), q1 = odo(o), k = o.v[0]; l.push(Math.round(e1 - e - F.truck * 12 - (q1 - q) * F.perTile)); e = e1; q = q1; } return [{ trasa: 'autobus mezi vesnicemi, zisk po letech', roky: l, domu: s.towns.map(t => t.houses) }];
      }
      return [...out.filter(o => !o.v), ...rows.map((o, i) => { const inc = (sum(o) - e0[i]) / Y, dr = (odo(o) - d0[i]) / Y, k = o.v[0]; const fix = o.v.reduce((a, k) => { const keep = k.driven; k.driven = 0; const c = E.truckMonthCost(k); k.driven = keep; return a + c * 12; }, 0), w = (k.wagons || []).length, cost = fix + dr * F.perTile * (1 + C.TRAIN_RUN.tileWagon * w), price = o.v.reduce((a, k) => a + k.price, 0); return { trasa: o.name + ' ' + o.D, prijem: Math.round(inc), naklady: Math.round(cost), zisk: Math.round(inc - cost), cena: price, navrat: Math.round(price / (inc - cost) * 100) / 100, pole: Math.round(dr) }; })];
    }, [year, set]); await p.close(); return { year, r };
  };
  for (const { year, r } of await Promise.all([1930, 1960, 1990, 2012].flatMap(y => (only ? [+only] : [0, 1, 2, 3]).map(q => one(y, q))))) { console.log('== ' + year); r.forEach(o => console.log(JSON.stringify(o))); } await b.close();
})();
