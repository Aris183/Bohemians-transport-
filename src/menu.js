// Hlavní menu, pauza (☰), výběr pozice pro ukládání a načítání, Nastavení.
import { state } from './state.js';
import { settings, saveSettings, applySettings } from './settings.js';
import { resize } from './renderer.js';
import { RUNNING, TERRAINS } from './config.js';
import { saveGame, slotInfo, SLOTS } from './saves.js';
import { formatDate } from './interface.js';

const el = id => document.getElementById(id);
const h = (tag, html, cls) => { const e = document.createElement(tag); if (html !== undefined) e.innerHTML = html; if (cls) e.className = cls; return e; };
let handlers, context = 'main';   // context: 'main' (hlavní menu) nebo 'pause' (☰ ve hře)

// Vykreslí obrazovku menu: nadpis, volitelný text a tlačítka [text, funkce, vypnuto?].
function show(title, items, note) {
  const menu = el('menu'), panel = h('div', '', 'panel');
  menu.replaceChildren();
  panel.appendChild(h('h1', title));
  if (note) panel.appendChild(h('div', note, 'note'));
  items.forEach(([text, fn, disabled]) => {
    const b = h('button', text); if (disabled) b.disabled = true;
    b.addEventListener('click', fn); panel.appendChild(b);
  });
  menu.appendChild(panel); menu.style.display = 'flex';
}

export function hideMenu() { el('menu').style.display = 'none'; }
export function initMenu(h2) { handlers = h2; showMain(); }

export function showMain() {
  context = 'main';
  show('Bohemian Transport', [['Nová hra', () => showNewGame()], ['Nahrát hru', () => showLoad()], ['Nastavení', showSettings]]);
}
// Nová hra: výběr krajiny (rovina, mírné kopce, hory).
function showNewGame() {
  const items = Object.keys(TERRAINS).map(k => [TERRAINS[k].name, () => handlers.onNew(k)]);
  items.push(['Zpět', state.bankrupt ? showBankrupt : showMain]);
  show('Nová hra', items, 'Vyber krajinu. Na kopcích se silnice musí víc vyhýbat svahům.');
}
// Konec hry po bankrotu: jen nová hra nebo nahrání uložené.
export function showBankrupt() {
  context = 'main';
  show('Bankrot', [['Nová hra', () => showNewGame()], ['Nahrát hru', () => showLoad()]],
    'Firma byla příliš dlouho v mínusu a zkrachovala.<br>Datum: ' + formatDate(state.day));
}
export function showPause() {
  context = 'pause';
  show('Pozastaveno', [['Pokračovat', () => { hideMenu(); state.paused = false; }], ['Uložit hru', () => showSave()], ['Nahrát hru', () => showLoad()], ['Nastavení', showSettings], ['Hlavní menu', showMain]]);
}
const back = () => (context === 'pause' ? showPause() : showMain());

function slotText(i) {
  const s = slotInfo(i);
  return 'Pozice ' + i + ' – ' + (s.empty ? 'prázdná' : formatDate(s.day) + ' · ' + s.money + ' Kč');
}
function showLoad(note) {
  const items = [];
  for (let i = 1; i <= SLOTS; i++) items.push([slotText(i), () => { const msg = handlers.onLoad(i); if (msg) showLoad(msg); }, slotInfo(i).empty]);
  items.push(['Zpět', back]);
  show('Nahrát hru', items, note);
}
function showSave(note) {
  const items = [];
  for (let i = 1; i <= SLOTS; i++) items.push([slotText(i), () => showSave(saveGame(i) ? 'Uloženo do pozice ' + i + '.' : 'Uložení se nepodařilo (prohlížeč zakázal úložiště).')]);
  items.push(['Zpět', back]);
  show('Uložit hru', items, note);
}
const COSTS_NEXT = { low: 'medium', medium: 'high', high: 'low' };   // přepínání výše provozních nákladů
const QUALITY_NAME = { low: 'nízká (nejrychlejší)', medium: 'střední', high: 'vysoká' }, QUALITY_NEXT = { low: 'medium', medium: 'high', high: 'low' };
function showSettings() {
  const toggle = key => () => { settings[key] = !settings[key]; saveSettings(); applySettings(); showSettings(); };
  show('Nastavení', [
    ['Nápověda: ' + (settings.hints ? 'zapnuta' : 'vypnuta'), toggle('hints')],
    ['Tlačítka: ' + (settings.bigButtons ? 'velká' : 'normální'), toggle('bigButtons')],
    ['Kvalita grafiky: ' + QUALITY_NAME[settings.quality || 'medium'], () => { settings.quality = QUALITY_NEXT[settings.quality || 'medium']; saveSettings(); resize(); showSettings(); }],
    ['Celá obrazovka: ' + (settings.fullscreen ? 'zapnuta' : 'vypnuta'), toggle('fullscreen')],
    ['Ukazatel FPS: ' + (settings.fps ? 'zapnut' : 'vypnut'), toggle('fps')],
    ['Provozní náklady: ' + (RUNNING[settings.costs] || RUNNING.medium).name, () => { settings.costs = COSTS_NEXT[settings.costs] || 'high'; saveSettings(); showSettings(); }],
    ['Zpět', back],
  ], costsNote());
}
// Co přesně znamená zvolená výše provozních nákladů.
function costsNote() {
  const r = RUNNING[settings.costs] || RUNNING.medium;
  return 'Provozní náklady (měsíčně): auto ' + r.truck + ' Kč' + (r.perTile ? ' + ' + r.perTile + ' Kč za ujeté pole' : '') +
    ', silnice ' + (r.road ? r.road + ' Kč za 10 polí' : 'zdarma') + '.';
}
