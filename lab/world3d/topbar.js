// Horní lišta 3D světa: ☰ | datum a počasí | pauza | rychlost | peníze | vozidla | společnost | mapa | ostatní. Tady jsou tlačítka navíc proti 2D mapě; okna samotná kreslí src/interface.js.
import { state } from '../../src/state.js';
import { openView, viewOpen } from '../../src/interface.js';
import { rivalsOn } from '../../src/rivals.js';
import { paintDirector, faceKey } from '../../src/director.js';
import { closePanels } from './ops.js';
import { pickTool, openGroup } from './build.js';
import { openWeather } from './weatherwin.js';

const el = id => document.getElementById(id), PAUSE = 3, NAMES = ['×1', '×2', '×4'];
let last = 0, shown = '', face = '';   // last = rychlost, na kterou se po pauze vrátí
export const stopped = () => state.speedIndex === PAUSE;
export function togglePause() { if (stopped()) state.speedIndex = last; else { last = Math.min(2, state.speedIndex); state.speedIndex = PAUSE; } showSpeed(); }
// Rychlost přepíná jen ×1, ×2 a ×4; při pauze hru zase rozjede.
export function nextSpeed() { if (stopped()) state.speedIndex = last; else state.speedIndex = (state.speedIndex + 1) % PAUSE; showSpeed(); }
function showSpeed() {
  const p = stopped(), i = p ? last : Math.min(2, state.speedIndex); if (!p) last = i; const k = p + '|' + i; if (k === shown) return; shown = k;
  const b = el('pz'); b.textContent = p ? '▶' : '⏸'; b.classList.toggle('held', p); b.setAttribute('aria-label', p ? 'Pokračovat' : 'Pauza'); b.setAttribute('aria-pressed', p); el('sp').textContent = NAMES[i]; el('sp').setAttribute('aria-label', 'Rychlost ' + NAMES[i]);
}
const view = key => () => { const was = viewOpen() === key; openGroup(null); pickTool(null); closePanels(); if (!was) openView(key); };
export function initTopbar() {
  const on = (id, fn) => { el(id).onclick = () => { el(id).blur(); fn(); }; };
  on('pz', togglePause); on('vehB', view('cars')); on('firmB', view('firm')); on('d', () => { closePanels(); openWeather(); }); showSpeed();
}
export const openMore = () => { const v = viewOpen(), key = v === 'rivals' || v === 'news' ? v : rivalsOn() ? 'rivals' : 'news'; view(key)(); };
// Po kroku simulace: rychlost mohlo změnit i řízení vozidla nebo nahraná hra; portrét se překreslí, když se změní vzhled nebo barva firmy.
export function topTick() {
  showSpeed(); const f = faceKey(); if (f !== face) { face = f; el('firmB').replaceChildren(paintDirector(document.createElement('canvas'), 34)); }
  const v = viewOpen(); for (const [id, key] of [['vehB', 'cars'], ['firmB', 'firm'], ['m', 'money']]) { const b = el(id); if (b.classList.contains('open') !== (v === key)) b.classList.toggle('open', v === key); }
}
