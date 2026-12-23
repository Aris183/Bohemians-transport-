// Kontrola tempa růstu měst: počet domů po 10 letech bez obsluhy, s cestujícími a s plnou obsluhou, tři rychlosti a volba v Nastavení.
// Použití: python3 -m http.server 8765 & a NODE_PATH=$(npm root -g) node tools/smoke-growth.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 915, height: 412 } }), bad = [];
  const ok = (name, v, info = '') => { console.log((v ? 'OK    ' : 'CHYBA ') + name, info); if (!v) bad.push(name); };
  p.on('pageerror', e => ok('chyba stránky', false, e.message));
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(500);
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), S = await im('state'), s = S.state, C = await im('config'), G = await im('generation'), W = await im('growth'), { settings } = await im('settings');
    const real = Math.random, FULL = { pax: 150, mail: 50, planks: 60, bricks: 60, food: 60, goods: 60, water: 60 };
    const run = (speed, got) => {   // 10 let na stejné mapě; vrací průměrný počet domů malých měst (do 14 domů) na začátku a na konci
      settings.growth = speed; let q = 5; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647;
      C.setMapSize(128); S.resetGame(); G.generateWorld(5, 'mid', 'mid'); s.startYear = 1930;
      const small = s.towns.filter(t => t.houses < 14), avg = () => small.reduce((a, t) => a + t.houses, 0) / small.length, a = avg();
      for (let day = 1; day <= 3600; day++) {
        s.day = day; if (day % 30 === 0) W.rollGrowthMonth();
        if (day % 30 === 15) small.forEach(t => Object.entries(got).forEach(([k, v]) => W.noteTown(t.id, k, v)));
        for (let i = 0; i < C.DAY_TICKS; i++) W.dailyGrowth();
      }
      return { n: small.length, a, b: avg() };
    };
    const o = { nic: run('normal', {}), bus: run('normal', { pax: 15 }), plna: run('normal', FULL), slow: run('slow', { pax: 15 }), fast: run('fast', { pax: 15 }) };
    settings.growth = 'normal'; const iv = (houses, last) => W.growthInterval({ houses, last, got: {} }) / C.DAY_TICKS;
    o.iv = { nic: iv(10, {}), bus: iv(10, { pax: 40 }), plna: iv(10, Object.fromEntries(Object.entries(FULL).map(([k, v]) => [k, v * 9]))), velke: iv(100, { pax: 40 }) };
    settings.growth = 'nesmysl'; o.iv.vadne = iv(10, {});
    settings.growth = 'normal'; Math.random = real; return o;
  });
  const up = k => r[k].b - r[k].a, f = k => r[k].a.toFixed(1) + ' → ' + r[k].b.toFixed(1);
  ok('bez obsluhy skoro neroste (0–4 domy za 10 let)', r.nic.n > 0 && up('nic') >= 0 && up('nic') <= 4, f('nic'));
  ok('s autobusem 10–25 domů za 10 let', up('bus') >= 10 && up('bus') <= 25, f('bus'));
  ok('s plnou obsluhou víc než s autobusem', up('plna') > up('bus'), f('plna'));
  ok('pomalý < normální < rychlý', up('slow') < up('bus') && up('bus') < up('fast'), f('slow') + ' | ' + f('bus') + ' | ' + f('fast'));
  ok('dny mezi kroky', r.iv.nic === 1200 && r.iv.plna === 28 && r.iv.bus > 28 && r.iv.bus < 130 && r.iv.velke < r.iv.bus / 2 && r.iv.vadne === 1200, JSON.stringify(r.iv));
  // volba v Nastavení: normální → rychlý → pomalý → normální, po obnovení stránky zůstane
  await p.reload(); await p.waitForTimeout(500);
  const btn = () => p.locator('button', { hasText: 'Růst měst:' }), text = () => btn().innerText();
  await p.locator('button', { hasText: 'Nastavení' }).first().click(); const seen = [await text()];
  for (let i = 0; i < 3; i++) { await btn().click(); seen.push(await text()); }
  ok('přepínání v Nastavení', seen.map(t => t.split(': ')[1]).join() === 'normální,rychlý,pomalý,normální', seen.join(' | '));
  await btn().click(); await p.reload(); await p.waitForTimeout(500); await p.locator('button', { hasText: 'Nastavení' }).first().click();
  ok('volba přežije obnovení stránky', /rychlý/.test(await text()), await text());
  if (process.argv[2]) { await btn().scrollIntoViewIfNeeded(); await p.screenshot({ path: process.argv[2] }); }
  await b.close(); console.log(bad.length ? 'CHYBY: ' + bad.join(', ') : 'Vše v pořádku.'); process.exit(bad.length ? 1 : 0);
})();
