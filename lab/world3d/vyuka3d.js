// Výuka v první hře: osm krátkých kroků k prvnímu výdělku (silnice mezi dvěma městy, dvě zastávky, depo, autobus). Každý krok je jedna věta nahoře a blikající tlačítko, na které se má klepnout.
// Krok se pozná podle stavu hry, ne podle klepání, takže ho jde splnit i jinak. Nic neukládá a hru nemění; zavře se křížkem a znovu se pustí v ☰.
import { T } from '../../src/config.js';
import { state } from '../../src/state.js';
import { bfs } from '../../src/pathfinding.js';
import { roadBy } from '../../src/jobs.js';
import { townOfStop, isPax } from '../../src/trucks.js';
import { S3 } from './main.js';
import { el } from './ui.js';
import { groupOpen } from './build.js';
import { hideRoute, showRoute } from './show3d.js';
import { riding } from './ride.js';

let on = false, i = -1, A = null, B = null, from = null, marked = [], box = null, memo = '', joined = false;
const mine = s => !s.co && !s.rail && !s.air && !s.heli && !s.port;
export const teaching = () => on, lessonStep = () => on ? i : -1, lessonTowns = () => [A, B];
// Dvojice měst, mezi kterými se staví nejsnáz: blízko, bez vody a bez kopců na přímé cestě.
export function easyPair() {
  const l = state.towns.filter(t => !t.castle); let best = null, top = 1e9;
  for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) {
    const p = l[a], q = l[b], d = Math.abs(p.x - q.x) + Math.abs(p.y - q.y), gap = d - p.r - q.r; if (gap < 3 || d > 60 || d > top) continue;
    for (const turn of [0, 1]) { let s = d, h = null; for (let k = 0; k <= d; k++) { const dx = Math.abs(p.x - q.x), dy = d - dx, u = turn ? Math.max(0, k - dy) : Math.min(k, dx), v = turn ? Math.min(k, dy) : Math.max(0, k - dx), x = p.x + Math.sign(q.x - p.x) * u, y = p.y + Math.sign(q.y - p.y) * v, c = state.hgt[y][x]; if (state.map[y][x] === T.WATER) s += 12; if (state.rail[y][x]) s += 4; if (state.bld[y][x] && !state.road[y][x]) s += 6; if (h !== null) s += Math.abs(c - h) * 3; h = c; } if (s < top) { top = s; best = [p, q]; } }
  }
  return best;
}
function linked() { const k = state.day + ':' + state.money; if (k === memo) return joined; memo = k; const a = roadBy(A.x, A.y), b = roadBy(B.x, B.y); return joined = !!(a && b && bfs(a.x, a.y, (x, y) => x === b.x && y === b.y, false)); }
const stopIn = t => state.stations.find(s => mine(s) && s.kind === 'pax' && townOfStop(s) === t);
const depot = () => state.depots.find(d => mine(d) && reach(d)), buses = () => state.trucks.filter(k => !k.co && !k.fun && isPax(k) && k.type !== 'train' && !k.air && !k.heli && !k.ship);
let dk = '', dv = false; function reach(d) { const k = d.x + ',' + d.y + memo; if (k === dk) return dv; dk = k; const b = roadBy(A.x, A.y); return dv = !!b && !!bfs(d.x, d.y, (x, y) => x === b.x && y === b.y, false); }
const seen = q => !!q && q.offsetWidth > 0, $ = q => document.querySelector(q), word = (id, re) => { const p = el(id); return p && p.offsetWidth ? [...p.querySelectorAll('button')].find(b => re.test(b.textContent) && b.offsetWidth) : null; };
// Kam klepnout, když se má použít nástroj k ze skupiny Silnice: skupina → nástroj → nic (pracuje se na mapě) → potvrzení náhledu.
const tool = k => seen($('#pOk')) ? [$('#pOk')] : state.mode === k ? [] : groupOpen() === 'roads' ? [$('#subtools button[data-k="' + k + '"]')] : [$('#tools button[data-g="roads"]')];
// Řádek autobusu v okně nákupu, dokud žádný autobus vybraný není.
const busRow = () => { const l = [...document.querySelectorAll('#nv .nvrow')].filter(r => /autobus/i.test(r.textContent)); return l.some(r => r.classList.contains('sel')) ? null : l[0]; };
const sendB = () => word('bp', /Vyslat/) || word('tp', /Poslat na cestu/);
const both = () => [{ icon: '🚌', what: 'silnice', a: spot(A), b: spot(B), d: Math.abs(A.x - B.x) + Math.abs(A.y - B.y) }], spot = t => ({ x: t.x, y: t.y, name: t.name });
const STEPS = [
  { text: () => 'Prstem posuň mapu, dvěma prsty ji přibliž.', done: () => Math.hypot(S3.rig.gx - from.x, S3.rig.gz - from.z) > 24 || Math.abs(S3.rig.gd / from.d - 1) > 0.15 },
  { text: () => state.mode === 'road' ? 'Táhni prstem silnici z města <b>' + A.name + '</b> do města <b>' + B.name + '</b>. Klidně po částech.' : groupOpen() === 'roads' ? 'Vyber nástroj <b>Silnice</b>.' : 'Vlevo otevři <b>Silnice</b>.', done: linked, mark: () => tool('road'), show: () => both() },
  { text: () => state.mode === 'stPax' ? 'Klepni na silnici ve městě <b>' + A.name + '</b> a potvrď ✓.' : 'Teď <b>Osobní zastávka</b>.', done: () => !!stopIn(A), mark: () => tool('stPax'), show: () => [{ icon: '🚏', what: '', a: spot(A) }] },
  { text: () => 'Stejnou zastávku postav ve městě <b>' + B.name + '</b>.', done: () => !!stopIn(B), mark: () => tool('stPax'), show: () => [{ icon: '🚏', what: '', a: spot(B) }] },
  { text: () => state.mode !== 'depot' && state.depots.some(mine) ? 'Depo není u silnice. Doveď mu ji k vratům, nebo postav druhé <b>vedle silnice</b>.' : state.mode === 'depot' ? 'Klepni na trávu <b>vedle silnice</b> a potvrď ✓.' : 'Autobus potřebuje <b>Depo</b>.', done: () => !!depot(), mark: () => tool('depot') },
  { text: () => seen(el('nv')) ? 'Vyber <b>autobus</b> a dej <b>Postavit</b>.' : word('bp', /Nové vozidlo/) ? 'Dej <b>Nové vozidlo</b>.' : 'Klepni na <b>depo</b>.', done: () => buses().length > 0, mark: () => seen(el('nv')) ? [busRow() || word('nv', /^Postavit/)] : [word('bp', /Nové vozidlo/)], show: () => { const d = depot(); return d && [{ icon: '🏠', what: '', a: { x: d.x, y: d.y, name: 'Depo' } }]; } },
  { text: () => seen(el('tp')) || sendB() ? 'Trasa se vyplnila sama. Pošli autobus <b>na cestu</b>.' : 'Klepni na <b>depo</b>, kde autobus stojí.', done: () => buses().some(k => k.out), mark: () => [sendB()] },
  { text: () => seen(el('nv')) ? 'Zavři okno nákupu.' : state.paused ? 'Pusť hru tlačítkem nahoře.' : 'Teď počkej, až dojede. ×1 nahoře hru zrychlí.', done: () => buses().some(k => k.earned > 0), mark: () => [seen(el('nv')) ? word('nv', /^✕$/) : state.paused ? el('pz') : el('sp')] },
];
export const LESSONS = STEPS.length;
function paint(html) { if (box.firstChild.innerHTML !== html) box.firstChild.innerHTML = html; }
function mark(l) { l = l.filter(Boolean); if (l.length === marked.length && l.every((q, k) => q === marked[k] && q.classList.contains('vyon'))) return; for (const q of marked) q.classList.remove('vyon'); for (const q of l) { q.classList.add('vyon'); if (q.closest('#nv .nvlist')) q.scrollIntoView({ block: 'nearest' }); } marked = l; }
function enter(k) { i = k; const s = STEPS[i]; hideRoute(); const l = s && s.show && s.show(); if (l) showRoute('Výuka', l); }
export function startLesson() {
  const p = easyPair(); if (!p) return false; [A, B] = p; const r = S3.rig; memo = dk = ''; joined = false;
  if (!box) { box = document.createElement('div'); box.id = 'vy'; const t = document.createElement('div'), x = document.createElement('button'); x.textContent = '✕'; x.setAttribute('aria-label', 'Ukončit výuku'); x.onclick = stopLesson; box.append(t, x); document.body.append(box); box.firstChild.onclick = () => { const s = STEPS[i], l = s && s.show && s.show(); if (l) showRoute('Výuka', l); }; }
  on = true; document.body.classList.add('vyuka'); r.follow = null; r.look((A.x + B.x) / 2, (A.y + B.y) / 2, 420); from = { x: r.gx, z: r.gz, d: r.gd }; enter(0); box.hidden = false; lessonTick(true); return true;
}
export function stopLesson() { on = false; i = -1; document.body.classList.remove('vyuka'); mark([]); hideRoute(); if (box) box.hidden = true; }
// Čtyřikrát za sekundu (main.js): hotový krok pustí další, splněné dřív přeskočí.
let t = 0; export function lessonTick(now) {
  if (!on || !now && (t = (t + 1) % 5)) return; if (!state.towns.includes(A)) return stopLesson(); const busy = !el('ov').hidden || riding() || !el('storyN').hidden; box.style.visibility = busy ? 'hidden' : ''; if (busy) return mark([]);
  if (i < STEPS.length && STEPS[i].done()) { let k = i + 1; while (k < STEPS.length && STEPS[k].done()) k++; if (k < STEPS.length) enter(k); else { i = k; mark([]); hideRoute(); paint('<b>🎉 První peníze!</b> Stejně vozíš i uhlí: nákladní zastávka u dolu, druhá u elektrárny.'); return; } }
  if (i >= STEPS.length) return; const s = STEPS[i]; paint('<b>' + (i + 1) + '/' + STEPS.length + '</b> ' + s.text()); mark(s.mark ? s.mark() : []);
}
