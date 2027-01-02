// Spuštění hry: propojí menu, simulaci, grafiku a ovládání.
import { czk } from './currency.js';
import { loadReal, isRealKind } from './cesko.js';
import { buildTestWorld, TEST_SIZE } from './testworld.js';
import { cabOpen, openCab } from './cabview.js';
import { gateBroken } from './crossing.js';
import { initSound, soundTick } from './sound.js';
import { initMusic } from './music.js';
import { initDrag } from './drag.js';
import { state, resetGame } from './state.js';
import { generateWorld } from './generation.js';
import { centerCamera, lookAt, cam } from './camera.js';
import { initRenderer, draw } from './renderer.js';
import { initControls } from './controls.js';
import { initUI, say, sayHint, refreshHud, refreshButtons, refreshPanels, syncUI, openInfo, openPanel, openMenu } from './interface.js';
import { startGhost, describeTile, commitLine, planBridge, lineTiles, fields, GAP_NOTE } from './buildings.js';
import { update } from './gameLoop.js';
import { openHelp, closeHelp, helpOpen } from './help.js';
import { syncTrains3d } from './train3d.js';
import { newsYear } from './newspaper.js';
import { settings, loadSettings, applySettings } from './settings.js';
import { initPhone, goFull, fullButton } from './phone.js';
import { initIntro } from './intro.js';
import { initMenu, showPause, hideMenu, showBankrupt } from './menu.js';
import { initSeeThrough } from './seethrough.js';
import { loadGame, loadText, saveGame } from './saves.js';
import { syncPrices } from './economy.js';
import { startLevel } from './difficulty.js';
import { initRivals } from './rivals.js';
import { vehName } from './trucks.js';
import { N, TW, TH, setMapSize } from './config.js';
import { initMinimap } from './minimap.js';
import { raiseCorner, commitLevel, corners } from './terraform.js';

loadSettings(); applySettings(); initSound(); initMusic();
initPhone({ game: () => document.getElementById('menu').style.display === 'none' || !!(document.querySelector('#menu [data-title="Pozastaveno"]')) });
const canvas = document.getElementById('c');
generateWorld();   // mapa, která je vidět za hlavním menu
centerCamera(window.innerWidth, window.innerHeight);
initRenderer(canvas);
initUI({   // co panely potřebují od 2D mapy (3D svět předává své funkce v lab/world3d/ops.js)
  find: (x, y) => { cam.x = innerWidth / 2 - (x - y) * TW / 2 * cam.z; cam.y = innerHeight / 2 - ((x + y) * TH / 2 + TH / 2) * cam.z; },
  show: lookAt,
  ride: k => k.heli || k.ship ? null : ['👁 Z kabiny', () => { state.truckSel = null; refreshPanels(); openCab(k); }],
});
initMinimap(); initDrag();

function enterGame() {
  syncPrices(); centerCamera(window.innerWidth, window.innerHeight);
  syncUI(); hideMenu(); state.paused = false; rotPaused = false; state.redraw = true; goFull(); syncTrains3d(); syncRotate();
}
// Pod výzvou „Otoč telefon na šířku“ hra stojí; po otočení (nebo „Hrát i na výšku“) jede dál, pokud ji mezitím nezastavilo něco jiného (menu, nápověda, noviny).
let rotPaused = false;
function syncRotate() {
  const covered = getComputedStyle(document.getElementById('rotate')).display !== 'none';
  if (covered && !state.paused) { state.paused = true; rotPaused = true; } else if (!covered && rotPaused) { rotPaused = false; state.paused = false; }
}
matchMedia('(orientation: portrait)').addEventListener('change', syncRotate);
// opts = { size, terrain, towns, industry, water } z obrazovky Nová hra
export function startNew(opts) {
  if (isRealKind(opts.terrain) && !opts.ready) { loadReal(opts.terrain).then(() => startNew({ ...opts, ready: true }), () => { state.notice = 'Skutečnou mapu se nepodařilo stáhnout. Zkontroluj připojení a zkus to znovu.'; }); return; }
  if (opts.test) { setMapSize(TEST_SIZE); resetGame(); if (opts.year) state.startYear = opts.year; generateWorld(7, 'flat', 'none'); buildTestWorld(); enterGame(); cam.z = 0.5; cam.x = window.innerWidth / 2 - (40 - 40) * 16 * cam.z; cam.y = window.innerHeight / 2 - (40 + 40) * 8 * cam.z; state.redraw = true; return; }   // testovací svět (vývoj)
  setMapSize(opts.size); resetGame(); if (opts.year) state.startYear = opts.year; generateWorld(undefined, opts.terrain, opts.towns, opts.industry, opts.water); startLevel(opts.diff); enterGame(); initRivals(opts.rivals, opts.sabotage !== '0'); state.newsYear = state.startYear;
}
function startLoad(slot, text) { const msg = text !== undefined ? loadText(text) : loadGame(slot); if (msg) return msg; enterGame(); return null; }

