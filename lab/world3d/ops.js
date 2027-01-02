// Provoz ve 3D světě: panely hry (depo a nákup, vozidlo a jeho trasa, stavba, výmol, banka, přehled a finance) jsou tytéž jako na 2D mapě (src/interface.js, src/depotui.js).
// Tady se k nim připojí 3D svět: klepnutí, sledování kamerou, výběr zastávek trasy klepnutím, zvýrazněná trasa s čísly, zprávy ze simulace a bankrot.
import { openGarage } from './garage3d.js';
import { gapFrame, initGap } from './gapmark.js';
import { heroView } from './heroview.js';
import { canGrow, pitOf, plotsAround } from '../../src/sandpit.js';
import { covered } from './screen.js';
import { Mesh, BufferGeometry, BufferAttribute, RingGeometry, MeshBasicMaterial, DoubleSide } from '../vendor/three.min.js';
import { B, SIZE, bldH } from '../../src/config.js';
import { state } from '../../src/state.js';
import { stationAtTile, stW, stH, boxOf } from '../../src/world.js';
import { nadAt } from '../../src/nadrazi.js';
import { initUI as initPanels, openPanel, refreshHud, refreshPanels, syncUI, say, formatDate } from '../../src/interface.js';
import { vehName, ordersOf, stationById, currentYear } from '../../src/trucks.js';
import { MAX_ORDERS, orderStops, pickOrder } from '../../src/orders.js';
import { describeTile } from '../../src/buildings.js';
import { gateBroken } from '../../src/crossing.js';
import { bankruptOffer } from '../../src/bankrupt.js';
import { reachOf } from '../../src/passengers.js';
import { tripLegs, middleOf } from '../../src/route.js';
import { S3, project } from './main.js';
import { hint, height, showTile, message, closeWindow } from './ui.js';
import { pickTool, openGroup, groupOpen } from './build.js';
import { openRide, riding } from './ride.js';
import { nextSpeed, topTick } from './topbar.js';
import { onBend } from '../../src/roadbend.js';
import { jobKind } from '../../src/jobs.js';
import { openJobWindow, jobHooks } from '../../src/jobui.js';
import { dispatchTruck } from '../../src/trucks.js';
import { initStory } from './story3.js';
import { routeFrame, showPlace } from './show3d.js';
import { startCar } from '../../src/garage.js';
import { BOATS } from '../../src/cars.js';
import { showReach, placeAt } from './place.js';
import { labelAt } from './labels.js';
import { stopLabelAt } from './stoplabels.js';
import { paint } from './tiles.js';
import { buoyUnder } from './buoys3d.js';
import { buoyName, orderBuoy, pickBuoy } from '../../src/bojky.js';
import { inM, M, groundY, rideY, surfaceY } from './land.js';

const el = id => document.getElementById(id), PANELS = ['lp', 'fp', 'tp', 'bp', 'hp'];
let pick = null, line = null, ring = null, key = '', tags = [];   // pick = právě se klepnutím vybírá zastávka trasy { k, i, add: vložit novou na místo i, jinak změnit i-tou }
export const news = [];   // poslední zprávy ze simulace (📊 → Zprávy)

// ---------- klepnutí do světa ----------
// Co bylo pod prstem ve chvíli dotyku: než se prst zvedne, vozidlo popojede.
let held = null;
export const pressed = (px, py) => { held = S3.fleet ? { px, py, v: S3.fleet.hit(px, py, 26, project), near: S3.fleet.hit(px, py, 14, project, 5) } : null; };
const alive = v => v && state.trucks.includes(v.k) && v.k.out;
// Vozidlo pod klepnutím, které začalo v bodě (px, py). close = musí se trefit přesně (s nástrojem stavby).
export function vehicleAt(px, py, close) { const v = held && Math.hypot(held.px - px, held.py - py) < 16 ? close ? held.near : held.v : null; return alive(v) ? v : S3.fleet.hit(px, py, close ? 14 : 26, project, close ? 5 : undefined); }
export function tapped(px, py) {
  if (pick) return pickTap(px, py);
  const v = vehicleAt(px, py); if (v) return openFor('truck', v.k);
  const lb = labelAt(px, py); if (lb) return openFor('info', state.org[lb.y][lb.x]);   // popisek podniku
  const sl = stopLabelAt(px, py); if (sl) return openFor('info', state.org[sl.y][sl.x]);   // název zastávky
  const h = S3.rig.pick(px, py, height); S3.lastPick = h; if (!h) return closePanels();
  if (state.bld[h.y][h.x]) return openFor('info', state.org[h.y][h.x]);
  const nad = nadAt(h.x, h.y); if (nad) return openFor('info', state.org[nad.st.y][nad.st.x]);   // nádražní budova patří ke svému nádraží
  if (gateBroken(h.x, h.y) || state.hole[h.y][h.x]) { openFor('hole', { x: h.x, y: h.y }); return; }
  closePanels(); showTile(h, describeTile(h));
}
function openFor(kind, o) { pickTool(null); openGroup(null); showTile(null); if (kind) openPanel(kind, o); hint(''); sync(); }
export function closePanels() { if (!line) return; endPick(false); showTile(null); openPanel(null); sync(); }
const see = (x, y) => { S3.rig.follow = null; S3.rig.look(x, y, Math.min(S3.rig.gd, 260)); };

