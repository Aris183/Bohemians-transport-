// Sídlo firmy: stavba zdarma, přestěhování za 1 % hodnoty, růst v 5 stupních, zákaz bourání, název / logo / barva a jejich bezpečné vypsání, uložení a starší hry, noviny,
// panel na telefonu, výhled z kabiny a 3D krajina. Se složkou na snímky uloží všechny stupně a slohy v létě i v zimě.
// Spuštění: python3 -m http.server 8765 & ; NODE_PATH=$(npm root -g) node tools/smoke-hq.js [složka na snímky]
const { chromium } = require('playwright'); const URL = 'http://localhost:8765/', OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [], errs = [], ok = (c, t) => { if (!c) bad.push(t); };
  const open = async (w, h) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true })).newPage(); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto(URL + '?2d'); await p.waitForTimeout(400); return p; };
  const go = async (q, t) => { ok(await q.evaluate(t => { const x = [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)); if (x) x.click(); return !!x; }, t), 'v menu chybí ' + t); await q.waitForTimeout(250); };
  const click = (q, sel, t) => q.evaluate(([s, t]) => { const x = [...document.querySelectorAll(s + ' button')].find(x => !x.disabled && ((x.textContent + '|' + (x.title || '')).includes(t))); if (x) x.click(); return !!x; }, [sel, t]);

  // ---- pravidla v prázdné hře ----
  let p = await open(844, 390); await go(p, 'Nová hra'); await go(p, 'Volná hra'); await go(p, 'Začít'); await p.waitForTimeout(500);
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), { state: s } = await im('state'), U = await im('buildings'), Q = await im('hq'), R = await im('rivals'), A = await im('hqart'), S = await im('saves'), C = await im('config'), W = await im('world'), o = {}; s.paused = true;
    const N = C.N, free = []; for (let y = 2; y < N - 3; y++) for (let x = 2; x < N - 3; x++) if ((c => c.ok && !c.cut && !c.wet.length)(U.canPlace('hq', x, y)) && !free.some(f => Math.hypot(f[0] - x, f[1] - y) < 9)) free.push([x, y]); const put = i => { U.startGhost('hq', { x: free[i][0], y: free[i][1] }); return U.confirmGhost(); };
    o.def = Q.firmName(); o.none = Q.firmLines().join(); s.day += 30; Q.hqMonthly(); o.news0 = Q.ownNews(2000).length;
    let m = s.money; put(0); o.free = s.money === m && s.pops.length === 0; o.lv1 = s.firm.hq.lv; o.bld = s.bld[free[0][1] + 1][free[0][0] + 1] === C.B.HQ;
    o.dem = U.demolish({ x: free[0][0], y: free[0][1] }); o.stands = s.bld[free[0][1]][free[0][0]] === C.B.HQ;
    s.money = 500000; const v = R.playerValue(), want = Math.round(v * 0.01); m = s.money; put(1); o.move = m - s.money; o.want = want; o.gone = s.bld[free[0][1]][free[0][0]] === 0 && !s.org[free[0][1]][free[0][0]] && s.bld[free[1][1]][free[1][0]] === C.B.HQ; o.lvMove = s.firm.hq.lv;
    s.firm.hq.lv = 1; o.grow = []; for (const v of [0, 61000, 61000, 160000, 410000, 1100000, 1100000]) { s.money = v * C.priceOf(1000) / 1000; s.loan = 0; s.trucks = []; Q.hqMonthly(); o.grow.push(s.firm.hq.lv); } s.money = 0; Q.hqMonthly(); o.keep = s.firm.hq.lv; o.notice = String(s.notice && (s.notice.text || s.notice)); o.log = s.firm.log.map(l => l.t).join(' ');
    // název
    o.badN = ['<b>x</b>', 'a\\b', 'a"b', 'x'.repeat(25), 'modrá linka', 'a\nb'].map(t => !!Q.renameFirm(t)); o.untouched = Q.firmName(); o.okN = Q.renameFirm("  D&D Kolář's  "); o.name = s.firm.name; o.title = Q.hqInfo(s.firm.hq).title;
    s.firm.logo = 7; s.firm.color = 3; S.saveGame(1); const txt = localStorage.getItem('bohemian-transport-save-1'); s.firm = Q.newFirm(); o.load = S.loadGame(1); o.back = JSON.stringify([s.firm.name, s.firm.logo, s.firm.color, s.firm.hq.lv]);
    const d = JSON.parse(txt); d.version = 50; delete d.firm; localStorage.setItem('bohemian-transport-save-2', JSON.stringify(d)); o.old = S.loadGame(2); o.oldName = Q.firmName() + '/' + (s.firm.hq === null);
    // barvy se nepletou s konkurencí a loga jsou různá
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), all = Q.FIRM_COLORS.map(c => c[1]), dist = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])); o.minR = Math.min(...all.flatMap(a => R.RIVAL_COLORS.map(b => dist(a, b)))); o.minO = Math.min(...all.flatMap((a, i) => all.slice(i + 1).map(b => dist(a, b))));
    o.logos = new Set(A.LOGOS.map((l, i) => JSON.stringify(A.logoBits(i)))).size; o.full = A.LOGOS.every((l, i) => A.logoBits(i).length > 6); return o;
  });
  ok(r.def === 'Tvoje firma' && /zatím nemáš/.test(r.none), 'bez sídla: ' + r.def); ok(r.free && r.lv1 === 1 && r.bld, 'první stavba není zdarma nebo nestojí'); ok(r.stands && /přestěhovat/.test(typeof r.dem === 'string' ? r.dem : JSON.stringify(r.dem)), 'sídlo jde zbourat: ' + JSON.stringify(r.dem));
  ok(r.move === r.want && r.gone, 'přestěhování: ' + r.move + ' místo ' + r.want); ok(r.grow.join() === '1,2,2,3,4,5,5' && r.keep === 5, 'růst: ' + r.grow + ' / ' + r.keep); ok(/vyrostlo/.test(r.notice) && /přestěhovala/.test(r.log), 'zprávy: ' + r.notice);
  ok(r.badN.every(Boolean) && r.untouched === 'Tvoje firma' && r.okN === '' && r.name === "D&D Kolář's" && !/D&D/.test(r.title), 'názvy: ' + JSON.stringify([r.badN, r.name, r.title])); ok(!r.load && r.back === JSON.stringify(["D&D Kolář's", 7, 3, 5]), 'uložení: ' + r.load + r.back); ok(!r.old && r.oldName === 'Tvoje firma/true', 'starší hra: ' + r.old + r.oldName);
  ok(r.minR > 45 && r.minO > 45, 'podobné barvy: ' + r.minR + ' / ' + r.minO); ok(r.logos === 12 && r.full, 'loga se opakují nebo jsou prázdná');

  // ---- kresba: každý stupeň, sloh a období (list pro oči) a že se liší ----
  const sheet = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), F = await im('factoryart'), S = await im('seasons'), { state: s } = await im('state'), C = await im('config'), out = [], seen = new Set(); s.firm.logo = 3; s.firm.color = 1;
    for (const snow of [0, 1]) {
      Object.assign(S.look, snow ? { leaf: 'bare', snow: 1, level: 3 } : { leaf: 'summer', snow: 0, level: 0 }); const cv = document.createElement('canvas'), W = 210, H = 290; cv.width = W * 5; cv.height = H * 3; const g = cv.getContext('2d'); g.fillStyle = snow ? '#dfe5ea' : '#6f9a50'; g.fillRect(0, 0, cv.width, cv.height);
      for (let e = 0; e < 3; e++) for (let lv = 1; lv <= 5; lv++) { const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'); for (let i = 0; i < 3; i++) { F.plantFrame(); q.setTransform(2.6, 0, 0, 2.6, W / 2, 190); q.clearRect(-99, -99, 300, 300); F.drawPlant(q, C.B.HQ, 0, 0, { lv, y0: [1925, 1965, 2005][e] }, 1, 2.6); } g.drawImage(c, (lv - 1) * W, e * H); seen.add(c.toDataURL()); }
      out.push(cv.toDataURL());
    } return { out, n: seen.size };
  });
  ok(sheet.n === 30, 'podoby sídla se opakují: ' + sheet.n); if (OUT) sheet.out.forEach((d, i) => require('fs').writeFileSync(OUT + '/stupne-' + ['leto', 'zima'][i] + '.png', Buffer.from(d.split(',')[1], 'base64')));
  await p.close();

  // ---- hra: panel, úpravy, stavba z Přehledu, noviny, na dvou velikostech telefonu ----
  for (const [w, h] of [[740, 320], [844, 390]]) {
    p = await open(w, h); await go(p, 'Nová hra'); await go(p, 'Testovací'); await go(p, 'Spustit'); await p.waitForTimeout(800);
    const shot = n => OUT ? p.screenshot({ path: OUT + '/' + n + '-' + w + '.png' }) : null, fits = async (id, what) => ok(await p.evaluate(id => { const e = document.getElementById(id), r = e.getBoundingClientRect(); return r.width > 0 && r.right <= innerWidth && r.bottom <= innerHeight && e.scrollWidth <= e.clientWidth + 1; }, id), w + ': ' + what + ' přetéká');
    await p.evaluate(async () => { const { state: s } = await import('/src/state.js'); s.paused = true; const { lookAt, cam } = await import('/src/camera.js'); cam.z = 1.6; lookAt(s.firm.hq.x + 1, s.firm.hq.y + 1); s.redraw = true; }); await p.waitForTimeout(500);
    await p.touchscreen.tap(w / 2, h / 2 - 12); await p.waitForTimeout(400); const txt = await p.locator('#bp').textContent(); ok(/Bohemia Trans/.test(txt) && /Hodnota firmy/.test(txt) && /Tvůj podíl/.test(txt) && /Založena/.test(txt), w + ': klepnutí neotevře panel sídla: ' + txt.slice(0, 80)); await fits('bp', 'panel'); await shot('panel');
    ok(await click(p, '#bp', 'Upravit'), 'chybí Upravit'); await p.waitForTimeout(150); await fits('bp', 'úprava'); ok(await p.locator('#bp .firmg button').count() === 22, 'chybí loga nebo barvy'); await shot('uprava');
    await p.fill('#bp input', 'Krkonošské spoje & syn'); await p.waitForTimeout(1800); ok(await p.inputValue('#bp input') === 'Krkonošské spoje & syn', 'panel se při psaní překreslil'); await click(p, '#bp', 'Logo: Kotva'); await click(p, '#bp', 'Barva: vínová'); await click(p, '#bp', 'Hotovo'); await p.waitForTimeout(200);
    const f = await p.evaluate(async () => { const f = (await import('/src/state.js')).state.firm; return [f.name, f.logo, f.color, document.querySelector('#bp .firmh b').textContent].join('|'); }); ok(f === 'Krkonošské spoje & syn|10|3|Krkonošské spoje & syn', 'úprava se neprojevila: ' + f);
    await p.evaluate(() => { [...document.querySelectorAll('#bp button')].find(q => q.textContent === 'Zavřít').click(); }); await p.locator('#bar button', { hasText: 'Přehled' }).tap(); ok(await click(p, '#fp', 'Společnost'), 'v Přehledu chybí Společnost'); await p.waitForTimeout(150); await fits('fp', 'Přehled → Firma'); await shot('prehled');
    await click(p, '#fp', 'Upravit'); await p.fill('#fp input', 'Zkouška'); await p.waitForTimeout(1900); ok(await p.inputValue('#fp input').catch(() => '') === 'Zkouška', 'Přehled přepsal rozepsaný název'); await click(p, '#fp', 'Hotovo'); await click(p, '#fp', 'Konkurence'); await p.waitForTimeout(100); ok(/Zkouška/.test(await p.locator('#fp').textContent()), 'v konkurenci není nový název'); await click(p, '#fp', 'Společnost'); await p.waitForTimeout(100);
    ok(await click(p, '#fp', 'Přestěhovat'), 'chybí Přestěhovat'); ok(await p.evaluate(async () => (await import('/src/state.js')).state.mode === 'hq'), 'nezapnul se nástroj'); await shot('nastroj');
    // růst po měsíci a noviny
    const g = await p.evaluate(async () => { const { state: s } = await import('/src/state.js'), L = await import('/src/gameLoop.js'); (await import('/src/seasons.js')); s.mode = null; s.redraw = true; for (let i = 0; i < 400 && s.firm.hq.lv < 4; i++) { s.speedIndex = 0; s.acc = 1; s.paused = false; L.update(); } s.paused = true; s.startYear = 1950; s.day = 360 * 5 + 10; s.firm.hq.y0 = 1953; s.firm.log.push({ y: 1954, t: 'sídlo firmy vyrostlo: ústředí.' }); return s.firm.hq.lv; }); ok(g === 4, 'sídlo po měsíci nevyrostlo: ' + g);
    await p.evaluate(async () => { await (await import('/src/newspaper.js')).openNews(1955); }); await p.waitForTimeout(400); ok(/Zkouška: .*ústředí/.test(await p.locator('#nw').textContent()), 'v novinách není firma'); await p.evaluate(() => { const e = document.querySelector('#nw .nfirms'); if (e) e.scrollIntoView(); }); await shot('noviny'); await p.evaluate(async () => (await import('/src/newspaper.js')).closeNews());
    if (w === 844) {   // kabina a 3D krajina: všechny stupně bez chyby, v zimě se sněhem
      const m = await p.evaluate(async () => { const T = await import('/src/cabtown.js'); let n = 0; for (const lv of [1, 2, 3, 4, 5]) for (const e of [0, 1, 2]) { const m = T.hqModel(lv + e * 10 + 300 + 10000); if (m.H > 0 && m.parts.every(q => q.faces.every(f => f.v.every(v => v.every(Number.isFinite))))) n++; } return n; }); ok(m === 15, 'model pro 3D: ' + m);
      await p.evaluate(async () => { const { state: s } = await import('/src/state.js'); s.firm.hq.lv = 5; (await import('/src/saves.js')).saveGame(1); }); await p.goto(URL + '?hry'); const ready = () => p.waitForFunction(() => window.SVET && SVET.view.ready && !SVET.world.list.some(c => c.dirty && c.d < SVET.rig.d * 3 + 800), null, { timeout: 60000 });
      const c3 = t => p.evaluate(t => { const q = [...document.querySelectorAll('button')].find(x => x.offsetParent && !x.disabled && x.textContent.includes(t)); if (q) q.click(); return !!q; }, t); await p.waitForTimeout(400); ok(await c3('2D Pozice 1'), 'seznam her 2D hru nenabízí'); await p.waitForTimeout(200); ok(await c3('Otevřít kopii'), 'kopie nejde otevřít'); await p.waitForURL('**/lab/svet.html*'); await p.waitForTimeout(700); await ready(); ok(await p.evaluate(() => !!SVET.state.firm.hq), 've 3D krajině není sídlo');
      for (const [lv, y0, n] of [[1, 1925, 'a'], [3, 1935, 'b'], [4, 1965, 'c'], [5, 2005, 'd']]) { await p.evaluate(([lv, y0]) => { const s = SVET.state, r = SVET.rig; s.paused = true; s.firm.hq.lv = lv; s.firm.hq.y0 = y0; SVET.view.fixed = true; r.gx = (s.firm.hq.x + 1) * 12; r.gz = (s.firm.hq.y + 1) * 12; r.gd = 60 + lv * 12; r.gaz = 0.7; r.gtilt = 0.45; }, [lv, y0]); await p.waitForTimeout(1500); await ready(); await shot('svet-' + n); }
    }
    await p.context().close();
  }
  ok(!errs.length, 'chyby v konzoli: ' + [...new Set(errs)].join(' | ')); console.log(bad.length ? 'CHYBA: ' + bad.join('\nCHYBA: ') : 'OK: sídlo firmy'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
