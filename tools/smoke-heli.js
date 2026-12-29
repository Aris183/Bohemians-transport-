// Kontrola vrtulníků v Testovacím světě: roky a nabídka, let a výdělek, plný heliport, uložení za letu, bourání za letu, letadla a autobusy heliport nedostanou, tlačítko v nabídce.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-heli.js [složka na snímky]
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const shot = async name => { if (OUT) await p.screenshot({ path: OUT + '/' + name + '.png' }); };
  const look = (x, y, z) => p.evaluate(async ([x, y, z]) => { const { cam } = await import('/src/camera.js'), { state } = await import('/src/state.js'); state.paused = true; cam.z = z; cam.x = innerWidth / 2 - (x - y) * 16 * z; cam.y = innerHeight / 2 - (x + y) * 8 * z; state.redraw = true; }, [x, y, z]).then(() => p.waitForTimeout(350));
  await p.evaluate(() => { window.HT = (async () => {   // pomocné funkce pro všechny části testu
    const { state } = await import('/src/state.js'), T = await import('/src/trucks.js'), L = await import('/src/gameLoop.js'), S = await import('/src/saves.js'), H = await import('/src/heli.js'), D = await import('/src/buildings.js'), E = await import('/src/eras.js'), C = await import('/src/config.js');
    const bad = [], ok = (c, m) => { if (!c) bad.push(m); }, last = new Map(), seen = { land: 0, circle: 0, still: 0 }, helis = () => state.trucks.filter(t => t.heli), plain = s => String(s).replace(/<[^>]+>/g, '');
    const check = () => { const pads = {}; helis().forEach(k => k.out || last.delete(k.id)); helis().filter(k => k.out).forEach(k => {
      if (![k.x, k.y, k.z, k.hd, k.g ?? 0].every(Number.isFinite)) bad.push('NaN u vrtulníku ' + k.id);
      [k.pad, k.from].forEach(q => { if (q) { const s = q.id + ':' + q.n; pads[s] = (pads[s] || 0) + 1; } });
      const l = last.get(k.id) || { v: 0 }; if (l.ph === k.ph) l.n++; else { if (k.ph === 'land') seen.land++; if (k.ph === 'circle') seen.circle++; l.n = 0; } seen.still = Math.max(seen.still, k.ph === 'hangar' ? 0 : l.n);
      if (l.ph && l.ph !== 'hangar') { if (Math.hypot(k.x - l.x, k.y - l.y) > 0.3 || Math.abs(k.z - l.z) > 0.06) bad.push('vrtulník ' + k.id + ' skočil ve fázi ' + k.ph); if (k.ph === l.ph && Math.abs((k.v || 0) - l.v) > 0.02) bad.push('vrtulník ' + k.id + ' trhl rychlostí ve fázi ' + k.ph); }
      const grounded = ['stand', 'roll', 'back', 'spin'].includes(k.ph); if (grounded && k.z > 0.02) bad.push('na ploše ve vzduchu: ' + k.ph); if (k.v > 0.02 && k.z < 0.5) bad.push('letí vodorovně u země: ' + k.ph + ' z ' + k.z.toFixed(2));
      last.set(k.id, Object.assign(l, { ph: k.ph, x: k.x, y: k.y, z: k.z, v: k.v || 0 })); });
      Object.entries(pads).forEach(([s, n]) => n > 1 && bad.push('plocha ' + s + ' má ' + n + ' vrtulníky')); };
    const run = (days, until) => { for (let d = 0; d < days * 2 && bad.length < 20; d++) { state.towns.forEach(q => { q.gp = 0; });   /* města nerostou, ať nezastaví zbouraný heliport */ state.speedIndex = 0; state.acc = 1; L.update(); check(); for (let s = 0; s < 19; s++) { L.simStep(); check(); if (until && until()) { state.pops = []; return true; } } state.pops = []; } return false; };
    const ports = state.stations.filter(s => s.heli), hang = s => state.depots.find(d => d.heli && d.x === s.x && d.y === s.y);
    const buy = (s, id, mail) => { const m = H.buyHeli(hang(s), E.vehicleById('heli_' + id), mail); ok(/koupen/.test(m), m); return helis().pop(); }, send = (k, a, c) => { k.orders = [{ id: a.id }, { id: c.id }]; k.oi = 0; return plain(T.dispatchTruck(k)); };
    return { state, T, L, S, H, D, E, C, bad, ok, last, seen, helis, plain, run, ports, hang, buy, send };
  })(); });
  // 1) data, nabídka podle roku, první let, letadla a autobusy
  const a = await p.evaluate(async () => {
    const { state, T, H, E, C, ok, helis, plain, run, ports, hang, buy, send, seen } = await window.HT, out = {}; state.money = 1e7; state.paused = true;
    ok(ports.length === 2 && helis().length === 2, 'v Testovacím světě chybí heliporty nebo vrtulníky'); ok(helis().every(k => k.orders.length === 2), 'vrtulníky nemají trasu'); if (ports.length < 2) return out;
    const y0 = Math.min(...E.VEHICLES.filter(v => v.kind === 'heli').map(v => v.from)); ok(y0 === C.HELI.year, 'HELI.year ' + C.HELI.year + ' neodpovídá prvnímu vrtulníku ' + y0); for (let y = y0; y <= 2030; y++) ok(H.helisIn(y).length, 'v roce ' + y + ' není v prodeji žádný vrtulník'); ok(!H.helisIn(y0 - 1).length, 'vrtulník před uvedením');
    for (let y = 1923; y <= 2030; y++) ok(E.newestIn(y, 'plane').id.startsWith('plane_'), 'mezi letadly je v roce ' + y + ' vrtulník');
    state.startYear = 1950; ok(/neprodávají/.test(plain(H.buyHeli(hang(ports[0])))), 'v roce 1950 šel vrtulník koupit'); state.startYear = 1975; ok(H.buyHeli(state.depots.find(d => d.air)).includes('heliportu'), 'vrtulník šel koupit na letišti');
    const [k, mail] = helis(); out.vyslani = plain(T.dispatchTruck(k)); T.dispatchTruck(mail); let z = 0; const odo = k.odo; run(120, () => { z = Math.max(z, k.z); return k.earned > 0 && mail.earned > 0; });
    out.vyska = +z.toFixed(2); out.vydelek = [k.earned, mail.earned]; ok(z > 1.5, 'vrtulník nevystoupal: ' + z); ok(k.earned > 0, 'vrtulník nevydělal'); ok(mail.earned > 0 && state.fin.total.mail > 0, 'poštovní vrtulník nevydělal'); ok(k.odo > odo + 20, 'vrtulník neletěl');
    ok(!T.stationsOf('pax', false).some(s => s.heli && s.air), 'heliport se tváří jako letiště');
    T.buyBus(state.depots.find(d => !d.rail && !d.air && !d.heli)); const bus = state.trucks[state.trucks.length - 1], pl = state.trucks.find(t => t.air); for (const v of [bus, pl]) for (let i = 0; i < 12; i++) { (await import('/src/orders.js')).cycleOrder(v, 0, 1); ok(!ports.some(s => v.orders.some(o => o.id === s.id)), T.vehName(v) + ' dostal do trasy heliport'); }
    for (let i = 0; i < 6; i++) { (await import('/src/orders.js')).cycleOrder(k, 0, 1); ok(ports.some(s => s.id === k.orders[0].id), 'vrtulník dostal do trasy něco jiného než heliport'); } k.orders = [{ id: ports[0].id }, { id: ports[1].id }];
    return out;
  });
  console.log(JSON.stringify(a));
  // snímky: přistávání, plocha, let přes řeku
  if (OUT) { for (const ph of ['up', 'cruise', 'land', 'stand']) { const q = await p.evaluate(async ph => { const { run, helis, state } = await window.HT; state.paused = true; run(80, () => helis().some(k => k.ph === ph && (ph !== 'cruise' || Math.abs(k.x - 60) < 4) && (ph !== 'land' || k.z < 0.6))); const k = helis().find(k => k.ph === ph) || helis()[0]; return [k.x, k.y]; }, ph); await look(q[0], q[1], ph === 'cruise' ? 2 : 3.4); await shot('heli-' + ph); } }
  // 2) plný heliport: osm vrtulníků na čtyři plochy, dva čekají na plný náklad
  const c = await p.evaluate(async () => {
    const { state, T, H, ok, helis, run, ports, buy, send, seen, last } = await window.HT, out = {}; helis().forEach(k => T.recallTruck(k)); run(120); ok(helis().every(k => !k.out), 'vrtulníky se nevrátily do hangáru: ' + helis().map(k => k.ph)); state.trucks = state.trucks.filter(t => !t.heli); last.clear();
    const eight = ['mi8', 'mi2', 'ec135', 'hc2', 'mi1', 'mi8', 'mi2', 'mi8'].map((id, i) => { const s = ports[i < 5 ? 0 : 1], k = buy(s, id, i === 6); send(k, s, ports[i < 5 ? 1 : 0]); return k; }); eight[0].orders.forEach(o => { o.full = true; }); eight[5].orders.forEach(o => { o.full = true; });
    seen.land = seen.circle = seen.still = 0; const od = eight.map(k => k.odo); run(300); out.osm = { pristani: seen.land, krouzeni: seen.circle, nejdelsiFaze: seen.still, ujeto: eight.map((k, i) => Math.round(k.odo - od[i])) };
    ok(seen.circle > 0, 'nikdo nečekal ve vzduchu'); ok(eight.every((k, i) => k.odo > od[i] + 80), 'některý vrtulník uvázl: ' + out.osm.ujeto + ' / ' + eight.map(k => k.ph)); return out; });
  console.log(JSON.stringify(c));
  if (OUT) { const q = await p.evaluate(async () => { const { run, helis, ports } = await window.HT; run(80, () => helis().some(k => k.ph === 'circle' && k.toId === ports[1].id)); return [ports[1].x + 1, ports[1].y]; }); await look(q[0], q[1], 3); await shot('heli-plno'); }
  // 3) uložení a načtení za letu, 4) bourání za letu
  const d = await p.evaluate(async () => {
    const { state, T, S, D, ok, helis, plain, run, ports, hang, buy, send, last } = await window.HT, out = {}, sig = () => helis().map(k => [k.id, k.ph, k.x.toFixed(3), k.y.toFixed(3), k.z.toFixed(3), k.load, k.pad && k.pad.n].join()).join('|');
    run(30, () => helis().filter(k => k.ph === 'cruise').length > 1); ok(S.saveGame(1), 'uložení'); const s0 = sig(), ver = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(q => /save-1$/.test(q)))).version; run(20); const m = S.loadGame(1); ok(!m, 'načtení: ' + m); ok(sig() === s0, 'po načtení jsou vrtulníky jinde'); out.verze = ver; last.clear(); state.paused = true;
    const o1 = helis().map(k => k.odo); run(100); ok(helis().every((k, i) => k.odo > o1[i] + 10), 'po načtení vrtulník stojí');
    // bourání: obsazený heliport nejde, cizí heliport za letu ano a vrtulník se vrátí
    const P = state.stations.filter(s => s.heli), xy = s => ({ x: s.x + 1, y: s.y + 1 }); state.trucks = state.trucks.filter(t => !t.heli); last.clear(); const k = buy(P[0], 'mi8'); state.money = 1e7; send(k, P[0], P[1]);
    ok(run(60, () => k.ph === 'stand' && k.apt === P[0].id), 'nevyjel na plochu'); out.obsazeny = plain(D.demolish(xy(P[0]))); ok(state.stations.includes(P[0]) && /vrtulník/.test(out.obsazeny), 'obsazený heliport šel zbourat: ' + out.obsazeny);
    ok(run(60, () => k.ph === 'cruise' && !k.pad && !k.from), 'neletí'); out.domovsky = plain(D.demolish(xy(P[0]))); ok(state.stations.includes(P[0]), 'domovský heliport šel zbourat za letu'); state.notice = null; out.cilovy = plain(D.demolish(xy(P[1]))); ok(!state.stations.includes(P[1]) && !state.depots.some(q => q.x === P[1].x && q.y === P[1].y) && !state.bld[P[1].y][P[1].x], 'cílový heliport nešel zbourat za letu: ' + out.cilovy); out.zprava = plain(state.notice);
    ok(k.returning, 'vrtulník bez cíle se nevrací'); ok(run(90, () => !k.out), 'vrtulník se po zbourání cíle nevrátil: ' + k.ph); ok(/nevzlétne.*dva heliporty/.test(plain(T.dispatchTruck(k))), 'chybí vysvětlení, proč nevzlétne'); ok(run(20, () => k.ph === 'stand') && !run(20, () => k.z > 0.02 || k.ph !== 'stand'), 'bez trasy nestojí na ploše: ' + k.ph);
    // znovu postavený heliport na stejném místě se vrátí do trasy
    D.startGhost('heliport', P[1]); out.znovu = plain(D.confirmGhost()); ok(k.orders.length === 2 && /Zpátky v trase/.test(out.znovu), 'heliport se nevrátil do trasy: ' + out.znovu); T.dispatchTruck(k); const e0 = k.earned; run(200); ok(k.earned > e0, 'po obnovení nevydělává: ' + k.ph);
    // odvolání hned po vzletu z domovského heliportu: sedne zpátky
    ok(run(200, () => k.ph === 'cruise' && k.from && k.from.id === P[0].id), 'nevzlétl z domova'); T.recallTruck(k); ok(run(60, () => !k.out), 'odvolaný po vzletu se nevrátil: ' + k.ph); T.dispatchTruck(k);
    // změna trasy a odvolání za letu
    run(60, () => k.ph === 'cruise'); T.recallTruck(k); ok(run(60, () => !k.out), 'odvolaný vrtulník nedoletěl: ' + k.ph); ok(/prodán za/.test(plain(T.sellTruck(k))), 'nejde prodat'); out.bezVrt = plain(D.demolish(xy(P[0]))); ok(!state.stations.includes(P[0]), 'prázdný heliport nejde zbourat: ' + out.bezVrt); return out; });
  console.log(JSON.stringify(d, null, 1));
  // 5) rozhraní: tlačítko před rokem uvedení a po něm, nákup klepnutím na heliport
  await p.evaluate(async () => { const { state } = await window.HT, I = await import('/src/interface.js'); state.startYear = 1950 - Math.floor(state.day / 360); state.money = 1e7; state.paused = false; state.speedIndex = 0; I.openPanel(null); });
  await p.locator('#bar button', { hasText: 'Letadla' }).tap(); const tool = p.locator('#tb button[title="Heliport"]'); await tool.tap(); const t1 = await p.locator('#i').innerText(); await shot('ui-pred');
  await p.evaluate(async () => { const { state } = await window.HT; state.startYear += 30; }); await tool.tap(); const t2 = await p.evaluate(async () => [(await window.HT).state.mode, document.getElementById('i').innerText]);
  const u = await p.evaluate(async () => { const { state, D, H, ok, plain } = await window.HT, I = await import('/src/interface.js'), W = await import('/src/passengers.js'); let s = null; for (let y = 2; y < 30 && !s; y++) for (let x = 30; x < 58 && !s; x++) if (D.canPlace('heliport', x, y).ok && W.catchment(x, y, 2).town === 2) s = { x, y }; D.startGhost('heliport', s); D.confirmGhost(); I.openPanel('info', s); [...document.querySelectorAll('#bp button')].find(q => q.textContent.includes('Nové vozidlo')).click(); return [s.x, s.y]; });
  await look(u[0] + 1, u[1] + 1, 3); await shot('ui-nakup'); const nv = await p.locator('#nv').innerText(), n0 = await p.evaluate(async () => (await window.HT).helis().length); await p.evaluate(() => [...document.querySelectorAll('#nv button')].find(q => /^Postavit/.test(q.textContent)).click()); const bp = await p.locator('#bp').innerText();
  const r = await p.evaluate(async ([t1, t2, nv, n0, bp]) => { const { ok, helis, bad, state } = await window.HT; ok(/1958/.test(t1), 'chybí vysvětlení před rokem uvedení: ' + t1); ok(t2[0] === 'heliport' && /2×2/.test(t2[1]), 'nástroj se nezapnul: ' + t2); ok(/Mi-8/.test(nv) && /pošta/.test(nv) && /Historie/.test(nv), 'nabídka heliportu: ' + nv); ok(helis().length === n0 + 1 && /Vrtulník \d+/.test(bp), 'koupený vrtulník není v hangáru');
    const I = await import('/src/interface.js'); I.openPanel('truck', helis().pop()); const tp = document.getElementById('tp').innerText; ok(/Vrtulník/.test(tp) && /Prodat vrtulník/.test(tp) && !/kabiny/.test(tp), 'panel vrtulníku: ' + tp.slice(0, 200)); return [...new Set(bad)]; }, [t1, t2, nv, n0, bp]);
  await shot('ui-panel');
  const all = errs.concat(r); console.log(all.length ? 'CHYBA vrtulníky: ' + all.slice(0, 12).join('; ') : 'OK: vrtulníky'); await b.close(); process.exit(all.length ? 1 : 0);
})();
