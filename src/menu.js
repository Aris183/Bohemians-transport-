// Hlavní menu, pauza (☰), výběr pozice pro ukládání a načítání, Nastavení.
import { state } from './state.js';
import { settings, saveSettings, applySettings } from './settings.js';
import { resize } from './renderer.js';
import { INFLATION, RUNNING, TERRAINS, MAP_SIZES, DEFAULT_SIZE, TOWN_COUNTS, LOAN } from './config.js';
import { syncPrices, borrow } from './economy.js';
import { fireSaleValue, fireSale } from './trucks.js';
import { saveGame, slotInfo, SLOTS } from './saves.js';
import { formatDate } from './interface.js';
import { syncTrains3d, trains3dState } from './train3d.js';
import { CHANGELOG, GAME_VERSION } from './changelog.js';
import { applyVolume, sfx } from './sound.js';
import { openNews } from './newspaper.js';
import { openHelp } from './help.js';
import { isTestWorld, seasonName, jumpSeason, jumpWeather } from './testworld.js';

const el = id => document.getElementById(id);
const h = (tag, html, cls) => { const e = document.createElement(tag); if (html !== undefined) e.innerHTML = html; if (cls) e.className = cls; return e; };
let handlers, context = 'main';   // context: 'main' (hlavní menu) nebo 'pause' (☰ ve hře)

// Vykreslí obrazovku menu: nadpis, volitelný text a tlačítka [text, funkce, vypnuto?].
function show(title, items, note) {
  const menu = el('menu'), panel = h('div', '', 'panel'), old = menu.firstChild, keep = old && old.dataset.title === title ? [menu.scrollTop, old.scrollTop] : [0, 0];   // přepnutí volby na stejné obrazovce neodskočí nahoru
  panel.dataset.title = title; menu.replaceChildren();
  panel.appendChild(h('h1', title));
  if (note) panel.appendChild(h('div', note, 'note'));
  items.forEach(([text, fn, disabled]) => {
    const b = h('button', text); if (disabled) b.disabled = true;
    b.addEventListener('click', fn); panel.appendChild(b);
  });
  menu.appendChild(panel); menu.style.display = 'flex'; [menu.scrollTop, panel.scrollTop] = keep;
}

export function hideMenu() { el('menu').style.display = 'none'; }
export function initMenu(h2) { handlers = h2; showMain(); }