// ---------- výběr zastávky trasy klepnutím ----------
function startPick(k, i, add) { openPanel(null); hint(''); pick = { k, i, add: !!add }; el('pick').hidden = false; ask(); sync(); }
function ask(msg) { const k = pick.k, n = orderStops(k, pick.i, pick.add).length; el('pickT').innerHTML = (msg ? msg + ' ' : '') + '<b>' + vehName(k) + '</b>: ' + (n ? 'klepni na ' + (pick.i + 1) + '. zastávku trasy (svítí modře).' : 'pro ' + (pick.i + 1) + '. zastávku trasy tu žádná vhodná nestojí.'); }
function endPick(back) { if (!pick) return; const k = pick.k; pick = null; el('pick').hidden = true; if (back && state.trucks.includes(k)) openPanel('truck', k); sync(); }
function pickTap(px, py) {
  const bu = pick.k.ship && buoyUnder(px, py); if (bu) { const m = pickBuoy(pick.k, pick.i, bu, pick.add); if (pick.add && ordersOf(pick.k).length < MAX_ORDERS) { pick.i++; ask(m); key = ''; sync(); } else { say(m); endPick(true); } return; }
  const { k, i, add } = pick, fit = orderStops(k, i, add), h = S3.rig.pick(px, py, height); let st = h && stationAtTile(h.x, h.y);
  if (!st) { let best = 46; const o = {}; for (const s of fit) { const c = middleOf(s); project(c.x * M, groundY(c.x, c.y) + 2, c.y * M, o); const d = Math.hypot(o.x - px, o.y - py); if (o.z < 1 && d < best) { best = d; st = s; } } }   // prst nemusí trefit přesně
  if (!st) return ask('Tady žádná zastávka není.'); const good = fit.includes(st), msg = pickOrder(k, i, st, add); if (!good) return ask(msg);
  if (add && ordersOf(k).length < MAX_ORDERS) { pick.i++; ask(msg); key = ''; sync(); } else { say(msg); endPick(true); }
}

