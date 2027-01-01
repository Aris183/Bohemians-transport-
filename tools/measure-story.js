// Vývoj peněz v Příběhu, kapitola 1: automatický hráč (robot.mjs) postaví uhelný vlak, 3 autobusy mezi Prahou a sousedy, dřevo na pilu a prkna do města a pak už jen kouká. Není to kontrola, jen vypíše tabulku.
// Použití: python3 -m http.server 8765 & a node tools/measure-story.js [port] [let] [obtížnost: easy, mid, hard]
const { chromium } = require('playwright'), [, , port = 8765, years = 4, diff = 'easy'] = process.argv;
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('CHYBA', e.message)); await p.goto('http://localhost:' + port + '/README.md');
  const r = await p.evaluate(async ([years, diff]) => {
    const R = await import('/tools/robot.mjs'), { s } = R, out = [], info = [], P = (await R.world('csr2', 1, diff), R.town('Praha')), day0 = s.day, date = () => s.startYear + Math.floor(s.day / 360) + '/' + (Math.floor(s.day % 360 / 30) + 1); let last = {};
    const row = what => { const t = R.tot(), d = {}; for (const k in t) if (t[k] !== (last[k] || 0)) d[k] = t[k] - (last[k] || 0); last = t; out.push({ kdy: date(), penize: Math.round(s.money), ...(what ? { co: what } : {}), ...d }); };
    const add = (name, q) => { const l = R.line(q); info.push(name + ' ' + date() + ': ' + (l.fail || 'stavba ' + Math.round(l.price) + ', vozidel ' + l.cars.length)); return l; };
    const near = s.towns.filter(t => t !== P && !t.castle && t.pop > 250).sort((a, b) => R.dist(a, P) - R.dist(b, P)).filter(t => R.dist(t, P) > 12), c = R.pairNear('coal', 'power', P), w = R.pairNear('lumber', 'sawmill', P); info.push('start ' + s.money);
    add('uhelný vlak', { kind: 'train', a: c.a, b: c.b, cargo: 'coal', n: 1 }); add('autobus ' + near[0].name, { kind: 'bus', a: P.id, b: near[0].id, n: 2 }); add('autobus ' + near[1].name, { kind: 'bus', a: P.id, b: near[1].id, n: 1 });
    const T = s.towns.filter(t => !t.castle && t.pop > 150).sort((a, b) => R.dist(a, w.e) - R.dist(b, w.e)).find(t => R.dist(t, w.e) > 8); add('dřevo', { kind: 'truck', a: w.a, b: w.b, cargo: 'wood', n: 2 }); add('prkna ' + T.name, { kind: 'truck', a: w.b, b: R.city(T), cargo: 'planks', n: 2 }); row('postaveno');
    for (let y = 0; y < years; y++) { if (!R.days(360)) { info.push('BANKROT ' + date()); break; } row(); } return { info, out, ukoly: R.done(), vozidla: s.trucks.map(k => [k.type, k.cargo || '', Math.round(k.earned), Math.round(k.costs), Math.round(k.cond)]) };
  }, [+years, diff]);
  r.info.forEach(l => console.log(l)); r.out.forEach(o => console.log(JSON.stringify(o))); console.log('splněno:', r.ukoly.join(', ')); console.log(JSON.stringify(r.vozidla)); await b.close();
})();
