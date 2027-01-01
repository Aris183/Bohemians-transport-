// Uložení do souboru a nahrání v „jiném zařízení“ (čistý prohlížeč), odmítnutí cizích souborů; tlačítka města: stromy, úplatek, vyvlastnění.
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path');
const shot = process.argv[2];
(async () => {
  const b = await chromium.launch(), bad = [], ok = (v, m) => { if (!v) bad.push(m); }, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bt-'));
  const open = async () => { const p = await (await b.newContext({ viewport: { width: 740, height: 320 }, acceptDownloads: true })).newPage(); p.on('pageerror', e => bad.push(e.stack.slice(0, 400))); await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(400); return p; };
  const go = async (p, re) => { await p.locator('#menu button', { hasText: re }).first().click(); await p.waitForTimeout(150); };
  const sum = p => p.evaluate(async () => { const { state: s } = await import('/src/state.js'); return JSON.stringify([s.map, s.bld, s.house, s.rail, s.road, s.hgt, s.towns, s.stations, s.trucks.map(k => [k.id, k.x, k.y, k.load, k.orders]), s.day, s.seed]); });
  const a = await open(); await go(a, /Nová hra/); await go(a, /Testovací/); await go(a, /Testovací/); await a.waitForTimeout(2500);
  await a.evaluate(async () => { const { state } = await import('/src/state.js'), M = await import('/src/menu.js'); state.paused = true; state.towns[0].rate = 123; M.showPause(); });
  await go(a, /Uložit hru/); const [d] = await Promise.all([a.waitForEvent('download'), go(a, /do souboru/)]), f = path.join(dir, d.suggestedFilename()); await d.saveAs(f);
  const size = fs.statSync(f).size; console.log(d.suggestedFilename(), Math.round(size / 1024) + ' kB'); ok(size > 1000, 'soubor je prázdný'); if (shot) await a.screenshot({ path: shot + '/savefile.png' });
  const p = await open(), load = async file => { const [c] = await Promise.all([p.waitForEvent('filechooser'), p.locator('#menu button', { hasText: 'ze souboru' }).click()]); await c.setFiles(file); await p.waitForTimeout(500); };
  await go(p, /Nahrát hru/);
  const evil = path.join(dir, 'zlo.txt'), esc = path.join(dir, 'zlo2.txt'), junk = path.join(dir, 'nesmysl.txt'), t = fs.readFileSync(f, 'utf8'), n = JSON.parse(t).towns[0].name;
  fs.writeFileSync(evil, t.split('"' + n + '"').join('"<img src=x onerror=window.hacked=1>"')); fs.writeFileSync(esc, t.split('"' + n + '"').join('"\\u003cimg src=x onerror=window.hacked=1>"')); fs.writeFileSync(junk, 'ahoj');
  for (const q of [evil, esc, junk]) { await load(q); ok(/není soubor/.test(await p.textContent('#menu')), 'cizí soubor prošel: ' + path.basename(q)); }
  await load(f); ok(await p.evaluate(() => getComputedStyle(document.getElementById('menu')).display === 'none' && !window.hacked), 'hra ze souboru se neotevřela');
  // porovnání: simulace nesmí mezi nahráním a čtením popojet, proto se text nahraje ještě jednou a hned přečte
  const same = await p.evaluate(async t => { const { state: s } = await import('/src/state.js'), S = await import('/src/saves.js'); s.paused = true; const named = (k, v) => k === 'nm' ? undefined : v, r = S.loadText(t), x = JSON.parse(S.gameText()), y = JSON.parse(t); delete x.time; delete y.time; return [r, Object.keys(y).filter(k => JSON.stringify(x[k], named) !== JSON.stringify(y[k], named))]; }, t); ok(same[0] === null, 'nahrání: ' + same[0]); if (same[1].length) console.log('liší se po nahrání:', same[1].join()); ok(!same[1].filter(k => k !== 'trucks').length, 'hra se po nahrání liší: ' + same[1]);
  ok(JSON.parse(await sum(p))[6][0].rate === 123, 'hodnocení města se neuložilo');
  // tlačítka města
  const h = await p.evaluate(async () => {
    const { state: s } = await import('/src/state.js'), I = await import('/src/interface.js'), t = s.towns.reduce((q, w) => w.houses > q.houses ? w : q); s.paused = true; s.money = 1e6; t.rate = 0; let o = null; s.house.forEach((r, y) => r.forEach((v, x) => { if (v && Math.floor(v / 8) === t.id && v % 8 && v % 8 < 5) o = o || { x, y }; })); s.infoSel = o; I.refreshPanels(); window.T = t; window.O = o; return o;
  });
  const press = async re => { const l = p.locator('#bp button', { hasText: re }).first(); await l.scrollIntoViewIfNeeded(); await l.click(); await p.waitForTimeout(80); }, get = () => p.evaluate(async () => { const { state: s } = await import('/src/state.js'); return { rate: T.rate, money: s.money, trees: s.regrow.length, house: s.house[O.y][O.x], n: T.houses }; });
  if (shot) await p.screenshot({ path: shot + '/mesto.png' });
  const s0 = await get(); await press(/Vysadit stromy/); const s1 = await get(); await press(/Podplatit/); const s2 = await get(); await p.evaluate(() => { Math.random = () => 0.5; }); await press(/Opravdu podplatit/); const s3 = await get();
  await p.evaluate(() => { T.rate = -100; }); await press(/Podplatit/); await press(/Opravdu podplatit/); const s4 = await get(); await press(/Vyvlastnit/); const s5 = await get(); await press(/Opravdu zbourat/); const s6 = await get();
  console.log(JSON.stringify([s0, s1, s2, s3, s4, s5, s6])); ok(s1.trees > s0.trees && s1.rate > s0.rate && s1.money < s0.money, 'stromy'); ok(s2.money === s1.money, 'úplatek bez potvrzení'); ok(s3.rate === s1.rate + 200 && s3.money < s2.money, 'úplatek'); ok(s4.money === s3.money, 'druhý úplatek hned po prvním'); ok(s5.house && !s6.house && s6.n === s5.n - 1 && s6.rate < s5.rate && s6.money < s5.money, 'vyvlastnění');
  const caught = await p.evaluate(async () => { const R = await import('/src/rating.js'); T.bribed = null; T.rate = 300; const r = R.bribeTown(T, 0); return [T.rate, r.msg]; }); ok(caught[0] === -200 && /praskl/.test(caught[1]), 'prozrazený úplatek');
  await b.close(); fs.rmSync(dir, { recursive: true }); console.log(bad.length ? 'CHYBA: ' + bad.join(' | ') : 'OK: soubor a město'); process.exit(bad.length ? 1 : 0);
})();