// ---------- trasa vybraného vozidla ----------
// Pruh cesty jako síť; legs jako z tripLegs().
export function ribbon(legs) {
  const P = [], C = [], W = 1.3, quad = (a, b, c) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * W, nz = dx / l * W; P.push(a[0] + nx, a[1], a[2] + nz, a[0] - nx, a[1], a[2] - nz, b[0] - nx, b[1], b[2] - nz, a[0] + nx, a[1], a[2] + nz, b[0] - nx, b[1], b[2] - nz, b[0] + nx, b[1], b[2] + nz); for (let i = 0; i < 6; i++) C.push(...c); };
  for (const q of legs) {
    const at = (x, y) => [x * M, (q.water ? surfaceY(Math.floor(x), Math.floor(y)) : rideY(x, y)) + 0.55, y * M];
    if (q.ok && q.tiles) { const pts = []; q.tiles.forEach((t, i) => { const n = q.tiles[i + 1]; for (let f = 0; f < (n ? 1 : 0.1); f += 0.25) { const x = t.x + (n ? (n.x - t.x) * f : 0), y = t.y + (n ? (n.y - t.y) * f : 0), c = q.water ? null : onBend(x, y); if (!c && f % 0.5) continue; pts.push(at((c ? c.x : x) + 0.5, (c ? c.y : y) + 0.5)); } }); for (let i = 1; i < pts.length; i++) quad(pts[i - 1], pts[i], [1, 0.72, 0.05]); continue; }
    const a = middleOf(q.a), b = middleOf(q.b), n = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y))), p = i => { const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n; return [x * M, groundY(x, y) + 1, y * M]; };   // letí, pluje, nebo tudy cesta nevede (červeně, přerušovaně)
    for (let i = 0; i < n; i += q.ok ? 1 : 2) quad(p(i), p(i + 1), q.ok ? [1, 0.72, 0.05] : [0.9, 0.08, 0.04]);
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3)); return g;
}
function drawRoute(legs) { line.geo.dispose(); line.geo = ribbon(legs); for (const m of line.list) { m.geometry = line.geo; m.visible = line.geo.attributes.position.count > 0; } }
function setTags(list) {   // list = [[zastávka, text, třída]]
  el('marks').textContent = ''; tags = list.map(([st, text, cls]) => { const e = document.createElement('div'), c = middleOf(st); e.className = cls; e.textContent = text; el('marks').append(e); return { e, x: c.x, y: c.y, w: e.offsetWidth }; });
}
// Srovná zvýraznění s tím, co je vybrané. Přepočítává se, jen když se změní výběr, trasa nebo síť (net).
let net = 0; export const netChanged = () => { net++; };
const area3 = (l, q, c) => { for (let y = q.y; y < q.y + 3; y++) for (let x = q.x; x < q.x + 3; x++) if (inM(x, y)) l.push({ x, y, c }); };   // pozemek pískovny 3 × 3
export function sync() {
  if (!line) return; const k = pick ? pick.k : state.truckSel, o = state.infoSel, now = net + '|' + (k ? k.id + ':' + ordersOf(k).map(q => q.b ? 'b' + q.b : q.id).join() + (pick ? '?' + pick.i : '') : '') + '|' + (o ? o.x + ',' + o.y + (state.bld[o.y][o.x] === B.SANDPIT ? ',' + pitOf(o).cells.length : '') : ''); if (now === key) return; key = now;
  const legs = k ? tripLegs(k) : [], nums = new Map(); if (k) ordersOf(k).forEach((q, i) => { const s = orderBuoy(q) || stationById(q.id); if (s) nums.set(s, (nums.has(s) ? nums.get(s) + ', ' : '') + (i + 1)); }); drawRoute(legs);
  const pit = !k && o && pitOf(o), lots = pit && state.bld[o.y][o.x] === B.SANDPIT && canGrow(pit) ? plotsAround(pit) : [];
  const list = [...nums].map(([s, t]) => [s, t, 'num']); for (const q of lots) list.push([{ ...q, size: 3 }, String(q.n), 'num']); if (pick) for (const s of orderStops(k, pick.i, pick.add)) list.push([s, (nums.has(s) ? nums.get(s) + ' · ' : '') + s.name, 'can']);
  if (pick && k.ship) for (const b of state.buoys) { const j = list.findIndex(q => q[0] === b); if (j >= 0) list.splice(j, 1); list.push([b, (nums.has(b) ? nums.get(b) + ' · ' : '') + buoyName(b), 'can']); }
  setTags(pick ? list.filter(q => q[2] === 'can' || !orderStops(k, pick.i, pick.add).includes(q[0])) : list);
  if (state.ghost || state.line) return; const b = o && state.bld[o.y][o.x], st = b && stationAtTile(o.x, o.y), foot = []; if (b) { const w = st ? stW(st) : SIZE[b], h = st ? stH(st) : bldH(b); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) foot.push({ x: o.x + x, y: o.y + y, c: '#ffe27a' }); if (pit) pit.cells.slice(1).forEach(q => area3(foot, q, '#ffe27a')); lots.forEach(q => area3(foot, q, q.why ? '#eb463c' : '#50e650')); }
  showReach(st ? { ...boxOf(st), pax: st.kind === 'pax', R: reachOf(st) } : null, foot);
}
const Q = { x: 0, y: 0, z: 0 };
export function opsFrame() {
  routeFrame(riding());
  const k = state.truckSel, r = k && k.out && S3.fleet.list.find(q => q.k === k); ring.visible = !!r; if (r) { ring.position.set(r.x, r.y + 0.6, r.z); ring.scale.setScalar(Math.max(1, S3.rig.d / 160)); }
  gapFrame(S3.rig.d);
  for (const t of tags) { project(t.x * M, groundY(t.x, t.y) + 9, t.y * M, Q); const on = Q.z < 1 && Q.x > -50 && Q.x < S3.rig.w + 50 && Q.y > 0 && Q.y < S3.rig.h + 20 && !covered(Q.x - t.w / 2, Q.y - 24, Q.x + t.w / 2, Q.y + 1); t.e.style.visibility = on ? '' : 'hidden'; if (on) t.e.style.transform = 'translate(' + Math.round(Q.x - t.w / 2) + 'px,' + Math.round(Q.y - 24) + 'px)'; }
}

