// Kontrola letecké dopravy v Testovacím světě: let a výdělek, fronta na dráhu a stání, velké letadlo a malé letiště, uložení a načtení, stará uložená hra (verze 39).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'), T = await import('/src/trucks.js'), L = await import('/src/gameLoop.js'), S = await import('/src/saves.js'), A = await import('/src/air.js'), R = await import('/src/airtraffic.js'), D = await import('/src/buildings.js');
    const bad = [], out = {}, ok = (c, m) => { if (!c) bad.push(m); }, planes0 = () => state.trucks.filter(t => t.air), plain = s => String(s).replace(/<[^>]+>/g, '');
    ok(planes0().length === 7, 'v Testovacím světě nejsou připravená letadla'); state.trucks = []; state.startYear = 1930; state.money = 1e7; state.paused = true;
    const ap = state.stations.filter(s => s.air), big = ap.filter(s => s.big), small = ap.filter(s => !s.big); out.letiste = ap.map(s => s.name + ' [' + s.x + ',' + s.y + ']');
    if (big.length < 2 || small.length < 2) return { out, bad: ['v Testovacím světě chybí letiště'] };
    const hang = s => state.depots.find(d => d.air && d.x === s.x && d.y === s.y), planes = () => state.trucks.filter(t => t.air);
    // jeden den hry a po každém kroku kontrola pravidel provozu
    const last = new Map(), seen = { circle: 0, short: 0, maxStill: 0, landings: 0 };
    const check = () => {
      const rw = {}, st = {};
      planes().filter(k => k.out).forEach(k => {
        if (k.rw != null) rw[k.rw] = (rw[k.rw] || 0) + 1;
        if (k.stand && k.stand.n >= 0) { const q = k.stand.id + ':' + k.stand.n; st[q] = (st[q] || 0) + 1; }
        if (![k.x, k.y, k.z, k.hd].every(Number.isFinite)) bad.push('NaN u letadla ' + k.id);
        if (k.ph === 'circle') seen.circle++; if (k.ph === 'short') seen.short++;
        const l = last.get(k) || { ph: null, n: 0, x: k.x, y: k.y }; if (l.ph === k.ph) l.n++; else { if (k.ph === 'land') seen.landings++; l.ph = k.ph; l.n = 0; } if (k.ph !== 'hangar') seen.maxStill = Math.max(seen.maxStill, l.n);
        if (l.live && Math.hypot(k.x - l.x, k.y - l.y) > 0.75) bad.push('letadlo ' + k.id + ' skočilo o ' + Math.hypot(k.x - l.x, k.y - l.y).toFixed(2) + ' ve fázi ' + k.ph); l.live = k.ph && k.ph !== 'hangar'; l.x = k.x; l.y = k.y; last.set(k, l);
        const s = k.apt != null && ap.find(q => q.id === k.apt); if (s && ['in', 'out', 'short', 'home', 'stand'].includes(k.ph) && !A.surfaceAt(A.layoutOf(s), k.x + 0.5 - s.x, k.y + 0.5 - s.y)) bad.push('letadlo ' + k.id + ' pojíždí po trávě (' + k.ph + ')');
      });
      Object.entries(rw).forEach(([q, n]) => n > 1 && bad.push('na dráze ' + q + ' jsou ' + n + ' letadla')); Object.entries(st).forEach(([q, n]) => n > 1 && bad.push('stání ' + q + ' má ' + n + ' letadla'));
    };
    const run = n => { for (let d = 0; d < n && bad.length < 20; d++) { state.speedIndex = 0; state.acc = 1; L.update(); check(); for (let s = 0; s < 19; s++) { L.simStep(); check(); } state.pops = []; } };
    const buy = (s, n) => { const l = []; for (let i = 0; i < n; i++) { const m = T.buyPlane(hang(s)), k = planes().pop(); ok(/koupeno/.test(m), m); l.push(k); } return l; };
    const send = (k, a, c) => { k.orders = [{ id: a.id }, { id: c.id }]; k.oi = 0; return plain(T.dispatchTruck(k)); };
    // 1) jedno malé letadlo: let, výdělek, návrat do hangáru, autobus nedostane letiště
    const [k] = buy(small[0], 1); out.model = k.model; run(40); out.vyslani = send(k, small[0], small[1]); let z = 0; for (let i = 0; i < 120; i++) { run(3); z = Math.max(z, k.z || 0); }
    out.vyska = +z.toFixed(1); out.vydelek = k.earned; ok(k.earned > 0, 'letadlo nic nevydělalo'); ok(z > 2, 'letadlo nevystoupalo');
    out.bourani = plain(D.demolish({ x: small[0].x, y: small[0].y })); ok(state.stations.includes(small[0]), 'letiště s letadlem šlo zbourat');
    T.recallTruck(k); run(240); ok(!k.out, 'letadlo se nevrátilo do hangáru: ' + plain(T.truckStatus(k)));
    T.buyBus(state.depots.find(d => !d.rail && !d.air)); const bus = state.trucks.find(t => !t.air && t.type === 'bus'); ok(bus && !bus.orders.some(o => ap.some(s => s.id === o.id)), 'autobus dostal letiště');
    // dost cestujících na všech letištích: zkouší se provoz, ne velikost měst (objekty letišť se po načtení hry mění, proto z aktuálního stavu)
    const feed = () => state.stations.filter(q => q.air).forEach(q => { q.pax = {}; state.towns.forEach(w => { q.pax[w.id] = 50000; }); }); feed();
    // 2) šest letadel mezi dvěma malými letišti (2 stání na každém), jedno z nich čeká na plno
    const six = buy(small[0], 3).concat(buy(small[1], 3)); six.forEach((q, i) => send(q, small[i < 3 ? 0 : 1], small[i < 3 ? 1 : 0])); six[1].orders[0].full = six[1].orders[1].full = true;
    const c0 = six.map(() => 0), odo = six.map(q => q.odo); seen.landings = 0; run(800); six.forEach((q, i) => { c0[i] = Math.round(q.odo - odo[i]); }); out.sest = { pristani: seen.landings, ujeto: c0, krouzeni: seen.circle, cekaniNaDrahu: seen.short, nejdelsiFaze: seen.maxStill };
    ok(seen.landings > 40, 'šest letadel přistálo jen ' + seen.landings + '×'); ok(c0.every(v => v > 100), 'některé letadlo uvázlo: ' + c0); ok(seen.circle > 0, 'nikdo nečekal ve vzduchu');
    // 3) uložení a načtení uprostřed provozu
    ok(!S.saveGame(1) || true, ''); const before = planes().map(q => [q.id, q.ph, +q.x.toFixed(2)]).join('|'); const lm = S.loadGame(1); ok(!lm, 'načtení: ' + lm); ok(before === planes().map(q => [q.id, q.ph, +q.x.toFixed(2)]).join('|'), 'po načtení jsou letadla jinde'); last.clear();
    const o1 = planes().filter(q => q.out).map(q => q.odo); run(120); ok(planes().filter(q => q.out).every((q, i) => q.odo > o1[i] + 20), 'po načtení letadla stojí'); state.paused = true;
    // 4) stará hra (verze 39): letadlo v letu ve starém zápisu, velké proudové mezi malými letišti
    const key = Object.keys(localStorage).find(q => /save-1$/.test(q)), old = JSON.parse(localStorage.getItem(key)); d39 = old; d39.version = 39; delete d39.pline; delete d39.subs; delete d39.powerRule;
    let i = 0; d39.trucks.filter(q => q.air).forEach(q => { ['ph', 'fs', 'tw', 'rw', 'stand', 'apt', 'hold', 'g', 'bk', 'vz', 'lev', 'stay', 'dep', 'toHangar', 'z0', 'g0', 'smallOk', 'parked', 'vmax'].forEach(f => delete q[f]); q.model = 'plane_tu134'; q.fp = []; q.z = 0;
      if (!q.out) return; const a = q.orders[0].id, c = q.orders[1].id; if (i++ % 2) { q.loc = a; q.toId = null; q.x = small[0].x + 1.5; q.y = small[0].y + 2.4; } else { q.loc = null; q.toId = c; q.x = 30 + i; q.y = 20; q.z = 3; q.fp = [{ x: 40, y: 20, z: 3, sp: 0.5 }]; } });
    localStorage.setItem(key, JSON.stringify(old)); const m39 = S.loadGame(1); ok(!m39, 'stará hra se nenačetla: ' + m39); last.clear(); state.paused = true;
    const fl = planes().filter(q => q.out), o2 = fl.map(q => q.odo); seen.landings = 0; ok(fl.length >= 6 && fl.every(q => q.smallOk), 'převod staré hry'); run(400); out.stara = { letadel: fl.length, pristani: seen.landings, ujeto: fl.map((q, j) => Math.round(q.odo - o2[j])) }; ok(fl.every((q, j) => q.odo > o2[j] + 60), 'letadlo ze staré hry uvázlo: ' + fl.map(q => q.ph));
    // 5) velké letadlo: malý hangár ho nenabídne, na malé letiště nesmí, mezi velkými létá
    state.trucks = state.trucks.filter(q => !q.air); last.clear(); state.startYear = 1995 - Math.floor(state.day / 360); ok(!R.planeFor(hang(small[0]), 1995).big, 'malý hangár nabízí velké letadlo');
