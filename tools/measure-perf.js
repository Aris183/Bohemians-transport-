// Měření rychlosti běžné 2D hry na „slabém telefonu“: výřez 844×390, hustota bodů 3, procesor zpomalený 5×. Není to kontrola, jen vypíše tabulku; pusť před změnou a po ní.
// Použití: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/measure-perf.js [velka|test] [zpomalení] [profil]
//   velka = mapa 256 s 60 autobusy, 24 vlaky, letadly a loděmi (staví se vždy stejně), test = Testovací svět; výchozí je velka. profil = vypíše i nejdražší funkce každé části.
//   Vypínač 3D modelů: BEZ3D=1. Podle čeho se měří: BASE=http://adresa/ (výchozí http://localhost:8765/).
//   JEN=simulace nebo JEN=kreslení měří jen půlku (rychlejší).
//   node tools/measure-perf.js shoda <složka> [svět] = místo měření uloží snímky několika míst při zastaveném čase a otisk stavu hry po stejném počtu kroků (porovnej dvě verze: cmp nebo diff).
// Čísla jsou čas JavaScriptu na snímek (ms), bez práce grafického čipu; 3D modely tu kreslí procesor, na telefonu grafický čip.
const { chromium } = require('playwright'), fs = require('fs');
const [A1 = 'velka', A2, A3] = process.argv.slice(2), SAME = A1 === 'shoda', WORLD = A1 === 'test' ? 'test' : 'velka', RATE = SAME ? 1 : +(A2 || 5), PROFILE = A3 === 'profil', ONLY = process.env.JEN, BASE = process.env.BASE || 'http://localhost:8765/';

