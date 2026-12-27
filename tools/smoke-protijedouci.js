// Hráč s úplnou kontrolou a provoz: auto ve vlastním pruhu nikoho nezastaví ani v zatáčce, auto v cizím pruhu ano. Stopy po smyku i na ploše zastávky a na mostě.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-protijedouci.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2], bad = [], ok = (v, t, i) => { console.log((v ? 'ok    ' : 'CHYBA ') + t, i === undefined ? '' : JSON.stringify(i)); if (!v) bad.push(t); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => ok(false, 'chyba stránky ' + e.message));
    await p.goto('http://localhost:8765/lab/svet.html?hned', { timeout: 90000 }); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { timeout: 90000 });
    const r = await p.evaluate(async () => {
      const M = n => import('/src/' + n + '.js'), S = SVET.state, R = await M('roadbend'), D = await M('drive'), G = await M('gameLoop'), T = await M('trucks'), o = {}; S.paused = true; window.S = S;
      // okruh se čtyřmi zatáčkami; auto na něm jezdí po směru, hráč stojí nebo jede proti němu
      const base = S.trucks.find(q => q.out && q.type === 'truck' && !q.air && !q.heli && q.home.x === 32 && q.home.y === 12); if (!base) { o.err = 'auto z okruhu chybí'; return o; }
      const me = { ...base, id: 9001 }; const ring = []; for (let x = 27; x < 37; x++) ring.push([x, 5]); for (let y = 5; y < 11; y++) ring.push([37, y]); for (let x = 37; x > 27; x--) ring.push([x, 11]); for (let y = 11; y > 5; y--) ring.push([27, y]);
      let sharp = false; const cutIn = T.LANE * 1.6; const N = ring.length, F = [[1, 0], [0, 1], [-1, 0], [0, -1]], dirOf = (a, c) => F.findIndex(q => q[0] === Math.sign(c[0] - a[0]) && q[1] === Math.sign(c[1] - a[1]));
      // auto na trase: 3 pole před polem i, projede až 3 pole za něj; hráč stojí u pole i (posun u) v daném směru jízdy
      const pass = (i, u, dir, own) => {
        const at = j => ring[((j % N) + N) % N], k = base, a = at(i - 4 * dir), n = at(i - 3 * dir); Object.assign(k, { x: a[0], y: a[1], v: 0.03, face: dirOf(a, n), path: [], side: 0, wait: 0, broken: 0, cond: 100, out: true, returning: false }); for (const f of ['drive', 'back', 'sink', 'pass', 'rot', 'blinkN']) delete k[f];
        for (let j = i - 3 * dir; j !== i + 7 * dir; j += dir) k.path.push({ x: at(j)[0], y: at(j)[1] });
        const q = at(i), w = at(i + (own ? dir : -dir)), px = q[0] + (w[0] - q[0]) * u, py = q[1] + (w[1] - q[1]) * u, s = D.seenAt({ x: px, y: py, face: dirOf(q, w), side: 0 });   // opačný směr = opačný pruh
        const z = at(i - (own ? dir : -dir)), t1 = [q[0] - z[0], q[1] - z[1]], t2 = [w[0] - q[0], w[1] - q[1]]; if (sharp && !u && t1[0] * t2[0] + t1[1] * t2[1] === 0) { s.x = q[0] - (t1[1] + t2[1]) * cutIn; s.y = q[1] + (t1[0] + t2[0]) * cutIn; s.hd = Math.atan2(t1[1] + t2[1], t1[0] + t2[0]); }   // v ostrém rohu stojí auto šikmo a kousek k vnitřní straně (jinak do protisměru opravdu zasahuje)
        for (const f of ['back', 'sink', 'pass', 'side', 'rot']) delete me[f]; Object.assign(me, { x: s.x, y: s.y, v: 0, path: [], out: true, drive: { free: true, hd: s.hd, gas: 0, brake: 1, steer: 0, wh: 0, sv: 0, sp: 0 } }); S.trucks = [k, me];
        const e = at(i + 2 * dir); let m = 0, end = false; for (; m < 260 && !end; m++) { T.stepTruck(k); end = Math.hypot(k.x - e[0], k.y - e[1]) < 0.3; } return end;
      };
      const sweep = own => { let n = 0, went = 0; const at = []; for (let i = 0; i < N; i++) { if (S.bld[ring[i][1]][ring[i][0]]) continue; for (const u of [0, 0.5]) for (const dir of [1, -1]) { n++; if (pass(i, u, dir, own)) went++; else if (!own) at.push([...ring[i], u, dir]); } } return { n, went, at: at.slice(0, 8) }; };
      o.oblouk = [sweep(false), sweep(true)]; R.useBends(false); sharp = true; o.roh = [sweep(false), sweep(true)]; R.useBends(true);
      return o;
    });
    ok(!r.err, 'okruh v Testovacím světě', r.err);
    if (!r.err) for (const [n, [free, own]] of [['velký oblouk', r.oblouk], ['ostrý roh', r.roh]]) { ok(free.n > 80 && free.went === free.n, n + ': kolem auta v jeho pruhu provoz projede', free); ok(own.went === 0, n + ': za autem ve vlastním pruhu počká', [own.n, own.went]); }
    const s = await p.evaluate(async () => { const B = (await import('/src/config.js')).B, W = await import('/src/world.js'), A = SVET.skids, find = f => { for (let y = 1; y < S.bld.length - 1; y++) for (let x = 1; x < S.bld[y].length - 1; x++) if (f(x, y)) return [x, y]; return null; }, run = q => { if (!q) return -1; A.clear(); const k = { ...S.trucks[1], x: q[0] - 0.4, y: q[1], v: 0.05 }; k.drive = { free: true, hd: 0, sl: 0.6 }; const p0 = S.paused; S.paused = false; for (let i = 0; i < 16; i++) { k.x += 0.05; A.tick({ list: [{ n: 1, k }] }); } S.paused = p0; return A.live; };
      return { zastavka: (() => { const q = find((x, y) => !S.bld[y][x] && !S.bld[y][x - 1] && !S.map[y][x] && !S.road[y][x] && !S.road[y][x - 1]); S.bld[q[1]][q[0]] = S.bld[q[1]][q[0] - 1] = B.LOAD; const n = run(q); S.bld[q[1]][q[0]] = S.bld[q[1]][q[0] - 1] = 0; return n; })(), most: run(find((x, y) => S.bridge[y][x] && S.bridge[y][x] < 4)), silnice: run(find((x, y) => S.road[y][x] === 1 && S.road[y][x + 1] === 1)), trava: run(find((x, y) => !W.isPassable(x, y) && !W.isPassable(x - 1, y) && !S.bld[y][x] && S.map[y][x] === 0 && !W.isPassable(x + 1, y))) }; });
    ok(s.zastavka > 10 && s.most > 10 && s.silnice > 10 && s.trava === 0, 'stopy po smyku: zastávka, most a silnice ano, tráva ne', s);
  } catch (e) { ok(false, e.message.slice(0, 400)); }
  await b.close(); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: protijedoucí a stopy'); process.exit(bad.length ? 1 : 0);
})();