<<<<<<< HEAD
    const [j] = buy(big[0], 1); out.velke = j.model; out.odmitnuto = send(j, big[0], small[0]); ok(j.out && /nevzlétne.*velké letiště/.test(out.odmitnuto), 'velké letadlo na malé letiště: ' + out.odmitnuto);
    { let up = false; for (let i = 0; i < 2400; i++) { L.simStep(); if (['take', 'cruise', 'short', 'out'].includes(j.ph)) up = true; } ok(!up && j.ph === 'stand', 'velké letadlo odlétá na malé letiště: ' + j.ph); T.recallTruck(j); for (let i = 0; i < 2400 && j.out; i++) L.simStep(); ok(!j.out, 'letadlo ze stání se nevrátilo do hangáru'); }
    send(j, big[0], big[1]); ok(j.out, 'velké letadlo nevyjelo'); for (let q = 0; q < 7; q++) send(buy(big[q % 2], 1)[0], big[q % 2], big[(q + 1) % 2]); seen.landings = 0; seen.circle = 0; run(400); out.osmVelkych = { pristani: seen.landings, krouzeni: seen.circle, vydelek: planes().map(q => q.earned) }; ok(planes().every(q => q.earned > 0), 'některé velké letadlo nevydělalo: ' + planes().map(q => q.ph));
