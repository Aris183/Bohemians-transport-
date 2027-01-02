// Stavby a stromy: domy, podniky, zastávky, nádraží, depa, letiště, elektrárny. Modely jsou z pohledu z kabiny (src/cabtown.js), zapisují se rovnou do geometrie bloku krajiny.
// Stromy se kreslí zvlášť jako instance (jeden tvar mnohokrát), viz treespots.js, trees.js a grove.js.
import { stationHouses } from './nadrazi3d.js';
import { N, T, B, SIZE, RENEW, STATION_TYPES } from '../../src/config.js';
import { state } from '../../src/state.js';
import { heliportParts, industryModel, plantLv, renewModel, platformModel, stopModel, depotModel, airportParts, hqModel } from '../../src/cabtown.js';
import { hqKey } from '../../src/hqart.js';
import { signKey } from '../../src/stopsign.js';
import { firmColor } from '../../src/hq.js';
import { rivalHqs, coColor } from '../../src/rivalbuild.js';
import { yearOf } from '../../src/eras.js';
import { block, post, mark } from '../../src/cab3d.js';
import { PADS } from '../../src/heli.js';
import { portParts } from '../../src/ship3d.js';
import { yardParts } from '../../src/lodenice3d.js';
import { layoutOf, pavedRects } from '../../src/air.js';
import { cabLook } from '../../src/nuclear.js';
import { exportOut } from '../../src/power.js';
import { BASE, FINE, Buf } from './buf.js';
import { LAY } from './tex.js';
import { compile } from './model.js';
import { M, LEV, DIRS, inM, hash, groundY, roadArms, floorLevel } from './land.js';
import { stub } from './ways.js';
import { steps, frontDrop } from './plinth.js';
import { KIND, outlined } from './seekind.js';
import { pitObjects } from './sandpit3d.js';
import { homeAt } from './houses3d.js';
import { antAt, antenna, yard } from './yard3d.js';
import { sights } from './sights3d.js';

export const INDS = [['lumber', B.LUMBER], ['sawmill', B.SAWMILL], ['coal', B.COAL], ['power', B.POWER], ['quarry', B.QUARRY], ['brick', B.BRICK], ['farm', B.FARM], ['mill', B.MILL], ['well', B.WELL], ['tower', B.TOWER], ['iron', B.IRON], ['smelter', B.SMELTER], ['factory', B.FACTORY], ['hopyard', B.HOPYARD], ['brewery', B.BREWERY], ['vineyard', B.VINEYARD], ['sandpit', B.SANDPIT], ['border', B.BORDER], ['nuclear', B.NUCLEAR]];
const cache = new Map(), once = (k, fn) => { let m = cache.get(k); if (!m) cache.set(k, m = fn()); return m; };
const angOf = (dx, dy) => Math.atan2(dy, dx);
const parts = (...p) => ({ parts: p, H: 0 });
const Q = Math.PI / 2;

