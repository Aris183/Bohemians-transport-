// Dvacetisekundová smyčka v pozadí hlavního menu (src/menu.webm): natočí scénu z tools/pozadi-menu.js po snímcích, takže nezáleží na rychlosti počítače.
// node tools/smycka-menu.js <složka s praha.json> [port] [vteřin] [snímků za vteřinu] [od kolikáté vteřiny]   → <složka>/smycka/0001.jpg …; převod na video je v README (Pozadí menu).
const { chromium } = require('playwright'), fs = require('fs'), [, , O, port = 8765, secs = 21, fps = 24, from = 0] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 590 } }); p.setDefaultTimeout(120000); p.on('pageerror', e => console.log('ERR', e.message)); fs.mkdirSync(O + '/smycka', { recursive: true });
  await p.addInitScript(() => { let q = 12345; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; localStorage.setItem('bohemian-transport-svet-view', JSON.stringify({ quality: 'high', fixed: true })); localStorage.setItem('bohemian-transport-settings', JSON.stringify({ news: 'off', weather: 'off', breakdowns: 'off', holes: 'off' })); });
  await p.clock.install(); await p.goto('http://localhost:' + port + '/lab/svet.html?hned'); await p.waitForFunction(() => window.SVET && SVET.view.ready, null, { polling: 300 });
  await p.evaluate(async text => { const M = await import('/lab/world3d/main.js'), m = M.start({ text }); if (m) throw new Error(m); }, fs.readFileSync(O + '/praha.json', 'utf8'));
  await p.addStyleTag({ content: 'body>*:not(canvas):not(#view):not(:has(canvas)){visibility:hidden!important}#stops,#labels,#names,#levels,#top,#ctl,#tools,#hint,#pops{display:none!important}' });
  await p.evaluate(() => { const s = SVET.state, t = s.towns.find(q => q.name === 'Praha'); s.paused = true; SVET.rig.follow = null; SVET.rig.look(t.x + 22.5, t.y - 10, 235, 5.38, 0.33, true); }); await p.waitForTimeout(3000); await p.waitForFunction(() => SVET.view.ready && !SVET.world.list.some(c => (c.dirty || c.tdirty) && c.d < 900), null, { polling: 300 });
  // Od teď běží čas jen po krocích: každý snímek posune hru přesně o 1/fps vteřiny.
  await p.clock.pauseAt(await p.evaluate(() => Date.now() + 200)); await p.evaluate(() => { SVET.state.paused = false; SVET.state.speedIndex = 0; }); for (let i = 0; i < from * 10; i++) await p.clock.runFor(100);
  const t0 = Date.now(), n = Math.round(secs * fps); for (let i = 1; i <= n; i++) { await p.clock.runFor(Math.round(i * 1000 / fps) - Math.round((i - 1) * 1000 / fps)); await p.screenshot({ path: O + '/smycka/' + String(i).padStart(4, '0') + '.jpg', type: 'jpeg', quality: 95 }); if (i % 24 === 0) console.log(i + '/' + n + ', ' + Math.round((Date.now() - t0) / 1000) + ' s'); }
  await b.close();
})();
