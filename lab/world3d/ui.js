// Rozhraní 3D světa: tlačítka kamery, popis pole, hláška, jména měst a okno se zprávou nebo volbami. Nabídka ☰ je v menu3.js.
import { damTags } from './floodzone.js';
import { B } from '../../src/config.js';
import { state } from '../../src/state.js';
import { S3, project } from './main.js';
import { HQ_TOP } from '../../src/hqart.js';
import { rivalHqs } from '../../src/rivalbuild.js';
import { M, groundY } from './land.js';
import { netChanged } from './ops.js';
import { covered } from './screen.js';
import { solid } from './seekind.js';
import { castles } from '../../src/sights.js';
import { asPlace } from '../../src/castles.js';

export const el = id => document.getElementById(id);
let hintT = 0;

// ---------- výška staveb pro klepnutí ----------
const TALL = { [B.HOUSE]: 7, [B.DEPOT]: 6, [B.RDEPOT]: 7, [B.SHED]: 8, [B.TOWER]: 16, [B.WIND]: 40, [B.POWER]: 14, [B.NUCLEAR]: 20, [B.SMELTER]: 10, [B.MILL]: 13, [B.HOPYARD]: 7, [B.BREWERY]: 14, [B.VINEYARD]: 3, [B.SANDPIT]: 1, [B.FACTORY]: 9, [B.AIRPORT]: 1, [B.AIRPORT_L]: 1, [B.PORT]: 6, [B.YARD]: 8, [B.STOP]: 0.6, [B.RSTOP]: 0.6, [B.PLAZA]: 0.2, [B.SIGHT]: 14 };
export const tall = (x, y) => { const b = state.bld[y][x]; if (b === B.HELIPORT) return state.org[y][x].y === y ? 5 : 0.4; if (b === B.HQ) { const o = state.org[y][x]; return HQ_TOP[([state.firm.hq, ...rivalHqs()].find(q => q && q.x === o.x && q.y === o.y) || { lv: 1 }).lv - 1]; } return b ? TALL[b] ?? 5 : 0; };
export const height = (x, y) => { const b = state.bld[y][x]; return b && solid(b) ? tall(x, y) : 0; };   // skrz průhlednou nebo skrytou stavbu míří prst na zem
// Klepnutí na holé pole: krátký popis. Stavby a vozidla mají panely hry (ops.js).
export function showTile(t, text) {
  const box = el('info'); if (box.hidden && !t) return; box.hidden = !t; if (t) box.innerHTML = '<h3>Pole ' + t.x + ', ' + t.y + '</h3><button class="x" data-a="x" aria-label="Zavřít">✕</button><div>' + text + '</div>';
}
// Po stavbě, změně výběru nebo nahrání hry: peníze, datum a otevřený panel hned (jinak je srovnává opsTick).
export function refresh(now) { if (now) netChanged(); state.hudDirty = true; }
// ---------- jména měst ----------
let tags = [], nBox = 0; const BOX = new Float32Array(600);   // obsazená místa: menší město ustoupí většímu
const P = { x: 0, y: 0, z: 0 };
export const nameTags = () => tags;   // jménům měst se vyhýbají popisky podniků (labels.js)
export function names(again) {
  if (again) { el('names').textContent = ''; tags = [...state.towns, ...castles().map(asPlace), ...damTags()].sort((a, b) => b.pop - a.pop).map(t => { const e = document.createElement('div'); e.textContent = (t.castle ? '🏰 ' : t.dam ? '🌊 ' : '') + t.name; el('names').append(e); return { t, e, w: e.offsetWidth, on: true, x: 0, y: 0 }; }); }
  const far = Math.max(900, S3.rig.d * 2.6), c = S3.rig.cam.position; nBox = 0; for (const g of tags) { const X = (g.t.x + 0.5) * M, Z = (g.t.y + 0.5) * M; project(X, groundY(g.t.x, g.t.y) + 26, Z, P); let on = P.z < 1 && P.x > -60 && P.x < S3.rig.w + 60 && P.y > 10 && P.y < S3.rig.h && Math.hypot(X - c.x, Z - c.z) < far && S3.rig.d > 60; if (on) { const l = P.x - g.w / 2, t = P.y - 22; if (covered(l, t, l + g.w, t + 21)) on = false; for (let i = 0; i < nBox; i += 3) if (l < BOX[i + 1] && l + g.w > BOX[i] && Math.abs(t - BOX[i + 2]) < 25) { on = false; break; } if (on && nBox < 594) { BOX[nBox] = l; BOX[nBox + 1] = l + g.w; BOX[nBox + 2] = t; nBox += 3; } } if (on !== g.on) { g.on = on; g.e.style.display = on ? '' : 'none'; } if (!on) continue; const x = Math.round(P.x - g.w / 2), y = Math.round(P.y - 22); if (x !== g.x || y !== g.y) { g.x = x; g.y = y; g.e.style.transform = 'translate(' + x + 'px,' + y + 'px)'; } }
}
// Hláška dole. Text je z hry (smí mít značky <b>), nikdy od hráče.
export const inWorld = t => t.replaceAll('Infrastruktura', 'Energie');   // tak se ta nabídka jmenuje ve 3D
export function hint(t, s = 6) { const e = el('hint'); e.innerHTML = inWorld(t); e.className = t ? '' : 'off'; if (s >= 9 && t) { const x = document.createElement('button'); x.className = 'x'; x.textContent = '✕'; x.setAttribute('aria-label', 'Zavřít'); x.onclick = v => { v.stopPropagation(); hint(''); }; e.append(x); } clearTimeout(hintT); hintT = setTimeout(() => { e.className = 'off'; }, s * 1000); }

