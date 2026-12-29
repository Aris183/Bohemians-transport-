// Kontrola chmelnice, zalévání, pivovaru a vinohradu (brewery.js) a dovozu rudy (import.js): výroba, jízdy v Testovacím světě, panely, nabídka vozidel, rozmístění na mapách, kresba podle období, starší hra.
// Použití: python3 -m http.server 8765 & a NODE_PATH=$(npm root -g) node tools/smoke-brewery.js [složka na snímky]
const { chromium } = require('playwright'), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 915, height: 412 } }), bad = [];
  const ok = (name, v, info = '') => { console.log((v ? 'OK    ' : 'CHYBA ') + name, v ? '' : info); if (!v) bad.push(name); };
  p.on('pageerror', e => ok('chyba stránky', false, e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.waitForTimeout(500);
  const click = t => p.evaluate(t => { const q = [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)); if (q) q.click(); }, t);
  await click('Nová hra'); await click('Testovací'); await click('Testovací'); await p.waitForTimeout(900);
  const r = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), { state: s } = await im('state'), C = await im('config'), T = await im('trucks'), L = await im('gameLoop'), P = await im('production'), U = await im('buildings'), W = await im('testworld'), out = [], B = C.B, I = s.inds, ok = (n, v, i) => out.push([n, !!v, JSON.stringify(i)]);
    const clean = o => U.buildingInfo(o).lines.join(' | ').replace(/<[^>]+>/g, ''), make = n => { for (let i = 0; i < n; i++) P.dailyProduction(); };
    s.speedIndex = 0; s.money = 1e7; s.powerRule = false; const h = I.hopyard[0], br = I.brewery[0], v = I.vineyard[0], f = I.farm.find(q => q.x < 25), log = W.lastLog.filter(l => /pivovar|auto (voda|chmel|obilí|pivo|víno)/.test(l[0]));
    ok('Testovací svět postavil celý řetězec', h && br && v && f && log.length === 14 && log.every(l => /Silnice|postaven|Postaven|koupen/i.test(l[1])), log);
    // chmelnice bez vody a s vodou
    h.hops = h.water = 0; make(100); const dry = h.hops; h.hops = 0; h.water = 100; make(100); ok('chmelnice pracuje bez vody, s vodou o polovinu víc', dry === 200 && h.hops === 300 && h.water === 0, [dry, h.hops, h.water]);
    // pivovar čeká na obojí
    Object.assign(br, { hops: 10, grain: 0, beer: 0 }); make(5); ok('bez obilí se nevaří a panel řekne, na co se čeká', br.beer === 0 && /čeká na obilí/.test(clean(br)) && /🟢 10 ks/.test(clean(br)), clean(br));
    br.grain = 6; make(20); ok('1 chmel + 1 obilí = 1 pivo', br.beer === 6 && br.hops === 4 && br.grain === 0, br);
    v.wine = 0; make(10); ok('vinohrad dává víno', v.wine === 20, v.wine); ok('panely bez výčitek', [h, br, v].every(o => !/chybí|❌/.test(clean(o))), [h, br, v].map(clean));
    // auta jezdí celý řetězec sama
    I.well.forEach(w => { w.water = 100; }); Object.assign(h, { hops: 100, water: 0 }); f.grain = 100; Object.assign(br, { hops: 0, grain: 0, beer: 60 }); v.wine = 100; I.mill.forEach(m => { m.grain = 0; });
    const cars = s.trucks.filter(k => ['water', 'hops', 'grain', 'beer', 'wine'].includes(k.cargo) && k.home.x === 28 && k.home.y === 29); cars.forEach(k => T.dispatchTruck(k)); let hop = 0, corn = 0, wet = 0; const got = {}, town = {};
    for (let d = 0; d < 260; d++) { for (let i = 0; i < 40; i++) L.simStep(); make(2); s.day++; cars.forEach(k => { k.cond = 100; k.broken = 0; if (k.earned > 0) got[k.cargo] = Math.round(k.earned); }); hop = Math.max(hop, br.hops); corn = Math.max(corn, br.grain); wet = Math.max(wet, h.water); s.towns.forEach(t => Object.entries(t.got || {}).forEach(([k, n]) => { town[k] = Math.max(town[k] || 0, n); })); s.pops = []; }
    ok('všech pět aut vydělalo', cars.length === 5 && Object.keys(got).length === 5, [cars.length, got]); ok('náklad došel, kam měl', hop > 0 && corn > 0 && wet > 0 && town.beer > 0 && town.wine > 0, [hop, corn, wet, town]);
    // ruda z hranice do hutě vlakem (po roce IRON_END); huť se jen zapíše k nádraží elektrárny
    const y0 = s.startYear; s.startYear = 1996; const k = s.trucks.find(q => q.type === 'train' && (q.wagons || []).every(w => w.cargo === 'fuel')), bo = I.border[0], keep = k && k.wagons, end = k && s.stations.find(z => z.id === k.orders[1].id), sm = { x: end.x, y: end.y - 5, lv: 1, ore: 0, coal: 0, steel: 0 }; I.smelter.push(sm); I.nuclear.forEach(q => { q.fuel = 999; });
    bo.ore = 60; bo.fuel = 0; k.wagons = keep.map(w => ({ ...w, cargo: 'ore' })); k.cargo = 'ore'; T.dispatchTruck(k); let ore = 0; for (let i = 0; i < 9000; i++) { L.simStep(); k.cond = 100; k.broken = 0; ore = Math.max(ore, sm.ore); } I.smelter.pop(); s.startYear = y0; ok('vlak odvezl rudu z hranice do hutě a dostal zaplaceno', ore > 0 && k.earned > 0, [ore, k.earned, bo.ore]);
    return out;
  });
  r.forEach(q => ok(...q));
  // nabídka vozidel, nápověda, dovoz rudy
  const q = await p.evaluate(async () => {
    const im = n => import('/src/' + n + '.js'), { state: s } = await im('state'), C = await im('config'), S = await im('state'), G = await im('generation'), M = await im('import'), T = await im('trucks'), U = await im('buildings'), P = await im('production'), Z = await im('seasons'), A = await im('factoryart'), out = [], B = C.B, ok = (n, v, i) => out.push([n, !!v, JSON.stringify(i)]);
    ok('vagóny na chmel, pivo a víno', ['hops', 'beer', 'wine'].every(c => M.wagonsOn().some(w => w.cargo === c)));
    // kresba: chmelnice a vinohrad mají v zimě jiný obrázek než v létě
    const art = k => A.plantOf(C.INDUSTRY_TYPES[k].code).stock({ hops: 0, beer: 0, wine: 0, grain: 0 }, 1).map(o => o[0]).join(), keys = {}; for (const l of ['summer', 'bare']) { Z.look.leaf = l; keys[l] = [art('hopyard'), art('vineyard')]; } ok('chmel i réva jsou v zimě holé', keys.summer.every((v, i) => v !== keys.bare[i]), keys);
    // rozmístění: každý druh aspoň jednou, od roku IRON_END bez dolu a s rudou na hranici
    for (const [size, year] of [[64, 1930], [128, 1930], [128, 1995]]) for (let k = 1; k <= 4; k++) {
      C.setMapSize(size); S.resetGame(); s.startYear = year; G.generateWorld(k * 31, k % 2 ? 'hills' : 'mountains', 'mid', 'mid'); const n = t => s.inds[t].length, late = year >= C.IRON_END;
      ok('mapa ' + size + ' rok ' + year + ' č. ' + k, ['hopyard', 'brewery', 'vineyard', 'farm', 'well', 'smelter', 'lumber'].every(t => n(t) > 0) && (n('iron') === 0) === late, Object.keys(s.inds).map(t => t + n(t)));
      if (late && k === 1) { for (let i = 0; i < 24; i++) M.placeBorders(); for (let i = 0; i < 300; i++) P.dailyProduction(); const m = s.inds.border[0]; ok('hraniční nádraží nabízí rudu', m && M.oreAbroad() && /železnou rudu/.test(U.buildingInfo(m).lines.join()), m && [m, U.buildingInfo(m).lines]); }
      if (!late && k === 1) ok('do roku ' + C.IRON_END + ' se ruda nedováží', !M.oreAbroad());
    }
    return out;
  });
  q.forEach(x => ok(...x));
  // starší uložená hra: bez polí pro nové podniky
  const old = await p.evaluate(async () => {
    const { state: s } = await import('/src/state.js'), V = await import('/src/saves.js'); V.saveGame(1); const k = 'bohemian-transport-save-1', o = JSON.parse(localStorage.getItem(k)), I = (o.state || o).inds; if (!I) return 'nenalezeno: ' + Object.keys(o);
    ['hopyard', 'brewery', 'vineyard'].forEach(t => { delete I[t]; }); localStorage.setItem(k, JSON.stringify(o)); const l = V.loadGame(1); return s.inds.hopyard && s.inds.brewery && s.inds.vineyard && s.inds.hopyard.length === 0 ? '' : 'inds ' + Object.keys(s.inds) + ' ' + l;
  }).catch(e => e.message); ok('starší hra se načte', old === '', old);
  if (OUT) await p.screenshot({ path: OUT + '/brewery.png' });
  await b.close(); console.log(bad.length ? 'CHYBY: ' + bad.join(', ') : 'Vše v pořádku.'); process.exit(bad.length ? 1 : 0);
})();
