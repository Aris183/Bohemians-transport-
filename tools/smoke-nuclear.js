// Kontrola jaderných elektráren (nuclear.js): stavba podle skutečných let, místo na náhodných mapách, bloky, palivo, výkon, čekání vlaku u plného skladu, uložené hry a kresba.
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  const load = async () => { const M = {}; for (const n of ['state', 'trucks', 'gameLoop', 'buildings', 'saves', 'import', 'nuclear', 'power', 'production', 'config', 'generation', 'world', 'camera', 'cabtown']) M[n] = await import('/src/' + n + '.js'); window.M = M; window.S = M.state.state; window.clean = s => String(s).replace(/<[^>]+>/g, ''); };
  await p.evaluate('(' + load + ')()');
  const show = r => Object.entries(r).forEach(([n, [v, i]]) => line(n, v, i)); let bad = 0; const line = (n, v, i) => { if (!v) bad++; console.log((v ? 'OK   ' : 'CHYBA ') + n + (i === undefined ? '' : ' ' + JSON.stringify(i))); };

  // ---- náhodné mapy: hráč má na mapě tratě, silnice a domy; nic z toho se nesmí změnit ----
  show(await p.evaluate(async () => {
    const { B, T, setMapSize, MAP_SIZES, TERRAINS, SIZE } = M.config, K = M.nuclear, W = M.world, out = {}, bad = [], stat = {}; let n = 0, water = 0, all = 0, ms = 0;
    const grids = ['road', 'rail', 'bridge', 'tunnel', 'pline', 'wire', 'house'], snap = () => JSON.stringify([grids.map(g => S[g]), S.hgt, S.stations, S.depots, S.towns]);
    for (const size of MAP_SIZES) for (const ter of Object.keys(TERRAINS)) for (let seed = 1; seed <= (size > 200 ? 2 : 12); seed++) {
      setMapSize(size); M.state.resetGame(); S.startYear = 1975; M.generation.generateWorld(seed * 131, ter, 'mid'); const id = size + ' ' + ter + ' ' + seed; n++;
      if (S.inds.nuclear.length > 1) bad.push(id + ': moc elektráren na začátku'); const c0 = S.inds.nuclear.length;
      for (let y = 9; y < size; y += 17) for (let x = 0; x < size; x++) if (S.map[y][x] !== T.WATER && !S.bld[y][x]) S.rail[y][x] = 1;   // hráčovy tratě přes celou mapu
      const before = snap(), blds = S.bld.map(q => q.slice()); S.day = 12 * 360; const t0 = performance.now(); K.nuclearYear(); ms = Math.max(ms, performance.now() - t0); K.nuclearYear();
      if (snap() !== before) bad.push(id + ': změnily se hráčovy stavby nebo terén'); const L = S.inds.nuclear, key = ter + size; stat[key] = stat[key] || [0, 0]; stat[key][0] += c0; stat[key][1] += L.length; if (new Set(L.map(q => q.id)).size !== L.length) bad.push(id + ': dvakrát tatáž');
      L.forEach((q, i) => { all++; let base = null, near = false; for (let y = q.y - 6; y < q.y + 12; y++) for (let x = q.x - 6; x < q.x + 12; x++) if (S.map[y] && S.map[y][x] === T.WATER) near = true; if (near) water++;
        for (let y = q.y; y < q.y + 6; y++) for (let x = q.x; x < q.x + 6; x++) { if (S.map[y][x] !== T.GRASS || S.bld[y][x] !== B.NUCLEAR || (i >= c0 && blds[y][x])) bad.push(id + ': špatné pole'); if (i >= c0) blds[y][x] = B.NUCLEAR; const c = W.tileCorners(x, y); if (base === null) base = c[0]; if (c.some(h => h !== base)) bad.push(id + ': není rovně'); } });
      if (JSON.stringify(blds) !== JSON.stringify(S.bld)) bad.push(id + ': přepsaná budova');
    }
    out['umisteni na mapach'] = [!bad.length, { map: n, chyb: bad.slice(0, 8), 'dukovany/obe z 12 (24)': stat, uVody: water + ' z ' + all, nejdele: Math.round(ms) + ' ms' }];
    // plná mapa: nic se nepostaví ani nezbourá, zpráva jen jednou, další rok se to zkusí znovu
    setMapSize(64); M.state.resetGame(); S.startYear = 1974; M.generation.generateWorld(5, 'flat', 'none'); for (let y = 0; y < 64; y += 5) for (let x = 0; x < 64; x++) if (!S.bld[y][x]) S.rail[y][x] = 1; const full = snap();
    S.day = 360; S.notice = null; K.nuclearYear(); const n1 = clean(S.notice || ''); S.notice = null; S.day = 720; K.nuclearYear(); const n2 = S.notice; const none = !S.inds.nuclear.length && snap() === full;
    S.rail.forEach(r => r.fill(0)); S.day = 1080; K.nuclearYear(); const d = S.inds.nuclear[0]; out['neni misto, zkusi se za rok'] = [none && /nenašlo volné místo/.test(n1) && !n2 && d && d.start === 1080 && d.shift === 0, [n1, clean(S.notice || '')]];
    return out;
  }));

  // ---- časová osa v herní smyčce: 1974 až 2004 ----
  show(await p.evaluate(async () => {
    const { setMapSize, IMPORT } = M.config, K = M.nuclear, out = {}, msgs = []; setMapSize(128); M.state.resetGame(); S.startYear = 1974; M.generation.generateWorld(3, 'hills', 'mid'); S.paused = false; S.money = 1e7;
    const { DAY_TICKS } = await import('/src/config.js'), date = () => { const d = S.day % 360; return (d % 30 + 1) + '. ' + (Math.floor(d / 30) + 1) + '. ' + (S.startYear + Math.floor(S.day / 360)); }, ev = {}; let zero = true;
    const seen = {}; for (let i = 0; i < 30 * 360 * DAY_TICKS; i++) { S.speedIndex = 0; S.acc = 0.95; M.gameLoop.update(); S.money = 1e7; S.pops = []; if (S.notice) { S.notice.split('<br>').filter(t => /elektrárn|hraniční|Dukovany|Temelín/.test(t)).forEach(t => msgs.push(date() + ' – ' + clean(t))); S.notice = null; }
      S.inds.nuclear.forEach(q => { const k = q.id + ' bloků ' + q.run; if (!seen[k]) seen[k] = date(); if (!q.run && K.nuclearMW(q)) zero = false; }); if (S.inds.border.length && !seen.hranice) seen.hranice = date(); }
    out['casova osa'] = [seen['dukovany bloků 0'] === '1. 1. 1975' && seen['dukovany bloků 1'] === '24. 2. 1985' && seen['dukovany bloků 4'] === '11. 6. 1987' && seen['temelin bloků 0'] === '1. 1. 1987' && seen['temelin bloků 1'] === '21. 12. 2000' && seen['temelin bloků 2'] === '18. 4. 2003' && /1984$/.test(seen.hranice), seen];
    out['zpravy'] = [msgs.filter(t => /Začala stavba/.test(t)).length === 2 && msgs.filter(t => /první proud\./.test(t)).length === 2 && msgs.some(t => /hraniční nádraží \(za hranicí/.test(t)) && msgs.some(t => /došlo palivo/.test(t)), msgs]; out['staveniste nedava proud'] = [zero];
    const q = S.inds.nuclear[0]; out['bez paliva bezpecne stoji'] = [q.fuel === 0 && K.nuclearMW(q) === 0 && !S.bankrupt && /bezpečně stojí/.test(M.buildings.buildingInfo(q).lines.join()), clean(M.buildings.buildingInfo(q).lines.join(' | '))];
    q.fuel = 5; for (let i = 0; i < 30; i++) M.production.dailyProduction(); const up = K.nuclearMW(q); out['s palivem se rozjede sama'] = [up === 80, up];
    out['nejde zbourat'] = [/nejde/.test(clean(M.buildings.demolish({ x: q.x + 2, y: q.y + 2 }) || '')) && S.inds.nuclear.length === 2];
    // nová hra v roce 1986: Dukovany stojí a běží, Temelín ještě ne; v roce 1995 je Temelín staveniště a v roce 2010 hotový
    const at = y => { M.state.resetGame(); S.startYear = y; M.generation.generateWorld(3, 'hills', 'mid'); return S.inds.nuclear.map(q => q.id + ' ' + q.run + ' ' + Math.round(K.progress(q) * 100)).join(); }; const h = [1918, 1974, 1986, 1995, 2010].map(at);
    out['nova hra pozdeji'] = [h[0] === '' && h[1] === '' && h[2] === 'dukovany 1 100' && /^dukovany 4 100,temelin 0 5\d$/.test(h[3]) && h[4] === 'dukovany 4 100,temelin 2 100', h];
    // starší hra z roku 1995 bez elektráren: začnou se stavět 1. ledna a trvá to aspoň 5 let
    M.state.resetGame(); S.startYear = 1930; M.generation.generateWorld(3, 'hills', 'mid'); S.day = 65 * 360; K.nuclearYear(); const o = S.inds.nuclear.map(q => clean(M.buildings.buildingInfo(q).lines[1])); out['starsi hra'] = [S.inds.nuclear.every(q => !q.run) && /2\/2000|12\/1999|1\/2000/.test(o[0]) && /12\/2000/.test(o[1]), o];
    return out;
  }));

  // ---- Testovací svět: síť, prodej, výpadek paliva, vlak u plného skladu, uložení ----
  await p.click('#menu button'); await p.waitForTimeout(300); await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  show(await p.evaluate(async () => {
    const { B, IMPORT, EXPORT, POWER } = M.config, K = M.nuclear, T = M.trucks, W = M.power, out = {}, q = S.inds.nuclear[0], te = S.inds.nuclear[1]; S.speedIndex = 3; S.money = 1e7;
    const run = n => { for (let i = 0; i < n; i++) { for (let j = 0; j < 20; j++) M.gameLoop.simStep(); M.production.dailyProduction(); S.day += 1 / M.config.DAY_TICKS; S.pops = []; } }, net = () => W.powerNet().termAt(q);
    out['testovaci svet'] = [q.id === 'dukovany' && q.run === 4 && te.id === 'temelin' && !te.run, clean(M.buildings.buildingInfo(te).lines.join(' | '))];
    run(5); out['prodej'] = [net().exports.length * EXPORT.cap === net().sale && net().supply >= 80, [net().supply, net().sale]];
    // jen jaderná v síti (bez uhelné): bez paliva síť bez proudu, vlak v depu čeká s vysvětlením, s palivem zase jede
    const coal = S.inds.power; S.inds.power = []; W.touchPower(); q.fuel = 0; run(60); const s0 = net().level, sub = S.subs.find(s => W.powerNet().subAt(s) === net()), txt = clean(M.buildings.buildingInfo(sub).lines.join(' | ')), tx2 = clean(M.buildings.buildingInfo(S.exports[0]).lines.join(' | '));
    const rd = S.depots.find(d => d.rail && d.x === 30 && d.y === 63); const y0 = S.startYear; S.startYear = 1985; T.buyTrain(rd, 9, ['pax']); S.startYear = y0; const e = S.trucks[S.trucks.length - 1]; e.orders = S.stations.filter(s => s.rail && s.y === 62).slice(0, 2).map(s => ({ id: s.id })); const say = clean(T.dispatchTruck(e)); run(20); const held = e.x === rd.x && e.y === rd.y;
    q.fuel = 9; run(40); out['bez paliva sit stoji a zase nabehne'] = [s0 === 'none' && /chybí jaderné palivo/.test(txt) && /chybí jaderné palivo/.test(tx2) && /elektrárna nedává proud/.test(say) && held && net().level === 'ok' && (e.x !== rd.x || e.y !== rd.y), [s0, txt, tx2, say]];
    e.out = false; e.path = []; e.x = rd.x; e.y = rd.y; S.inds.power = coal; W.touchPower();
    // vlak s palivem u plného skladu stojí, dokládá a teprve prázdný odjede; jeho náklad se nikdy neztratí ani nezaplatí dvakrát
    const k = S.trucks.find(t => t.type === 'train' && t.wagons[0].cargo === 'fuel'); q.fuel = IMPORT.storeMax; q.frac = 0; const n0 = q.n; T.dispatchTruck(k); let laps = 0, waits = 0, last = '', over = 0; const load = () => T.trainLoad(k), st = k.orders.map(o => T.stationById(o.id));
    let g = 0; while (!(k.at === st[1].id && load()) && g++ < 400) run(1); const stat = clean(T.truckStatus(k)), before = load(), odo = k.odo; run(60); const still = k.odo === odo, l1 = load(); let r = 0; while (k.at === st[1].id && r++ < 720) run(1); over = q.fuel;
    out['vlak ceka u plneho skladu'] = [/čeká, až bude v elektrárně místo/.test(stat) && still && before > 0 && l1 < before && !load() && q.n - n0 === 8 && over <= IMPORT.storeMax && r > 50, { stat, before, l1, kroku: r, dodano: q.n - n0 }];
    // zpátky do depa jde i čekající vlak
    q.fuel = IMPORT.storeMax; g = 0; while (!(k.at === st[1].id && load()) && g++ < 900) { run(1); q.fuel = IMPORT.storeMax; k.cond = 100; } T.recallTruck(k); g = 0; while (k.out && g++ < 200) run(1); out['cekajici vlak jde odvolat'] = [!k.out, g];
    // uložení a hra verze 45 se zkušebním skladem paliva
    q.fuel = 13; q.heat = 1; M.saves.saveGame(0); q.fuel = 0; const ok = M.saves.loadGame(0) === null && S.inds.nuclear[0].fuel === 13 && S.inds.nuclear[1].id === 'temelin'; const key = Object.keys(localStorage).find(z => /save-0/.test(z)), d = JSON.parse(localStorage.getItem(key));
    const N = d.size, un = t => t.split(',').flatMap(c => { const [v, n] = c.split('*'); return Array(+n || 1).fill(+v); }), bl = un(d.bld).map(v => v === 28 ? 0 : v), og = un(d.org); for (let y = 58; y < 61; y++) for (let x = 48; x < 51; x++) { bl[y * N + x] = 27; og[y * N + x] = 58 * N + 48; }
    d.version = 45; d.bld = bl.join(); d.org = og.join(); delete d.inds.nuclear; d.inds.fuelstore = [{ x: 48, y: 58, lv: 1, fuel: 3, n: 3 }]; localStorage.setItem(key, JSON.stringify(d)); const er = M.saves.loadGame(0); run(3);
    out['ulozeni a hra 45'] = [ok && er === null && !S.bld.flat().includes(27) && S.org[58][48] === null && !S.inds.nuclear.length && !('fuelstore' in S.inds), er]; localStorage.clear();
    const parts = [0, 1, 2, 3, 4].map(l => M.cabtown.industryModel(B.NUCLEAR, l)); out['pohled z kabiny'] = [parts.every(m => m.parts.length > 4) && parts[2].stacks.length === 8 && parts[4].stacks.length === 4 && !parts[1].stacks.length, parts.map(m => m.parts.length)];
    return out;
  }));

  // ---- kresba: obě elektrárny a všechny podoby staveniště bez chyby ----
  await p.evaluate(async () => { const c = await import('/src/config.js'); c.setMapSize(64); M.state.resetGame(); M.generation.generateWorld(1, 'flat', 'none'); for (const g of ['map', 'bld', 'stock', 'house', 'road', 'rail', 'bridge']) S[g].forEach(r => r.fill(0)); S.org.forEach(r => r.fill(null)); S.hgt.forEach(r => r.fill(0)); for (const k in S.inds) S.inds[k] = []; S.paused = false; S.speedIndex = 3; ['dukovany', 'temelin'].forEach((id, i) => { const q = M.nuclear.placePlant(id, 26 + i * 8, 34 - i * 8, 0, -1000, 0); q.run = 0; }); });
  let drawn = 0; for (const f of [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1]) {
    await p.evaluate(f => { S.inds.nuclear.forEach(q => { q.shift = M.nuclear.shiftFor(q.id, 0, 1000); q.start = 0; S.day = f * 1000; if (f === 1) { q.run = q.id === 'temelin' ? 2 : 4; q.heat = 1; q.fuel = 20; } }); const c = M.camera.cam; c.z = 1.3; c.x = innerWidth / 2 - 30; c.y = innerHeight / 2 - 64 * 8 * c.z; S.redraw = true; }, f); await p.waitForTimeout(700);
    drawn += await p.evaluate(() => { const c = document.querySelector('canvas'), d = c.getContext('2d').getImageData(c.width * 0.2, c.height * 0.2, c.width * 0.6, c.height * 0.6).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - d[i + 1]) < 14 && d[i] > 150) n++; return n > 1500 ? 1 : 0; });
    if (OUT) await p.screenshot({ path: OUT + '/jadro-' + Math.round(f * 100) + '.png' });
  }
  line('kresba', drawn >= 5, drawn + ' z 8 snímků má beton'); line('bez chyb v konzoli', !errs.length, errs);
  await b.close(); process.exit(bad ? 1 : 0);
})();