export function showMain() {
  context = 'main';
  show('Bohemian Transport', [['Nová hra', () => showNewGame()], ['Nahrát hru', () => showLoad()], ['❓ Nápověda', () => openHelp()], ['Nastavení', showSettings]], 'verze ' + GAME_VERSION);
}
// Nová hra: volby se přepínají klepnutím (jako v Nastavení), pak Začít.
const newGame = { size: DEFAULT_SIZE, terrain: 'hills', towns: 'mid' };
const TEST_YEARS = [1918, 1930, 1950, 1970, 1990, 2005, 2020];   // rok začátku Testovacího světa (běžná hra začíná vždy v START_YEAR)
let testYear = TEST_YEARS[0];
const next = (list, v) => list[(list.indexOf(v) + 1) % list.length];
function showNewGame() {
  const terrains = Object.keys(TERRAINS);
  show('Nová hra', [
    ['Velikost mapy: ' + newGame.size + ' × ' + newGame.size, () => { newGame.size = next(MAP_SIZES, newGame.size); showNewGame(); }],
    ['Krajina: ' + TERRAINS[newGame.terrain].name, () => { newGame.terrain = next(terrains, newGame.terrain); showNewGame(); }],
    ['Města: ' + TOWN_COUNTS[newGame.towns].name + (newGame.towns === 'none' ? '' : ' (asi ' + Math.round(TOWN_COUNTS[newGame.towns].n * newGame.size * newGame.size / 4096) + ')'), () => { newGame.towns = next(Object.keys(TOWN_COUNTS), newGame.towns); showNewGame(); }],
    ['▶ Začít', () => handlers.onNew({ ...newGame })],
    ['📅 Rok pro test: ' + testYear, () => { testYear = next(TEST_YEARS, testYear); showNewGame(); }],
    ['🧪 Testovací svět (vývoj)', () => handlers.onNew({ test: true, year: testYear })],
    window.BT_LAB ? BACK_HOME : ['🚂 Test 3D', () => { location.href = new URL('../lab/', import.meta.url).href; }],   // adresa podle umístění tohoto souboru, ne podle otevřené stránky (z lab/ by vedla na lab/lab/ = 404)
    ['Zpět', state.bankrupt ? showBankrupt : showMain],
  ], 'Klepnutím na volbu ji přepneš. Větší mapa má víc lesních těžeb, pil a měst. Test 3D běží samostatně: hotová mapa, v depu jen vozidla s 3D modelem a vlastní uložené hry; tuhle hru nijak neovlivní. Testovací svět je malá mapa se vším postaveným pro rychlé ověření (ne pro hraní).');
}
// Bankrot: firma je moc dlouho v mínusu. Zachránit ji může půjčka v bance, a když je půjčka vyčerpaná, nouzový výprodej vozidel (jen když by to pomohlo).
// Nepomůže-li nic, hra končí.
export function showBankrupt(note) {
  context = 'main';
  const items = [], room = Math.max(0, LOAN.max - state.loan), after = state.money + room, fire = fireSaleValue();
  const rescue = msg => { state.bankrupt = false; state.redMonths = 0; state.paused = false; hideMenu(); state.notice = msg; state.hudDirty = true; };
  if (room >= LOAN.step) items.push(['🏦 Půjčit si v bance ' + LOAN.step + ' Kč', () => { borrow(); state.money >= 0 ? rescue('Banka půjčila a firma je zpátky v plusu (' + state.money + ' Kč).') : showBankrupt('Půjčka nestačila, stále chybí ' + (-state.money) + ' Kč.'); }]);
  if (room < LOAN.step && state.trucks.length && state.money + fire >= 0)
    items.push(['🚚 Nouzově prodat všechna vozidla (+' + fire + ' Kč)', () => { const msg = fireSale(); state.money >= 0 ? rescue(msg + ' Firma je zpátky v plusu, ale bez vozidel.') : showBankrupt(msg); }]);
  items.push(['Nová hra', () => showNewGame()], ['Nahrát hru', () => showLoad()]);
  const hint = room < LOAN.step ? (items.length > 2 ? 'Půjčka je vyčerpaná, ale prodej vozidel firmu zachrání.' : 'Půjčka je vyčerpaná a prodej vozidel by firmu nezachránil.') :
    after >= 0 ? 'Půjčka by firmu mohla zachránit.' : 'I s plnou půjčkou zůstane firma v mínusu (' + after + ' Kč); dál zkus prodat vozidla.';
  show('Bankrot', items, (note ? note + '<br>' : '') + 'Firma byla příliš dlouho v mínusu (' + state.money + ' Kč).<br>' + hint + '<br>Datum: ' + formatDate(state.day));
}
const BACK_HOME = ['← Zpět do běžné hry', () => { location.href = new URL('../', import.meta.url).href; }];   // jen v Testu 3D
export function showPause() {
  context = 'pause';
  show('Pozastaveno', [['Pokračovat', () => { hideMenu(); state.paused = false; }], ['Uložit hru', () => showSave()], ['Nahrát hru', () => showLoad()], ['❓ Nápověda', () => openHelp()], ['📰 Archiv novin', () => openNews()], ['Nastavení', showSettings], window.BT_LAB ? BACK_HOME : ['Hlavní menu', showMain]]);
}
const back = () => (context === 'pause' ? showPause() : showMain());

