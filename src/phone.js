// Hra na telefonu (společné pro hlavní menu, 2D mapu i 3D svět): vypne nabídky prohlížeče nad textem, drží celou obrazovku a nenechá zhasnout displej.
import { settings } from './settings.js';
import { state } from './state.js';

const typing = t => !!(t && t.closest && t.closest('input, textarea, [contenteditable="true"]')), quiet = fn => { try { const p = fn(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* prohlížeč to neumí nebo nedovolí, hra běží i bez toho */ } };

// ---------- nabídky prohlížeče: výběr textu, podržení prstu, hledání klepnutím, překlad ----------
// Hledání klepnutím (Touch to Search) spouští Chrome na obyčejném textu, který jde vybrat a na nic nereaguje. Proto platí naráz: text nejde vybrat (user-select v main.css), stránka je označená jako prvek k ovládání (tabindex)
// a podržení prstu i výběr se ruší i tady. Překlad vypínají značky translate="no" a notranslate v HTML.
function noPopups() {
  document.body.tabIndex = -1;
  for (const t of ['contextmenu', 'selectstart', 'dragstart']) document.addEventListener(t, e => { if (!typing(e.target)) e.preventDefault(); }, { capture: true });
}

// ---------- celá obrazovka ----------
// Prohlížeč ji povolí jen po dotyku a při přechodu na jinou stránku (menu → 3D svět) nebo tlačítkem Zpět ji zruší. Proto se při každém dotyku zkontroluje a obnoví. Ze zástupce na ploše (manifest) běží hra bez lišty sama.
const installed = () => matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement;
export function goFull() {
  const e = document.documentElement; if (!settings.fullscreen || !e.requestFullscreen || document.fullscreenElement || installed()) return;
  quiet(() => e.requestFullscreen({ navigationUI: 'hide' }).then(() => quiet(() => screen.orientation.lock('landscape'))));
}
export function setFull(on) { settings.fullscreen = on; if (on) goFull(); else if (document.fullscreenElement) quiet(() => document.exitFullscreen()); }
function keepFull() {
  // tlačítka až při click (volba „Celá obrazovka“ se tím stihne přepnout), krajina a táhnutí už při zvednutí prstu
  addEventListener('pointerup', e => { if (e.pointerType === 'touch' && !typing(e.target) && !(e.target.closest && e.target.closest('button, a'))) goFull(); });
  addEventListener('click', e => { if (e.pointerType === 'touch' && !typing(e.target)) goFull(); });
}

// ---------- displej nezhasne ----------
// Zámek platí, dokud hra běží; v pauze (i pod nabídkou ☰) ještě dvě minuty, v hlavním menu vůbec. Při odchodu ze stránky ho prohlížeč zruší sám, po návratu se vezme znovu.
const PAUSE_MS = 120000; let lock = null, asking = false, played = -1e9, retry = 0, inGame = () => false;
export const awake = { get on() { return !!lock; }, check };   // pro testy
function check() {
  if (!navigator.wakeLock) return; const t = performance.now(); if (inGame() && !state.paused && state.speedIndex !== 3) played = t; const want = settings.awake !== false && !document.hidden && inGame() && t - played < PAUSE_MS;
  if (!want) { if (lock) { const l = lock; lock = null; quiet(() => l.release()); } return; } if (lock || asking || t < retry) return;
  asking = true; navigator.wakeLock.request('screen').then(l => { lock = l; asking = false; l.addEventListener('release', () => { if (lock === l) lock = null; }); check(); }, () => { asking = false; retry = performance.now() + 20000; });   // např. šetřič baterie: zkusí se to za chvíli znovu
}

// ---------- přidání na plochu ----------
let offer = null; export const canInstall = () => !!offer;
export function install() { const o = offer; offer = null; if (o) quiet(() => o.prompt()); }

// game() = hráč je ve hře (ne v hlavním menu); full = hlídat celou obrazovku.
export function initPhone({ game, full = true }) {
  noPopups(); if (full) keepFull(); inGame = game; setInterval(check, 2000); document.addEventListener('visibilitychange', () => { retry = 0; check(); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });   // nabídku neukazuje prohlížeč přes hru, je v Nastavení
}