// ---------- po kroku simulace ----------
let toolYear = 0;   // nový rok může odemknout nástroj v otevřené nabídce
export function opsTick() {
  const y = currentYear(); if (y !== toolYear) { toolYear = y; if (groupOpen()) openGroup(groupOpen()); }
  if (state.notice) { news.unshift([formatDate(state.day), state.notice]); news.length = Math.min(news.length, 30); say(state.notice); state.notice = null; }
  if (state.bankrupt && !state.paused) { state.paused = true; closePanels(); pickTool(null); bankrupt(); }
  if (state.truckSel && !state.trucks.includes(state.truckSel)) openPanel(null); if (pick && !state.trucks.includes(pick.k)) endPick(false);
  if (state.hudDirty) { state.hudDirty = false; refreshHud(); } sync(); topTick();
  const p = PANELS.find(id => el(id).style.display === 'flex'), x = el('px'), R = S3.rig, B = p && (R.follow || R.off) ? el(p).getBoundingClientRect() : null; R.off = B ? R.w > R.h ? [B.right / 2, 0] : [0, (Math.min(B.bottom, R.h * 0.7) + 30) / 2] : null;   // sledované vozidlo je uprostřed volného místa vedle panelu, ne pod ním
   if (x.hidden === !!p) x.hidden = !p; if (p && !el('info').hidden) showTile(null); if (!p && el('nv').style.display === 'flex') el('nv').style.display = 'none';
}
function bankrupt(note) { const q = bankruptOffer(msg => { closeWindow(); say(msg); }, bankrupt, note); message('Bankrot', q.text, q.items); }
// Nová nebo nahraná hra.
export function resetOps() { endPick(false); news.length = 0; key = ''; syncUI(); sync(); }

export function initOps(scene) {
  initStory();
  const out = k => { if (!k.out) { const m = dispatchTruck(k); if (!k.out) return m || 'Auto teď nemůže vyjet z depa.'; } return ''; }; jobHooks({ out, ride: k => { const m = out(k); if (m) return m; closePanels(); openGroup(null); pickTool(null); openRide(k); return ''; }, show: (x, y) => { closePanels(); see(x + 0.5, y + 0.5); }, say: t => hint(t, 9) });
  initPanels({
    bar: true, speed: nextSpeed,   // okna otevírá horní lišta (topbar.js)
    say: html => hint(html, 9), find: see, show: see, build: (mode, at) => { openGroup(null); pickTool(mode); if (at) { see(at.x + 1, at.y + 1); placeAt(at.x, at.y); } }, pickStop: startPick,
    ride: k => { const r = S3.rig, on = r.follow && r.follow.k === k; return [on ? '■ Přestat sledovat' : '🎥 Sledovat', () => { r.follow = on ? null : S3.fleet.list.find(q => q.k === k) || null; if (r.follow && r.gd > 160) r.gd = 130; }]; },
    drive: id => { const k = startCar(id); if (!k) return BOATS.some(c => c.id === id) ? 'Do 80 polí od sídla není žádná řeka ani jezero.' : 'U sídla není volné místo, kam by se auto vešlo.'; closePanels(); state.paused = false; openRide(k); return ''; },   // auto z garáže (garageui.js)
    preview: heroView,   // náhled panáčka (heroui.js)
    hall: (drive, show) => openGarage({ drive, show }),   // 3D garáž (garage3d.js)
    jobs: k => jobKind(k) ? [k.job ? '📦 Zakázka' : '📦 Zakázky', () => { closePanels(); openJobWindow(k); }] : null,
    cab: k => ['👁 Z kabiny a řízení', () => { closePanels(); openRide(k); }],
  });
  const geo = new BufferGeometry(); line = { geo, list: [[0.95, true], [0.35, false]].map(([a, d], i) => { const m = new Mesh(geo, paint(a, d)); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = 10 + i; scene.add(m); return m; }) };
  initGap(scene, see);
  ring = new Mesh(new RingGeometry(6.5, 8, 32).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.9, depthTest: false, side: DoubleSide, fog: false })); ring.renderOrder = 12; ring.visible = false; scene.add(ring);
  el('px').onclick = () => { closePanels(); refreshPanels(); }; el('pickOk').onclick = () => endPick(true);
  el('hint').addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (!g) return; const [x, y] = g.dataset.go.split(',').map(Number); hint(''); showPlace(x, y); if (state.hole[y][x]) openFor('hole', { x, y }); });   // zpráva s místem na mapě
}
