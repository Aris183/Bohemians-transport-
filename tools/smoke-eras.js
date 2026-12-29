// Období a vozidla podle roku (src/eras.js): kontrola dat v čistém Nodu a nabídky v depu v prohlížeči.
// Použití: python3 -m http.server 8765 &, pak NODE_PATH=$(npm root -g) node tools/smoke-eras.js
const { chromium } = require('playwright');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('CHYBA:', m); } };
(async () => {
  const E = await import('../src/eras.js');
  // ---- data ----
  const ids = [...E.VEHICLES, ...E.BUILDINGS].map(x => x.id); ok(new Set(ids).size === ids.length, 'id nejsou unikátní');
  E.VEHICLES.forEach(v => ok(v.to == null || v.from <= v.to, 'from > to: ' + v.id));
  E.VEHICLES.forEach(v => ok(v.info && v.info.source && v.info.made && v.info.text, 'chybí karta info: ' + v.id));   // každý model má kartu ⓘ (zdroj, roky výroby, popis)
  for (let y = 1918; y <= 2030; y++) ['truck', 'bus'].forEach(k => ok(E.vehiclesIn(y, k).length >= 1, 'rok ' + y + ' nemá žádný model druhu ' + k));
  for (let y = 1918; y <= 2030; y++) ok(E.vehiclesIn(y, 'loco').length >= 1, 'rok ' + y + ' nemá lokomotivu');
  const B9 = [[1918, 'republika'], [1938, 'republika'], [1939, 'valka'], [1944, 'valka'], [1945, 'obnova'], [1947, 'obnova'], [1948, 'socialismus'], [1968, 'socialismus'], [1969, 'normalizace'], [1988, 'normalizace'], [1989, 'prechod'], [1992, 'prechod'], [1993, 'cr'], [2003, 'cr'], [2004, 'eu'], [2019, 'eu'], [2020, 'dnes'], [2100, 'dnes']];
  ok(E.ERAS.length === 9, 'devět období'); B9.forEach(([y, id]) => ok(E.eraOf(y).id === id, 'eraOf(' + y + ') = ' + id + ', je ' + E.eraOf(y).id));
  E.ERAS.forEach(e => ok(e.name && e.tone && e.from, 'období bez názvu nebo věty: ' + e.id));
  for (let y = 1918; y < 2100; y++) ok(E.ERAS.filter(e => e.from <= y).pop() === E.eraOf(y), 'každý rok má právě jedno období: ' + y);
  ok(E.yearOf(0, 1930) === 1930 && E.yearOf(360 * 18, 1930) === 1948, 'yearOf');
  ok(E.newestIn(1930, 'truck').id === 'tatra_43' && E.newestIn(1930, 'bus').id === 'tatra_24b' && E.newestIn(1945, 'bus').id === 'praga_ndo' && E.newestIn(1925, 'bus').id === 'bus_k1', 'rok 1930: dnešní auto a autobus');
  ok(E.newestIn(1950, 'truck').id === 'tatra_111' && E.newestIn(1995, 'truck').id === 'tatra_815', 'novější model nahradí starší v nabídce');
  ok(E.canBuild('panelak_p1', 1950) === false && E.canBuild('panelak_p1', 1960) === true && E.canBuild('chalupa', 1930), 'canBuild');
  ok(E.introducedIn(1958).some(v => v.id === 'loco_4'), 'introducedIn');
  ok(E.artFor('tatra_43') === null, 'artFor bez obrázku vrací null');
  console.log('data: ' + (bad ? 'CHYBY' : 'v pořádku'));
  // ---- hra: nabídka v depu a uložení ----
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1')); await p.goto('http://localhost:8765/?2d'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.click('#menu button'); await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) [...document.querySelectorAll('#menu button')].find(x => /Testovací/.test(x.textContent)).click(); }); await p.waitForTimeout(1000);
  const r = await p.evaluate(async () => {
    const { state } = await import('/src/state.js'); const T = await import('/src/trucks.js'); const C = await import('/src/config.js'); const S = await import('/src/saves.js'); const L = await import('/src/gameLoop.js');
    state.money = 1e9; const d = state.depots.find(x => !x.rail), out = {};
    out.newStart = state.startYear; state.startYear = 1930;   // nová hra začíná 1918; testy níže počítají od 1930
    state.day = 0; state.startYear = 1918; T.buyTruck(d); out.m1918 = state.trucks[state.trucks.length - 1].model; state.trucks.pop(); state.startYear = 1930;
    const buy = (day) => { state.day = day; T.buyTruck(d); T.buyBus(d); const n = state.trucks.length; return [state.trucks[n - 2], state.trucks[n - 1]].map(k => ({ model: k.model, cap: T.capOf(k), price: k.price })); };
    out.y1930 = buy(0); out.y1950 = buy(360 * 20); out.y1995 = buy(360 * 65);
    state.day = 0; out.year = T.currentYear();
    // stará uložená vozidla bez modelu: dostanou první model
    const old = { type: 'truck', cargo: 'wood' }; out.oldModel = T.modelOf(old).id;
    // 1. ledna 1948 a 1990: zpráva o nové době a nových modelech
    state.day = 360 * 18; state.notice = ''; L.newYear(); out.news48 = state.notice; state.day = 360 * 59; state.notice = ''; L.newYear(); out.news90 = state.notice;
    // uložení verze 35 (bez k.model) se načte a vozidla dostanou model
    state.day = 0; T.buyTruck(d); T.buyBus(d); S.saveGame(0);
    const KEY = Object.keys(localStorage).find(k => /save-0$/.test(k)), raw = JSON.parse(localStorage.getItem(KEY));
    raw.version = 35; raw.trucks.forEach(k => delete k.model); localStorage.setItem(KEY, JSON.stringify(raw));
    out.load = S.loadGame(0); out.models = state.trucks.filter(k => k.type !== 'train').map(k => k.model).filter((v, i, a) => a.indexOf(v) === i).sort().join(',');
    return out;
  });
  console.log(JSON.stringify(r));
  ok(r.y1930[0].model === 'tatra_43' && r.y1930[0].cap === 20 && r.y1930[1].model === 'tatra_24b' && r.y1930[1].cap === 30, '1930: Tatra 43 (20) a Tatra 24 autobus (30)');
  ok(r.y1950[0].model === 'tatra_111' && r.y1950[0].cap === 25 && r.y1950[1].model === 'skoda_706ro', '1950: Tatra 111, Škoda 706 RO');
  ok(r.y1995[0].model === 'tatra_815' && r.y1995[1].model === 'karosa_b731', '1995: Tatra 815 a Karosa B 731');
  ok(r.newStart === 1918 && r.m1918 === 'praga_l', 'nová hra začíná 1918, auto je Praga L: ' + r.newStart + ' ' + r.m1918);
  ok(r.year === 1930 && r.oldModel === 'tatra_43', 'currentYear / starší vozidlo bez modelu');
  ok(!r.load && r.models === 'tatra_24b,tatra_43', 'načtení uložení verze 35: ' + r.load + ' / ' + r.models);
  ok(/Budování socialismu/.test(r.news48), 'zpráva 1948'); ok(/Pád režimu/.test(r.news90), 'zpráva 1989');
  ok(errs.length === 0, 'chyby v konzoli: ' + errs.join('; '));
  console.log(bad ? 'CHYBA: ' + bad + ' problémů' : 'OK: období a vozidla'); await b.close();
})();
