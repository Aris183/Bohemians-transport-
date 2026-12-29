// Stavba na lese: zastávky, nádraží, depa, letiště a vodojem les pod sebou vykácejí, cena je v náhledu i ve skutečnosti stejná; voda a silnice dál překážejí.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-forest.js [soubor.png]
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(), bad = []; const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage(); p.on('pageerror', e => bad.push(e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(300);
  for (const t of ['Nová hra', 'Testovací', '1950', 'Testovací']) await p.evaluate(t => [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)).click(), t); await p.waitForTimeout(800);
  const r = await p.evaluate(async () => {
    const M = n => import('/src/' + n + '.js'), { state: s } = await M('state'), A = await M('buildings'), { COST, DEMOLISH_COST, T, N } = await M('config'), { isFlat } = await M('world'), bad = []; s.paused = true; s.money = 1e7;
    const ok = (c, t) => { if (!c) bad.push(t); }, F = DEMOLISH_COST.forest, wood = (x, y, w = 1, h = w) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { s.map[j][i] = T.FOREST; s.stock[j][i] = 20; } };
    const clean = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (s.map[j][i] !== T.GRASS || s.bld[j][i] || s.road[j][i] || s.rail[j][i] || s.bridge[j][i] || s.pline[j][i] || s.dg[j][i] || !isFlat(i, j)) return false; return true; };
    const used = new Set(), spot = (w, h, near) => { for (let y = 2; y < N - h - 2; y++) for (let x = 2; x < N - w - 2; x++) if (!used.has(x + ',' + y) && clean(x - 1, y - 1, w + 2, h + 2) && (!near || near(x, y))) { for (let j = y - 1; j <= y + h; j++) for (let i = x - 1; i <= x + w; i++) used.add(i + ',' + j); return { x, y }; } return null; };
    const pay = f => { const m = s.money, msg = f(); return [m - s.money, msg]; }, gone = (x, y, w = 1, h = w) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (s.map[j][i] !== T.GRASS || s.stock[j][i]) return false; return true; };
    const ghost = (mode, o, w, h) => { const g = A.startGhost(mode, o), c = COST[mode] + w * h * F, [paid, msg] = pay(() => A.confirmGhost()); ok(g.includes('kácení lesa ' + w * h * F), mode + ' náhled bez ceny kácení: ' + g.slice(0, 160)); ok(paid === c && s.bld[o.y][o.x] && gone(o.x, o.y, w, h), mode + ': zaplaceno ' + paid + ' místo ' + c + ' / ' + msg); };
    const twn = s.towns[0], inTown = (x, y) => Math.hypot(x - twn.x, y - twn.y) < twn.r;
    let o = spot(3, 1); s.road[o.y + 1 - 1][o.x] = 1; wood(o.x + 1, o.y); ghost('paxStation', { x: o.x + 1, y: o.y }, 1, 1);
    const saw = s.inds.sawmill[0]; o = spot(2, 1, (x, y) => x > saw.x + 3 && x <= saw.x + 5 && y >= saw.y && y < saw.y + 4) || spot(2, 1, (x, y) => Math.abs(x - saw.x) < 6 && Math.abs(y - saw.y) < 6); if (o) { s.road[o.y][o.x + 1] = 1; wood(o.x, o.y); const c = A.canPlace('station', o.x, o.y); if (c.ok) ghost('station', o, 1, 1); else ok(/Nákladní|dosah|pole od/.test(c.msg), 'station: ' + c.msg); }
    o = spot(1, 1); wood(o.x, o.y); ghost('depot', o, 1, 1); o = spot(1, 1); wood(o.x, o.y); ghost('railDepot', o, 1, 1);
    o = null; for (let y = 1; y < N - 1 && !o; y++) if (clean(0, y, 1, 1)) o = { x: 0, y }; wood(o.x, o.y); ghost('exportSub', o, 1, 1);
    // hraniční nádraží staví hra: les pod ním zmizí, hráč nic neplatí a okolní stromy zůstanou
    const I = await M('import'); o = null; for (let y = 2; y < N - 5 && !o; y++) if (clean(N - 5, y - 1, 5, 5)) o = { x: N - 3, y }; wood(o.x - 1, o.y - 1, 4, 5); const [bp] = pay(() => I.placeBorder(o.x, o.y)); ok(bp === 0 && gone(o.x, o.y, 3) && s.map[o.y][o.x - 1] === T.FOREST && s.map[o.y + 3][o.x] === T.FOREST, 'hraniční nádraží na lese');
    o = spot(4, 4); wood(o.x, o.y, 4); ghost('airport', o, 4, 4); o = spot(8, 5); wood(o.x, o.y, 8, 5); ghost('airportBig', o, 8, 5);
    o = spot(6, 1); wood(o.x + 2, o.y, 3, 1); const tiles = [0, 1, 2, 3, 4, 5].map(i => ({ x: o.x + i, y: o.y })), pl = A.planLine('railStation', tiles), want = 6 * (COST.railStation + COST.rail) + 3 * F, [paid, msg] = pay(() => A.commitLine('railStation', tiles[0], tiles[5])); ok(pl.cost === want && paid === want && gone(o.x, o.y, 6, 1) && /kácení lesa/.test(msg), 'nádraží: plán ' + pl.cost + ', zaplaceno ' + paid + ', má být ' + want + ' / ' + msg);
    const wide = spot(8, 5); wood(wide.x, wide.y, 8, 4); const wt = []; for (let j = 0; j < 3; j++) for (let i = 1; i < 6; i++) wt.push({ x: wide.x + i, y: wide.y + j }); const [wp, wm] = pay(() => A.commitLine('railStation', wt[0], wt[14])); ok(wp === 15 * (COST.railStation + COST.rail) + 6 * COST.rail + 21 * F && gone(wide.x, wide.y, 7, 3), 'široké nádraží: ' + wp + ' / ' + wm);
    s.inds.tower = s.inds.tower.filter(w => w.town !== twn.id); o = null; for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) if (!o && inTown(x, y) && clean(x, y, 1, 1)) o = { x, y }; if (o) { wood(o.x, o.y); const [tp, tm] = pay(() => A.commitLine('tower', o, o)); ok(tp === COST.tower + F && gone(o.x, o.y), 'vodojem: ' + tp + ' / ' + tm); } else ok(false, 'pro vodojem není místo');
    o = spot(1, 1); s.map[o.y][o.x] = T.WATER; ok(!A.canPlace('depot', o.x, o.y).ok, 'depo jde postavit na vodu'); s.map[o.y][o.x] = T.GRASS; wood(o.x, o.y); s.money = COST.depot + F - 1; ok(!A.canPlace('depot', o.x, o.y).ok, 'staví se bez peněz na kácení'); s.money = 1e6;
    window.at = async () => { const { cam } = await M('camera'); cam.z = 2; const c = s.stations[s.stations.length - 1]; cam.x = 420 - (c.x - c.y) * 32; cam.y = 200 - (c.x + c.y) * 16; s.redraw = true; };
    return bad;
  });
  if (OUT) { await p.evaluate(() => at()); await p.waitForTimeout(500); await p.screenshot({ path: OUT }); }
  bad.push(...r); console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: stavba na lese'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
