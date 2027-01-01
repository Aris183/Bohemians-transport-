// Názorné „Ukázat“ na mapě: kamera se oddálí tak, aby byla vidět obě místa, u každého je popisek a mezi nimi šipka odkud kam. Zůstane, dokud ji hráč nezavře křížkem nebo nenasedne do kabiny.
// Volají ho úkoly, dotace a oznámení (story3.js) a zprávy s místem na mapě (ops.js). Řádek: { icon, what, a, b, d, n, need, any } (story.js, row), konec: { x, y, name }.
import { S3, project } from './main.js';
import { M, groundY } from './land.js';

const NS = 'http://www.w3.org/2000/svg', P = { x: 0, y: 0, z: 0 }, make = (tag, id) => { const e = document.createElement(tag); if (id) e.id = id; return e; };
let box = null, bar = null, svg = null, spots = [], lines = [], sig = '';
const up = s => Math.round(groundY(s.x, s.y)) + 4, at = s => { project((s.x + 0.5) * M, up(s), (s.y + 0.5) * M, P); return P; };
export const showing = () => !!box && !box.hidden;
export function hideRoute() { if (!showing()) return; box.hidden = bar.hidden = true; box.textContent = ''; spots = []; lines = []; }
// Kamera: střed mezi místy a taková dálka, aby se všechna vešla do volné části obrazovky. Zkouší se nanečisto, plynulý přejezd udělá kamera sama.
function frameAll(list) {
  const r = S3.rig, X = list.map(s => s.x + 0.5), Y = list.map(s => s.y + 0.5), cx = (Math.min(...X) + Math.max(...X)) / 2, cy = (Math.min(...Y) + Math.max(...Y)) / 2; r.follow = null; r.off = null;
  const was = [r.x, r.y, r.z, r.d, r.az, r.tilt], tilt = 52 * Math.PI / 180, wide = r.w > r.h; let d = list.length > 1 ? 150 : 170;
  for (let i = 0; i < 40; i++) { r.look(cx, cy, d, r.gaz, tilt, true); r.step(0); const fits = list.every(s => { const p = at(s); return p.z < 1 && p.x > (wide ? 150 : 70) && p.x < r.w - (wide ? 195 : 70) && p.y > (document.body.classList.contains('vyuka') ? 165 : 100) && p.y < r.h - 66; }); if (fits || d >= r.maxD) break; d *= 1.15; }
  [r.x, r.y, r.z, r.d, r.az, r.tilt] = was; r.look(cx, cy, d, r.gaz, tilt); r.step(0);
}
// title = nadpis lišty, legs = řádky odkud kam; řádek bez b je jedno místo.
export function showRoute(title, legs) {
  legs = legs.filter(l => l && l.a); if (!legs.length) return false;
  if (!box) { box = make('div', 'route'); bar = make('div', 'routeB'); document.body.append(box, bar); addEventListener('keydown', e => { if (e.key === 'Escape') hideRoute(); }); }
  box.textContent = ''; svg = document.createElementNS(NS, 'svg'); svg.innerHTML = '<defs><marker id="routeA" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffd23c"/></marker></defs>'; box.append(svg); spots = []; lines = [];
  const spot = s => { let q = spots.find(o => Math.abs(o.s.x - s.x) + Math.abs(o.s.y - s.y) < 1); if (!q) { const e = make('div'); e.className = 'spot'; e.textContent = s.name || 'Tady'; box.append(e); q = { s, e }; spots.push(q); } return q; };
  for (const l of legs) { const a = spot(l.a); a.e.classList.add('from'); if (!l.b) continue; const b = spot(l.b); b.e.classList.add('to'); const under = document.createElementNS(NS, 'path'), path = document.createElementNS(NS, 'path'); under.setAttribute('class', 'under'); path.setAttribute('marker-end', 'url(#routeA)'); svg.append(under, path); const tag = make('div'); tag.className = 'leg'; tag.textContent = l.icon; box.append(tag); lines.push({ a, b, under, path, tag }); }
  bar.textContent = ''; const t = make('button'), x = make('button'); t.innerHTML = '<b>' + title + '</b><small>' + legs.map(l => l.b ? l.icon + ' ' + l.what + (l.d ? ' · ' + l.d + ' polí' : '') : l.a.name || '').join(' &nbsp; ') + '</small>'; t.onclick = () => { t.blur(); frameAll(spots.map(q => q.s)); }; x.textContent = '✕'; x.className = 'x'; x.setAttribute('aria-label', 'Zavřít'); x.onclick = hideRoute; bar.append(t, x);
  box.hidden = bar.hidden = false; sig = ''; frameAll(spots.map(q => q.s)); return true;
}
export const showPlace = (x, y, name) => showRoute(name || 'Místo na mapě', [{ icon: '📍', what: '', a: { x, y, name: name || 'Tady' } }]);
// Každý snímek (ops.js): popisky a šipky drží na svých místech.
export function routeFrame(riding) {
  if (!showing()) return; if (riding) return hideRoute(); const r = S3.rig, put = (e, x, y) => { e.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)'; };
  for (const q of spots) { const p = at(q.s); q.x = p.x; q.y = p.y; q.on = p.z < 1; q.e.style.visibility = q.on ? '' : 'hidden'; put(q.e, q.x, q.y - 9); }
  const s = r.w + ',' + r.h; if (s !== sig) { sig = s; svg.setAttribute('viewBox', '0 0 ' + r.w + ' ' + r.h); }
  for (const l of lines) {
    const { a, b } = l, on = a.on && b.on; l.path.style.display = l.under.style.display = l.tag.style.display = on ? '' : 'none'; if (!on) continue;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, k = Math.min(60, len * 0.18), mx = (a.x + b.x) / 2 + dy / len * k * (dx < 0 ? -1 : 1), my = (a.y + b.y) / 2 - Math.abs(dx) / len * k, d = 'M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + 'Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1);
    l.path.setAttribute('d', d); l.under.setAttribute('d', d); put(l.tag, (a.x + b.x) / 4 + mx / 2, (a.y + b.y) / 4 + my / 2 + 13);
  }
}
