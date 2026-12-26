// Úkoly starého výpravčího ve 3D světě: tlačítko 📖 vpravo nahoře a okno se seznamem. Pravidla a texty jsou v src/story.js.
import { state } from '../../src/state.js';
import { GUIDE, GREET, TASKS, storyOn, isDone, progress, firstLook, looked } from '../../src/story.js';
import { el, open, close } from './ui.js';
import { view } from './main.js';

let show = () => {}, sig = '';
const TITLE = '📖 Úkoly', num = n => n.toLocaleString('cs-CZ');
function body(w) {
  const box = document.createElement('div'); box.className = 'tasks';
  for (const t of TASKS) {
    const done = isDone(t), p = progress(t), at = t.place(), c = document.createElement('div'); c.className = 'task' + (done ? ' done' : '');
    c.innerHTML = '<b>' + (done ? '✅' : t.icon) + ' ' + t.name + '</b><p>' + (done ? t.after : t.ask()) + '</p>' + (done ? '' : '<i class="bar"><u style="width:' + Math.round(p.part * 100) + '%"></u></i><small>' + num(p.n) + ' z ' + num(p.need) + ' ' + p.unit + '</small>');
    if (!done && at) { const b = document.createElement('button'); b.textContent = '📍 Ukázat na mapě'; b.onclick = () => { close(); show(at.x + 0.5, at.y + 0.5); }; c.append(b); } box.append(c);
  }
  const x = document.createElement('button'); x.className = 'main'; x.textContent = '▶ Zpět do hry'; x.onclick = close; w.append(box, x);
}
export function openStory() { if (!storyOn()) return; looked(); sig = ''; open(TITLE, GUIDE + ': „' + GREET + '“', body); }
// Volá se po kroku hry: tlačítko je jen na skutečné mapě, tečka láká k prvnímu otevření. Otevřené okno se samo obnoví.
export function storyTick() {
  const on = storyOn() && view.ready, b = el('storyB'); if (b.hidden === on) b.hidden = !on; if (!on) return; b.classList.toggle('new', firstLook());
  const w = el('ov').firstChild; if (el('ov').hidden || !w || w.dataset.t !== TITLE) return; const s = TASKS.map(t => isDone(t) + ':' + progress(t).n).join(); if (s !== sig) { const first = !sig; sig = s; if (!first) openStory(), sig = s; }
}
export function initStory(see) { show = see; const b = document.createElement('button'); b.id = 'storyB'; b.hidden = true; b.textContent = '📖'; b.setAttribute('aria-label', 'Úkoly'); b.onclick = () => { b.blur(); openStory(); }; document.body.append(b); }
