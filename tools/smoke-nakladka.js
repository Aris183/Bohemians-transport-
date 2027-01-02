// Kontrola podnětů od testera: prkna z pily, která stojí hned u města (zastávka je v dosahu obojího), auto se u zdi ani po náraze nezasekne a voda jde rozšířit od břehu.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-nakladka.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], ok = (c, t, v) => { console.log((c ? 'ok    ' : 'CHYBA ') + t + (v === undefined ? '' : ' ' + JSON.stringify(v))); if (!c) bad.push(t); };
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => ok(false, 'chyba stránky: ' + e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-settings', JSON.stringify({ freeOk: true, news: 'off' })));
  await p.goto('http://localhost:8765/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 90000 });
  await p.evaluate(async () => {   // rovná volná louka se silnicí, pilou a domy
    const M = q => import('/src/' + q + '.js'), S = window.S = SVET.state; S.paused = true; S.money = 1e7; window.T = await M('trucks'); window.D = await M('drive'); window.Bu = await M('buildings'); window.C = await M('config');
    S.trucks = []; for (let y = 14; y < 38; y++) for (let x = 14; x < 44; x++) { for (const g of ['bld', 'rail', 'tunnel', 'bridge', 'hole', 'road', 'org', 'house', 'pline', 'stock']) if (S[g]) S[g][y][x] = g === 'org' ? null : 0; S.map[y][x] = 0; S.hgt[y][x] = 0; }
    S.stations = S.stations.filter(s => s.x < 14 || s.x > 43 || s.y < 14 || s.y > 37); for (let x = 18; x < 42; x++) S.road[24][x] = 1;
    const z = C.SIZE[C.B.SAWMILL], sy = 24 - z; S.inds.sawmill.push({ x: 20, y: sy, lv: 1, n: 0, wood: 0, planks: 200 }); for (let y = sy; y < 24; y++) for (let x = 20; x < 20 + z; x++) { S.bld[y][x] = C.B.SAWMILL; S.org[y][x] = { x: 20, y: sy }; }
    const id = S.towns[0].id; for (const x of [21, 22, 38, 39]) { S.bld[26][x] = C.B.HOUSE; S.house[26][x] = id * 8 + 3; S.org[26][x] = { x, y: 26 }; }
    SVET.world.reset();
  });
  const r = await p.evaluate(() => {
    let msg = ''; const put = x => { S.mode = 'stop'; S.ghost = { mode: 'stop', x, y: 24, size: 1 }; msg = Bu.confirmGhost(); S.mode = null; return S.stations.find(s => s.x === x && s.y === 24); }, a = put(22), c = put(38), out = { A: !!a, C: !!c, msg }; if (!a || !c) return out;
    out.oboji = !!T.townOfStop(a) && !!T.townOfStop(c); const run = (from, to, n, steps = 4000) => { const k = { id: 900 + n, type: 'truck', cargo: 'planks', model: 'praga_l', x: from, y: 24, v: 0, face: 0, path: [], wait: 0, load: 0, orders: to.map(s => ({ id: s.id })), oi: 0, out: true, firstOut: 0, home: { x: 18, y: 24 }, built: S.day, odo: 0, driven: 0, cond: 100, broken: 0, breaks: 0 }; S.trucks = [k]; let max = 0, sold = 0, was = 0; for (let i = 0; i < steps; i++) { k.cond = 100; k.broken = 0; T.stepTruck(k); max = Math.max(max, k.load); if (k.load < was) sold += was - k.load; was = k.load; } S.trucks = []; return [max, sold]; };
    S.inds.sawmill.at(-1).planks = 200; out.tam = run(22, [a, c], 1); S.inds.sawmill.at(-1).planks = 200; out.obracene = run(38, [c, a], 2); return out;
  });
  ok(r.oboji, 'zastávka u pily je i v dosahu města', r); ok(r.tam && r.tam[0] > 0 && r.tam[1] > 0, 'prkna se u pily hned vedle města naloží a dovezou', r.tam); ok(r.obracene && r.obracene[1] > 0, 'totéž s opačným pořadím zastávek', r.obracene);
  // náhodné nárazy: z každého jde vyjet (couváním, nebo dopředu, když je za zádí zeď)
  const z = await p.evaluate(() => {
    let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, roads = [], k = { id: 950, type: 'truck', cargo: 'wood', model: 'skoda_120', x: 26, y: 24, v: 0, face: 0, path: [], wait: 0, load: 0, orders: [], oi: 0, out: true, home: { x: 18, y: 24 }, built: S.day, odo: 0, driven: 0, cond: 100, broken: 0, breaks: 0 }, out = { hits: 0, stuck: [] };
    S.road.forEach((r, y) => r.forEach((v, x) => { if (v && !S.bridge[y][x] && !S.tunnel[y][x]) roads.push([x, y]); })); S.trucks = [k]; D.takeOver(k); D.takeFree(k); const t0 = performance.now();
    while (out.hits < 500 && performance.now() - t0 < 25000) {
      if (!k.drive) { k.out = true; delete k.back; delete k.sink; delete k.dead; if (!S.trucks.includes(k)) S.trucks = [k]; D.takeOver(k); D.takeFree(k); } const q = roads[R() * roads.length | 0]; k.model = ['skoda_120', 'skoda_popular', 'praga_l'][R() * 3 | 0]; Object.assign(k, { x: q[0], y: q[1], v: 0.03, cond: 100 }); Object.assign(k.drive, { hd: R() * 6.28, sv: 0.03, wh: 0, sl: 0, yr: 0, hit: null });
      let hit = null; for (let i = 0; i < 160; i++) { if (i % 15 === 0) D.setPedals(k, 1, 0, (R() * 3 | 0) - 1, R() < 0.3); k.cond = 100; D.driveStep(k); if (k.sink || !k.drive || k.dead) break; if (k.drive.hit && k.v === 0) { hit = k.drive.hit; break; } } if (!hit || hit === 'voda' || hit === 'most') continue; out.hits++;
      const s = { x: k.x, y: k.y, hd: k.drive.hd }; let far = 0; for (const [st, fw] of [[0, 0], [1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1]]) { if (far >= 0.15) break; if (!k.drive) break; Object.assign(k, { x: s.x, y: s.y, v: 0, cond: 100 }); Object.assign(k.drive, { hd: s.hd, sv: 0, wh: 0, sl: 0, yr: 0, hb: 0 }); D.setPedals(k, 0, 0); D.driveStep(k); D.setPedals(k, fw, 1 - fw, st); for (let i = 0; i < 60 && k.drive; i++) { D.driveStep(k); far = Math.max(far, Math.hypot(k.x - s.x, k.y - s.y)); } if (k.sink) far = 1; } if (far < 0.15) out.stuck.push([hit, k.model, +s.x.toFixed(2), +s.y.toFixed(2), +s.hd.toFixed(2)]);
    }
    // čelní náraz do zdi autem neprojede
    delete k.sink; delete k.dead; delete k.back; k.out = true; if (!k.drive) { D.takeOver(k); D.takeFree(k); } Object.assign(k, { x: 21.5, y: 24, v: 0, cond: 100 }); Object.assign(k.drive, { hd: -Math.PI / 2, sv: 0, wh: 0, sl: 0, yr: 0 }); let inside = 0; for (let i = 0; i < 400; i++) { k.cond = 100; D.setPedals(k, 1, 0, i % 90 < 45 ? 1 : -1); D.driveStep(k); if (k.drive) { const q = D.solid(Math.round(k.x), Math.round(k.y)); if ((q && !D.inYard(Math.round(k.x), Math.round(k.y))) || D.inWall(k) > 0.02) inside++; } } out.inside = inside; S.trucks = []; return out;
  });
  ok(z.hits >= 300 && !z.stuck.length, 'po náraze jde vždy vyjet', z); ok(z.inside === 0, 'auto se neprotlačí do budovy');
  // rozšíření vody
  const w = await p.evaluate(() => {
    const out = {}, W = C.T.WATER, dig = (x0, y0, x1, y1) => Bu.commitLine('dig', { x: x0, y: y0 }, { x: x1, y: y1 }), wet = (x, y) => S.map[y][x] === W; for (let y = 30; y < 34; y++) S.map[y][18] = W; S.hgt[31][23] = 1;   // u x 22 a 23 je svah: kope se i do něj (0.240), za pole stejně jako v rovině
    let m = S.money; out.msg = dig(19, 30, 21, 32); out.pay = m - S.money; out.wet = [19, 20, 21].map(x => [30, 31, 32].filter(y => wet(x, y)).length).join(''); m = S.money; out.slope = dig(22, 30, 23, 31); out.sl = [22, 23].every(x => wet(x, 30) && wet(x, 31)); out.slPay = m - S.money; m = S.money; out.far = dig(30, 30, 31, 31); out.same = m === S.money && !wet(30, 30); out.road = dig(20, 24, 20, 24); out.rd = wet(20, 24);
    S.money = C.COST.dig * 1.5; out.poor = dig(19, 33, 21, 33); out.one = [19, 20, 21].filter(x => wet(x, 33)).length; S.money = 1e7; out.back = Bu.commitLine('fill', { x: 19, y: 30 }, { x: 19, y: 30 }); out.b = !wet(19, 30); return out;
  });
  ok(w.wet === '333' && w.pay === 9 * (await p.evaluate(() => C.COST.dig)), 'voda se rozšíří a zaplatí', w); ok(w.sl && w.slPay === await p.evaluate(() => 4 * C.COST.dig + C.COST.terra), 'svah u vody se vykope za cenu polí i rohu', w.slPay); ok(w.same && !w.rd && /výšce hladiny/.test(w.far) && /navazovat na vodu/.test(w.road), 'louka a silnice bez vody zůstanou'); ok(w.one === 1 && /chybí peníze/.test(w.poor), 'málo peněz'); ok(w.b, 'vykopané jde zase zasypat');
  await p.evaluate(() => { SVET.world.reset(); SVET.view.fixed = true; }); await p.waitForTimeout(800);
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: nakládka, zaseknutí, voda'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
