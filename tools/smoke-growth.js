// Kontrola tempa růstu měst: počet domů po 10 letech bez obsluhy, s cestujícími a s plnou obsluhou; tempo závisí jen na obsluze.
// Použití: python3 -m http.server 8765 & a NODE_PATH=$(npm root -g) node tools/smoke-growth.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 915, height: 412 } }), bad = [];
  const ok = (name, v, info = '') => { console.log((v ? 'OK    ' : 'CHYBA ') + name, info); if (!v) bad.push(name); };
  p.on('pageerror', e => ok('chyba stránky', false, e.message));
  await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(500);
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), S = await im('state'), s = S.state, C = await im('config'), G = await im('generation'), W = await im('growth');
    const real = Math.random, FULL = { pax: 150, mail: 50, planks: 60, bricks: 60, food: 60, goods: 60, water: 60 };
    const run = got => {   // 10 let na stejné mapě; vrací průměrný počet domů malých měst (do 14 domů) na začátku a na konci
      let q = 5; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647;
      C.setMapSize(128); S.resetGame(); G.generateWorld(1, 'mid', 'mid'); s.startYear = 1930;
      const small = s.towns.filter(t => t.houses < 14), avg = () => small.reduce((a, t) => a + t.houses, 0) / small.length, a = avg();
      for (let day = 1; day <= 3600; day++) {
        s.day = day; if (day % 30 === 0) W.rollGrowthMonth();
        if (day % 30 === 15) small.forEach(t => Object.entries(got).forEach(([k, v]) => W.noteTown(t.id, k, v)));
        for (let i = 0; i < C.DAY_TICKS; i++) W.dailyGrowth();
      }
      return { n: small.length, a, b: avg() };
    };
    const o = { nic: run({}), bus: run({ pax: 15 }), plna: run(FULL) };
    const iv = (houses, last) => W.growthInterval({ houses, last, got: {} }) / C.DAY_TICKS;
    o.iv = { nic: iv(10, {}), bus: iv(10, { pax: 40 }), plna: iv(10, Object.fromEntries(Object.entries(FULL).map(([k, v]) => [k, v * 9]))), velke: iv(100, { pax: 40 }), tri: iv(10, { mail: 400, wine: 400, planks: 400 }), vic: iv(10, { pax: 400, mail: 400 }), jen: iv(10, { pax: 400 }) };
    // panel města: tři řádky skupin, bez slova „chybí“ a křížků; činžákům stačí Stavby
    const t = { ...s.towns[0], got: {}, last: { beer: 60, planks: 30 } }, txt = q => W.growthLines(q).join(' | ').replace(/<[^>]+>/g, ''); o.panel = [txt(t), txt({ ...t, last: {} })];
    o.old = W.growthInterval({ houses: 10, got: { pax: 3 }, last: { pax: 40, food: 20, neznamy: 5 } }) > 0 && W.growthInterval({ houses: 10 }) > 0;
    Math.random = real; return o;
  });
  const up = k => r[k].b - r[k].a, f = k => r[k].a.toFixed(1) + ' → ' + r[k].b.toFixed(1);
  ok('bez obsluhy skoro neroste (0–4 domy za 10 let)', r.nic.n > 0 && up('nic') >= 0 && up('nic') <= 4, f('nic'));
  ok('s autobusem 10–25 domů za 10 let', up('bus') >= 10 && up('bus') <= 25, f('bus'));
  ok('s plnou obsluhou víc než s autobusem', up('plna') > up('bus'), f('plna'));
  ok('dny mezi kroky', r.iv.nic === 1200 && r.iv.plna === 28 && r.iv.bus > 28 && r.iv.bus < 130 && r.iv.velke < r.iv.bus / 2, JSON.stringify(r.iv));
  ok('jedna věc z každé skupiny dá plné tempo a druhá v téže skupině nic nepřidá', r.iv.tri === 28 && r.iv.vic === r.iv.jen, JSON.stringify(r.iv));
  ok('panel města bez výčitek', r.panel.every(t => !/chybí|❌|✗/.test(t) && /Doprava/.test(t) && /Zásobování/.test(t) && /Stavby/.test(t)) && /🟢[^|]*Zásobování[^|]*pivo/i.test(r.panel[0]), r.panel.join('\n      '));
  ok('starší údaje města', r.old);
  await p.reload(); await p.waitForTimeout(500); await p.locator('button', { hasText: 'Nastavení' }).first().click(); ok('v Nastavení není volba růstu', !/Růst měst/.test(await p.evaluate(() => [...document.querySelectorAll('#set nav button')].map(b => { document.querySelector('#set [data-g=' + b.dataset.g + ']').click(); return document.getElementById('set').textContent; }).join())));
  await b.close(); console.log(bad.length ? 'CHYBY: ' + bad.join(', ') : 'Vše v pořádku.'); process.exit(bad.length ? 1 : 0);
})();
