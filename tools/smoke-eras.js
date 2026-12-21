// Období a vozidla podle roku (src/eras.js): kontrola dat v čistém Nodu a nabídky v depu v prohlížeči.
// Použití: python3 -m http.server 8765 &, pak NODE_PATH=$(npm root -g) node tools/smoke-eras.js
const { chromium } = require('playwright');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('CHYBA:', m); } };
(async () => {
  const E = await import('../src/eras.js');
  // ---- data ----
  const ids = [...E.VEHICLES, ...E.BUILDINGS].map(x => x.id); ok(new Set(ids).size === ids.length, 'id nejsou unikátní');
  E.VEHICLES.forEach(v => ok(v.to == null || v.from <= v.to, 'from > to: ' + v.id));
  const BAD = /škoda|tatra|praga|avia|karosa|ikarus|liaz|walter|jawa|trabant|wartburg|mercedes|volvo|scania|man |ford|fiat|opel|renault|peugeot|toyota|bmw|audi|volkswagen|iveco|setra/i;
  [...E.VEHICLES, ...E.BUILDINGS].forEach(x => ok(!BAD.test(x.name), 'skutečná značka v názvu: ' + x.name));
  for (let y = 1918; y <= 2030; y++) ['truck', 'bus'].forEach(k => ok(E.vehiclesIn(y, k).length >= 1, 'rok ' + y + ' nemá žádný model druhu ' + k));
  for (let y = 1930; y <= 2030; y++) ok(E.vehiclesIn(y, 'loco').length >= 3, 'rok ' + y + ' má málo lokomotiv');
  ok(E.eraOf(1930).id === 'republika' && E.eraOf(1945).id === 'republika' && E.eraOf(1948).id === 'socialismus' && E.eraOf(1989).id === 'socialismus' && E.eraOf(1990).id === 'dnes' && E.eraOf(2025).id === 'dnes', 'eraOf');
  ok(E.yearOf(0, 1930) === 1930 && E.yearOf(360 * 18, 1930) === 1948, 'yearOf');
  ok(E.newestIn(1930, 'truck').id === 'poda_n1' && E.newestIn(1930, 'bus').id === 'brada_b1', 'rok 1930: dnešní auto a autobus');
  ok(E.newestIn(1950, 'truck').id === 'poda_n2' && E.newestIn(1995, 'truck').id === 'poda_n3', 'novější model nahradí starší v nabídce');
  ok(E.canBuild('panelak_p1', 1950) === false && E.canBuild('panelak_p1', 1960) === true && E.canBuild('chalupa', 1930), 'canBuild');
  ok(E.introducedIn(1950).some(v => v.id === 'loco_4'), 'introducedIn');
  ok(E.artFor('poda_n1') === null, 'artFor bez obrázku vrací null');
  console.log('data: ' + (bad ? 'CHYBY' : 'v pořádku'));
  // ---- hra: nabídka v depu a uložení ----
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click()); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'); const T = await import('/src/trucks.js'); const C = await import('/src/config.js'); const S = await import('/src/saves.js'); const L = await import('/src/gameLoop.js');
    state.money = 1e9; const d = state.depots.find(x => !x.rail), out = {};
    const buy = (day) => { state.day = day; T.buyTruck(d); T.buyBus(d); const n = state.trucks.length; return [state.trucks[n - 2], state.trucks[n - 1]].map(k => ({ model: k.model, cap: T.capOf(k), price: k.price })); };
    out.y1930 = buy(0); out.y1950 = buy(360 * 20); out.y1995 = buy(360 * 65);
    state.day = 0; out.year = T.currentYear();
    // stará uložená vozidla bez modelu: dostanou první model
    const old = { type: 'truck', cargo: 'wood' }; out.oldModel = T.modelOf(old).id;
    // 1. ledna 1948 a 1990: zpráva o nové době a nových modelech
    state.day = 360 * 18; state.notice = ''; L.newYear(); out.news48 = state.notice; state.day = 360 * 60; state.notice = ''; L.newYear(); out.news90 = state.notice;
    // uložení verze 35 (bez k.model) se načte a vozidla dostanou model
    state.day = 0; T.buyTruck(d); T.buyBus(d); S.saveGame(0);
    const KEY = Object.keys(localStorage).find(k => /save-0$/.test(k)), raw = JSON.parse(localStorage.getItem(KEY));
    raw.version = 35; raw.trucks.forEach(k => delete k.model); localStorage.setItem(KEY, JSON.stringify(raw));
    out.load = S.loadGame(0); out.models = state.trucks.map(k => k.model).filter((v, i, a) => a.indexOf(v) === i).sort().join(',');
    return out;
  });
  console.log(JSON.stringify(r));
  ok(r.y1930[0].model === 'poda_n1' && r.y1930[0].cap === 20 && r.y1930[1].model === 'brada_b1' && r.y1930[1].cap === 30, '1930: auto N1 (20) a autobus B1 (30)');
  ok(r.y1950[0].model === 'poda_n2' && r.y1950[0].cap === 25 && r.y1950[1].model === 'brada_b1', '1950: N2, autobus je ještě B1');
  ok(r.y1995[0].model === 'poda_n3' && r.y1995[1].model === 'brada_b3', '1995: N3 a B3');
  ok(r.year === 1930 && r.oldModel === 'poda_n1', 'currentYear / starší vozidlo bez modelu');
  ok(!r.load && r.models === 'brada_b1,poda_n1', 'načtení uložení verze 35: ' + r.load + ' / ' + r.models);
  ok(/Socialistická/.test(r.news48) && /Poda N2/.test(r.news48), 'zpráva 1948'); ok(/Současnost/.test(r.news90) && /Poda N3/.test(r.news90), 'zpráva 1990');
  ok(errs.length === 0, 'chyby v konzoli: ' + errs.join('; '));
  console.log(bad ? 'CHYBA: ' + bad + ' problémů' : 'OK: období a vozidla'); await b.close();
})();
