// Kontrola širokého nádraží: vlaky si vyberou různé volné koleje, čtvrtý vlak (všechny obsazené) počká. Použití: python3 -m http.server 8765 &, pak NODE_PATH=$(npm root -g) node tools/smoke-wide.js
const { chromium } = require('playwright');
const SP = process.env.SHOTDIR || '/tmp/';
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'); state.startYear = 1930; state.trucks = []; const T = await import('/src/trucks.js'); const L = await import('/src/gameLoop.js'); const W = await import('/src/testworld.js');
    const out = { log: W.lastLog.filter(([n]) => /široké|přívod|nádraží [WE]|depo široké/.test(n)).map(([n, m]) => n + ': ' + m.replace(/<[^>]+>/g, '').slice(0, 140)) };
    state.signals = [];
    const wide = state.stations.find(s => s.tracks > 1); out.wide = wide && { id: wide.id, len: wide.len, tracks: wide.tracks };
    const st = (x, y) => (state.stations.find(s => s.x === x && s.y === y) || {}).id;
    const rd = state.depots.find(d => d.rail && d.x === 30 && d.y === 70); out.depot = !!rd;
    for (let i = 0; i < 3; i++) T.buyTrain(rd, 1, ['coal']);
    const [a, b, c] = state.trucks; const W0 = st(8, 69);
    // vlak A "stojí" na koleji 0 a vlak B na koleji 1 v širokém nádraží (zamluvené ručně), vlak C má jet na zbývající kolej
    [a, b].forEach((k, i) => { k.out = true; k.x = wide.x + 4; k.y = wide.y + i; k.path = []; k.orders = [{ id: wide.id }, { id: W0 }]; k.wait = 9999; k.hist = []; });
    c.orders = [{ id: wide.id }, { id: W0 }]; out.dc = T.dispatchTruck(c).replace(/<[^>]+>/g, '');
    for (let d = 0; d < 3; d++) { state.speedIndex = 0; state.acc = 1; L.update(); for (let s = 0; s < 19; s++) L.simStep(); }
    const last = c.path.length ? c.path[c.path.length - 1] : null; out.cPathEnd = last; out.cResv = c.resv;
    // všechny tři koleje obsazené: čtvrtý vlak musí čekat
    const rd2 = rd; T.buyTrain(rd2, 1, ['coal']); const d4 = state.trucks[3]; d4.orders = [{ id: wide.id }, { id: W0 }];
    c.out = true; c.x = wide.x + 4; c.y = wide.y + 2; c.path = []; c.resv = null; c.wait = 9999; c.hist = [];
    out.d4 = T.dispatchTruck(d4).replace(/<[^>]+>/g, ''); for (let d = 0; d < 3; d++) { state.speedIndex = 0; state.acc = 1; L.update(); for (let s = 0; s < 19; s++) L.simStep(); }
    out.d4status = T.truckStatus(d4).replace(/<[^>]+>/g, ''); out.d4noTrack = d4.noTrack;
    const rows = new Set(); let maxIn = 0;
    out.rowsUsed = [...rows]; out.log2 = state.trucks.map(k => k.id + ' at' + k.at + ' oi' + k.oi); out.maxTrainsAtOnce = maxIn; out.wrecks = state.wrecks.length; out.notice = (state.notice || '').replace(/<[^>]+>/g, '').slice(0, 100);
    out.status = state.trucks.map(k => k.id + ' ' + T.truckStatus(k).replace(/<[^>]+>/g, '') + ' @' + k.x.toFixed(1) + ',' + k.y.toFixed(1) + ' path' + k.path.length + ' nt' + !!k.noTrack + ' nr' + !!k.noRoute + ' v' + k.v);
    out.rail = []; for (let y = 67; y <= 71; y++) { let r = ''; for (let x = 6; x <= 42; x++) r += state.rail[y][x] ? (state.bld[y][x] === 10 ? 'S' : '#') : '.'; out.rail.push(r); }
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  await p.evaluate(async () => { const { cam } = await import('/src/camera.js'); const { state } = await import('/src/state.js'); state.paused = true; const z = 3.4, cx = 24, cy = 69.5; cam.z = z; cam.x = 422 - (cx - cy) * 16 * z; cam.y = 195 - (cx + cy) * 8 * z; state.redraw = true; });
  await p.waitForTimeout(500); await p.screenshot({ path: SP + 'wd-1.png' });
  console.log(errs); await b.close(); })();
