// Přehledová mapa 3D světa (tlačítko 🗺 nahoře): celá mapa jako kosočtverec se stejným natočením jako výchozí pohled, filtr podniků a zboží, klepnutí přesune kameru.
// Barvy polí jsou z minimapy 2D hry (src/minimap.js), data a filtr v mapdata.js, popisky ve 3D krajině v labels.js.
import { industryName } from '../../src/names2.js';
import { tilesOf } from '../../src/zones.js';
import { N, NY, CARGO } from '../../src/config.js';
import { state } from '../../src/state.js';
import { tileColor } from '../../src/minimap.js';
import { realMap, spotOf } from '../../src/cesko.js';
import { S3, keepView } from './main.js';
import { M } from './land.js';
import { filter, filtered, activeCargo, plants, townList, kinds, cargos, sources, targets, links, goods, stock, served, role, kindIcon, kindCol, kindName, cargoIcon, up, FROM, TO, spots, spotKinds, spotName, spotText } from './mapdata.js';
import { initLabels, labelsFrame, hideLabels, relabel } from './labels.js';
import { initStopLabels, stopLabelsFrame, hideStopLabels } from './stoplabels.js';

const el = id => document.getElementById(id), clamp = (v, a, b) => v < a ? a : v > b ? b : v, DARK = '#16211e';
let win, cv, g, base = null, baseAt = 0, drawn = 0, open = false, W = 1, H = 1, dpr = 1, k = 1, ox = 0, oy = 0, zoom = 1, cx = 0.5, cy = 0.5, sel = null, dots = [], label = '';   // k = px na pole, (ox, oy) = roh mapy na plátně, (cx, cy) = střed výřezu v podílu mapy
const U = (x, y) => (x - y) * k + ox, V = (x, y) => (x + y) / 2 * k + oy, tileOf = (u, v) => [(v - oy) / k + (u - ox) / k / 2, (v - oy) / k - (u - ox) / k / 2];

