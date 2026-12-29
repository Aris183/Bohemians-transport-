// Kontrola všech typů semaforů (blokový, vjezdový, výjezdový, kombinovaný, cestový, jednosměrný cestový) a nahlášené chyby „vjezd na trať není uzamčen“.
// Trať si staví na volném místě Testovacího světa (y 74 a 76); nakonec 60 000 kroků provozu na okruhu se všemi typy (y 46–54).
// Použití: python3 -m http.server 8765 &, pak NODE_PATH=$(npm root -g) node tools/smoke-signaltypes.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); require('./oldlocos.js')(p);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000); await require('./volno.js')(p);
  const r = await p.evaluate(async () => {
    const M = n => import('/src/' + n + '.js');
    const { state } = await M('state'), T = await M('trucks'), L = await M('gameLoop'), Tr = await M('traffic'), Bu = await M('buildings'), S = await M('saves');
    state.speedIndex = 3; state.startYear = 2010; state.money = 1e8;   // hodiny hry stojí, kroky dělá test
    const out = {}, ok = (n, v, info) => { out[n] = [!!v, info]; };
    const Y = 74, ringSignals = state.signals, rail = (ax, ay, bx, by) => Bu.commitLine('rail', { x: ax, y: ay }, { x: bx, y: by });
    rail(2, Y, 50, Y); rail(20, Y, 20, Y + 2); rail(20, Y + 2, 36, Y + 2); rail(36, Y, 36, Y + 2);   // trať s vedlejší kolejí (x 20–36)
    Bu.commitLine('railStation', { x: 2, y: Y }, { x: 4, y: Y }); Bu.commitLine('railStation', { x: 48, y: Y }, { x: 50, y: Y });
    Bu.startGhost('railDepot', { x: 8, y: Y + 1 }); Bu.confirmGhost();
    const st = (x, y) => state.stations.find(s => s.x === x && s.y === y), A = st(2, Y), B = st(48, Y), depot = state.depots.find(d => d.x === 8 && d.y === Y + 1);
    const run = (n, stop) => { for (let i = 0; i < n; i++) { Tr.trafficFrame(); L.simStep(); state.pops = []; state.trucks.forEach(k => { k.cond = 100; }); if (state.wrecks.length || (stop && stop(i))) return i; } return n; };
    const clear = () => { state.trucks = []; state.signals = []; state.wrecks = []; state.sigType = 'block'; };
    const sig = (type, x, y, dir) => { state.sigType = type; const m = Bu.commitLine('signal', { x, y }, { x, y }), s = state.signals.find(q => q.x === x && q.y === y); if (!s) throw new Error('semafor ' + x + ',' + y + ': ' + m); if (dir) s.dir = dir; return s; };
    const train = (x, y, to, loco = 1, wag = ['pax']) => {   // vlak na poli x,y, který jede do nádraží to; to = null: stojí (porucha)
      T.buyTrain(depot, loco, wag); const k = state.trucks[state.trucks.length - 1]; k.orders = [{ id: (to || B).id }, { id: (to && to.id === A.id ? B : A).id }];
      if (x !== null) { k.out = true; k.x = x; k.y = y; k.path = []; if (!to) k.broken = 1e9; } return k; };
    const red = (s, mv = 1) => !Tr.signalGreen(s, mv), safe = () => !state.wrecks.length;

    // ---- blokový a nahlášená chyba ----
    clear(); let s = sig('block', 14, Y), s2 = sig('block', 40, Y), a = train(12, Y, B), k = train(7, Y, B), wrong = 0, seen = 0, inside = 0;
    run(20); a.speedTest = 1;
    run(1500, () => { const tail = Tr.trainPoints(a).slice(-1)[0].x; if (a.x > 14.6 && tail < 39.4) { seen++; if (!red(s)) wrong++; if (k.x > 14.4) inside++; } return a.x > 44; });
    ok('blokovy: za vlakem sviti cervena az do odjezdu posledniho vagonu', seen > 50 && !wrong, [seen, wrong]); ok('blokovy: druhy vlak ceka', !inside && safe() && k.x > 12);
    run(2500, () => k.x > 20); ok('blokovy: po uvolneni jede dal', k.x > 20 && safe(), k.x);
    ok('blokovy: obousmerny ma dve svetla', Tr.signalLights(s).length === 2 && !red(s2, -1) === !state.trucks.some(t => t.x < 40 && t.x > 14), Tr.signalLights(s));
    clear(); sig('block', 14, Y); a = train(11, Y, null); k = train(null, 0, B); T.dispatchTruck(k); run(1500); ok('depo nepusti vlak do obsazeneho useku', safe() && T.truckStatus(k).includes('v depu'), T.truckStatus(k));
    a.broken = 0; a.x = 30; a.hist = []; a.broken = 1e9; run(300); ok('depo pusti vlak, kdyz je usek volny', k.x > 8.5 && safe(), k.x);
    clear(); sig('block', 14, Y); train(18, Y, null); k = train(8, Y, B, 3); run(300); k.path = k.path.slice(0, 1); run(400); ok('zmena troleje vlak na cervenou nepusti', safe() && k.x < 14, k.x);
    clear(); sig('block', 14, Y); train(18, Y, null); k = train(8, Y, B, 3); run(300, () => k.x > 12.6); state.trucks.forEach(t => { t.path = []; }); run(400); ok('bourani za jizdy vlak na cervenou nepusti', safe() && k.x < 14, k.x);
    clear(); train(18, Y, null); k = train(8, Y, B, 3); run(300, () => k.x > 12.6); sig('block', 14, Y); run(400); ok('semafor postaveny tesne pred vlakem ho zastavi', safe() && k.x < 14, k.x);
    clear(); sig('block', 14, Y); train(18, Y, null); k = train(8, Y, B); run(300); T.recallTruck(k); run(900); ok('odvolany vlak od cervene odjede do depa', safe() && !k.out);
    clear(); A.len = 9; B.len = 9; s = sig('block', 14, Y); a = train(10, Y, B, 3, ['pax', 'pax', 'pax', 'pax']); run(300, () => a.x > 16.5); const t0 = Tr.trainPoints(a).slice(-1)[0].x; S.saveGame('9'); S.loadGame('9'); a = state.trucks[0]; const t1 = Tr.trainPoints(a).slice(-1)[0].x;
    s = state.signals[0]; ok('po nacteni stoji vlak celou delkou', t0 < 14 && Math.abs(t0 - t1) < 0.05 && red(s, -1) && red(s), [t0, t1]); state.stations.forEach(q => { if (q.y === Y) q.len = 3; });
    const key = Object.keys(localStorage).find(q => q.endsWith('9')), old = JSON.parse(localStorage[key]); old.version = 40; old.signals.forEach(q => { delete q.type; }); localStorage[key] = JSON.stringify(old); const err = S.loadGame('9'); state.stations.forEach(q => { if (q.y === Y) q.len = 3; });
    ok('stara hra: semafory jsou blokove', !err && state.signals.length && state.signals.every(q => q.type === 'block'), err); localStorage.removeItem(key); state.paused = false; state.speedIndex = 3;
    const A2 = st(2, Y), B2 = st(48, Y); Object.assign(A, {}); const go = (x, y, to, ...z) => train(x, y, to === 'A' ? A2 : to === 'B' ? B2 : null, ...z);

    // ---- vjezdový + výjezdový ----
    const ends = () => { sig('block', 33, Y, 1); sig('block', 33, Y + 2, 1); };   // konec obou kolejí: bez něj by za výjezdovými byl jeden společný úsek
    clear(); ends(); let en = sig('entry', 16, Y, 1), e1 = sig('exit', 22, Y, 1), e2 = sig('exit', 22, Y + 2, 1); a = go(28, Y); let c = go(28, Y + 2); k = go(10, Y, 'B'); run(400);
    ok('vjezdovy: vsechny vyjezdy obsazene = cervena', red(en) && red(e1) && red(e2) && k.x === 15 && k.hold === 'entry', [k.x, T.truckStatus(k)]);
    en.type = 'block'; run(200); ok('blokovy na stejnem miste by vlak pustil do vyhybky', k.x > 16 && red(e1), k.x); 
    clear(); ends(); en = sig('entry', 16, Y, 1); e1 = sig('exit', 22, Y, 1); e2 = sig('exit', 22, Y + 2, 1); a = go(28, Y); k = go(10, Y, 'B'); let side = false; Tr.trafficFrame(); const g0 = !red(en) && red(e1) && !red(e2); run(600, () => { if (k.y > Y + 1.5) side = true; return k.x > 38; });
    ok('vjezdovy: jeden vyjezd volny = zelena a vlak si ho vybere', g0 && side && safe(), [g0, side, k.x]);
    clear(); en = sig('entry', 16, Y, 1); k = go(10, Y, 'B'); Tr.trafficFrame(); ok('vjezdovy bez vyjezdovych = blokovy', !red(en)); a = go(30, Y); run(300); ok('vjezdovy bez vyjezdovych: obsazeno = cervena', red(en) && k.x === 15, k.x);
    clear(); e1 = sig('exit', 22, Y, 1); a = go(28, Y); k = go(18, Y, 'B'); state.signals.push({ x: 30, y: Y + 2, type: 'exit', dir: -1 }); run(300); ok('vyjezdovy: obsazeny usek = cervena, vlak ceka', red(e1) && k.x < 22 && safe(), k.x);

    // ---- kombinovaný ----
    clear(); ends(); en = sig('entry', 11, Y, 1); let co = sig('combo', 16, Y, 1); e1 = sig('exit', 22, Y, 1); e2 = sig('exit', 22, Y + 2, 1); a = go(28, Y); c = go(28, Y + 2); k = go(6, Y, 'B'); run(300);
    ok('kombinovany: preda cervenou az na vjezdovy', red(co) && red(en) && k.x === 10, k.x);
    state.trucks = state.trucks.filter(t => t !== c); run(5); ok('kombinovany: volna kolej = zelena az na vjezdovy', !red(co) && !red(en)); run(900, () => k.x > 38); ok('kombinovany: vlak projede volnou koleji', k.x > 38 && safe(), k.x);

    // ---- cestový ----
    const W = st(20, 68);   // široké nádraží Testovacího světa (3 koleje, y 68–70), přívod y 69
    const wide = type => { clear(); const q = sig(type, 14, 69, 1); a = go(24, 69); k = go(11, 69, 'A'); k.orders = [{ id: W.id }, { id: st(8, 69).id }]; const dark = red(q); let green = 0; run(700, () => { if (!red(q)) green++; return k.x > 21; }); return { q, dark, green, x: k.x, y: k.y }; };
    let w = wide('path'); ok('cestovy: vlak vjede do useku, kde uz jeden stoji', w.x > 20 && w.y !== 69 && safe(), w); ok('cestovy: cervena, zelena jen pro zamluvenou cestu', w.dark && w.green > 0 && red(w.q), [w.dark, w.green]);
    w = wide('block'); ok('blokovy na stejnem miste nepusti', w.x === 13, w.x);
    clear(); s = sig('path', 16, Y, 1); a = go(19, Y); k = go(10, Y, 'B'); run(400); ok('cestovy: cesta pres stojici vlak = ceka', k.x === 15 && red(s) && k.hold === 'path', [k.x, T.truckStatus(k)]);
    clear(); s = sig('path', 16, Y, 1); s2 = sig('path', 40, Y, 1); a = go(42, Y, 'A'); k = go(10, Y, 'B'); let both = 0; const q0 = run(3000, () => { if (k.x > 17 && k.x < 40 && a.x > 17 && a.x < 40) both++; return k.x > 41 && a.x < 15; });
    ok('cestovy: z druhe strany se projizdi', a.x < 40 && safe(), [a.x, k.x, both, q0]);

    // ---- jednosměrný cestový ----
    clear(); s = sig('path1', 28, Y, 1); k = go(40, Y, 'A'); side = false; let back = false; run(1500, () => { if (k.y > Y + 1.5) side = true; if (Math.abs(k.x - 28) < 0.5 && k.y === Y) back = true; return k.x < 10; });
    ok('jednosmerny cestovy: v protisměru ho vlak objede', side && !back && k.x < 10, [side, back, k.x]);
    clear(); s = sig('path1', 12, Y, 1); k = go(18, Y, 'A'); run(600); ok('jednosmerny cestovy: protismer nepusti, i kdyz jinudy cesta nevede', k.x >= 13, [k.x, T.truckStatus(k)]); a = go(6, Y, 'B'); state.trucks = [a]; run(500, () => a.x > 14); ok('jednosmerny cestovy: po sipce pusti', a.x > 14, a.x);
    // ---- stavba klepáním ----
    clear(); const tap = type => { state.sigType = type; Bu.commitLine('signal', { x: 14, y: Y }, { x: 14, y: Y }); const q = state.signals[0]; return q ? q.type + (q.dir || 0) : '-'; };
    const taps = [tap('block'), tap('block'), tap('block'), tap('entry'), tap('entry'), tap('path'), tap('path'), tap('path')]; ok('klepani: smer dokola a vymena typu', taps.join() === 'block0,block1,block-1,entry-1,entry0,path1,path-1,path1', taps.join()); Bu.commitLine('bulldoze', { x: 26, y: Y }, { x: 26, y: Y });

    // ---- dlouhý provoz na okruhu se všemi typy ----
    clear(); state.signals = ringSignals; const RW = st(4, 50), RE = st(33, 47), rd = state.depots.find(d => d.x === 30 && d.y === 54), trips = {};
    for (let i = 0; i < 8; i++) { T.buyTrain(rd, [1, 2, 3, 4][i % 4], ['pax', 'coal']); const t = state.trucks[i]; t.orders = [{ id: RW.id }, { id: RE.id }]; t.oi = i % 2; T.dispatchTruck(t); trips[t.id] = [t.oi, 0, 0]; }
    let idle = 0; const n = run(60000, i => { for (const t of state.trucks) { const q = trips[t.id]; if (t.oi !== q[0]) { q[0] = t.oi; q[1]++; q[2] = i; } idle = Math.max(idle, i - q[2]); } });
    ok('okruh: 8 vlaku, 60 000 kroku bez srazky a uvaznuti', n === 60000 && safe() && state.trucks.length === 8 && idle < 5000, { kroku: n, jizd: Object.values(trips).map(q => q[1]).join(), nejdelsiCekani: idle });
    return out;
  });
  const bad = Object.entries(r).filter(([, v]) => !v[0]);
  Object.entries(r).forEach(([n, v]) => console.log(v[0] ? 'ok   ' : 'CHYBA', n, v[0] && !/okruh/.test(n) ? '' : JSON.stringify(v[1])));
  const good = !bad.length && !errs.length; console.log('chyby v konzoli:', errs.length ? errs : 'žádné'); console.log(good ? 'OK: typy semaforů' : 'CHYBA'); await b.close(); process.exit(good ? 0 : 1);
})();