const plain = !location.search && !window.BT_LAB;   // hra otevřená obyčejným odkazem, ne návrat ze 3D světa
initMenu({ onNew: startNew, onLoad: startLoad });
document.getElementById('mn').addEventListener('click', () => {
  state.paused = true; state.ghost = null; state.mode = null;
  refreshButtons(); refreshPanels(); showPause();
});
initSeeThrough(say);
document.getElementById('i').addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (!g) return; const [x, y] = g.dataset.go.split(',').map(Number); lookAt(x, y); if (state.hole[y][x]) openPanel('hole', { x, y }); state.redraw = true; });   // zpráva s místem na mapě
document.getElementById('hb').addEventListener('click', () => { if (helpOpen()) closeHelp(); else openHelp(openMenu()); });   // nápověda k právě otevřené nabídce
initIntro(plain, syncRotate); if (!window.BT_LAB) fullButton(b => document.getElementById('menu').after(b));

// Klepnutí na pole: podle zvoleného nástroje se staví, bourá, nebo se jen vypíšou informace.
// (silnice, mosty a bourání jdou přes tažení čáry, viz handleLine)
function handleTap(t) {
  const m = state.mode;
  if (m === 'raise' || m === 'lower') say(raiseCorner(t, t.corner || 0, m === 'raise' ? 1 : -1));
  else if (m) say(startGhost(m, t));
  else if (state.bld[t.y][t.x]) openInfo(state.org[t.y][t.x]);   // klepnutí na budovu otevře panel s údaji
  else if (gateBroken(t.x, t.y)) openPanel('hole', t);   // přejezd se zničenými závorami: stejný panel s opravou
  else if (state.hole[t.y][t.x]) { openPanel('hole', t); say(describeTile(t)); }   // výmol: panel s opravou
  else { state.infoSel = null; state.holeSel = null; say(describeTile(t)); }
  refreshButtons(); refreshPanels();
}
// Klepnutí na auto otevře panel s trasou.
function handleTruck(k) {
  state.mode = null; state.ghost = null; openPanel('truck', k);
  refreshButtons();
  sayHint('<b>' + vehName(k) + '</b>: v panelu nahoře nastav, odkud a kam jezdí.');
}
// Čára (silnice, buldozer): po puštění prstu se postaví celá; při tažení se v hlášce ukazuje cena.
// Most: po puštění prstu se otevře výběr typu mostu (nebo se ukáže, proč tu most nejde).
function handleLine(mode, a, b, corner) {
  if (mode === 'bridge' || mode === 'railBridge') {
    const bp = planBridge(lineTiles(a, b), mode === 'railBridge');
    if (bp.ok) { openPanel('bridge', bp); sayHint('Vyber typ mostu v panelu nahoře.'); }
    else { if (state.bridgePlan) openPanel(null); say(bp.msg); }
    return;
  }
  say(mode === 'level' ? commitLevel(a, b) : commitLine(mode, a, b, corner)); refreshButtons(); refreshPanels();
}
const LINE_NAME = { road: 'Silnice', rail: 'Koleje', bridge: 'Most', railBridge: 'Žel. most', railStation: 'Nádraží', tunnel: 'Tunel', railTunnel: 'Železniční tunel', bulldoze: 'Bourání', plant: 'Výsadba stromů', dig: 'Rozšíření vody', fill: 'Zasypání vody', tower: 'Vodojem', signal: 'Semafor', wire: 'Trolej', mag: 'Maglev', pline: 'Vedení' };
let lastPreview = '';
function handlePreview(plan, mode) {
  const bad = plan.tiles.length - plan.ok, bp = plan.bridge, tp = plan.terra, tn = plan.tunnel, sp = plan.station;
  const txt = plan.mode === 'wire' || plan.mode === 'mag' || plan.mode === 'pline' || plan.mode === 'signal' ? plan.msg : plan.mode === 'tower' ? (plan.ok ? '<b>Vodojem:</b> ' + plan.cost + ' ' + czk() + '. Pusť prst a postaví se.' : plan.msg) : tp ? (tp.ok ? '<b>Srovnat</b> ' + plan.tiles.length + ' polí na výšku ' + plan.height + ': ' + corners(tp.changes.length) + ', ' + tp.cost + ' ' + czk() + '. Pusť prst a srovná se.' : tp.msg) : sp ? (sp.ok ? '<b>Nádraží:</b> ' + fields(sp.len) + ' (vejde se lokomotiva a ' + (sp.len - 1) + ' vagónů)' + (sp.fresh ? ', na ' + fields(sp.fresh) + ' bez kolejí se položí i kolej' : '') + '. Pusť prst a postaví se.' + sp.info : sp.msg) : tn ? (tn.ok ? '<b>' + LINE_NAME[mode] + ':</b> ' + fields(tn.len) + ', ' + tn.cost + ' ' + czk() + ', kopec zůstane, jaký je' + '. Pusť prst a postaví se.' : tn.msg) : bp ? (bp.ok ? '<b>Most</b> přes ' + fields(bp.len) + ' vody. Pusť prst a vyber typ mostu.' : bp.msg) : '<b>' + (plan.corner ? plan.curve ? 'Koleje s obloukem' : 'Koleje s ostrou zatáčkou' : LINE_NAME[mode]) + ':</b> ' + plan.tiles.length + ' polí, ' + (plan.cost < 0 ? 'výkup železa +' + (-plan.cost) : plan.cost) + ' ' + czk() + (bad ? ' · ' + bad + ' polí nejde (červeně)' : '') + '. ' + (plan.hill ? plan.hill[0].toUpperCase() + plan.hill.slice(1) + '. ' : '') + (plan.steep ? plan.msg + ' ' : '') + (plan.gap ? GAP_NOTE[mode] : 'Pusť prst a postaví se.');
  if (txt !== lastPreview) { lastPreview = txt; say(txt); }
}
// Kreslení: žádost o překreslení se sloučí na jedno kreslení na snímek obrazovky (tah prstem posílá víc událostí než snímků).
// Mapa za hlavním menu se poprvé nakreslí až potom, co je menu vidět (na slabém telefonu trvá i přes dvě vteřiny a menu na ni dřív čekalo).
let queued = true, skip = 0;
requestAnimationFrame(() => setTimeout(() => { queued = false; requestDraw(); }));
// Ukazatel FPS (zapíná se v Nastavení): kolik snímků za vteřinu se nakreslilo a kolik ms průměrně trvalo jedno kreslení.
let fpsFrames = 0, fpsMs = 0, fpsStart = performance.now();
function countFrame(cost) {
  fpsFrames++; fpsMs += cost;
  const t = performance.now();
  if (t - fpsStart < 1000) return;
  if (settings.fps) document.getElementById('fps').textContent = Math.round(fpsFrames * 1000 / (t - fpsStart)) + ' FPS · ' + (fpsMs / fpsFrames).toFixed(1) + ' ms';
  fpsFrames = 0; fpsMs = 0; fpsStart = t;
}
function doDraw() {
  queued = false; state.redraw = false;
  if (cabOpen()) return;   // v pohledu z kabiny se mapa nekreslí
  const t0 = performance.now(); const more = draw();
  const cost = performance.now() - t0; skip = cost > 40 ? 2 : cost > 25 ? 1 : 0;
  countFrame(cost);
  if (more) requestDraw();   // mezipaměť se po změně přiblížení ještě dokresluje
}
function requestDraw() { if (!queued) { queued = true; requestAnimationFrame(doDraw); } }
initControls(canvas, { onTap: handleTap, onTruck: handleTruck, onLine: handleLine, onPreview: handlePreview, redraw: requestDraw });

