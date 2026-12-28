// Názvy zastávek hráče ve 3D krajině: zblízka a ze střední dálky, z větší výšky ne, ať nezahltí obraz. Proužek vlevo má barvu firmy; konkurence na mapě vlastní zastávky nemá.
// Stejně levné jako popisky podniků (labels.js): rozvržení nejvýš 5× za vteřinu, každý snímek se jen posune nejvýš MAX popisků.
import { state } from '../../src/state.js';
import { settings } from '../../src/settings.js';
import { seeOf } from '../../src/seethrough.js';
import { firmColor } from '../../src/hq.js';
import { coColor } from '../../src/rivalbuild.js';
import { stW, stH } from '../../src/world.js';
import { S3, project } from './main.js';
import { nameTags } from './ui.js';
import { labelBoxes } from './labels.js';
import { M, groundY } from './land.js';
import { covered, controls } from './screen.js';

const MAX = 24, FAR = 430, H = 24, box = document.createElement('div'), P = { x: 0, y: 0, z: 0 }; box.id = 'stops';   // počet popisků; do kolika metrů od kamery; výška v px
const wide = new Map();   // text → šířka v px: popisek, který se kvůli místu neukáže, se kvůli změření nezakládá pořád znovu
let shown = new Map(), last = -1e9, color = '';   // zastávka → { e, x, y, w, X, Z, h }
const iconOf = s => s.port ? '⚓' : s.heli ? '🚁' : s.air ? '✈️' : s.rail ? '🚉' : '🚏';
export const stopNamesOn = () => settings.stopNames !== false && seeOf('labels') < 2 && seeOf('stations') < 2;
function layout() {
  const cam = S3.rig.cam.position, rig = S3.rig, list = [], taken = [...controls(), ...labelBoxes()], next = new Map(), c = firmColor(); if (c !== color) box.style.setProperty('--f', color = c);
  for (const g of nameTags()) if (g.on) taken.push([g.x, g.y - 1, g.x + g.w, g.y + 23]);
  for (const s of state.stations) {
    const X = (s.x + stW(s) / 2) * M, Z = (s.y + stH(s) / 2) * M, d = Math.hypot(X - cam.x, Z - cam.z, cam.y), old = shown.get(s); if (d > FAR * (old ? 1.08 : 1)) continue;   // chvilku podrží, ať na hranici nebliká
    const h = groundY(s.x + stW(s) / 2, s.y + stH(s) / 2) + (s.rail || s.air || s.heli || s.port ? 8 : 5); project(X, h, Z, P); if (P.z < 1 && P.x > 0 && P.x < rig.w && P.y > 40 && P.y < rig.h + 10) list.push({ s, X, Z, h, x: P.x, y: P.y, rank: d * (old ? 0.8 : 1) });
  }
  list.sort((a, b) => a.rank - b.rank);
  for (const q of list) {
    if (next.size >= MAX) break; let r = shown.get(q.s); const html = iconOf(q.s) + ' ' + q.s.name, make = () => ({ e: box.appendChild(document.createElement('div')), html: '' }); let w = wide.get(html);
    if (!w) { r = r || make(); r.e.textContent = r.html = html; w = r.e.offsetWidth; if (wide.size > 2000) wide.clear(); if (w) wide.set(html, w); }
    const b = [q.x - w / 2 - 2, q.y - H - 4, q.x + w / 2 + 2, q.y]; if (taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1])) { if (r && !shown.has(q.s)) r.e.remove(); continue; } taken.push(b);
    r = r || make(); r.w = w; if (r.html !== html) r.e.textContent = r.html = html; const own = coColor(q.s.co) || ''; if (own !== r.own) { r.own = own; own ? r.e.style.setProperty('--f', own) : r.e.style.removeProperty('--f'); } r.X = q.X; r.Z = q.Z; r.h = q.h; next.set(q.s, r);
  }
  for (const [s, r] of shown) if (!next.has(s)) r.e.remove(); shown = next;
}
export function stopLabelsFrame(t) {
  if (!stopNamesOn()) return hideStopLabels(); if (t - last > 200) { last = t; layout(); }
  for (const r of shown.values()) { project(r.X, r.h, r.Z, P); const x = Math.round(P.x), y = Math.round(P.y), hid = covered(x - r.w / 2, y - H - 2, x + r.w / 2, y); if (hid !== r.hid) { r.hid = hid; r.e.style.visibility = hid ? 'hidden' : ''; } if (x !== r.x || y !== r.y) { r.x = x; r.y = y; r.e.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)'; } }
}
export function hideStopLabels() { if (shown.size) { for (const r of shown.values()) r.e.remove(); shown.clear(); } last = -1e9; }
// Zastávka, na jejíž název hráč klepl (klepnutí jde skrz popisky na krajinu, aby nebránily posouvání).
export function stopLabelAt(px, py) { if (seeOf('labels')) return null; for (const [s, r] of shown) if (!r.hid && Math.abs(px - r.x) <= r.w / 2 + 2 && py <= r.y + 2 && py >= r.y - H - 2) return s; return null; }
export function initStopLabels() { document.getElementById('names').after(box); }
