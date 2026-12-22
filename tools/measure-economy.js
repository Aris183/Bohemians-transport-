// Měření výdělků: na prázdné mapě postaví trasy různých délek (auto, autobus, nákladní a osobní vlak, 4 auta na jednom dole) a spočítá čistý roční zisk a návratnost.
// Není to kontrola, jen vypíše tabulku; hodí se před změnou rychlosti nebo cen a po ní. Použití: python3 -m http.server 8765 & a node tools/measure-economy.js [port]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), port = process.argv[2] || 8765;
  const one = async year => {
    const p = await b.newPage(); p.on('pageerror', e => console.log('CHYBA', e.message)); await p.goto('http://localhost:' + port + '/'); await p.waitForTimeout(400);
    const r = await p.evaluate(async year => {
      const im = n => import('/src/' + n + '.js'), { state: s } = await im('state'), S = await im('state'), C = await im('config'), W = await im('world'), U = await im('buildings'), T = await im('trucks'), L = await im('gameLoop'), E = await im('economy'), G = await im('generation'), { settings } = await im('settings');
      settings.inflation = 'off'; settings.costs = 'medium'; C.setMapSize(128); S.resetGame(); let q = 7; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; G.generateWorld(5, 'flat', 'mid'); const N = C.N, B = C.B;
      for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) s.hgt[y][x] = 0;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { s.map[y][x] = 0; s.stock[y][x] = 0; s.bld[y][x] = 0; s.road[y][x] = 0; s.rail[y][x] = 0; s.org[y][x] = null; s.house[y][x] = 0; s.bridge[y][x] = 0; }
      Object.keys(s.inds).forEach(k => { s.inds[k] = []; }); s.towns = []; s.trucks = []; s.stations = []; s.depots = []; s.startYear = year; s.day = 1; s.money = 1e8; s.powerRule = false; s.powerFrom = 3000; s.loan = 0;
      const loco = { 1930: [1, 3], 1960: [3, 5], 1990: [9, 8], 2012: [10, 10] }[year], out = [], put = (m, x, y) => { s.mode = m; U.startGhost(m, { x, y }); U.confirmGhost(); }; let y = 3, tid = 1;
      const town = (x, y, pop) => { const id = tid++; s.towns.push({ id, name: 'T' + id, x, y, r: 3, pop, kind: 1, houses: 12 }); for (let i = 0; i < 12; i++) { const a = x + i % 6, c = y + Math.floor(i / 6); s.bld[c][a] = B.HOUSE; s.org[c][a] = { x: a, y: c }; s.house[c][a] = id * 8 + 4; } };
      const row = (name, kind, D, n = 1) => {
        const rail = kind[0] === 'v', pax = kind.endsWith('o'), Y = y + 4, x0 = 3, len = rail ? 14 : 1, x1 = x0 + D;
        if (pax) { town(x0, y + 1, 400); town(x1, y + 1, 400); } else { s.inds.coal.push({ x: x0, y: y, lv: 1, coal: 0, reserve: 1e7, mined: 0 }); W.setBuilding(x0, y, B.COAL); s.inds.power.push({ x: x1, y: y - 1, lv: 1, coal: 0, n: 0, mwh: 0 }); W.setBuilding(x1, y - 1, B.POWER); }
        const line = rail ? 'rail' : 'road', a = s.stations.length; U.commitLine(line, { x: 1, y: Y }, { x: x1 + len + 1, y: Y });
        if (rail) { U.commitLine('railStation', { x: x0, y: Y }, { x: x0 + len - 1, y: Y }); U.commitLine('railStation', { x: x1, y: Y }, { x: x1 + len - 1, y: Y }); for (let x = 0; x < N; x++) if (s.rail[Y][x]) s.wire[Y][x] = 1; }
        else { put(pax ? 'paxStop' : 'stop', x0 + 1, Y); put(pax ? 'paxStop' : 'stop', x1 + 1, Y); }
        put(rail ? 'railDepot' : 'depot', x0 + Math.floor(D / 2) + 5, Y + 1); const d = s.depots[s.depots.length - 1], st = s.stations.slice(a); if (st.length !== 2) { out.push({ name, D, chyba: st.length }); y += 8; return; }
        const t0 = s.trucks.length; for (let i = 0; i < n; i++) { rail ? T.buyTrain(d, loco[0], Array(loco[1]).fill(pax ? 'pax' : 'coal')) : pax ? T.buyBus(d) : T.buyCoalTruck(d); }
        const v = s.trucks.slice(t0); v.forEach(k => { k.orders = st.map(o => ({ id: o.id })); T.dispatchTruck(k); }); out.push({ name, D, v }); y += 8;
      };
      row('auto', 'an', 15); row('auto', 'an', 30); row('auto', 'an', 60); row('4 auta', 'an', 30, 4); row('autobus', 'ao', 15); row('autobus', 'ao', 30); row('autobus', 'ao', 60); row('vlak zboží', 'vn', 30); row('vlak zboží', 'vn', 60); row('vlak zboží', 'vn', 95); row('vlak osobní', 'vo', 30); row('vlak osobní', 'vo', 60); row('vlak osobní', 'vo', 95);
      const days = n => { for (let i = 0; i < n * 2; i++) { s.speedIndex = 0; s.acc = 1; L.update(); for (let j = 0; j < 19; j++) L.simStep(); s.pops = []; s.sfxQ = []; s.towns.forEach(t => { t.pop = 400; }); s.trucks.forEach(k => { k.cond = 100; k.broken = 0; }); } };
      const sum = o => o.v.reduce((a, k) => a + (k.earned || 0), 0), odo = o => o.v.reduce((a, k) => a + (k.odo || 0), 0); days(120); const rows = out.filter(o => o.v), e0 = rows.map(sum), d0 = rows.map(odo), F = E.running(), Y = 1; days(360 * Y);
      return [...out.filter(o => !o.v), ...rows.map((o, i) => { const inc = (sum(o) - e0[i]) / Y, dr = (odo(o) - d0[i]) / Y, k = o.v[0]; const fix = o.v.reduce((a, k) => { const keep = k.driven; k.driven = 0; const c = E.truckMonthCost(k); k.driven = keep; return a + c * 12; }, 0), w = (k.wagons || []).length, cost = fix + dr * F.perTile * (1 + C.TRAIN_RUN.tileWagon * w), price = o.v.reduce((a, k) => a + k.price, 0); return { trasa: o.name + ' ' + o.D, prijem: Math.round(inc), naklady: Math.round(cost), zisk: Math.round(inc - cost), cena: price, navrat: Math.round(price / (inc - cost) * 100) / 100, pole: Math.round(dr) }; })];
    }, year); await p.close(); return { year, r };
  };
  for (const { year, r } of await Promise.all([1930, 1960, 1990, 2012].map(one))) { console.log('== ' + year); r.forEach(o => console.log(JSON.stringify(o))); } await b.close();
})();