export const plantLevel = (code, m) => code === B.NUCLEAR ? cabLook(m) : plantLv(code, m);
export const plantModel = (code, lv) => once('p' + code + '_' + lv, () => compile(industryModel(code, lv), { kind: 'plant' }));
// Rozvodna a měnírna (vlastní jednoduchý model): domek, transformátor s izolátory a plot.
const substModel = () => once('subst', () => {
  const b = block(-5, -1, -4.6, 0.4, 0, 3.4, '#d8d2c0'), t = block(1.2, 4.2, -1.6, 1.6, 0.4, 2.8, '#7d8a86'); mark(b, 'front', -3.6, -2.2, 0, 2.2, '#5e6a70'); mark(b, 'side', -4, -2, 1.3, 2.4, '#7fa9c0');
  const ins = [-1, 0, 1].map(l => post(2.7, l * 0.9, 2.8, 4.4, 0.16, '#7a4a34', { r1: 0.1 })), rib = [-1.9, 1.7].map(l => block(1.5, 3.9, l, l + 0.2, 0.6, 2.6, '#69756f')), fence = [[-5.6, 5.6, -5.6, -5.5], [-5.6, 5.6, 5.5, 5.6], [-5.6, -5.5, -5.6, 5.6], [5.5, 5.6, -5.6, 5.6]].map(q => block(...q, 0, 1.6, '#9aa29f'));
  return compile(parts(b, block(-5.3, -0.7, -4.9, 0.7, 3.4, 3.7, '#6b6f70'), block(0.8, 4.6, -2.1, 2.1, 0, 0.4, '#b4b1a6'), t, ...ins, ...rib, ...fence), { kind: 'plant' });
});
const borderModel = () => once('border', () => {   // hraniční nádraží: budova celnice, závora a hala na palivo
  const b = block(-12, 0, -13, -6, 0, 4.4, '#e4d7b4'), h = block(4, 15, -14, 2, 0, 7, '#b9bdb8'); for (let i = 0; i < 4; i++) { mark(b, 'side', -11 + i * 3, -9.6 + i * 3, 1.4, 3, '#7fa9c0'); } mark(h, 'side', 6, 13, 0, 5.2, '#6d747a'); mark(b, 'front', -10.5, -9.2, 0, 2.3, '#5e3d26');
  return compile(parts(b, block(-12.4, 0.4, -9.6, -9.4, 4.4, 7, '#a8492e', { tl: [-9.5, -9.5] }), block(-12.4, 0.4, -13.4, -5.6, 4.4, 7.2, '#a8492e', { tl: [-9.5, -9.5] }), h, block(3.6, 15.4, -14.4, 2.4, 7, 8.4, '#7c868c', { tl: [-6.2, -5.8] }), post(-3, 4, 0, 1.1, 0.25, '#d8d8d2'), block(-3, 6, 3.94, 4.06, 1, 1.15, '#d3302a', { bottom: true }), block(-14, 14, 12, 15, 0, 1.1, '#bdb8a8')), { kind: 'plant' });
});
const rotorless = kind => once('rn' + kind, () => { const m = renewModel(kind, 0); return compile(kind === 'wind' ? { ...m, parts: m.parts.slice(0, 4) } : m, { kind: 'plant', lay: () => LAY.plain }); });
export const bladeModel = () => once('blade', () => { const m = renewModel('wind', 0), t = compile({ ...m, parts: m.parts.slice(4) }, { kind: 'plant', lay: () => LAY.plain }); for (let i = 0; i < t.n; i++) t.pos[i * 3 + 1] -= 40; return t; });   // vrtule: osa otáčení v počátku

