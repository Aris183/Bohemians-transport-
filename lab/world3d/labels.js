// Popisky podniků přímo ve 3D krajině: z dálky jen ikona, zblízka i jméno, sklad a jestli má podnik zastávku. Vybrané filtrem svítí, ostatní jsou malé a ztlumené (mapdata.js).
// Levné na výkon: rozvržení (co se vejde a nepřekrývá) se počítá nejvýš 5× za vteřinu, každý snímek se jen posunou nejvýš MAX popisků.
import { S3, project } from './main.js';
import { nameTags } from './ui.js';
import { M, groundY } from './land.js';
import { covered, controls } from './screen.js';
import { seeOf } from '../../src/seethrough.js';
import { CARGO } from '../../src/config.js';
import { industryName } from '../../src/names2.js';
import { plants, role, filter, activeCargo, goods, stock, served, kindIcon, kindCol } from './mapdata.js';

const MAX = 40, FULL = 470, ICON_W = 34, ICON_H = 40, DIM = 22;   // počet popisků; do kolika metrů od kamery je celý popisek; rozměry v px
const box = document.createElement('div'), pen = document.createElement('canvas').getContext('2d'), widths = new Map(), P = { x: 0, y: 0, z: 0 }; box.id = 'plants';
let shown = new Map(), last = -1e9, textAt = 0;   // podnik (záznam ve hře) → { e, p, h, w, bh, full, x, y }
const wide = t => { let w = widths.get(t); if (!w) { pen.font = '600 13px system-ui, sans-serif'; widths.set(t, w = pen.measureText(t).width); if (widths.size > 500) widths.clear(); } return w; };

function text(p) {   // druhý řádek: sklad (u vybraného zboží jen to) a zastávka
  const c = activeCargo(), g = goods(p), q = c && role(p) !== 'dim' ? [c] : (g.out.length ? g.out : g.need).map(o => o.c), items = q.map(k => stock(p, k) === undefined ? '' : CARGO[k].name + ' ' + Math.floor(stock(p, k))).filter(Boolean).slice(0, 2);
  return [items.join(', '), served(p)];
}
const clear = () => { for (const r of shown.values()) r.e.remove(); shown.clear(); };
export function hideLabels() { if (shown.size) clear(); }
export function relabel() { last = -1e9; for (const r of shown.values()) r.text = null; }   // po změně filtru hned znovu

function layout(now) {
  const rig = S3.rig, cam = rig.cam.position, far = Math.max(1100, rig.d * 2.6), list = [], taken = [], fresh = now - textAt > 1000; if (fresh) textAt = now;
  for (const p of plants()) {
    const X = p.x * M, Z = p.y * M, d = Math.hypot(X - cam.x, Z - cam.z, cam.y), how = role(p); if (d > (how === 'dim' ? far * 0.6 : far)) continue; const h = groundY(p.x, p.y) + 15; project(X, h, Z, P); if (P.z >= 1 || P.x < 0 || P.x > rig.w || P.y < 50 || P.y > rig.h + 10) continue;
    const old = shown.get(p.m); list.push({ p, h, x: P.x, y: P.y, d, how, old, rank: d * (old ? 0.8 : 1) + (how === 'dim' ? 1e5 : 0) });
  }
  for (const g of nameTags()) if (g.on) taken.push([g.x, g.y - 1, g.x + g.w, g.y + 23]);
  taken.push(...controls()); const free = (x, y, w, h) => { const l = x - w / 2 - 2, r = x + w / 2 + 2, t = y - h - 2, b = y + 2; for (const q of taken) if (l < q[2] && r > q[0] && t < q[3] && b > q[1]) return false; taken.push([l, t, r, b]); return true; };
  const next = new Map(); list.sort((a, b) => a.rank - b.rank);
  for (const q of list) {
    if (next.size >= MAX) break; const dim = q.how === 'dim'; let full = !dim && q.d < FULL * (q.old && q.old.full ? 1.1 : 1), w = dim ? DIM : ICON_W, bh = dim ? DIM + 4 : ICON_H, info = null;
    if (full) { info = q.old && q.old.text && !fresh ? q.old.text : text(q.p); w = ICON_W + 16 + Math.max(wide(industryName(q.p.m)), wide(info[0]) * 0.93 + (info[1] ? 28 : 84)); if (!free(q.x, q.y, w, bh)) { full = false; w = ICON_W; } } if (!full && !free(q.x, q.y, w, bh)) continue;
    const r = q.old || { e: box.appendChild(document.createElement('div')), html: '' }; r.p = q.p; r.h = q.h; r.w = w; r.bh = bh; r.full = full; r.text = info; next.set(q.p.m, r);
    const cls = 'pl ' + q.how + (full ? ' big3' : ''), html = '<i>' + kindIcon(q.p.key) + '</i>' + (full ? '<span><b>' + industryName(q.p.m) + '</b><small>' + info[0] + (info[1] ? ' <em>✓ 🚏</em>' : ' <u>bez zastávky</u>') + '</small></span>' : '');
    if (r.html !== html) { r.html = html; r.e.innerHTML = html; } if (r.e.className !== cls) r.e.className = cls; if (!q.old) r.e.style.setProperty('--c', kindCol(q.p.key));
  }
  for (const [m, r] of shown) if (!next.has(m)) r.e.remove(); shown = next;
}
export function labelsFrame(t) {
  if (!filter().labels || seeOf('labels') === 2) return hideLabels(); if (t - last > 200) { last = t; layout(t); }
  for (const r of shown.values()) { project(r.p.x * M, r.h, r.p.y * M, P); const x = Math.round(P.x), y = Math.round(P.y), hid = covered(x - r.w / 2 - 8, y - r.bh - 7, x + r.w / 2 + 8, y); if (hid !== r.hid) { r.hid = hid; r.e.style.visibility = hid ? 'hidden' : ''; } if (x !== r.x || y !== r.y) { r.x = x; r.y = y; r.e.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)'; } }
}
// Podnik, na jehož popisek hráč klepl (klepnutí jde skrz popisky na krajinu, aby nebránily posouvání).
export function labelAt(px, py) { if (seeOf('labels')) return null; for (const r of shown.values()) if (!r.hid && Math.abs(px - r.x) <= r.w / 2 + 3 && py <= r.y + 3 && py >= r.y - r.bh - 3) return r.p.m; return null; }
export const labelBoxes = () => [...shown.values()].map(r => [r.x - r.w / 2 - 2, r.y - r.bh - 2, r.x + r.w / 2 + 2, r.y + 2]);   // kde právě jsou, aby se jim názvy zastávek vyhnuly (stoplabels.js)
export function initLabels() { document.getElementById('names').after(box); }
