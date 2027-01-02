// Vlaky soupeřů (rivalrail.js, owner.js): trať, nádraží, depo a mosty se postaví po kouscích, vlak vydělává, cizí koleje se s hráčovými nespojí a nejdou zbourat, po zrušení linky nic nezbude, uložení, převzetí a 3D svět s panelem.
// Použití: python3 -m http.server 8765 &, pak NODE_PATH=$(npm root -g) node tools/smoke-vlaky.js   (SHOTDIR=/složka/ uloží snímek)
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/', SHOTDIR = process.env.SHOTDIR;
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('CHYBA:', m); } };
(async () => {
  const b = await chromium.launch(), errs = [], open = async url => { const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL + url); return p; };
  const p = await open('?2d'); await p.waitForTimeout(400);
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), S = await im('state'), s = S.state, C = await im('config'), G = await im('generation'), R = await im('rivals'), V = await im('rivalrail'), O = await im('owner'), I = await im('rivalinfo'), D = await im('buildings'), W = await im('world'), E = await im('economy'), Z = await im('saves'), L = await im('gameLoop'), Q = await im('rivalcargo'), B = await im('rivalbus'), Y = await im('siglay'), X = await im('wire'), T = await im('trucks');
    const out = [], ok = (c, m) => { if (!c) out.push(m); }, tracks = () => { let n = 0; for (let y = 0; y < C.NY; y++) for (let x = 0; x < C.N; x++) if (s.rail[y][x] || s.bridge[y][x] > 3) n++; return n; };
    const world = (size, land, seed) => { C.setMapSize(size); S.resetGame(); G.generateWorld(seed, land, 'mid'); R.initRivals('hard'); s.rivals.next = 1e9; s.fin = null; const f = R.foundFirm(); f.money = 1e6; return f; }, day = () => { s.day++; R.rivalsDaily(); };
    const raise = (f, o) => { const l = R.openRivalTrain(f, o); let n = 0; while (f.lines.includes(l) && l.ready !== true && n++ < 200) day(); return [l, n]; };
    const flatOf = l => { const w = l.plan.way; return [...Array(w.length / 2).keys()].map(i => ({ x: w[2 * i], y: w[2 * i + 1] })); }, midOf = l => { const flat = flatOf(l); return flat.slice(3, -3).find((t, i, a) => i && a[i + 1] && [t, a[i - 1], a[i + 1]].every(q => s.rail[q.y][q.x] === 1 && !s.road[q.y][q.x] && W.isFlat(q.x, q.y)) && a[i - 1].x === a[i + 1].x !== (a[i - 1].y === a[i + 1].y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => s.map[t.y + j][t.x + i] === C.T.GRASS && !s.rail[t.y + j][t.x + i] && !s.road[t.y + j][t.x + i] && !s.bld[t.y + j][t.x + i] && W.isFlat(t.x + i, t.y + j)).length === 2); };
    // stavba na různých mapách: co má trasu, to se dostaví; po zrušení linky nezbude ani kolej
    let made = 0, all = 0, over = 0, told = 0;
    for (const [size, land, seed] of [[128, 'hills', 5], [128, 'mountains', 21], [256, 'flat', 3]]) {
      const f = world(size, land, seed), m0 = s.money, cash = f.money; for (const o of V.trainOffers(true, () => false).sort((a, b) => b.profit - a.profit).filter((o, i) => i % 5 === 0).slice(0, 12)) {
        const [l] = raise(f, o); all++; if (l.told) told++; if (l.ready !== true) { ok(!f.lines.includes(l), 'nedostavěná linka zůstala v seznamu'); continue; } made++; over += l.plan.over.length; ok(V.railWhole(f, l), 'trať není celá');
        ok(E.roadTiles() === 0, 'hráč platí údržbu cizích kolejí: ' + E.roadTiles()); B.dropLine(l); V.razeLine(f, l); f.lines = f.lines.filter(q => q !== l);
      }
      ok(s.money === m0 && f.money < cash, 'stavěl za peníze hráče ' + land); ok(tracks() === 0 && !Object.keys(s.rivals.rails).length && !s.stations.some(q => q.co) && !s.depots.some(q => q.co && q.rail), 'po zrušení linky něco zbylo: ' + tracks());
    }
    ok(made >= all * 0.6 && made >= told - 1 && over > 0,   /* 1 trasa v horách smí zůstat bez místa pro halu depa */ 'postaveno ' + made + ' z ' + all + ', s trasou ' + told + ', mostů ' + over);
    // jízda, výdělek, hráč nic neplatí ani nedostává
    const f = world(256, 'flat', 3); R.openRivalLine(f, s.towns[0], s.towns[1], 1); let l, n = 0; for (const o of V.trainOffers(true, () => false).sort((a, b) => b.profit - a.profit)) { [l, n] = raise(f, o); if (l.ready === true) { if (midOf(l)) break; B.dropLine(l); V.razeLine(f, l); f.lines = f.lines.filter(q => q !== l); } } ok(l.ready === true && n > 5, 'linka nestojí nebo stála hned: ' + n);
    const cash = s.money; for (let d = 0; d < 240; d++) { for (let i = 0; i < 20 * C.DAY_TICKS; i++) L.simStep(); day(); if (s.day % 30 === 0) { R.rivalsMonthly(); if (l.cargo !== 'wood') Q.placeOf(l.a).m[T.SOURCE[l.cargo][2]] = 200; } }   // sklad podniku se doplňuje, výroba tu neběží
    const k = B.lineBuses(l)[0]; ok(k && T.isTrain(k) && k.earned > 500 && !k.noRoute, 'vlak nevydělal: ' + (k && k.earned)); ok(s.money === cash, 'hráč na cizím vlaku vydělal nebo prodělal'); ok(k && I.busInfo(k).lines.join(' ').includes('vagón') && T.vehName(k).startsWith('Vlak firmy'), 'panel vlaku');
    // hráč cizí trať nezbourá, nepřipojí se na ni, nedá na ni semafor ani trolej
    const flat = flatOf(l), mid = midOf(l);
    s.money = 1e6; ok(mid, 'na trati není místo na zkoušku'); if (mid) {
      const i = D.inspectDemolish(mid); ok(!i.ok && i.msg.includes(f.name) && D.describeTile(mid).includes(f.name), 'hráč smí zbourat cizí kolej'); ok(!Y.planSignals([mid], { gap: 8 }).ok, 'semafor na cizí koleji'); ok(!X.planWire(mid, mid).ok, 'trolej na cizí koleji');
      const [dx, dy] = flat.some(q => q.x === mid.x + 1 && q.y === mid.y) ? [0, 1] : [1, 0], a = { x: mid.x - dx, y: mid.y - dy }, z = { x: mid.x + dx, y: mid.y + dy };
      D.commitLine('rail', a, z); ok(!W.railJoined(mid.x, mid.y, dx, dy) && !W.railJoined(mid.x, mid.y, -dx, -dy) && O.railOwner(mid.x, mid.y) === f.id && V.railWhole(f, l), 'koleje hráče se spojily s cizími'); ok(O.railOwner(a.x, a.y) === 0, 'hráčova kolej patří soupeři'); for (const t of [a, z]) if (s.rail[t.y][t.x]) ok(!/nemůžeš/.test(D.demolish(t)), 'hráč nezbourá vlastní kolej');
      D.commitLine('road', a, z); ok(s.road[mid.y][mid.x] === 1 && s.rail[mid.y][mid.x], 'silnice přes cizí kolej nejde'); const c = D.inspectDemolish(mid); ok(c.ok && c.kind === 'road', 'vlastní silnice na přejezdu nejde zbourat'); D.demolish(mid); ok(!s.road[mid.y][mid.x] && s.rail[mid.y][mid.x] && V.railWhole(f, l), 'bourání přejezdu poškodilo cizí kolej');
    }
    const st = s.stations.find(q => q.co && q.rail), near = st.axis === 'x' ? [{ x: st.x, y: st.y + 1 }, { x: st.x + st.len - 1, y: st.y + 1 }] : [{ x: st.x + 1, y: st.y }, { x: st.x + 1, y: st.y + st.len - 1 }], sp = D.planStation(D.lineTiles(...near), 'railStation'); ok(!sp.ext, 'nádraží hráče se chce spojit s cizím'); ok(D.buildingInfo(st).lines.join(' ').includes('nádraží soupeře') && !D.inspectDemolish(st).ok, 'panel nádraží');
    // zbouraná (třeba vodou) kolej se do dvou měsíců opraví, uložení, krach a převzetí
    const onBridge = t => l.plan.over.some(([x, y, u, v]) => (x === t.x && y === t.y) || (u === t.x && v === t.y)), cut = flat.find((t, i) => i > 6 && s.rail[t.y][t.x] && !s.bld[t.y][t.x] && !onBridge(t)); D.razeRail(cut.x, cut.y); ok(!V.railWhole(f, l), 'zbouraná kolej nechybí'); R.rivalsMonthly(); for (let i = 0; i < 40 && l.ready !== true; i++) day(); ok(l.ready === true && V.railWhole(f, l), 'firma trať neopravila');
    const own = JSON.stringify(s.rivals.rails), text = Z.gameText(); ok(Z.loadText(text) === null && JSON.stringify(s.rivals.rails) === own && s.trucks.some(q => q.co && T.isTrain(q)), 'vlak se neuložil'); const f2 = s.rivals.firms[0]; ok(V.railWhole(f2, f2.lines.find(q => q.kind === 'train')), 'po načtení trať není celá');
    const was = tracks(); f2.pct = 90; s.money = 1e9; R.buyStake(f2.id); ok(tracks() === was && !Object.keys(s.rivals.rails).length && !s.trucks.some(q => q.co) && s.stations.some(q => q.rail && !q.co), 'po převzetí nejsou koleje hráče');
    Z.loadText(text); const f3 = s.rivals.firms[0]; f3.money = -1e7; for (let i = 0; i < 60 && s.rivals.firms.includes(f3); i++) { f3.money = -1e7; f3.loan = 1e6; R.rivalsMonthly(); } ok(!s.rivals.firms.includes(f3) && tracks() === 0, 'po krachu zůstaly koleje: ' + tracks());
    return { out: [...new Set(out)], info: 'tratí ' + made + '/' + all + ', mostů ' + over + ', vlak ' + l.cargo + ' vydělal ' + (k && k.earned) };
  });
  r.out.forEach(m => ok(false, m)); console.log(r.info); await p.close();
  const q = await open('lab/svet.html?hned'); await q.waitForFunction(() => window.SVET && SVET.state && SVET.state.rivals, null, { timeout: 60000 }); await q.waitForTimeout(1500);
  const t = await q.evaluate(async () => { const s = SVET.state, L = await import('/src/gameLoop.js'), R = await import('/src/rivals.js'); s.paused = true; for (let d = 0; d < 20; d++) { s.day++; R.rivalsDaily(); for (let i = 0; i < 120; i++) L.simStep(); } const k = s.trucks.find(k => k.co && k.type === 'train'); if (!k) return null; SVET.rig.look(k.x, k.y, 90, 0.7, 0.8, true); return { x: k.x, y: k.y, out: k.out }; });
  ok(t && t.out, 'v Testovacím světě nejezdí vlak soupeře'); if (SHOTDIR) { await q.waitForTimeout(1500); await q.screenshot({ path: SHOTDIR + 'vlaky.png' }); }
  ok(!errs.length, 'chyby v konzoli: ' + errs.slice(0, 3).join(' | ')); await b.close(); console.log(bad ? 'CHYB: ' + bad : 'OK: vlaky soupeřů'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CHYBA:', e.message); process.exit(1); });
