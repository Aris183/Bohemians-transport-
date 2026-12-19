// Spuštění hry: propojí menu, simulaci, grafiku a ovládání.
import { state, resetGame } from './state.js';
import { generateWorld } from './generation.js';
import { centerCamera } from './camera.js';
import { initRenderer, draw } from './renderer.js';
import { initControls } from './controls.js';
import { initUI, say, sayHint, refreshHud, refreshButtons, refreshPanels, syncUI, openInfo } from './interface.js';
import { tryRoad, tryBridge, startGhost, demolish, describeTile } from './buildings.js';
import { update } from './gameLoop.js';
import { settings, loadSettings, applySettings } from './settings.js';
import { initMenu, showPause, hideMenu } from './menu.js';
import { loadGame } from './saves.js';

loadSettings(); applySettings();
const canvas = document.getElementById('c');
generateWorld();   // mapa, která je vidět za hlavním menu
centerCamera(window.innerWidth, window.innerHeight);
initRenderer(canvas);
initUI();

// Zkusí celou obrazovku a zamknout šířku (Android to povolí jen po klepnutí hráče).
function tryFullscreen() {
  if (!settings.fullscreen) return;
  try {
    const de = document.documentElement;
    if (de.requestFullscreen && !document.fullscreenElement) {
      de.requestFullscreen().then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* nepodporováno */ } }).catch(() => {});
    }
  } catch (e) { /* nevadí, hra běží i bez toho */ }
}
function enterGame() {
  centerCamera(window.innerWidth, window.innerHeight);
  syncUI(); hideMenu(); state.paused = false; state.redraw = true; tryFullscreen();
}
function startNew() { resetGame(); generateWorld(); enterGame(); }
function startLoad(slot) { const msg = loadGame(slot); if (msg) return msg; enterGame(); return null; }

initMenu({ onNew: startNew, onLoad: startLoad });
document.getElementById('mn').addEventListener('click', () => {
  state.paused = true; state.ghost = null; state.mode = null;
  refreshButtons(); refreshPanels(); showPause();
});
document.getElementById('rp').addEventListener('click', () => document.documentElement.classList.add('portrait-ok'));

// Klepnutí na pole: podle zvoleného nástroje se staví, bourá, nebo se jen vypíšou informace.
function handleTap(t) {
  const m = state.mode;
  if (m === 'bulldoze') say(demolish(t));
  else if (m === 'road') say(tryRoad(t));
  else if (m === 'bridge') say(tryBridge(t));
  else if (m) say(startGhost(m, t));
  else if (state.bld[t.y][t.x]) openInfo(state.org[t.y][t.x]);   // klepnutí na budovu otevře panel s údaji
  else { state.infoSel = null; say(describeTile(t)); }
  refreshButtons(); refreshPanels();
}
// Klepnutí na auto otevře panel s trasou.
function handleTruck(k) {
  state.mode = null; state.ghost = null; state.infoSel = null; state.truckSel = k;
  refreshButtons(); refreshPanels();
  sayHint('Auto ' + k.id + ': v panelu nahoře nastav, odkud a kam jezdí.');
}
initControls(canvas, { onTap: handleTap, onTruck: handleTruck, redraw: draw });

// Hlavní smyčka: simulace (jen když není menu) -> rozhraní -> kreslení.
setInterval(() => {
  if (!state.paused) update();
  if (state.hudDirty) { refreshHud(); state.hudDirty = false; }
  if (state.redraw || state.trucks.length || state.pops.length) { draw(); state.redraw = false; }
}, 50);
