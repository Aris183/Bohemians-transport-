// Kontrola podkladů src/places.js (skutečná místa v Česku). Bez prohlížeče a serveru, trvá necelou sekundu.
// Spuštění: node tools/check-places.js [cities500.txt]   Nepovinný soubor GeoNames (není v repozitáři) znovu porovná polohy a počty obyvatel se zdrojem.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
(async () => {
  const P = await import(path.join(root, 'src/places.js')), C = await import(path.join(root, 'src/config.js'));
  const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, L = P.PLACES, near = (a, b, d) => Math.abs(a - b) <= d;
  const border = (la, lo, km) => P.BORDER.some((a, i) => { const b = P.BORDER[(i + 1) % P.BORDER.length], X = 71.7, Y = 111.2, dx = (b[1] - a[1]) * X, dy = (b[0] - a[0]) * Y, px = (lo - a[1]) * X, py = (la - a[0]) * Y, t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy))); return Math.hypot(px - t * dx, py - t * dy) <= km; });
  // počty a duplicity
  ok(L.length >= 120 && L.length <= 160, 'počet míst ' + L.length); ok(L.filter(p => p.stat !== 'M').length >= 40, 'málo vesnic a městysů');
  const names = new Set(), tiles = {}, ids = new Set();
  for (const p of L) {
    const say = t => bad.push(p.name + ': ' + t);
    if (names.has(p.name)) say('je tu dvakrát'); names.add(p.name);
    if (![p.lat, p.lon].every(Number.isFinite)) say('chybí poloha'); else if (!P.inCzech(p.lat, p.lon) && !border(p.lat, p.lon, 3)) say('leží mimo Česko (hranice je zjednodušená, dovoleno 3 km)');
    if (!P.STATUS[p.stat]) say('druh obce ' + p.stat); if (!P.KRAJE[p.kraj]) say('kraj ' + p.kraj); if (![0, 1, 2, 3].includes(p.size)) say('velikost'); if (![1, 2, 3, 4, 5].includes(p.plan)) say('vzor půdorysu');
    if (p.sights.length < 1 || p.sights.length > 4) say('staveb ' + p.sights.length); for (const s of p.sights) { if (!Object.hasOwn(P.KINDS, s.k)) say('neznámý druh stavby ' + s.k); if (!s.name || /[*:]/.test(s.name)) say('jméno stavby ' + s.name); }
    for (const k of p.inds) if (!Object.hasOwn(C.INDUSTRY_TYPES, k)) say('neznámý podnik ' + k); if (new Set(p.inds).size !== p.inds.length) say('podnik dvakrát');
    if (p.rail && (p.rail < 1828 || p.rail > 2026)) say('rok železnice ' + p.rail); for (const [y, n] of Object.entries(p.hist)) if (y < 1000 || y > 2026 || !(n > 0)) say('lidé v roce ' + y); if (!p.note) say('chybí poznámka');
    // každý vyplněný údaj má buď zdroj, nebo je v q (neověřeno)
    if (!p.src.loc !== p.q.includes('loc')) say('poloha bez zdroje i označení');
    for (const k of ['pop', 'stat', 'kraj', 'river', 'sights', 'inds', 'rail', 'hist', 'note']) { const v = p[k], full = v && (typeof v !== 'object' || Object.keys(v).length); if (full && !p.src[k] !== p.q.includes(k)) say(k + ' bez zdroje i označení'); if (!full && (p.src[k] || p.q.includes(k))) say(k + ' je prázdné, ale má zdroj nebo označení'); }
    for (const [k, s] of Object.entries(p.src)) if (!(k === 'sights' ? s === 'R' : /^G\d{6,8}$/.test(s))) say('zdroj údaje ' + k + ': ' + s);
    if (p.src.loc) { if (ids.has(p.src.loc)) say('stejné číslo GeoNames jako jiné místo'); ids.add(p.src.loc); }
    // převod na mapu 256 a zpět
    const m = P.toMap(p.lat, p.lon, 256), k = Math.floor(m.x) + ',' + Math.floor(m.y), g = P.toGeo(m.x, m.y, 256);
    if (!(m.x > 2 && m.y > 2 && m.x < 254 && m.y < 254)) say('mimo mapu 256'); if (tiles[k]) say('stejné pole jako ' + tiles[k]); tiles[k] = p.name;
    if (!near(g.lat, p.lat, 1e-6) || !near(g.lon, p.lon, 1e-6)) say('převod tam a zpět nesedí');
  }
  for (const k of Object.keys(P.KRAJE)) ok(L.some(p => p.kraj === k), 'žádné místo v kraji ' + P.KRAJE[k]);
  // orientace jako ve hře: sever je roh (0, 0), východ roh (N, 0)
  const at = (la, lo) => P.toMap(la, lo, 256), c = at(P.CESKO.lat, P.CESKO.lon), n = at(P.CESKO.lat + 0.5, P.CESKO.lon), e = at(P.CESKO.lat, P.CESKO.lon + 0.5);
  ok(near(c.x, 128, 1e-9) && near(c.y, 128, 1e-9), 'střed mapy'); ok(n.x < c.x && near(n.x, n.y, 1e-9), 'sever nemíří k rohu (0, 0)'); ok(e.x > c.x && e.y < c.y, 'východ nemíří vpravo');
  let area = 0; const q = P.kmPerTile(256); for (let y = 0; y < 256; y += 2) for (let x = 0; x < 256; x += 2) { const g = P.toGeo(x + 1, y + 1, 256); if (P.inCzech(g.lat, g.lon)) area += 4 * q * q; } ok(near(area, 78871, 1200), 'plocha Česka na mapě ' + Math.round(area) + ' km²');
  // rozestavení: města se nepřekrývají
  const R = C.TOWN_SIZES.map(t => t.r); const views = { cesko: { ...P.CESKO, n: 256 }, ...P.VIEWS };
  for (const [k, v] of Object.entries(views)) { const { put } = P.arrange(v.n, v, { radii: R }); ok(put.length >= 15, k + ': vešlo se jen ' + put.length); put.forEach((a, i) => { ok(a.x - R[a.p.size] > 0 && a.y - R[a.p.size] > 0 && a.x + R[a.p.size] < v.n - 1 && a.y + R[a.p.size] < v.n - 1, k + ': ' + a.p.name + ' přes okraj'); put.slice(0, i).forEach(b => ok(Math.hypot(a.x - b.x, a.y - b.y) >= R[a.p.size] + R[b.p.size], k + ': překryv ' + a.p.name + ' a ' + b.p.name)); }); }
  // vlastní stavby
  ok(P.LANDMARKS.length >= 25 && P.LANDMARKS.length <= 30, 'vlastních staveb ' + P.LANDMARKS.length); ok(new Set(P.LANDMARKS.map(l => l[0])).size === P.LANDMARKS.length && new Set(P.LANDMARKS.map(l => l[1])).size === P.LANDMARKS.length, 'vlastní stavba dvakrát');
  const md = path.join(root, 'NAVRH-mista.md'), text = fs.existsSync(md) ? fs.readFileSync(md, 'utf8') : ''; ok(text, 'chybí NAVRH-mista.md');
  for (const [k, t, s] of P.LANDMARKS) { const p = P.placeByName(t); ok(p && p.sights.some(z => z.name === s), 'vlastní stavba ' + k + ' není u místa ' + t); ok(!text || text.includes('`' + k + '`'), 'v návrhu chybí tvar ' + k); }
  if (text) for (const p of L) ok(text.includes('**' + p.name + '**'), 'v návrhu chybí ' + p.name);
  // nepovinně: znovu proti GeoNames
  if (process.argv[2]) { const G = new Map(); for (const l of fs.readFileSync(process.argv[2], 'utf8').split('\n')) { const f = l.split('\t'); if (f[8] === 'CZ') G.set('G' + f[0], f); } let k = 0; for (const p of L) if (p.src.loc) { const f = G.get(p.src.loc); ok(f && +f[4] === p.lat && +f[5] === p.lon && +f[14] === p.pop, p.name + ': nesedí s GeoNames'); k++; } console.log('Porovnáno s GeoNames: ' + k); }
  const have = k => L.filter(p => p.src[k]).length, all = k => L.filter(p => p.src[k] || p.q.includes(k)).length;
  console.log('Míst ' + L.length + ' (vesnic ' + L.filter(p => p.stat === 'V').length + ', městysů ' + L.filter(p => p.stat === 'T').length + ', měst ' + L.filter(p => p.stat === 'M').length + '). Ověřeno: poloha ' + have('loc') + '/' + L.length + ', obyvatelé ' + have('pop') + '/' + all('pop') + ', kraj ' + have('kraj') + '/' + L.length + ', stavby ' + L.reduce((s, p) => s + p.sights.filter(z => z.ok).length, 0) + '/' + L.reduce((s, p) => s + p.sights.length, 0) + ', železnice ' + have('rail') + '/' + all('rail'));
  console.log(bad.length ? 'CHYBA:\n  ' + bad.join('\n  ') : 'OK: podklady míst'); process.exit(bad.length ? 1 : 0);
})();
