// Průhlednost podle OpenTTD: panel (tlačítko 🏠 na dolní liště nebo klávesa X). Horní řada zprůhlední druh věcí, spodní řada určí, že místo toho úplně zmizí.
// Jen vzhled: simulaci ani ukládání hry se netýká, volby jsou v Nastavení prohlížeče (settings.see). Kreslení se ptá funkce seeOf().
import { settings, saveSettings } from './settings.js';
import { state } from './state.js';

export const SEE_KINDS = [['labels', '🏷️', 'Popisky'], ['trees', '🌳', 'Stromy'], ['houses', '🏠', 'Domy'], ['industry', '🏭', 'Podniky'], ['stations', '🚉', 'Nádraží, zastávky a depa'], ['bridges', '🌉', 'Mosty'], ['power', '⚡', 'Trolej, vedení a zdroje proudu']];
const of = kind => { const s = settings.see || (settings.see = {}); return s[kind] || (s[kind] = { on: false, inv: false }); };
// 0 = normální, 1 = průhledné, 2 = skryté
export const seeOf = kind => { const s = settings.see && settings.see[kind]; return !s || !s.on ? 0 : s.inv ? 2 : 1; };
export const anySee = () => SEE_KINDS.some(([k]) => seeOf(k));

let panel, button, say = () => {};
const NAME = ['jsou normálně vidět', 'jsou průhledné', 'jsou skryté'];
function show() {
  button.classList.toggle('on', anySee());
  panel.querySelectorAll('[data-k]').forEach(b => { const s = of(b.dataset.k), on = b.dataset.row === 'inv' ? s.inv : s.on; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
function changed(msg) { saveSettings(); show(); state.redraw = true; if (msg) say(msg); }
// Klávesa X: vypne vše, nebo znovu zapne to, co bylo zapnuté naposledy (poprvé domy a stromy).
let last = ['houses', 'trees'];
export function toggleAll() {
  const on = SEE_KINDS.map(q => q[0]).filter(k => of(k).on);
  if (on.length) { last = on; on.forEach(k => { of(k).on = false; }); changed('Všechno je zase normálně vidět.'); } else { last.forEach(k => { of(k).on = true; }); changed('Průhlednost je zapnutá.'); }
}
export function initSeeThrough(sayFn) {
  say = sayFn; button = document.getElementById('see'); panel = document.createElement('div'); panel.id = 'sth';
  panel.innerHTML = '<div class="sh"><b>Průhlednost</b><button data-all>Vše zpět</button><button data-x aria-label="Zavřít">✕</button></div><div class="sg">' +
    SEE_KINDS.map(([k, icon, name]) => '<button data-k="' + k + '" data-row="on" title="' + name + '" aria-label="' + name + ' průhledné">' + icon + '</button>').join('') +
    SEE_KINDS.map(([k, , name]) => '<button data-k="' + k + '" data-row="inv" title="' + name + ': úplně skrýt" aria-label="' + name + ' skrýt">skrýt</button>').join('') + '</div>';
  document.body.appendChild(panel);
  button.addEventListener('click', () => { panel.classList.toggle('open'); });
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if ('x' in b.dataset) { panel.classList.remove('open'); return; }
    if ('all' in b.dataset) { SEE_KINDS.forEach(([k]) => { of(k).on = of(k).inv = false; }); changed('Všechno je zase normálně vidět.'); return; }
    const s = of(b.dataset.k); if (b.dataset.row === 'on') s.on = !s.on; else { s.inv = !s.inv; if (s.inv) s.on = true; }
    changed('<b>' + SEE_KINDS.find(q => q[0] === b.dataset.k)[2] + '</b> ' + NAME[seeOf(b.dataset.k)] + '.');
  });
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'x' && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || ''))) toggleAll(); });
  show();
}