// Běží ve stránce před hrou: náhoda ze semínka, seznam všech pláten a měření každého snímku.
const prelude = () => {
  let q = 12345; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; window.reseed = n => { q = n; };
  const make = document.createElement.bind(document); window.cvs = []; document.createElement = (t, o) => { const e = make(t, o); if (t === 'canvas') window.cvs.push(new WeakRef(e)); return e; };
  window.cvPixels = () => { let n = 0, c = 0; window.cvs = window.cvs.filter(r => r.deref()); window.cvs.forEach(r => { const e = r.deref(); n += e.width * e.height; c++; }); return [n, c]; };
  const raf = window.requestAnimationFrame.bind(window); window.rafT = null; window.requestAnimationFrame = f => raf(t => { const a = performance.now(); f(t); if (window.rafT) window.rafT.push(performance.now() - a); });
  window.nextFrame = () => new Promise(r => raf(r));
};
// Velká rozehraná mapa: 24 železničních linek, silnice mezi městy s autobusy a poštou, letiště a přístavy.
const buildBig = async () => {
  const im = n => import('/src/' + n + '.js'), { state: s, resetGame } = await im('state'), C = await im('config'), G = await im('generation'), U = await im('buildings'), T = await im('trucks'), P = await im('passengers'), SH = await im('ships'), { settings } = await im('settings');
  reseed(4242); settings.news = 'off'; C.setMapSize(256); resetGame(); s.startYear = 1968; G.generateWorld(21, 'flat', 'many', 'many', 'mid'); s.money = 1e9; s.trucks = []; const N = C.N, B = C.B;
  const put = (m, x, y) => { const n = s.stations.length, d = s.depots.length; s.mode = m; U.startGhost(m, { x, y }); U.confirmGhost(); s.ghost = null; s.mode = null; return s.stations[n] || s.depots[d]; }, go = (k, l) => { k.orders = l.map(o => ({ id: o.id })); k.oi = 0; T.dispatchTruck(k); };
  const free = (x, y) => s.map[y][x] !== C.T.WATER && !s.bld[y][x] && !s.road[y][x] && !s.rail[y][x]; let lines = 0;
  for (let y = 6; y < N - 6 && lines < 24; y += 4) {   // železnice: v řádku nejdelší volný úsek (34 až 90 polí)
    let best = [0, 0]; for (let x = 3, a = 3; x < N - 3; x++) { if (![0, 1, 2].every(j => free(x, y + j))) a = x + 1; else if (x - a > best[1] - best[0]) best = [a, x]; }
    const a = best[0], b = Math.min(best[1], a + 90); if (b - a < 34) continue; const w = lines % 3 === 0 ? 'pax' : ['coal', 'wood', 'mail'][lines % 3];
    U.commitLine('rail', { x: a, y }, { x: b, y }); const n = s.stations.length; U.commitLine('railStation', { x: a, y }, { x: a + 9, y }); U.commitLine('railStation', { x: b - 9, y }, { x: b, y }); const st = s.stations.slice(n), d = put('railDepot', a + 14, y + 1); if (st.length !== 2 || !d) continue;
    [a + 20, b - 14].forEach(x => U.commitLine('signal', { x, y }, { x, y })); const t = s.trucks.length; T.buyTrain(d, [1, 2, 3, 7][lines % 4], Array(5).fill(w)); if (s.trucks[t]) go(s.trucks[t], st); lines++;
  }
  const towns = [...s.towns].sort((a, b) => b.pop - a.pop), done = new Set(); let roads = 0;
  const stop = t => { for (let d = 0; d < 9; d++) for (let y = t.y - d; y <= t.y + d; y++) for (let x = t.x - d; x <= t.x + d; x++) if (s.road[y]?.[x] && U.canPlace('paxStop', x, y).ok) { const o = put('paxStop', x, y); if (o && o.kind === 'pax') return o; } return null; };
  for (const a of towns) for (const b of [...towns].sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y)).slice(1, 3)) {   // silnice do dvou nejbližších měst
    const id = [a.id, b.id].sort().join(); if (done.has(id) || roads >= 14) continue; done.add(id);
    U.commitLine('road', { x: a.x, y: a.y }, { x: b.x, y: a.y }); U.commitLine('road', { x: b.x, y: a.y }, { x: b.x, y: b.y });
    const p = stop(a), q = stop(b); let d = null; const mx = (a.x + b.x) >> 1; for (let i = 0; i < 12 && !d; i++) for (const x of [mx + i, mx - i]) for (const y of [a.y - 1, a.y + 1]) if (!d && s.road[a.y][x] === 1 && U.canPlace('depot', x, y).ok) d = put('depot', x, y);
    if (!p || !q || !d) continue; for (let i = 0; i < 6; i++) { const t = s.trucks.length; i < 4 ? T.buyBus(d) : T.buyMailTruck(d); if (s.trucks[t]) go(s.trucks[t], [p, q]); } roads++;
  }
  const ports = []; for (const t of towns) { if (ports.length >= 4) break; for (let r = 4, ok = false; r < 18 && !ok; r++) for (let y = t.y - r; y <= t.y + r && !ok; y++) for (let x = t.x - r; x <= t.x + r && !ok; x++) if (x > 1 && y > 1 && x < N - 9 && y < N - 6 && U.canPlace('airportBig', x, y).ok && P.catchment(x, y, 8, 5, C.AIR.reach.big).pop > 30) { const o = put('airportBig', x, y); if (o) { ports.push(o); ok = true; } } }
  ports.forEach((o, i) => { const d = s.depots.find(q => q.air && q.x === o.x && q.y === o.y); for (let j = 0; j < 2; j++) { const t = s.trucks.length; T.buyPlane(d); if (s.trucks[t] && ports.length > 1) go(s.trucks[t], [o, ports[(i + 1) % ports.length]]); } });
  const docks = []; for (let y = 4; y < N - 6 && docks.length < 6; y += 3) for (let x = 4; x < N - 6 && docks.length < 6; x += 3) if (docks.every(o => Math.hypot(o.x - x, o.y - y) > 25) && !SH.portSpot(x, y).msg) { const o = put('port', x, y); if (o && o.port) docks.push(o); }
  docks.forEach(o => { const to = SH.portsReachable(o)[0], d = s.depots.find(q => q.port && q.x === o.x && q.y === o.y); if (to && d) for (const c of ['coal', 'pax']) { const t = s.trucks.length; T.buyShip(d, c); if (s.trucks[t]) go(s.trucks[t], [o, to]); } });
  s.pops = []; s.day = 170; s.notice = null; return { vlaky: lines, silnice: roads, vozidel: s.trucks.length, vyjelo: s.trucks.filter(k => k.out).length, letiste: ports.length, pristavy: docks.length, mest: s.towns.length, obyvatel: Math.max(...s.towns.map(t => t.pop)) };
};
// Pomůcky ve stránce: krok hry bez rozhraní, kamera, měřená řada snímků, otisk stavu.
const tools = async () => {
  const im = n => import('/src/' + n + '.js'); Object.assign(window, { ST: (await im('state')).state, L: await im('gameLoop'), R: await im('renderer'), CAM: (await im('camera')).cam, T: await im('trucks'), PF: await im('pathfinding'), SV: await im('saves'), SE: await im('seasons'), GS: await im('generation') });
  window.sim = n => { for (let i = 0; i < n; i++) { ST.speedIndex = 0; L.update(); ST.sfxQ = []; ST.notice = null; ST.newsYear = null; ST.autosave = false; } ST.redraw = false; };
  window.eye = (x, y, z) => { CAM.z = z; CAM.x = innerWidth / 2 - (x - y) * 16 * z; CAM.y = innerHeight / 2 - (x + y + 1) * 8 * z; };
  window.town = () => [...ST.towns].sort((a, b) => b.pop - a.pop)[0];
  window.settle = async () => { let n = 0; for (let i = 0; i < 400 && n < 12; i++) { n = R.draw() ? 0 : n + 1; await nextFrame(); } };
  // n snímků hry; každý druhý až třetí snímek i krok simulace jako ve hře (20 za vteřinu); move(i) = pohyb kamery. Měří se jen kreslení, krok zvlášť.
  window.run = async (n, move, still) => { const t = [], u = []; for (let i = 0; i < n; i++) { ST.redraw = false; await nextFrame(); if (move) move(i); if (!still && i % 2) { const a = performance.now(); sim(1); u.push(performance.now() - a); } const a = performance.now(); R.draw(); t.push(performance.now() - a); } return t; };
  window.busy = () => { let best = null; for (const k of ST.trucks) if (k.out && !k.air && !k.ship) { const n = ST.trucks.filter(q => q.out && !q.air && Math.abs(q.x - k.x) + Math.abs(q.y - k.y) < 14).length; if (!best || n > best.n) best = { x: k.x, y: k.y, n }; } return best; };   // místo s nejvíc vozidly
};
const start = async (b, world, throttle) => {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3 })).newPage(), cdp = await p.context().newCDPSession(p), errs = [];
  p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(prelude); await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await p.addInitScript(no3d => localStorage.setItem('bohemian-transport-settings', JSON.stringify({ trains3d: !no3d, news: 'off', music: false, sound: false })), !!process.env.BEZ3D || SAME);
  const t0 = Date.now(); await p.goto(BASE + '?2d'); await p.waitForSelector('#menu button'); await p.evaluate(() => nextFrame()); const boot = Date.now() - t0, seen = Math.round(await p.evaluate(() => performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); const click = async (...l) => { for (const x of l) await p.evaluate(x => [...document.querySelectorAll('#menu button')].find(q => q.textContent.includes(x)).click(), x); };
  await p.evaluate(async () => { const s = (await import('/src/state.js')).state; window.stop1 = () => { s.paused = true; }; }); await click('Nová hra', 'Testovací', 'Testovací'); await p.evaluate(() => stop1()); await p.waitForTimeout(1500); await p.evaluate(tools);
  await p.evaluate(() => { ST.paused = true; }); const info = await (world === 'velka' ? p.evaluate(buildBig) : p.evaluate(async () => { const C = await import('/src/config.js'), W = await import('/src/testworld.js'); reseed(4242); C.setMapSize(W.TEST_SIZE); (await import('/src/state.js')).resetGame(); GS.generateWorld(7, 'flat', 'none'); W.buildTestWorld(); ST.paused = true; ST.day = 170; ST.trucks.forEach(k => { if (!k.out) T.dispatchTruck(k); }); return { vozidel: ST.trucks.length, vyjelo: ST.trucks.filter(k => k.out).length }; }));
  await p.evaluate(async () => { reseed(77); ST.tick = 0; ST.acc = 0; const { syncPrices } = await import('/src/economy.js'); syncPrices(); for (let i = 0; i < 1600; i++) { sim(1); if (i % 200 === 0) await nextFrame(); } });   // rozjezd: 80 s hry
  return { p, cdp, errs, boot: seen + ' ms menu, ' + boot, info };
};
const stat = t => { const s = [...t].sort((a, b) => a - b), q = f => s[Math.min(s.length - 1, Math.floor(s.length * f))]; return [q(0.5), q(0.95), s[s.length - 1]]; };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  if (SAME) {   // otisk stavu a snímky při zastaveném čase
    const out = A2 || '.'; fs.mkdirSync(out, { recursive: true }); const crypto = require('crypto');
    for (const w of A3 ? [A3] : ['velka', 'test']) {
      const { p, errs, info } = await start(b, w, 1); console.log(w, JSON.stringify(info));
      const mark = async n => { const t = await p.evaluate(() => { const d = JSON.parse(SV.gameText()); delete d.time; return JSON.stringify(d); }); console.log(w, n, crypto.createHash('sha1').update(t).digest('hex'), t.length); fs.writeFileSync(out + '/' + w + '-' + n + '.json', t); };
      await mark('rozjezd'); await p.evaluate(() => { Date.now = () => 1.7e12; window.clock = 1e6; performance.now = () => window.clock;   // vlastní hodiny: každý snímek přesně o 800 ms (déšť, prolínání období)
        window.settle = async () => { const end = window.clock + 56e3; while (window.clock < end) { window.clock += 800; R.draw(); if (window.clock % 8000 === 0) await nextFrame(); } }; document.querySelectorAll('body > *:not(canvas)').forEach(e => { e.style.visibility = 'hidden'; }); });
      const spots = await p.evaluate(() => { const t = town(), v = busy(), o = ST.towns[ST.towns.length - 1], tr = ST.trucks.find(k => k.type === 'train' && k.out) || v, i = ST.inds.sawmill[0]; return [[t.x, t.y, 1.5], [t.x, t.y, 3], [v.x, v.y, 1.2], [v.x, v.y, 5], [tr.x, tr.y, 2], [o.x, o.y, 0.6], [i.x, i.y, 2.2], [t.x, t.y, 0.8]]; });
      const shots = async (tag, list) => { for (let i = 0; i < list.length; i++) { await p.evaluate(async s => { eye(...s); await settle(); ST.redraw = false; }, list[i]); fs.writeFileSync(out + '/' + w + '-' + tag + i + '.png', Buffer.from((await p.evaluate(() => document.getElementById('c').toDataURL())).split(',')[1], 'base64')); } };
      await shots('leto', spots); const day = await p.evaluate(() => ST.day);
      for (const [n, d] of [['podzim', 285], ['zima', 380]]) { await p.evaluate(d => { ST.day = d; }, d); await shots(n, spots.slice(0, 5)); } await p.evaluate(d => { ST.day = d; }, day);
      await p.evaluate(async () => { for (let i = 0; i < 6000; i++) { sim(1); if (i % 200 === 0) await nextFrame(); } }); await mark('po6000');
      if (errs.length) console.log('CHYBY', errs); await p.context().close();
    }
    await b.close(); return;
  }
  const { p, cdp, errs, boot, info } = await start(b, WORLD, RATE); console.log('svět', WORLD, 'zpomalení', RATE + '×', JSON.stringify(info));
  const mem = async n => { const r = await p.evaluate(() => { gc(); const [px, c] = cvPixels(); return [performance.memory.usedJSHeapSize / 1e6, px * 4 / 1e6, c]; }); console.log(('paměť ' + n).padEnd(30), 'JS', r[0].toFixed(0), 'MB, plátna', r[1].toFixed(0), 'MB (' + r[2] + ' ks)'); };
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  const part = async (name, fn, kind = 'kreslení') => {
    if (ONLY && ONLY !== kind) return; const arg = null;
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE }); if (PROFILE) await cdp.send('Profiler.start'); const t = await p.evaluate(fn, arg); const pr = PROFILE && (await cdp.send('Profiler.stop')).profile; await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    console.log(name.padEnd(30), stat(t).map(v => v.toFixed(1).padStart(7)).join(' '), '  (' + t.length + '×)');
    if (pr) {   // čas ve funkci samé (S) a i s volanými (C)
      const by = new Map(pr.nodes.map(n => [n.id, n])), self = {}, tot = {}, up = {}; pr.nodes.forEach(n => (n.children || []).forEach(c => { up[c] = n.id; })); const nm = n => n.callFrame.functionName + ' ' + n.callFrame.url.split('/').pop() + ':' + (n.callFrame.lineNumber + 1); let sum = 0;
      pr.samples.forEach((id, i) => { const d = pr.timeDeltas[i] / 1000, n = by.get(id); if (/^\((idle|program|root)/.test(n.callFrame.functionName)) return; sum += d; self[nm(n)] = (self[nm(n)] || 0) + d; const seen = new Set(); for (let q = id; q; q = up[q]) { const k = nm(by.get(q)); if (!seen.has(k)) { seen.add(k); tot[k] = (tot[k] || 0) + d; } } });
      const top = o => Object.entries(o).filter(([k]) => /js:/.test(k) || o === self).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => (v / sum * 100).toFixed(1) + ' % ' + k).join(' | '); console.log('   S: ' + top(self)); console.log('   C: ' + top(tot));
    }
  };
  console.log('spuštění po menu'.padEnd(30), boot, 'ms i s mapou'); console.log('ms'.padEnd(30), 'medián   95 % nejhorší');
  await mem('po rozjezdu');
  await part('krok simulace', async () => { const t = []; for (let i = 0; i < 400; i++) { const a = performance.now(); sim(1); t.push(performance.now() - a); if (i % 20 === 0) await nextFrame(); } return t; }, 'simulace');
  await part('hledání cest', async () => { const t = [], l = ST.trucks.filter(k => k.out && k.path && k.path.length > 5 && !k.air && !k.ship).slice(0, 25); for (const k of l) { const g = k.path[k.path.length - 1], a = performance.now(); PF.bfs(Math.round(k.x), Math.round(k.y), (x, y) => x === g.x && y === g.y, k.type === 'train'); t.push(performance.now() - a); } return t; }, 'simulace');
  await part('změna měsíce', async () => { const t = []; for (let i = 0; i < 6; i++) { ST.day += 30 - ST.day % 30 - 1; if (ST.day % 360 === 359) ST.day += 30; ST.tick |= 1; ST.acc = 1; const a = performance.now(); sim(1); t.push(performance.now() - a); await nextFrame(); } return t; }, 'simulace');
  await part('změna roku', async () => { const t = []; for (let i = 0; i < 3; i++) { ST.day += 359 - ST.day % 360; ST.tick |= 1; ST.acc = 1; const a = performance.now(); sim(1); t.push(performance.now() - a); await nextFrame(); } return t; }, 'simulace');
  await part('automatické uložení', async () => { const t = []; for (let i = 0; i < 4; i++) { const a = performance.now(); SV.saveGame('auto'); t.push(performance.now() - a); await nextFrame(); } return t; }, 'simulace');
  await part('první snímek', () => { const t = town(); eye(t.x, t.y, 1.5); return run(1, null, true); });
  await part('usazení po příletu', () => run(40, null, true));
  await part('klid, velké město', () => run(100));
  await part('klid, nejvíc vozidel', async () => { const v = busy(); eye(v.x, v.y, 1.5); await run(40); return run(100); });
  await part('posouvání', () => { const t = town(); eye(t.x, t.y, 1.5); return run(140, i => { CAM.x -= 14; CAM.y -= (i % 70 < 35 ? 5 : -5); }); });
  await part('posouvání oddálené', () => { const t = town(); eye(t.x, t.y, 0.8); return run(100, () => { CAM.x += 14; CAM.y -= 3; }); });
  await part('přiblížení a oddálení', async () => { const { zoomAt } = await import('/src/camera.js'); const t = town(); eye(t.x, t.y, 1.5); return run(80, i => { zoomAt(422, 195, CAM.z * (i < 40 ? 1.035 : 1 / 1.035)); }); });
  await part('velké přiblížení (4,5×)', async () => { const v = busy(); eye(v.x, v.y, 4.5); await run(10); return run(60); });
  await part('změna období', async () => { const v = busy(); eye(v.x, v.y, 1.5); await run(10); const d = ST.day; ST.day = d - d % 360 + 285; const t = await run(90); ST.day = d - d % 360 + 372; t.push(...await run(90)); ST.day = d; await settle(); return t; });
  await part('kabina', async () => { const C = await import('/src/cabview.js'), k = ST.trucks.find(k => k.type === 'train' && k.out && k.path && k.path.length > 20) || ST.trucks.find(k => k.out && !k.air && !k.ship); C.openCab(k); const c = []; for (let i = 0; i < 110; i++) { await nextFrame(); if (i % 2) sim(1); if (i > 5) c.push(C.cabCost); } C.closeCab(); return c; });
  await mem('po měření');
  const a = JSON.stringify(await p.evaluate(async () => { const { stats } = await import('/lab/car3d.js'); return stats; })); console.log('3D obrázky', a);
  if (ONLY !== 'simulace') { await p.evaluate(async () => { for (let r = 0; r < 24; r++) { const t = ST.towns[r % ST.towns.length]; ST.day += 23; eye(t.x, t.y, [0.7, 1, 1.5, 2.2, 3.1, 4.6][r % 6]); await run(6, () => { CAM.x += 20; }); } }); await mem('po dlouhém cestování');
  await p.evaluate(async () => { for (let r = 0; r < 24; r++) { const t = ST.towns[(r * 7) % ST.towns.length]; ST.day += 23; eye(t.x, t.y, [0.7, 1, 1.5, 2.2, 3.1, 4.6][r % 6]); await run(6, () => { CAM.x += 20; }); } }); await mem('po dalším cestování'); }
  console.log('chyby:', errs.length ? errs.slice(0, 5) : 'žádné'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