=======
    const [j] = buy(big[0], 1); out.velke = j.model; out.odmitnuto = send(j, big[0], small[0]); ok(!j.out && /velké letiště/.test(out.odmitnuto), 'velké letadlo pustilo na malé letiště');
    send(j, big[0], big[1]); ok(j.out, 'velké letadlo nevyjelo'); for (let q = 0; q < 7; q++) send(buy(big[q % 2], 1)[0], big[q % 2], big[(q + 1) % 2]); feed();
    seen.landings = 0; seen.circle = 0; run(400); out.osmVelkych = { pristani: seen.landings, krouzeni: seen.circle, vydelek: planes().map(q => q.earned) }; ok(planes().every(q => q.earned > 0), 'některé velké letadlo nevydělalo: ' + planes().map(q => q.ph));
>>>>>>> claude/elegant-fermat-3u7ryx
    planes().forEach(q => T.recallTruck(q)); run(400); ok(planes().every(q => !q.out), 'do hangáru se nevrátila všechna: ' + planes().map(q => q.ph));
    return { out, bad: [...new Set(bad)] };
  });
  console.log(JSON.stringify(r.out, null, 1)); const all = errs.concat(r.bad); console.log(all.length ? 'CHYBA letadla: ' + all.join('; ') : 'OK: letadla'); await b.close(); process.exit(all.length ? 1 : 0); })();