// ---------- podklad: jeden bod na pole, na plátno se překlopí do kosočtverce ----------
const rgb = new Map();
function ground() {
  if (!base || base.width !== N || base.height !== NY) { base = document.createElement('canvas'); base.width = N; base.height = NY; } const c = base.getContext('2d'), im = c.createImageData(N, NY), d = new Uint32Array(im.data.buffer);
  for (let y = 0, i = 0; y < NY; y++) for (let x = 0; x < N; x++) { const t = tileColor(x, y); let v = rgb.get(t); if (v === undefined) { const n = parseInt(t.slice(1), 16); rgb.set(t, v = (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0); } d[i++] = v; } c.putImageData(im, 0, 0);
}
function fit() {   // velikost plátna a poloha mapy
  const r = cv.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height), q = Math.min(2, devicePixelRatio || 1); if (w !== W || h !== H || q !== dpr) { W = w; H = h; dpr = q; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const P = N + NY; k = Math.min(W / P, 2 * H / P) * 0.97 * zoom; const mx = Math.min(0.5, W / (2 * P * k)), my = Math.min(0.5, H / (P * k));   // kosočtverec mapy je široký P a vysoký P / 2 polí
  cx = clamp(cx, mx, 1 - mx); cy = clamp(cy, my, 1 - my); ox = W / 2 - (cx * P - NY) * k; oy = H / 2 - cy * P / 2 * k;
}
// ---------- kreslení ----------
const sprites = new Map();
function sprite(key, how, r) {   // ikona podniku v kolečku (vykládka ve čtverci) s předem nakreslenou šipkou
  const id = key + how + r + '@' + dpr; let s = sprites.get(id); if (s) return s; if (sprites.size > 300) sprites.clear(); const R = r + 7; s = document.createElement('canvas'); s.width = s.height = Math.ceil(R * 2 * dpr); s.R = R; const c = s.getContext('2d'); c.scale(dpr, dpr); c.translate(R, R);
  const col = how === 'from' ? FROM : how === 'to' ? TO : kindCol(key); c.beginPath(); if (how === 'to') c.rect(-r, -r, 2 * r, 2 * r); else c.arc(0, 0, r, 0, 7); c.fillStyle = DARK; c.fill(); c.lineWidth = Math.max(2, r * 0.25); c.strokeStyle = col; c.stroke();
  c.font = Math.round(r * 1.25) + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(key === 'town' ? '🏘️' : kindIcon(key), 0, r * 0.08);
  if (how !== 'on') { const v = how === 'from' ? -1 : 1, y = v * (r + 1); c.beginPath(); c.moveTo(-4.5, y); c.lineTo(4.5, y); c.lineTo(0, y + v * 6); c.closePath(); c.fillStyle = col; c.fill(); } sprites.set(id, s); return s;
}
function text(t, x, y, col, size, back, taken) {   // vrací false, když by se překrýval s jiným textem
  g.font = '600 ' + size + 'px system-ui, sans-serif'; const w = g.measureText(t).width / 2 + 4, h = size / 2 + 3; for (const q of taken) if (x - w < q[2] && x + w > q[0] && y - h < q[3] && y + h > q[1]) return false; taken.push([x - w, y - h, x + w, y + h]);
  if (back) { g.fillStyle = back; g.fillRect(x - w, y - h, 2 * w, 2 * h); } else { g.lineWidth = 3; g.strokeStyle = 'rgba(10,18,16,.85)'; g.strokeText(t, x, y); } g.fillStyle = col; g.fillText(t, x, y); return true;
}
function view() {   // co vidí kamera: průsečíky rohů obrazovky se zemí; nad obzorem se hledá níž
  const r = S3.rig, o = { x: 0, z: 0 }, out = []; for (const [px, py] of [[0, 0], [r.w, 0], [r.w, r.h], [0, r.h]]) for (let y = py, n = 0; n < 12; n++, y += r.h / 12) if (r.plane(px, y, o)) { out.push([U(o.x / M, o.z / M), V(o.x / M, o.z / M)]); break; } return out;
}
let edge = null;   // hranice na skutečné mapě (cesko.js): cizina je tmavší
function abroad() {
  const M = realMap(); if (!edge || edge.n !== N || edge.M !== M) { edge = { n: N, M, a: new Path2D(), l: new Path2D() }; edge.a.rect(0, 0, N, NY); M.ring.forEach(([la, lo], i) => { const q = spotOf(la, lo); for (const p of [edge.a, edge.l]) i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y); }); edge.a.closePath(); edge.l.closePath(); }
  g.fillStyle = 'rgba(13,21,20,.55)'; g.fill(edge.a, 'evenodd'); g.lineWidth = 2 / k; g.strokeStyle = '#ff8b6a'; g.stroke(edge.l);
}
// Ohlášená a napouštěná přehrada (src/dams.js): modrá plocha s oranžovým okrajem, jméno se kreslí s městy.
const dams = () => (state.dams || []).filter(d => d.st === 1 || d.st === 2);
function valleys() { for (const d of dams()) { const l = tilesOf(d), w = Math.max(0.5, 2.5 / k); g.fillStyle = '#ff7a1a'; for (const q of l) g.fillRect(q % N - w, Math.floor(q / N) - w, 1 + 2 * w, 1 + 2 * w); g.fillStyle = '#5fb4ff'; for (const q of l) g.fillRect(q % N, Math.floor(q / N), 1.02, 1.02); } }
function draw(t) {
  if (t - baseAt > 3000) { baseAt = t; ground(); fill(); } fit(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0d1514'; g.fillRect(0, 0, cv.width, cv.height);
  g.imageSmoothingEnabled = k < 2; g.setTransform(dpr * k, dpr * k / 2, -dpr * k, dpr * k / 2, dpr * ox, dpr * oy); g.drawImage(base, 0, 0); if (state.real) abroad(); valleys(); if (filtered()) { g.fillStyle = 'rgba(13,21,20,.5)'; g.fillRect(0, 0, N, NY); } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; for (const q of state.trucks) if (q.out) g.fillRect(U(q.x, q.y) - 1, V(q.x, q.y) - 1, 2, 2);
  const c = activeCargo(), all = plants().map(p => ({ p, how: role(p) })), lit = all.filter(q => q.how !== 'dim'), fair = 0.26 * Math.sqrt(W * H / (state.real ? 5 : 2) * zoom * zoom / Math.max(1, lit.length)), tiny = fair < 4.5, r = tiny ? clamp(fair, 2, 3.5) : Math.round(clamp(fair, 7, 12)), towns = townList(), toTown = c && CARGO[c].to === 'town', taken = []; dots = [];
  for (const { p, how } of all) if (how === 'dim') { const u = U(p.x, p.y), v = V(p.x, p.y); g.globalAlpha = 0.6; g.fillStyle = kindCol(p.key); g.beginPath(); g.arc(u, v, 3, 0, 7); g.fill(); g.globalAlpha = 1; dots.push({ p, u, v, r: 5 }); }
  const L = c ? links(c) : []; if (sel && !sel.town && !sel.spot) { const q = goods(sel); if (!c) for (const o of [...q.out, ...q.need]) if (o.link) L.push(o.link); }   // spojnice: vybrané zboží, jinak jen podnik, na který hráč klepl
  for (const [w, col] of [[5, 'rgba(10,18,16,.7)'], [2.5, '#ffe9a8']]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); for (const l of L) { g.moveTo(U(l.a.x, l.a.y), V(l.a.x, l.a.y)); g.lineTo(U(l.b.x, l.b.y), V(l.b.x, l.b.y)); } g.stroke(); }
  const near = new Set(L.map(l => l.b)), far = p => c && !near.has(p); if (toTown) for (const p of towns) if (far(p)) put(p, 'to', r * 0.65); for (const q of lit) if (q.how === 'to' && far(q.p)) put(q.p, 'to', r * 0.65);   // cíle, které k žádnému zdroji nejsou nejblíž, jsou menší
  if (toTown) for (const p of towns) if (!far(p)) put(p, 'to', r); for (const q of lit) if (q.how !== 'to' || !far(q.p)) put(q.p, q.how, r);
  // hrady a rozhledny: v záložce Zboží je nekreslit, vypnutý druh jako malou tečku
  if (!c) for (const p of spots()) { const u = U(p.x, p.y), v = V(p.x, p.y); if (filter().off.includes(p.key)) { g.globalAlpha = 0.6; g.fillStyle = kindCol(p.key); g.beginPath(); g.arc(u, v, 3, 0, 7); g.fill(); g.globalAlpha = 1; dots.push({ p, u, v, r: 5 }); } else { put(p, 'on', r); dots.push({ p, u, v, r: Math.max(5, r) }); } }
  function put(p, how, r) {   // na velké mapě je zdálky na ikony málo místa: jen barevné tečky, ikony se objeví po přiblížení
    if (tiny) { const u = U(p.x, p.y), v = V(p.x, p.y); if (u < 0 || v < 0 || u > W || v > H) return; g.fillStyle = how === 'from' ? FROM : how === 'to' ? TO : kindCol(p.key); g.strokeStyle = DARK; g.lineWidth = 1; g.beginPath(); g.arc(u, v, r, 0, 7); g.fill(); g.stroke(); dots.push({ p, u, v, r: r + 1 }); return; }
    const s = sprite(p.town ? 'town' : p.key, how, r = Math.round(r)), u = U(p.x, p.y), v = V(p.x, p.y); if (u < -20 || v < -20 || u > W + 20 || v > H + 20) return; g.drawImage(s, u - s.R, v - s.R, s.width / dpr, s.height / dpr); taken.push([u - r, v - r, u + r, v + r]); dots.push({ p, u, v, r: r + 2 }); }
  if (sel) { g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.beginPath(); g.arc(U(sel.x, sel.y), V(sel.x, sel.y), r + 5 + Math.sin(t / 220) * 1.5, 0, 7); g.stroke(); }
  const unit = L.length > 8 && zoom < 2 ? '' : ' polí', mine = l => l.a === sel || l.b === sel;   // číslo je uprostřed čáry, nebo kousek vedle ní, když tam není místo
  for (const l of L.sort((a, b) => mine(b) - mine(a) || b.d - a.d)) { const u = (U(l.a.x, l.a.y) + U(l.b.x, l.b.y)) / 2, v = (V(l.a.x, l.a.y) + V(l.b.x, l.b.y)) / 2; for (const [i, j] of [[0, 0], [0, -14], [0, 14], [22, 0], [-22, 0], [0, -26], [0, 26], [40, -10], [-40, 10], [46, 8], [-46, -8]]) if (text(l.d + unit, u + i, v + j, '#ffe9a8', 12, 'rgba(20,28,26,.9)', taken)) break; }
  for (const d of dams()) { const l = tilesOf(d), m = l[l.length >> 1]; text('🌊 ' + d.name + ' ' + d.year, U(m % N, Math.floor(m / N)), V(m % N, Math.floor(m / N)) - 14, '#9fd4ff', 13, 'rgba(10,18,16,.8)', taken); }
  for (const p of towns) { const u = U(p.x, p.y), v = V(p.x, p.y); if (!toTown) dots.push({ p, u, v, r: 4 }); if (u < 0 || v < 0 || u > W || v > H) continue; const e = toTown ? r + 10 : 0; text(p.m.name, u, v - e, '#fff', 12, null, taken) || text(p.m.name, u, v + r + 9, '#fff', 12, null, taken); }
  const f = view(); if (f.length > 2) { g.beginPath(); f.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.stroke(); }
}
// ---------- postranní filtr ----------
function change() { keepView(); fill(); relabel(); drawn = 0; mark(); }
function fill() {
  const F = filter(), box = el('mapList'), c = activeCargo(), rows = F.tab === 'kinds' ? [...kinds(), ...spotKinds()].map(([key, n]) => ['k', key, !F.off.includes(key), kindCol(key), kindIcon(key), n, kindName(key)]) : cargos().map(q => ['c', q, q === c, '#f2cf6a', cargoIcon(q), '<span class="f">↑' + sources(q).length + '</span> <span class="o">↓' + targets(q).length + '</span>', up(CARGO[q].name)]);
  const html = rows.map(([a, key, on, col, icon, n, name]) => '<button data-' + a + '="' + key + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" style="--c:' + col + '"><span class="t">' + (a === 'k' ? '<span class="d"></span>' : '') + '<i>' + icon + '</i>' + n + '</span><span class="n">' + name + '</span></button>').join('');
  if (box.dataset.h !== html) { box.dataset.h = html; box.innerHTML = html; } box.classList.toggle('cargo', F.tab === 'cargo'); for (const b of win.querySelectorAll('[data-tab]')) { b.classList.toggle('on', b.dataset.tab === F.tab); b.setAttribute('aria-pressed', b.dataset.tab === F.tab); }
  el('mapAll').hidden = el('mapNone').hidden = F.tab !== 'kinds'; el('mapClr').hidden = F.tab === 'kinds'; el('mapLab').classList.toggle('on', F.labels); el('mapLab').textContent = 'Popisky ' + (F.labels ? '✓' : '✕'); card();
}
const placeText = p => p.town ? '<b>' + p.m.name + '</b>' : industryName(p.m);
function card() {   // dole: vybraný podnik a co kam vozit, jinak krátká rada
  const F = filter(), c = activeCargo(), e = el('mapCard'); let html = '', tip = true;
  if (sel) {
    tip = false; if (sel.spot) html = '<b>' + kindIcon(sel.key) + ' ' + spotName(sel.m) + '</b><br>' + up(spotText(sel.m)); else if (sel.town) html = '<b>🏘️ ' + sel.m.name + '</b> · ' + Math.round(sel.m.pop).toLocaleString('cs-CZ') + ' obyvatel<br>Bere: ' + cargos().filter(q => CARGO[q].to === 'town').map(q => cargoIcon(q) + ' ' + CARGO[q].name).join(', ');
    else { const q = goods(sel), n = o => stock(sel, o.c) === undefined ? '' : ' (sklad ' + Math.floor(stock(sel, o.c)) + ')', far = o => o.link ? placeText(o.link.b) + ' ' + o.link.d + ' polí' : '<u>není na mapě</u>';
      html = '<b>' + kindIcon(sel.key) + ' ' + industryName(sel.m) + '</b> · ' + (served(sel) ? '<em>✓ má zastávku</em>' : '<u>bez zastávky</u>') + (q.out.length ? '<br><span class="f">⬆ Odvézt:</span> ' + q.out.map(o => CARGO[o.c].name + n(o) + ' → ' + far(o)).join('; ') : '') + (q.need.length ? '<br><span class="o">⬇ Přivézt:</span> ' + q.need.map(o => CARGO[o.c].name + n(o) + ' ← ' + far(o)).join('; ') : ''); }
    html = '<div>' + html + '</div><button data-a="go">👁<br>Ukázat</button>';
  } else if (c) html = '<div><b>' + cargoIcon(c) + ' ' + up(CARGO[c].name) + '</b><br><span class="f">⬆ nakládka</span>: ' + [...new Set(sources(c).map(p => kindName(p.key)))].join(', ') + '<br><span class="o">⬇ vykládka</span>: ' + (CARGO[c].to === 'town' ? 'města' : [...new Set(targets(c).map(p => kindName(p.key)))].join(', ') || 'zatím nikde') + '<br>Číslo u čáry = polí k nejbližšímu cíli.</div>';
  else html = '<div>' + (F.tab === 'cargo' ? 'Vyber zboží a uvidíš, odkud kam se vozí.' : 'Klepni na podnik nebo místo na mapě.') + '</div>';
  if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; } e.className = tip ? 'hintc' : '';
}
function mark() {   // malá tečka na tlačítku = na mapě nejsou vidět všechny podniky
  const c = activeCargo(), t = c ? 'Mapa: ' + up(CARGO[c].name) : filtered() ? 'Mapa: vybrané podniky' : 'Mapa', b = el('mapB'); if (t === label) return; label = t; b.title = t; b.setAttribute('aria-label', t); b.classList.toggle('sift', filtered());
}
// ---------- otevření, posun a klepnutí ----------
export function toggleMap(on = !open) { open = on; win.hidden = !on; if (!on) { relabel(); return; } sel = null; zoom = 1; cx = cy = 0.5; baseAt = -1e9; drawn = 0; plants(true); hideLabels(); hideStopLabels(); fill(); }
export const mapState = () => ({ open, zoom, sel, at: p => [U(p.x, p.y), V(p.x, p.y)] });   // pro testy
function go(x, y, d) { const r = S3.rig; r.follow = null; r.look(x, y, Math.min(r.gd, d)); drawn = 0; }
function tap(u, v) {
  let best = null, bd = 1; for (const q of dots) { const reach = q.r + (q.r > 5 ? 11 : 6), d = Math.hypot(q.u - u, q.v - v) / reach; if (d < bd) { bd = d; best = q.p; } }
  sel = best; if (best) go(best.x, best.y, 240); else { const [x, y] = tileOf(u, v); if (x >= 0 && y >= 0 && x < N && y < NY) go(x, y, 420); } card();
}
function scale(f, u = W / 2, v = H / 2) { const [x, y] = tileOf(u, v), z = clamp(zoom * f, 1, Math.max(8, (N + NY) / 64)); if (z === zoom) return; zoom = z; const P = N + NY, q = Math.min(W / P, 2 * H / P) * 0.97 * z; cx = ((x - y + NY) * q - (u - W / 2)) / (P * q); cy = ((x + y) / 2 * q - (v - H / 2)) / (P / 2 * q); drawn = 0; }
function bind() {
  const P = new Map(); let far = false, many = false; const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (q) { /* syntetická událost */ } if (!P.size) far = many = false; P.set(e.pointerId, at(e)); if (P.size > 1) many = true; P.x0 = at(e); });
  cv.addEventListener('pointermove', e => {
    const q = P.get(e.pointerId); if (!q) return; const n = at(e), o = [...P.entries()].find(([id]) => id !== e.pointerId); if (!far && !many && Math.hypot(n[0] - P.x0[0], n[1] - P.x0[1]) < 9) return; far = true;
    if (o) { const b = o[1], f = Math.hypot(n[0] - b[0], n[1] - b[1]) / Math.max(10, Math.hypot(q[0] - b[0], q[1] - b[1])); scale(f, (n[0] + b[0]) / 2, (n[1] + b[1]) / 2); } const s = P.size > 1 ? 2 : 1; cx -= (n[0] - q[0]) / s / ((N + NY) * k); cy -= (n[1] - q[1]) / s / ((N + NY) / 2 * k); P.set(e.pointerId, n); drawn = 0;
  });
  const end = e => { const q = P.get(e.pointerId); P.delete(e.pointerId); if (q && !P.size && !far && !many && e.type === 'pointerup') tap(...at(e)); }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', e => { e.preventDefault(); scale(Math.exp(-clamp(e.deltaY, -120, 120) * 0.002), ...at(e)); }, { passive: false });
  win.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; b.blur(); const F = filter(), d = b.dataset;
    if (d.k) F.off = F.off.includes(d.k) ? F.off.filter(q => q !== d.k) : [...F.off, d.k]; else if (d.c) { F.cargo = activeCargo() === d.c ? null : d.c; sel = null; } else if (d.tab) { F.tab = d.tab; sel = null; el('mapList').scrollTop = 0; }
    else if (b.id === 'mapAll') F.off = []; else if (b.id === 'mapNone') F.off = [...kinds(), ...spotKinds()].map(q => q[0]); else if (b.id === 'mapClr') { F.cargo = null; sel = null; } else if (b.id === 'mapLab') F.labels = !F.labels; else if (d.a === 'go' || b.id === 'mapX') return toggleMap(false); else return scale(b.id === 'mapIn' ? 1.6 : 1 / 1.6); change();
  });
  addEventListener('keydown', e => { if (!open) return; if (e.key === 'Escape') toggleMap(false); e.stopImmediatePropagation(); }, true);   // na počítači: Esc zavře mapu a klávesy zatím nehýbou kamerou
}
export function mapFrame(t) {
  if (!open) { labelsFrame(t); stopLabelsFrame(t); if (t - drawn > 1000) { drawn = t; mark(); } return; }
  if (t - drawn < 100) return; if (sel && !sel.town && !sel.spot && !(state.inds[sel.key] || []).includes(sel.m)) { sel = null; card(); } drawn = t; if (sel) sel = (sel.town ? townList() : sel.spot ? spots() : plants()).find(p => p.m === sel.m) || null; draw(t);
}
export function initMap() {
  win = document.createElement('div'); win.id = 'mapa'; win.hidden = true; win.setAttribute('role', 'dialog'); win.setAttribute('aria-label', 'Přehledová mapa');
  win.innerHTML = '<div id="mapSide"><div class="r tabs"><button data-tab="kinds">🏭 Podniky</button><button data-tab="cargo">📦 Zboží</button></div><div id="mapList"></div><div class="r"><button id="mapAll">Vše</button><button id="mapNone">Nic</button><button id="mapClr">Zrušit výběr</button><button id="mapLab" aria-label="Popisky ve 3D krajině"></button></div></div><div id="mapView"><canvas></canvas><div id="mapZoom"><button id="mapX" aria-label="Zavřít mapu">✕</button><button id="mapIn" aria-label="Přiblížit mapu">＋</button><button id="mapOut" aria-label="Oddálit mapu">－</button></div><div id="mapCard"></div></div>';
  document.body.append(win); cv = win.querySelector('canvas'); g = cv.getContext('2d'); initLabels(); initStopLabels(); bind();
  const b = document.createElement('button'); b.id = 'mapB'; b.title = 'Mapa'; b.innerHTML = '🗺️'; b.setAttribute('aria-label', 'Mapa'); b.onclick = () => { b.blur(); toggleMap(true); }; el('firmB').after(b); mark();
}
