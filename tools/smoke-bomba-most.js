// Nálož na most soupeře: jde nastražit u mostu, počká, až na něm nic nejede, zboří celý most a firma si ho postaví znovu.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(400);
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), s = (await im('state')).state, C = await im('config'), G = await im('generation'), R = await im('rivals'), V = await im('rivalrail'), Q = await im('sabotaz');
    let f, l, found = false;
    for (const [land, seed] of [['hills', 5], ['mountains', 21], ['flat', 3]]) {
      C.setMapSize(128); (await im('state')).resetGame(); G.generateWorld(seed, land, 'mid'); R.initRivals('hard'); s.rivals.next = 1e9; s.fin = null; f = R.foundFirm(); f.money = 1e6;
      for (const o of V.trainOffers(true, () => false).sort((a, b) => b.profit - a.profit)) { l = R.openRivalTrain(f, o); for (let n = 0; f.lines.includes(l) && l.ready !== true && n < 200; n++) { s.day++; R.rivalsDaily(); } if (l.ready === true && l.plan.over.length) { found = true; break; } if (f.lines.includes(l)) { V.razeLine(f, l); f.lines = f.lines.filter(q => q !== l); } }
      if (found) break;
    }
    if (!found) return { found };
    const [x, y, u, v] = l.plan.over[0], mx = Math.round((x + u) / 2), my = Math.round((y + v) / 2), id = s.bridge[my][mx];
    s.money = 1e6; s.walk = { x: mx, y: my, hd: 0, v: 0, want: 0, go: 0, s: 0, n: 0, sp: 0, hail: null, hit: null, swim: false };
    const saved = s.trucks; s.trucks = []; const t = Q.bombTarget(); const said = Q.plantBomb(); const car = { id: 9999, out: true, x: mx, y: my, type: 'bus' }; s.trucks = [car]; for (let i = 0; i < Q.SAB.fuse + 40; i++) Q.bombStep(() => 0.99); const waited = !!s.bomb && !!s.bridge[my][mx];
    s.trucks = []; s.walk.x = mx + 8; const res = Q.bombStep(() => 0.99), gone = !s.bridge[my][mx], news = s.rivals.news.map(q => JSON.stringify(q)).join(' '); s.trucks = saved;
    for (let n = 0; n < 200 && !(l.ready === true && V.railWhole(f, l)); n++) { s.day++; R.rivalsDaily(); if (n % 30 === 29) R.rivalsMonthly(); }
    return { found, id, target: t && t.bridge && t.what, said, waited, res, gone, news: /prázdný most/.test(news), back: f.lines.includes(l) && V.railWhole(f, l) && !!s.bridge[my][mx] };
  });
  let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'CHYBA ') + m); if (!c) bad++; };
  ok(r.found, 'soupeř má trať s mostem'); ok(!!r.target, 'most je cíl: ' + r.target); ok(r.waited, 'dokud na mostě něco je, nálož čeká'); ok(r.gone && r.res && !r.res.seen, 'most spadl ' + JSON.stringify(r.res)); ok(r.news, 'zpráva o mostu'); ok(r.back, 'soupeř si most postaví znovu'); ok(!errs.length, 'bez chyb v konzoli ' + errs.slice(0, 3).join(' | '));
  await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CHYBA:', e.message.slice(0, 400)); process.exit(1); });
