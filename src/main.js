// Spuštění hry: propojí simulaci, grafiku a ovládání.
import { state } from './state.js';
import { generateWorld } from './generation.js';
import { centerCamera } from './camera.js';
import { initRenderer, draw } from './renderer.js';
import { initControls } from './controls.js';
import { initUI, say, refreshHud, refreshButtons, refreshPanels } from './interface.js';
import { tryRoad, startGhost, demolish, describeTile } from './buildings.js';
import { update } from './gameLoop.js';

generateWorld();   // nová náhodná mapa i s lesní těžbou a pilou
const canvas = document.getElementById('c');
centerCamera(window.innerWidth, window.innerHeight);
initRenderer(canvas);
initUI();

// Klepnutí na pole: podle zvoleného nástroje se staví, bourá, nebo se jen vypíšou informace.
function handleTap(t) {
  const m = state.mode;
  if (m === 'bulldoze') say(demolish(t));
  else if (m === 'road') say(tryRoad(t));
  else if (m) say(startGhost(m, t));
  else say(describeTile(t));
  refreshButtons(); refreshPanels();
}
// Klepnutí na auto otevře panel s trasou.
function handleTruck(k) {
  state.mode = null; state.ghost = null; state.truckSel = k;
  refreshButtons(); refreshPanels();
  say('Auto ' + k.id + ': v panelu nahoře nastav, odkud a kam jezdí.');
}
initControls(canvas, { onTap: handleTap, onTruck: handleTruck, redraw: draw });

// Hlavní smyčka: simulace -> rozhraní -> kreslení.
setInterval(() => {
  update();
  if (state.hudDirty) { refreshHud(); state.hudDirty = false; }
  if (state.redraw || state.trucks.length || state.pops.length) { draw(); state.redraw = false; }
}, 50);
