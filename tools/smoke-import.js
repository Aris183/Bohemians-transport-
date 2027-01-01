// Kontrola dovozu (import.js): hraniční nádraží, jaderné palivo vlakem do Dukovan, skrytí v běžné hře, umístění na náhodných mapách, uložená hra.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const load = async () => { const M = {}; for (const n of ['state', 'trucks', 'gameLoop', 'buildings', 'saves', 'import', 'production', 'config', 'testworld', 'generation', 'interface', 'finance']) M[n] = await import('/src/' + n + '.js'); window.M = M; window.S = M.state.state; window.clean = s => String(s).replace(/<[^>]+>/g, ''); };
  await p.evaluate('(' + load + ')()');
  const shop = async () => p.evaluate(async () => { const d = S.depots.find(q => q.rail); M.interface.openInfo({ x: d.x, y: d.y }); await new Promise(r => setTimeout(r, 200)); [...document.querySelectorAll('button')].filter(q => q.offsetParent && /Nové vozidlo/.test(q.textContent)).forEach(q => q.click()); await new Promise(r => setTimeout(r, 150)); [...document.querySelectorAll('button')].filter(q => q.offsetParent && /Vagóny/.test(q.textContent)).forEach(q => q.click()); await new Promise(r => setTimeout(r, 150)); const t = document.body.innerText; return { coal: /Vagón na uhlí/.test(t), fuel: /Vagón na jaderné palivo/.test(t) }; });
  const inTest = await shop();
  const r = await p.evaluate(async () => {
    const { B, IMPORT, RATE, CARGO, FREIGHT_DIST } = M.config, T = M.trucks, U = M.buildings, I = M.import, out = {}, ok = (n, v, i) => { out[n] = [!!v, i]; };
    S.speedIndex = 0; S.money = 1e6; const log = M.testworld.lastLog.filter(l => /dovoz|paliv|hranice|Dukovan/.test(l[0]));
    const m = S.inds.border[0], s = S.inds.nuclear[0], k = S.trucks.find(q => q.type === 'train');
    ok('testovaci svet', S.inds.border.length === 1 && S.inds.nuclear.length === 2 && log.length === 9 && log.every(l => /Postav|postaven|Koleje:|koupen/i.test(l[1])), log.map(l => clean(l[1])));
    ok('vlak ceka v depu', k && !k.out && k.wagons.every(w => w.cargo === 'fuel') && k.orders.length === 2);
    const { DAY_TICKS } = await import('/src/config.js'), steps = n => { for (let i = 0; i < n; i++) { for (let j = 0; j < 20; j++) M.gameLoop.simStep(); M.production.dailyProduction(); S.day += 1 / DAY_TICKS; k.cond = 100; k.broken = 0; } };
    // jízda: naloží na hranici, vyloží v elektrárně, dostane zaplaceno podle vzdálenosti
    T.dispatchTruck(k); const m0 = S.money; let i = 0, loaded = 0; while (!s.n && i++ < 800) { steps(1); loaded = Math.max(loaded, T.trainLoad(k)); }
    const st = k.orders.map(o => T.stationById(o.id)), d = Math.abs(st[0].x - st[1].x) + Math.abs(st[0].y - st[1].y), want = k.wagons.length * Math.round(4 * RATE.fuel * FREIGHT_DIST(d));
    ok('dodavka', loaded === 8 && s.n === 8 && k.earned === want && (S.fin.cur.fuel || 0) === want, { steps: i, loaded, n: s.n, earned: k.earned, want, km: d });
    // plný sklad nic navíc nevezme a nezaplatí; za rok se spotřebuje přesně tolik, kolik má
    s.fuel = IMPORT.storeMax; s.frac = 0; const n0 = s.n, u0 = IMPORT.useYear; steps(360 * DAY_TICKS); const used = IMPORT.storeMax + (s.n - n0) - s.fuel;
    ok('rok provozu', Math.abs(used - u0) <= 1 && s.fuel <= IMPORT.storeMax && m.fuel <= IMPORT.stock, { used, dodano: s.n - n0, zasoba: s.fuel, hranice: m.fuel });
    // bez nádraží u hranice nic nepřijíždí; palivo v elektrárně může dojít až na nulu
    T.recallTruck(k); const keep = S.stations; S.stations = []; const f0 = m.fuel = 3; S.trucks = S.trucks.filter(q => q !== k); for (let j = 0; j < 400 * DAY_TICKS; j++) M.production.dailyProduction(); ok('bez nadrazi nic', m.fuel === f0 && s.fuel === 0, [m.fuel, s.fuel]); S.stations = keep;
    ok('panely', /Čeká na odvoz/.test(U.buildingInfo(m).lines.join()) && /bezpečně stojí/.test(U.buildingInfo(s).lines.join()) && /nakládka jaderného paliva/.test(U.buildingInfo(st[0]).lines.join()) && /vykládka jaderného paliva/.test(U.buildingInfo(st[1]).lines.join()), [U.buildingInfo(m), U.buildingInfo(s)].map(q => clean(q.title + ': ' + q.lines.join(' | '))));
    ok('nejde zbourat ani vylepsit', /nejde/.test(clean(U.demolish({ x: m.x + 1, y: m.y + 1 }) || '')) && S.inds.border.length === 1 && S.bld[m.y][m.x] === B.BORDER && /není co/.test(U.upgradeIndustry(m)), clean(U.demolish({ x: m.x + 1, y: m.y + 1 }) || ''));
    // uložení, nahrání a hra ze starší verze (44) bez dovozu
    m.fuel = 7; M.saves.saveGame(0); m.fuel = 0; ok('ulozeni', M.saves.loadGame(0) === null && S.inds.border[0].fuel === 7);
    const key = Object.keys(localStorage).find(q => /save-0/.test(q)), o = JSON.parse(localStorage.getItem(key)); o.version = 44; delete o.inds.border; delete o.inds.nuclear; localStorage.setItem(key, JSON.stringify(o));
    const e = M.saves.loadGame(0); for (let j = 0; j < 100; j++) M.production.dailyProduction(); ok('stara hra 44', e === null && S.inds.border.length === 0 && S.inds.nuclear.length === 0 && !I.cargoOn('fuel') && I.cargoOn('coal'), e);
    return out;
  });
  // běžná hra: nic se neukazuje; jakmile vznikne odběratel, hra nádraží postaví a nesáhne na hráčovy stavby
  const w = await p.evaluate(async () => {
    const { B, T, N, setMapSize, MAP_SIZES, SIZE, TERRAINS } = M.config, C = await import('/src/config.js'), I = M.import, W = await import('/src/world.js'), bad = [], stat = {}, side = q => Math.max(...String(q).split('x').map(Number)); let n = 0, slope = 0;   // rozměr mapy: číslo, nebo 'šířkaxvýška'
    const plant = (x, y) => ({ id: 'dukovany', x, y, lv: 1, start: -9e5, shift: -9e5, run: 4, n: 0, fuel: 0, frac: 0, heat: 0, mwh: 0 }), prod = () => M.production.dailyProduction(), grids = ['road', 'rail', 'bridge', 'tunnel', 'pline'], snap = () => JSON.stringify([grids.map(g => S[g]), S.hgt]);
    for (const size of MAP_SIZES) for (const ter of Object.keys(TERRAINS)) for (let seed = 1; seed <= (side(size) > 300 ? 1 : side(size) > 200 ? 3 : 12); seed++) {
      setMapSize(size); const X = C.N, Y = C.NY; M.state.resetGame(); M.generation.generateWorld(seed * 97, ter, 'mid'); const id = size + ' ' + ter + ' ' + seed; n++;
      prod(); if (S.inds.border.length || I.wagonsOn().some(q => q.cargo === 'fuel') || S.bld.flat().includes(B.BORDER)) bad.push(id + ': dovoz je vidět bez odběratele');
      // hráč má koleje podél celého východního okraje
      for (let y = 0; y < Y; y++) if (S.map[y][X - 2] !== T.WATER && !S.bld[y][X - 2]) S.rail[y][X - 2] = 1;
      const before = snap(), blds = S.bld.map(q => q.slice()); S.inds.nuclear.push(plant(X >> 1, Y >> 1)); prod();
      const L = S.inds.border, want = C.mapSide() >= 128 ? 2 : 1; stat[ter + size] = (stat[ter + size] || 0) + L.length; if (L.length !== want) bad.push(id + ': nádraží ' + L.length);
      if (snap() !== before) bad.push(id + ': změnily se hráčovy stavby nebo terén');
      L.forEach(m => { const [dx, dy] = I.borderOut(m), e = I.borderEdge(m); if (!(e.x + dx < 0 || e.y + dy < 0 || e.x + dx >= X || e.y + dy >= Y) || e.x < m.x || e.x > m.x + 2 || e.y < m.y || e.y > m.y + 2 || !I.borderLand(m)) bad.push(id + ': není na okraji');
        let base = null; for (let y = m.y; y < m.y + 3; y++) for (let x = m.x; x < m.x + 3; x++) { if (S.map[y][x] !== T.GRASS || S.bld[y][x] !== B.BORDER || blds[y][x]) bad.push(id + ': špatné pole'); blds[y][x] = B.BORDER; const c = W.tileCorners(x, y); if (base === null) base = c[0]; if (c.some(h => h !== base)) bad.push(id + ': není rovně'); if (S.fnd[y][x]) slope++; } });
      if (JSON.stringify(blds) !== JSON.stringify(S.bld)) bad.push(id + ': přepsaná budova');
      if (L.length === 2 && I.borderOut(L[0]).join() === I.borderOut(L[1]).join()) bad.push(id + ': stejná strana');
      if (!I.wagonsOn().some(q => q.cargo === 'fuel')) bad.push(id + ': vagón se neukázal');
    }
    // úplně plný okraj: nic se nepostaví a nic se nezbourá
    setMapSize(64); M.state.resetGame(); M.generation.generateWorld(5, 'flat', 'none'); for (let i = 0; i < 64; i++) [[i, 1], [i, 62], [1, i], [62, i]].forEach(([x, y]) => { if (!S.bld[y][x]) S.rail[y][x] = 1; }); const all = snap(); S.inds.nuclear.push(plant(30, 30)); for (let i = 0; i < 80; i++) prod(); if (S.inds.border.length || snap() !== all) bad.push('plný okraj');
    return { maps: n, bad: bad.slice(0, 12), count: bad.length, stat, slope };
  });
  // skutečná nová hra: v depu vagón na palivo není
  await p.reload(); await p.waitForTimeout(500); await p.evaluate('(' + load + ')()'); await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => [...document.querySelectorAll('#menu button')].find(x => /Volná hra/.test(x.textContent)).click()); await p.evaluate(() => [...document.querySelectorAll('#menu button')].find(x => /Začít|Spustit|Vytvořit/.test(x.textContent)).click()); await p.waitForTimeout(1200);
  await p.evaluate(() => { S.money = 1e6; const N = S.map.length; for (let y = 5; y < N; y++) for (let x = 5; x < N; x++) if (M.buildings.canPlace('railDepot', x, y).ok) { M.buildings.startGhost('railDepot', { x, y }); M.buildings.confirmGhost(); S.mode = null; return; } });
  const inGame = await shop();
  // 3D vagóny: palivo i neznámý náklad se postaví bez chyby
  const v3 = await p.evaluate(async () => { const { buildWagon } = await import('/lab/models/wagons.js'), n = (c, f) => { let q = 0; buildWagon(c, f, { color: '#888888', top: '#aaaaaa' }).group.traverse(() => q++); return q; }; return [n('fuel', 0), n('fuel', 0.34), n('fuel', 1), n('neco', 1)]; });
  let bad = 0; const line = (n, v, i) => { if (!v) bad++; console.log((v ? 'OK   ' : 'CHYBA ') + n + (i === undefined ? '' : ' ' + JSON.stringify(i))); };
  Object.entries(r).forEach(([n, [v, i]]) => line(n, v, i));
  line('obchod v Testovacim svete', inTest.coal && inTest.fuel, inTest); line('obchod v bezne hre', inGame.coal && !inGame.fuel, inGame);
  line('umisteni na mapach', !w.count, w); line('3D vagon', v3[0] < v3[1] && v3[1] < v3[2] && v3[3] > 10, v3); line('bez chyb v konzoli', !errs.length, errs);
  await b.close(); process.exit(bad ? 1 : 0);
})();