// ---------- okno s nabídkou (obsah je v menu3.js) ----------
export function open(title, note, body) { const o = el('ov'), was = !o.hidden && o.firstChild, top = was && was.dataset.t === title ? was.scrollTop : 0; o.textContent = ''; const w = document.createElement('div'); w.className = 'win'; w.dataset.t = title; w.innerHTML = '<h2>' + title + '</h2>' + (note ? '<p>' + note + '</p>' : ''); body(w); o.append(w); o.hidden = false; w.scrollTop = top; }   // přepnutí volby na stejné obrazovce neodskočí nahoru
export const close = () => { el('ov').hidden = true; };
export const closeWindow = close, message = (title, text, items) => open(title, text, w => list(w, [...items, ['🚂 Nová hra', () => { location.href = '../?nova'; }], ['📂 Uložené hry', () => { location.href = '../?hry'; }]]));   // okno se zprávou a volbami (bankrot)
export function list(w, items) { const d = document.createElement('div'); d.className = 'list'; items.forEach(([t, fn, off, main]) => { const b = document.createElement('button'); b.textContent = t; b.disabled = !!off; if (main) b.className = 'main'; b.onclick = fn; d.append(b); }); w.append(d); }
// Bez WebGL: srozumitelná zpráva a cesta zpět.
export function noWebGL(why) {
  el('busy').className = 'off'; for (const i of ['top', 'ctl', 'tools', 'subtools', 'hint', 'info']) el(i).style.display = 'none';
  open('3D svět tady nejde spustit', (why || 'Tenhle prohlížeč nebo telefon neumí 3D kreslení (WebGL 2), nebo ho má vypnuté.') + '<br>Hrát můžeš i tak: na <b>záložní 2D mapě</b> je stejná hra, jen nakreslená ploše. Pomoci může i novější Chrome nebo Firefox, nebo zavřít ostatní karty.', w => list(w, [['🗺️ Záložní 2D mapa', () => { location.href = '../?2d'; }, false, true], ['Zkusit znovu', () => location.reload()], ['🏠 Hlavní menu', () => { location.href = '../'; }]]));
}
export function initUI() {
  const r = S3.rig, on = (id, fn) => { el(id).onclick = fn; }; on('home', () => r.home()); on('rl', () => r.turn(-Math.PI / 4)); on('rr', () => r.turn(Math.PI / 4)); on('tiltU', () => { r.gtilt += 0.2; r.limit(); }); on('tiltD', () => { r.gtilt -= 0.2; r.limit(); }); on('zi', () => r.zoom(0.7)); on('zo', () => r.zoom(1 / 0.7));
  el('info').onclick = e => { if (e.target.dataset.a === 'x') showTile(null); };
}