// Kam se dům dívá (vchodem); stejný úhel potřebují i pevné zdi pro řízení (walls.js).
function frontDir(x, y, o) {
  const v = Math.floor(hash(x, y) * 97), lv = floorLevel(x, y), g = (lv >= 0 ? lv : state.hgt[y][x]) * LEV;
  const near = DIRS.filter(([dx, dy]) => inM(x + dx, y + dy) && state.road[y + dy][x + dx]); if (lv >= 0 && near.length > 1) near.splice(0, 9, near.reduce((a, q) => frontDrop(x, y, q, g) < frontDrop(x, y, a, g) - 0.5 ? q : a));   // ve svahu vchod ze strany, kde je silnice nejvýš
  return o.sq || (near.length ? near[v % near.length] : DIRS[v % 4]);
}
export const frontOf = (x, y, o) => angOf(...frontDir(x, y, o));
function house(b, x, y) {   // podoby domů: houses3d.js
  const o = homeAt(x, y), v = Math.floor(hash(x, y) * 97), lv = floorLevel(x, y), g = (lv >= 0 ? lv : state.hgt[y][x]) * LEV;
  const d = frontDir(x, y, o), ang = angOf(...d), door = o.md.door * (o.mirror ? -1 : 1);
  b.model(o.md, (x + 0.5) * M, g, (y + 0.5) * M, ang, o.tint, o.mirror); if (lv >= 0) steps(b, x, y, d, door, g);
  // chodník k silnici a plot zahrady
  const at = (a, l, h) => [(x + 0.5) * M + a * Math.cos(ang) - l * Math.sin(ang), g + h, (y + 0.5) * M + a * Math.sin(ang) + l * Math.cos(ang)];
  const side = o.mirror ? -1 : 1, an = o.md.chim && o.type < 5 && antAt(x, y); if (an) antenna(b, an, at, [o.md.chim[0], o.md.chim[1] * side, o.md.chim[2]], v); if (o.type < 3 && !o.row && o.md.ext) { const e = o.md.ext; yard(b, x, y, at, o.mirror ? [e[0], e[1], -e[3], -e[2]] : e, door, v); }
  if (o.type < 4 && !o.row) { b.poly([at(3, door - 0.75, 0.05), at(6, door - 0.75, 0.05), at(6, door + 0.75, 0.05), at(3, door + 0.75, 0.05)], [0, 1, 0], '#b8b2a2', LAY.concrete); if (o.type > 2) return; b.sec = FINE; const c = ['#e9e4d4', '#8a6a48', '#6f8a5a'][v % 3]; for (const l of [-5.8, 5.8]) b.poly([at(-5.8, l, 0), at(5.8, l, 0), at(5.8, l, 1), at(-5.8, l, 1)], [-Math.sin(ang), 0, Math.cos(ang)], c, LAY.wood), b.poly([at(-5.8, l, 0), at(5.8, l, 0), at(5.8, l, 1), at(-5.8, l, 1)], [Math.sin(ang), 0, -Math.cos(ang)], c, LAY.wood); b.sec = BASE; }
}
function airport(b, st) {
  const L = layoutOf(st), big = !!st.big, g = groundY(st.x + 1.5, st.y + 1.5), X = v => (st.x + v) * M, Y = v => (st.y + v) * M, rect = (x0, y0, x1, y1, h, c, lay) => b.poly([[X(x0), g + h, Y(y0)], [X(x1), g + h, Y(y0)], [X(x1), g + h, Y(y1)], [X(x0), g + h, Y(y1)]], [0, 1, 0], c, lay), pave = L.grass ? '#a99c78' : '#93959a', pl = L.grass ? LAY.dirtroad : LAY.concrete; b.kind = 0;   // dráhy a plochy zůstanou vidět vždy
  pavedRects(L).forEach((r, i) => rect(...r, 0.08 + i * 0.015, pave, pl)); rect(L.x0, L.rwY - L.rwH, L.x1, L.rwY + L.rwH, 0.15, L.grass ? '#8fae5c' : '#6c6e72', L.grass ? LAY.grass : LAY.asphalt);
  if (L.grass) { b.sec = FINE; for (let x = L.x0 + 0.1; x < L.x1; x += 0.45) for (const s of [-1, 1]) rect(x, L.rwY + s * (L.rwH - 0.05) - 0.02, x + 0.16, L.rwY + s * (L.rwH - 0.05) + 0.02, 0.17, '#f0eee4', 0); b.sec = BASE; }
  else {
    for (let x = L.x0 + 0.5; x < L.x1 - 0.5; x += 0.7) rect(x, L.rwY - 0.02, x + 0.38, L.rwY + 0.02, 0.18, '#eeeeea', 0); for (const s of [-1, 1]) rect(L.x0, L.rwY + s * (L.rwH - 0.035) - 0.012, L.x1, L.rwY + s * (L.rwH - 0.035) + 0.012, 0.18, '#dcdcd6', 0);
    for (const x of [L.x0 + 0.06, L.x1 - 0.32]) for (let i = 0; i < 6; i++) rect(x, L.rwY - 0.29 + i * 0.105, x + 0.26, L.rwY - 0.235 + i * 0.105, 0.19, '#eeeeea', 0);
    rect(L.hold, L.taxiY - 0.012, L.exit, L.taxiY + 0.012, 0.16, '#e2b93a', 0); for (const s of L.stands) rect(s - 0.012, L.standY - 0.3, s + 0.012, L.taxiY, 0.16, '#e2b93a', 0);
  }
  b.kind = KIND.stations; airportParts(big).forEach(([dx, dy, md, turn], i) => b.model(once('ap' + big + i, () => compile(md, { kind: 'plant' })), X(dx), g, Y(dy), turn || 0));
}
// Heliport 2 × 2: beton, dvě přistávací plochy s kruhem a písmenem H (rozmístění jako src/heliart.js), vzadu hangár s kabinou řízení a větrný rukáv.
function heliport(b, st) {
  const g = groundY(st.x + 1, st.y + 1), X = v => (st.x + v) * M, Y = v => (st.y + v) * M, rect = (x0, y0, x1, y1, h, c, lay = 0) => b.poly([[X(x0), g + h, Y(y0)], [X(x1), g + h, Y(y0)], [X(x1), g + h, Y(y1)], [X(x0), g + h, Y(y1)]], [0, 1, 0], c, lay), disc = (x, y, r, h, c) => b.poly(Array.from({ length: 20 }, (_, i) => [X(x + Math.cos(i * 0.31416) * r), g + h, Y(y + Math.sin(i * 0.31416) * r)]), [0, 1, 0], c, 0);
  b.kind = 0; rect(0.04, 0.04, 1.96, 1.96, 0.08, '#a4a8a8', LAY.concrete);
  for (const [x, y] of PADS) { rect(x - 0.012, 0.76, x + 0.012, y, 0.1, '#e8bc3a'); disc(x, y, 0.42, 0.12, '#f2f2ea'); disc(x, y, 0.375, 0.15, '#5b6166'); for (const q of [[-0.13, -0.17, -0.07, 0.17], [0.07, -0.17, 0.13, 0.17], [-0.07, -0.03, 0.07, 0.03]]) rect(x + q[0], y + q[1], x + q[2], y + q[3], 0.18, '#f2f2ea'); b.sec = FINE; for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.39, lx = X(x + Math.cos(a) * 0.465), lz = Y(y + Math.sin(a) * 0.465); b.box(lx - 0.14, lx + 0.14, g, g + 0.3, lz - 0.14, lz + 0.14, '#ffe27a'); } b.sec = BASE; }
  b.kind = KIND.stations; heliportParts().forEach(([dx, dy, md, turn], i) => b.model(once('hp' + i, () => compile(md, { kind: 'plant' })), X(dx), g, Y(dy), turn || 0));
  const px = X(1.9), pz = Y(0.86); b.beam(px, g, pz, px, g + 5.2, pz, 0.14, '#d8dade'); for (let i = 0; i < 4; i++) b.beam(px + i * 0.6, g + 5 - i * 0.12, pz, px + (i + 1) * 0.6, g + 4.88 - i * 0.12, pz, 0.62 - i * 0.1, i % 2 ? '#f2f2ea' : '#e0562e');
}
const stopMd = (pax, col) => { const own = signKey(yearOf(state.day, state.startYear), col); return once('st' + pax + own, () => compile(stopModel(pax, own), { kind: 'plant', lay: f => f.n[2] > 0.9 ? LAY.concrete : LAY.plain })); }, depotMd = (rail, col, long) => once('dp' + rail + (col || '') + (long ? 'L' : ''), () => compile(depotModel(rail, col, long), { kind: 'house' }));   // col = barva firmy: hlava označníku, pruh nad vraty
// Zastávka u cesty míří k silnici a ostrůvek má na opačné straně. Vede-li i tam silnice nebo další pole zastávky, dostane ostrůvek první stranu, kterou se neprojíždí.
const bayAng = (x, y) => { const arms = roadArms(x, y), has = ([p, q]) => arms.some(a => a[0] === p && a[1] === q); let d = arms[0] || [0, 1]; if (has([-d[0], -d[1]])) d = [[d[1], d[0]], [-d[1], -d[0]]].find(q => !has([-q[0], -q[1]])) || d; return Math.atan2(d[0], -d[1]); };
// Tvar náhledu stavby (place.js): [model, natočení] pro zastávku a depo, ostatní jen zvýrazněná pole.
export function ghostModels(g, plan) {
  if (g.face >= 0) return [[depotMd(g.mode === 'railDepot', undefined, plan.long), Math.atan2(...[[0, 1], [1, 0], [0, -1], [-1, 0]][g.face])]];
  if (g.mode === 'subst' || g.mode === 'exportSub') return [[substModel(), 0]]; if (RENEW[g.mode]) return [[rotorless(g.mode), g.mode === 'wind' ? 0.6 : 0]];
  if (!plan.kind || g.size > 1) return []; const m = stopMd(plan.kind === 'pax'), a = plan.axis === 'y' ? Q : 0; return plan.code === B.STOP ? [[m, a], [m, a + Math.PI]] : [[m, bayAng(g.x, g.y)]];
}
// Náhled letiště, heliportu a přístavu je celá stavba (síť rovnou v souřadnicích mapy), null = stavba má jen model nebo pole.
let work = null;
export function ghostSite(g, plan) {
  if (g.mode === 'yard') { work = (work || new Buf(8192)).reset(); slip(work, { x: g.x, y: g.y, face: plan.dock.face, dock: plan.dock }); return work.geometry(); }
  const t = STATION_TYPES[g.mode]; if (!t || !t.air && !t.port) return null; work = (work || new Buf(8192)).reset();
  station(work, { x: g.x, y: g.y, size: t.size, sizeH: t.sizeH, kind: plan.kind, air: t.air && !t.heli, heli: t.heli, big: t.big, port: t.port, face: plan.dock ? plan.dock.face : 0 }); return work.geometry();
}
function slip(b, d) { const g = groundY(d.x + 1, d.y + 1); yardParts(d).forEach(([x, y, ang, md], i) => b.model(once('yard' + i, () => compile(md, { kind: 'plant' })), x * M, g, y * M, ang)); }   // loděnice: tvary v src/lodenice3d.js
function station(b, st) {
  if (st.heli) return heliport(b, st);
  if (st.port) { const g = groundY(st.x + 1, st.y + 1); portParts(st).forEach(([x, y, ang, md], i) => b.model(once('port' + i, () => compile(md, { kind: 'plant' })), x * M, g, y * M, ang)); return; }   // tvary v src/ship3d.js
  const pax = st.kind === 'pax' || !!st.pax, g = groundY(st.x + 0.5, st.y + 0.5), sm = stopMd(pax, coColor(st.co));
  if (st.air) return airport(b, st);
  if (st.rail) {
    const len = st.len || 1, yx = st.axis === 'y', n = st.tracks || 1, md = once('ns' + len, () => compile(platformModel(len), { kind: 'plant', lay: f => f.n[2] > 0.9 ? LAY.concrete : LAY.plain }));
    for (let i = 0; i < n; i++) { const odd = i % 2 === 1, a = yx ? (odd ? Q : -Q) : odd ? Math.PI : 0; b.model(md, (yx ? st.x + i + 0.5 : st.x + len / 2) * M, g, (yx ? st.y + len / 2 : st.y + i + 0.5) * M, a); }
    return;
  }
  if (state.bld[st.y][st.x] === B.STOP) { const a = st.axis === 'y' ? Q : 0; for (const t of [0, Math.PI]) b.model(sm, (st.x + 0.5) * M, g, (st.y + 0.5) * M, a + t); return; }
  const s = st.size || 1; b.model(sm, (st.x + 0.5) * M, g, (st.y + 0.5) * M, bayAng(st.x, st.y), null);
  if (s > 1) b.model(sm, (st.x + s - 0.5) * M, g, (st.y + 0.5) * M, 0);
}
// Všechny stavby, které mají levý horní roh v bloku.
export function objects(b, x0, y0, x1, y1) {   // b.kind = druh pro průhlednost, outlined = obrys úplně skryté stavby (see3d.js)
  const here = o => o.x >= x0 && o.y >= y0 && o.x < x1 && o.y < y1; b.sec = BASE; b.kind = KIND.houses;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (state.bld[y][x] === B.HOUSE && state.house[y][x]) house(b, x, y);
  sights(b, here); b.kind = KIND.industry; for (const [key, code] of INDS) for (const m of state.inds[key] || []) if (here(m)) { outlined(b, m); const z = SIZE[code] / 2; b.model(code === B.BORDER ? borderModel() : plantModel(code, plantLevel(code, m)), (m.x + z) * M, groundY(m.x + z, m.y + z), (m.y + z) * M, 0); }
  pitObjects(b, x0, y0, x1, y1); b.kind = KIND.stations; stationHouses(b, x0, y0, x1, y1);
  b.kind = KIND.stations; for (const q of [state.firm.hq, ...rivalHqs()]) { if (q && here(q)) { outlined(b, q); const k = hqKey(q); b.model(once('hq' + k, () => compile(hqModel(k), { kind: 'plant' })), (q.x + 1) * M, groundY(q.x + 1, q.y + 1), (q.y + 1) * M, 0); } }   // sídlo firmy a sídla soupeřů
  for (const s of state.stations) if (here(s)) { if (!s.air && !s.heli && !s.rail) outlined(b, s, s.size || 1, s.sizeH); station(b, s); b.kind = KIND.stations; }
  for (const s of state.stations) if (s.more) for (const q of s.more) if (here(q)) { outlined(b, q, 1); station(b, { ...s, x: q.x, y: q.y, axis: q.axis, more: null }); b.kind = KIND.stations; }   // další pole rozšířené zastávky
  for (const d of state.depots) if (d.yard && here(d)) { b.kind = KIND.stations; outlined(b, d, 2); slip(b, d); }
  for (const d of state.depots) if (!d.air && !d.heli && !d.port && here(d)) { const f = [[1, 0], [0, 1], [-1, 0], [0, -1]][d.face >= 0 ? d.face : 1]; b.kind = 0; stub(b, d.x, d.y, d.face, d.rail); b.kind = KIND.stations; outlined(b, d); b.model(depotMd(!!d.rail, coColor(d.co) || firmColor(), d.long), (d.x + 0.5) * M, groundY(d.x + 0.5, d.y + 0.5), (d.y + 0.5) * M, angOf(...f)); }
  b.kind = KIND.power; for (const s of state.subs) if (here(s)) outlined(b, s), b.model(substModel(), (s.x + 0.5) * M, groundY(s.x + 0.5, s.y + 0.5), (s.y + 0.5) * M, 0);
  for (const s of state.exports) if (here(s)) { outlined(b, s); const d = exportOut(s.x, s.y) || [1, 0]; b.model(substModel(), (s.x + 0.5) * M, groundY(s.x + 0.5, s.y + 0.5), (s.y + 0.5) * M, angOf(...d)); }
  for (const r of state.renew) if (here(r)) { outlined(b, r); const z = SIZE[RENEW[r.kind].code] / 2; b.model(rotorless(r.kind), (r.x + z) * M, groundY(r.x + z, r.y + z), (r.y + z) * M, r.kind === 'wind' ? 0.6 : 0); }
  b.kind = 0;
}
