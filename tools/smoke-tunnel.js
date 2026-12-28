// Tunely: stavba nemění kopec, oba portály jsou vidět ve všech směrech a přiblíženích, vozidla se v nich správně ztrácejí, z kabiny je z tunelu vidět most za výjezdem.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-tunnel.js [složka/]   (do složky uloží snímky)
const { chromium } = require('playwright'); const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(), bad = [], ok = (c, t) => { if (!c) bad.push(t); };
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 })).newPage(); p.on('pageerror', e => bad.push(e.message)); p.on('console', m => m.type() === 'error' && bad.push(m.text()));
  await p.goto('http://localhost:' + (process.env.PORT || 8765) + '/?2d'); await p.waitForTimeout(300);
  await p.evaluate(async () => {   // svět se staví skriptem (bez klikání v nabídce, která se mění)
    const M = n => import('/src/' + n + '.js'); Object.assign(window, { M, s: (await M('state')).state, B: await M('buildings'), T: await M('trucks'), W: await M('world'), A: await M('portalart'), C: await M('cabview'), R: await M('renderer') }); window.cam = (await M('camera')).cam;
    const set = (await M('settings')).settings; set.trains3d = false; set.quality = 'low'; set.seasons = false;   // bez animace, aby šly snímky porovnávat
    (await M('main')).startNew({ size: 64, terrain: 'flat', towns: 'none' }); await new Promise(r => setTimeout(r, 400)); R.resize();
    s.money = 1e7; s.startYear = 1980; s.paused = true; const We = await M('weather'); s.day = 190; while (We.rainNow() || We.snowfallNow() || We.cloudCover?.() > 0.5) s.day++; for (const g of ['map', 'bld', 'stock', 'road', 'rail', 'dg', 'tunnel', 'bridge', 'wire', 'fnd']) s[g].forEach(r => r.fill(0)); s.hgt.forEach(r => r.fill(0)); Object.keys(s.inds).forEach(k => { s.inds[k] = []; }); s.towns = [];
    window.hill = (x0, y0, x1, y1, h) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) s.hgt[y][x] = Math.max(s.hgt[y][x], Math.min(h, x - x0, x1 - x, y - y0, y1 - y)); W.heightsChanged(); };
    window.look = (x, y, z) => { cam.z = z; cam.x = 422 - (x - y) * 16 * z; cam.y = 195 - (x + y + 1) * 8 * z; s.redraw = true; };
    window.tun = (rail, a, b) => { const h0 = JSON.stringify(s.hgt), msg = B.commitLine(rail ? 'railTunnel' : 'tunnel', a, b), dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y), m = rail ? 'rail' : 'road'; B.commitLine(m, { x: a.x - 3 * dx, y: a.y - 3 * dy }, { x: a.x - dx, y: a.y - dy }); B.commitLine(m, { x: b.x + dx, y: b.y + dy }, { x: b.x + 3 * dx, y: b.y + 3 * dy }); return [/ostaven/.test(msg) ? '' : msg, h0 === JSON.stringify(s.hgt)]; };
  });
  // 1) dva kopce, tunely po ose x i y; vjezdy na rovině (o pole před kopcem) i přímo na svahu; kopec se nesmí změnit
  const built = await p.evaluate(() => {
    hill(10, 10, 22, 26, 3); hill(34, 10, 50, 22, 2); hill(12, 36, 16, 48, 1);
    return { 'x železnice, rovina': tun(1, { x: 9, y: 14 }, { x: 22, y: 14 }), 'x silnice, svah': tun(0, { x: 10, y: 18 }, { x: 21, y: 18 }), 'y železnice, svah': tun(1, { x: 38, y: 10 }, { x: 38, y: 21 }), 'y silnice, rovina': tun(0, { x: 44, y: 9 }, { x: 44, y: 22 }), 'souběžný': tun(1, { x: 9, y: 15 }, { x: 22, y: 15 }), 'nízký krátký': tun(1, { x: 11, y: 41 }, { x: 16, y: 41 }) };
  });
  for (const [n, [msg, same]] of Object.entries(built)) { ok(!msg, 'nepostaven ' + n + ': ' + msg); ok(same, 'stavba změnila kopec: ' + n); }
  // kde svah nesedí, stavba se odmítne s radou a terén zůstane
  const no = await p.evaluate(() => { hill(50, 34, 60, 50, 3); s.hgt[41][50] = 1; hill(24, 36, 32, 44, 2); s.hgt[40][32] = 1; W.heightsChanged(); const h = JSON.stringify(s.hgt), m = s.money, r = [tun(0, { x: 50, y: 40 }, { x: 59, y: 40 })[0], B.commitLine('tunnel', { x: 50, y: 40 }, { x: 50, y: 40 }), B.commitLine('tunnel', { x: 24, y: 40 }, { x: 24, y: 40 }), B.commitLine('tunnel', { x: 2, y: 2 }, { x: 2, y: 2 })]; return { r, same: h === JSON.stringify(s.hgt), t: s.tunnel[40].some(v => v) }; });
  ok(no.r.every(t => /Krajina/.test(t)) && no.same && !no.t, 'nevhodný svah: ' + JSON.stringify(no));
  // klepnutí na svah: hra sama najde výjezd a náhled ukáže celou trasu
  const tap = await p.evaluate(() => { const q = { x: 24, y: 42 }, pl = B.planLine('railTunnel', [q]), h = JSON.stringify(s.hgt), m0 = s.money, msg = B.commitLine('railTunnel', q, q); return { n: pl.tiles.length, ok: pl.tiles.every(t => t.ok), run: B.tunnelRun(24, 42).length, paid: m0 - s.money === pl.cost, msg, same: h === JSON.stringify(s.hgt) }; });
  ok(tap.n === 8 && tap.ok && tap.run === 8 && tap.paid && tap.same, 'klepnutí na svah: ' + JSON.stringify(tap));
  await p.evaluate(() => { for (let x = 24; x < 32; x++) { s.tunnel[42][x] = 0; s.rail[42][x] = 0; } });
  // 2) portály po pixelech: koruna zdi (světlý kámen) musí být vidět u každého vjezdu
  const portals = (where, need = 3) => p.evaluate(async ([where, need]) => {
    window.nPops = s.pops.length; s.pops.length = 0;   // bubliny s cenou stavby při pauze nezmizí a zakryly by korunu zdi
    const cv = document.querySelector('canvas'), out = [], list = []; for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const m = A.mouthAt(x, y); if (m) list.push(m); }
    for (const z of [0.9, 2, 4.5]) for (const m of list) {
      look(m.x, m.y, z); await new Promise(r => setTimeout(r, 60)); while (R.draw()) ; const g = cv.getContext('2d'), o = m.rail ? A.PORTAL.rail : A.PORTAL.road, k = cv.width / cv.clientWidth; let hit = 0, dark = 0;
      for (const q of A.crownLine(m)) { let best = 0; for (const d of [-2, -1, 0, 1, 2]) { const c = g.getImageData(Math.round((q[0] * z + cam.x) * k), Math.round((q[1] * z + cam.y) * k) + d, 1, 1).data; if (c[1] > 105 && Math.abs(c[1] - c[0]) < 24 && c[1] - c[2] < 40) best = 1; } hit += best; }
      if (m.front) { const q = A.at(m, 0, 0.5, o.crown * 0.7), c = g.getImageData(Math.round((q[0] * z + cam.x) * k), Math.round((q[1] * z + cam.y) * k), 1, 1).data; dark = c[0] + c[1] + c[2] < 200; }
      if (hit < need || (m.front && !dark)) out.push(where + ' ' + (m.rail ? 'vlak' : 'silnice') + ' ' + (m.ax ? 'x' : 'y') + (m.front ? ' přední' : ' zadní') + ' ' + m.x + ',' + m.y + ' zoom ' + z + ': koruna ' + hit + '/' + A.crownLine(m).length + (m.front ? ', otvor ' + dark : ''));
    }
    return { n: list.length, out, sorts: new Set(list.map(m => [m.rail, m.ax, m.front].join())).size };
  }, [where, need]);
  const a = await portals('nová hra'); console.log('smazané bubliny:', await p.evaluate(() => window.nPops)); ok(a.n === 12 && a.sorts === 8, 'počet vjezdů ' + a.n + ', druhů ' + a.sorts); bad.push(...a.out);
  if (OUT) for (const [n, x, y, z] of [['x', 16, 16, 2.2], ['y', 41, 16, 2.2]]) { await p.evaluate(q => look(...q), [x, y, z]); await p.waitForTimeout(300); await p.screenshot({ path: OUT + 'tunel-' + n + '.png' }); }
  // souběžné koleje se u vjezdu nespojují do strany
  ok(await p.evaluate(() => W.tileCorners(10, 18).every(v => v === 0) && s.hgt[18][11] === 1), 'vjezd na svahu není zářez');
  // 3) uložení a načtení
  await p.evaluate(async () => { const S = await M('saves'); S.saveGame(1); s.tunnel.forEach(r => r.fill(0)); S.loadGame(1); s.paused = true; W.heightsChanged(); });
  const c = await portals('po načtení'); ok(c.n === 12, 'po načtení je vjezdů ' + c.n); bad.push(...c.out);
  // 4) les na kopci portál nezakryje celý
  await p.evaluate(() => { for (let y = 11; y < 26; y++) for (let x = 11; x < 21; x++) if (!s.road[y][x] && !s.rail[y][x]) { s.map[y][x] = 1; s.stock[y][x] = 20; } }); bad.push(...(await portals('les', 1)).out.filter(t => !/ y /.test(t)));
  // 5) vozidla ve vjezdech: hluboko v tunelu nejsou vidět, v rovině portálu ano a nikdy nepřekreslí násep
  const veh = await p.evaluate(async () => {
    s.map.forEach(r => r.fill(0)); const put = (m, x, y) => { B.startGhost(m, { x, y }); return B.confirmGhost(); }; put('railDepot', 7, 13); put('depot', 8, 19); T.buyTrain(s.depots.find(d => d.rail), 5, ['pax']); T.buyBus(s.depots.find(d => !d.rail)); s.pops = [];
    const place = (k, m, d) => { const e = (m.ax ? m.x : m.y) + (m.k > 0 ? 0.5 : -0.5) + m.k * d, dir = m.k, h = []; for (let i = 60; i >= 0; i--) h.push(m.ax ? { x: e - dir * i / 10, y: m.y } : { x: m.x, y: e - dir * i / 10 }); Object.assign(k, { x: m.ax ? e : m.x, y: m.ax ? m.y : e, out: true, v: 0, rot: 0, path: [], face: m.ax ? (dir > 0 ? 0 : 2) : (dir > 0 ? 1 : 3) }); Object.defineProperty(k, 'hist', { value: h, writable: true, enumerable: false, configurable: true }); };
    window.place = place; const cv = document.querySelector('canvas'), out = [], snap = async () => { await new Promise(r => setTimeout(r, 40)); while (R.draw()) ; return cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; };
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const m = A.mouthAt(x, y); if (!m) continue; const k = s.trucks[m.rail ? 0 : 1], z = 4; s.trucks.forEach(t => { t.out = false; }); look(m.x, m.y, z); const base = (await snap()).slice(), o = m.rail ? A.PORTAL.rail : A.PORTAL.road, id = (m.rail ? 'vlak ' : 'auto ') + x + ',' + y;
      const diff = async d => { place(k, m, d); s.redraw = true; const q = await snap(); let n = 0, above = 0; for (let i = 0; i < q.length; i += 4) if (Math.abs(q[i] - base[i]) + Math.abs(q[i + 1] - base[i + 1]) + Math.abs(q[i + 2] - base[i + 2]) > 30) { n++; const w = cv.width / cv.clientWidth, X = ((i / 4 % cv.width) / w - cam.x) / z, Y = ((i / 4 / cv.width | 0) / w - cam.y) / z;
        for (const [s1, t, h] of [[0.25, 0.5], [0.4, 0.5], [0.3, 0.6]].map(q => [...q, A.relief(o, m.h, ...q) - 1])) { const p = A.at(m, s1, t, h); if (Math.abs(p[0] - X) < 1 && Math.abs(p[1] - Y) < 1) above++; } } return [n, above]; };
      const half = await diff(-0.2), deep = m.rail ? [0, 0] : await diff(0.9);
      if (half[0] < 60) out.push(id + ' není ve vjezdu vidět (' + half + ')'); if (half[1] || deep[1]) out.push(id + ' se kreslí přes kopec'); if (deep[0] > 4) out.push(id + ' je vidět i v tunelu (' + deep + ')');
    }
    s.trucks.forEach(t => { t.out = false; }); return out;
  }); bad.push(...veh);
  // 6) kabina: most hned za výjezdem je vidět už zevnitř tunelu i zvenku skrz tunel; kopec nad portálem není rovina
  await p.evaluate(() => { for (const g of ['road', 'rail', 'tunnel', 'bridge', 'bld', 'map']) s[g].forEach(r => r.fill(0)); s.hgt.forEach(r => r.fill(0)); hill(12, 8, 22, 20, 3); for (let y = 0; y < 30; y++) for (const x of [24, 25, 26]) s.map[y][x] = 2; s.stations = []; s.depots = [];
    for (const [rail, y] of [[1, 11], [0, 15]]) { const m = rail ? 'rail' : 'road'; B.commitLine(rail ? 'railTunnel' : 'tunnel', { x: 11, y }, { x: 22, y }); B.commitLine(m, { x: 2, y }, { x: 10, y }); B.commitLine(m, { x: 23, y }, { x: 23, y }); B.commitLine(m, { x: 27, y }, { x: 40, y }); const pl = B.planBridge(B.lineTiles({ x: 23, y }, { x: 27, y }), !!rail); if (pl.ok) B.buildBridge(pl, 2); } });
  const cab = async (i, x, y, type) => { await p.evaluate(([i, x, y, type]) => { C.closeCab(); if (type) s.bridge.forEach(r => r.forEach((v, q) => { if (v) r[q] = v > 3 ? type + 3 : type; })); s.trucks.forEach(k => { k.out = false; }); const k = s.trucks[i]; Object.assign(k, { x, y, out: true, v: 0, face: 0, rot: 0, path: [{ x: x + 1, y }, { x: x + 2, y }] }); Object.defineProperty(k, 'hist', { value: [{ x: x - 5, y }, { x, y }], writable: true, enumerable: false, configurable: true }); C.openCab(k); }, [i, x, y, type]); await p.waitForTimeout(350); return p.evaluate(() => { const c = document.querySelectorAll('#cab canvas')[1], d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return [...d].filter((v, i) => i % 4 !== 3); }); };
  const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; return n; };
  for (const [i, y, nm] of [[0, 11, 'železnice'], [1, 15, 'silnice']]) {
    for (const x of [16, 20]) { const u = await cab(i, x, y, 2), v = await cab(i, x, y, 1), n = differ(u, v); ok(n > (x === 20 ? 400 : 40), nm + ': most za tunelem není z tunelu vidět (x ' + x + ', rozdíl ' + n + ' bodů)'); }
    const u = await cab(i, 9, y, 2), v = await cab(i, 9, y, 1); ok(differ(u, v) > 5, nm + ': most není vidět skrz tunel zvenku (' + differ(u, v) + ')');
    await cab(i, 20, y, 2); if (OUT) await p.screenshot({ path: OUT + 'kabina-most-' + (i ? 'silnice' : 'trat') + '.png' });
    const h = await cab(i, 6, y, 2); if (OUT) await p.screenshot({ path: OUT + 'kabina-kopec-' + (i ? 'silnice' : 'trat') + '.png' });
    const flat = await p.evaluate(() => { window.H0 = s.hgt.map(r => r.slice()); s.hgt.forEach(r => r.fill(0)); W.heightsChanged(); }) || await cab(i, 6, y, 2); ok(differ(h, flat) > 1500, nm + ': z kabiny není vidět kopec nad tunelem (' + differ(h, flat) + ')'); await p.evaluate(() => { s.hgt.splice(0, s.hgt.length, ...H0); W.heightsChanged(); });
  }
  // 6b) autobus projede silniční tunel oběma směry: volná jízda bez trasy, plyn z kabiny i úplná kontrola (rovně, bez zatáčení)
  bad.push(...await p.evaluate(async () => {
    C.closeCab(); const D = await M('drive'), L = await M('gameLoop'), Tr = await M('traffic'), out = [], k = s.trucks[1]; (await M('settings')).settings.holes = 'off'; s.hole.forEach(r => r.fill(0));   // náhodný výmol by ubral 3 % stavu a vypadal jako náraz do stěny
    s.trucks = [k]; s.pops = [];
    const start = (x, dir) => { Object.assign(k, { x, y: 15, out: true, v: 0, rot: 0, path: [], wait: 0, broken: 0, cond: 100, returning: false, noRoute: false, orders: [], face: dir > 0 ? 0 : 2 }); delete k.drive; delete k.back; delete k.roam; }, step = () => { Tr.trafficFrame(); L.simStep(); s.pops = []; k.broken = 0; };
    start(5, 1); let lo = 99, hi = 0, off = 0; for (let i = 0; i < 9000 && !(lo < 9 && hi > 28 && k.x < 9); i++) { step(); lo = Math.min(lo, k.x); hi = Math.max(hi, k.x); if (Math.abs(k.y - 15) > 0.01) off++; } if (hi < 28 || k.x > 9 || off) out.push('volná jízda neprojela tunelem tam a zpět: x ' + [lo, hi, k.x, off]);
    start(6, 1); D.takeOver(k); lo = 99; hi = 0; for (let i = 0; i < 9000 && !(lo < 9 && hi > 28); i++) { if (!k.drive) D.takeOver(k); D.setPedals(k, 1, 0); step(); lo = Math.min(lo, k.x); hi = Math.max(hi, k.x); } if (lo > 9 || hi < 28 || k.cond < 99) out.push('řízení plynem neprojelo tunelem: x ' + [lo, hi, k.cond]);
    for (const dir of [1, -1]) {   // úplná kontrola: hráč jen drží plyn a volant rovně
      delete k.drive; start(dir > 0 ? 6 : 23, dir); D.takeFree(k); k.drive.hd = dir > 0 ? 0 : Math.PI; let n = 0; while (n++ < 2500 && (dir > 0 ? k.x < 23 : k.x > 8)) { D.setPedals(k, 1, 0); step(); }
      if ((dir > 0 ? k.x < 23 : k.x > 8) || k.cond < 99) out.push('úplná kontrola neprojela tunelem (' + dir + '): x ' + k.x.toFixed(1) + ', stav ' + k.cond);
    }
    delete k.drive; return out;
  }));
  // 7) 3D model portálu: paprsek osou otvoru zdí neprojde nikde kromě otvoru
  await p.goto('http://localhost:' + (process.env.PORT || 8765) + '/lab/'); await p.waitForTimeout(500);
  const m3 = await p.evaluate(async () => { const { THREE } = await import('/lab/models/common.js'), { buildPortal, PORTAL_M } = await import('/lab/models/portal.js'), out = [];
    for (const rail of [false, true]) for (const earth of ['mask', true]) { const g = buildPortal({ rail, earth }), d = rail ? PORTAL_M.rail : PORTAL_M.road; g.updateMatrixWorld(true); const wall = (y, z) => new THREE.Raycaster(new THREE.Vector3(-5, y, z), new THREE.Vector3(1, 0, 0), 0, 5.7).intersectObject(g, true).length > 0; if (wall(d.spring * 0.6, 0) || wall(d.crown - 0.5, 0) || wall(d.spring * 0.5, d.hw - 0.3)) out.push((rail ? 'železniční' : 'silniční') + ' 3D portál má zakrytý otvor (' + earth + ')'); if (!wall(d.crown + 0.4, 0) || !wall(1.5, d.hw + 0.4)) out.push('3D portálu chybí zeď (' + earth + ')'); g.userData.free(); } return out; });
  bad.push(...m3);
  console.log(bad.length ? 'CHYBA tunely: ' + bad.join('; ') : 'OK: tunely'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