// Hlavní smyčka: simulace (jen když není menu) -> rozhraní -> kreslení.
// Za běhu se animace (voda, kouř, auta) překreslují každý snímek (v nízké kvalitě jen každý druhý);
// na pomalém zařízení se kreslení samo zřídí (přeskakuje snímky), aby simulace neběžela pomalu.
let tick = 0;
setInterval(() => {
  tick++; soundTick(0.05);
  if (!state.paused) update();
  if (state.autosave) { state.autosave = false; if (settings.autosave !== false && N !== TEST_SIZE && !saveGame('auto')) state.notice = 'Automatické uložení se nepodařilo, úložiště prohlížeče je plné nebo zakázané.'; }   // Testovací svět se neukládá, přepsal by rozehranou hru
  if (state.newsYear) {   // Nový rok: noviny; novoroční hlášku dole pak není třeba opakovat
    if (newsYear(state.newsYear) && state.notice) state.notice = state.notice.split('<br>').filter(s => !s.startsWith('📰')).join('<br>') || null;
    state.newsYear = null;
  }
  if (state.notice) { say(state.notice); state.notice = null; }   // varování ze simulace (např. firma v mínusu)
  if (state.bankrupt && !state.paused) {   // bankrot: hra se zastaví a ukáže se obrazovka konce hry
    state.paused = true; state.ghost = null; state.mode = null; openPanel(null); refreshButtons(); showBankrupt();
  }
  if (state.hudDirty) { refreshHud(); state.hudDirty = false; }
  if (skip > 0) { skip--; return; }
  if (state.redraw) requestDraw();
  else if (!state.paused && (settings.quality !== 'low' || tick % 2 === 0)) requestDraw();
}, 50);