function slotText(i) {
  const s = slotInfo(i);
  return 'Pozice ' + i + ' – ' + (s.empty ? 'prázdná' : s.old ? 'stará hra, nejde nahrát' : formatDate(s.day, s.startYear) + ' · ' + s.money + ' Kč' + (s.size ? ' · ' + s.size + '×' + s.size : ''));
}
function showLoad(note) {
  const items = [];
  for (let i = 1; i <= SLOTS; i++) items.push([slotText(i), () => { const msg = handlers.onLoad(i); if (msg) showLoad(msg); }, slotInfo(i).empty || slotInfo(i).old]);
  items.push(['Zpět', back]);
  show('Nahrát hru', items, note);
}
function showSave(note, sure) {   // sure = pozice se starou hrou, kterou už hráč klepnutím potvrdil
  const items = [];
  for (let i = 1; i <= SLOTS; i++) items.push([slotText(i), () => showSave(slotInfo(i).old && sure !== i ? 'V pozici ' + i + ' je hra ze starší verze. Nahrát nejde, ale uložením ji <b>nenávratně přepíšeš</b>. Klepni znovu pro potvrzení.' : saveGame(i) ? 'Uloženo do pozice ' + i + '.' : 'Uložení se nepodařilo (prohlížeč zakázal úložiště).', i)]);
  items.push(['Zpět', back]);
  show('Uložit hru', items, note);
}
const INFL_NEXT = { off: 'low', low: 'mid', mid: 'high', high: 'off' };   // přepínání inflace
const COSTS_NEXT = { low: 'medium', medium: 'high', high: 'low' };   // přepínání výše provozních nákladů
const NEWS_NAME = { full: 'vždy ukázat', notice: 'jen malé upozornění', off: 'vypnuto' }, NEWS_NEXT = { full: 'notice', notice: 'off', off: 'full' };   // noviny na Nový rok
const QUALITY_NAME = { low: 'nízká (nejrychlejší)', medium: 'střední', high: 'vysoká' }, QUALITY_NEXT = { low: 'medium', medium: 'high', high: 'low' };
function showSettings() {
  const toggle = key => () => { settings[key] = !settings[key]; saveSettings(); applySettings(); showSettings(); };
  show('Nastavení', [
    ['Nápověda: ' + (settings.hints ? 'zapnuta' : 'vypnuta'), toggle('hints')],
    ['Tlačítka: ' + (settings.bigButtons ? 'velká' : 'normální'), toggle('bigButtons')],
    ['Zvuk: ' + (settings.sound === false ? 'vypnut' : 'zapnut'), () => { settings.sound = settings.sound === false; saveSettings(); applyVolume(); showSettings(); }],
    ['Hlasitost: ' + (settings.volume ?? 60) + ' %', () => { settings.volume = ((settings.volume ?? 60) + 20) % 120 > 100 ? 0 : ((settings.volume ?? 60) + 20) % 120; saveSettings(); applyVolume(); showSettings(); sfx('coin'); }],
    ['Kvalita grafiky: ' + QUALITY_NAME[settings.quality || 'medium'], () => { settings.quality = QUALITY_NEXT[settings.quality || 'medium']; saveSettings(); resize(); showSettings(); }],
    ...(window.BT_LAB ? [] : [['Vlaky: ' + trains3dState(), () => { settings.trains3d = settings.trains3d === false; saveSettings(); syncTrains3d(); showSettings(); }]]),
    ['Roční období: ' + (settings.seasons === false ? 'vypnuto' : 'zapnuto'), () => { settings.seasons = settings.seasons === false; saveSettings(); state.redraw = true; showSettings(); }],
    ['Počasí na obrazovce: ' + (settings.weather === false ? 'vypnuto' : 'zapnuto'), () => { settings.weather = settings.weather === false; saveSettings(); state.redraw = true; showSettings(); }],
    ...(isTestWorld() ? [['🧪 Skočit na: ' + seasonName(), () => { jumpSeason(); showSettings(); }], ['🧪 Skočit na déšť', () => { jumpWeather(false); showSettings(); }], ['🧪 Skočit na sněžení', () => { jumpWeather(true); showSettings(); }]] : []),   // jen Testovací svět
    ['Celá obrazovka: ' + (settings.fullscreen ? 'zapnuta' : 'vypnuta'), toggle('fullscreen')],
    ['Ukazatel FPS: ' + (settings.fps ? 'zapnut' : 'vypnut'), toggle('fps')],
    ['Noviny: ' + (NEWS_NAME[settings.news] || NEWS_NAME.notice), () => { settings.news = NEWS_NEXT[settings.news] || 'off'; saveSettings(); showSettings(); }],
    ['Provozní náklady: ' + (RUNNING[settings.costs] || RUNNING.medium).name, () => { settings.costs = COSTS_NEXT[settings.costs] || 'high'; saveSettings(); showSettings(); }],
    ['Inflace cen: ' + (INFLATION[settings.inflation] || INFLATION.mid).name, () => { settings.inflation = INFL_NEXT[settings.inflation] || 'high'; saveSettings(); syncPrices(); showSettings(); }],
    ['Co je nového (seznam změn)', showChangelog],
    ['Zpět', back],
  ], costsNote());
}
// Seznam změn: nejnovější nahoře.
function showChangelog() {
  const html = CHANGELOG.map(e => '<h2>v' + e.v + ' – ' + e.name + (e.d ? ' <small>(' + e.d + ')</small>' : '') + '</h2><ul>' + e.items.map(i => '<li>' + i + '</li>').join('') + '</ul>').join('');
  show('Co je nového', [['Zpět', showSettings]], '<div class="note">Aktuální verze: ' + GAME_VERSION + '</div><div class="log">' + html + '</div>');
}
// Co přesně znamená zvolená výše provozních nákladů.
function costsNote() {
  const r = RUNNING[settings.costs] || RUNNING.medium;
  return 'Provozní náklady (měsíčně): auto ' + r.truck + ' Kč' + (r.perTile ? ' + ' + r.perTile + ' Kč za ujeté pole' : '') +
    ', silnice ' + (r.road ? r.road + ' Kč za 10 polí' : 'zdarma') + '. Ceny provozu platí pro rok 1930; inflace zvedá ceny, provoz i výdělky o ' + Math.round((INFLATION[settings.inflation] || INFLATION.mid).rate * 100) + ' % ročně.';
}
