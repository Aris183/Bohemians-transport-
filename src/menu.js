// Hlavní menu, pauza (☰), výběr pozice pro ukládání a načítání, Nastavení.
import { state } from './state.js';
import { settings, saveSettings, applySettings } from './settings.js';
import { resize } from './renderer.js';
import { INFLATION, RUNNING, GROWTH_SPEED, TERRAINS, MAP_SIZES, DEFAULT_SIZE, TOWN_COUNTS, INDUSTRY_COUNTS, WATER_COUNTS, LOAN, START_YEAR } from './config.js';
import { syncPrices, borrow } from './economy.js';
import { fireSaleValue, fireSale } from './trucks.js';
import { saveGame, slotInfo, SLOTS } from './saves.js';
import { downloadGame, shareGame, canShare, pickGame } from './savefile.js';
import { formatDate } from './interface.js';
import { syncTrains3d, trains3dState } from './train3d.js';
import { CHANGELOG, GAME_VERSION } from './changelog.js';
import { applyVolume, sfx } from './sound.js';
import { openNews } from './newspaper.js';
import { openHelp } from './help.js';
import { RIVAL_LEVELS, RIVAL_DEFAULT, STAKE, whyNotSellOwn, ownPrice, sellOwn, buyers } from './rivals.js';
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
const newGame = { size: DEFAULT_SIZE, terrain: 'hills', towns: 'mid', industry: 'mid', water: 'mid', rivals: RIVAL_DEFAULT };
const TEST_YEARS = [1918, 1930, 1950, 1970, 1990, 2005, 2020];   // rok začátku Testovacího světa (běžná hra začíná vždy v START_YEAR)
let testYear = TEST_YEARS[0];
// Nová hra: nejdřív druh hry, jeho volby až na další obrazovce (aby seznam nebyl dlouhý).
function showNewGame() {
  show('Nová hra', [
    ['🚂 Volná hra', () => showFreeGame()],
    ['🧪 Testovací svět', () => showTestWorld()],
    window.BT_LAB ? BACK_HOME : ['🏔️ 3D svět (beta)', () => { location.href = new URL('../lab/', import.meta.url).href; }],   // adresa podle umístění tohoto souboru, ne podle otevřené stránky (z lab/ by vedla na lab/lab/ = 404)
    ['📖 Příběh (připravujeme)', () => {}, true],   // průběh historie na skutečné mapě, viz ROADMAP
    ['Zpět', state.bankrupt ? showBankrupt : showMain],
  ], '<b>Volná hra:</b> vlastní firma od roku ' + START_YEAR + ' na náhodné mapě.<br><b>Testovací svět:</b> malá mapa, kde je všechno postavené, na zkoušení novinek.<br><b>3D svět:</b> zkušební 3D vzhled s vlastními uloženými hrami.');
}
// Okno s parametry nové hry: tabulka, kde jsou všechny možnosti vidět najednou a vybraná je zvýrazněná.
// rows = [název, [[hodnota, popisek], …], vybraná hodnota, co udělat po výběru]. Nový parametr = nový řádek.
function showSetup(title, rows, start, run) {
  const menu = el('menu'), win = h('div', '', 'setup'), head = h('div', '<b>' + title + '</b>', 'head'), x = h('button', '✕', 'x'), tab = h('table'), go = h('button', '▶ ' + start, 'go');
  x.setAttribute('aria-label', 'Zavřít'); x.addEventListener('click', () => showNewGame()); head.appendChild(x);
  rows.forEach(([name, list, value, set]) => {
    const tr = h('tr'), td = h('td'); tr.append(h('th', name), td);
    list.forEach(([v, text]) => {
      const b = h('button', text, v === value ? 'on' : ''); b.setAttribute('aria-pressed', v === value);
      b.addEventListener('click', () => { set(v); td.querySelectorAll('button').forEach(q => { q.className = q === b ? 'on' : ''; q.setAttribute('aria-pressed', q === b); }); }); td.appendChild(b);
    });
    tab.appendChild(tr);
  });
  go.addEventListener('click', run); win.append(head, tab, go); menu.replaceChildren(win); menu.style.display = 'flex'; menu.scrollTop = 0;
}
function showFreeGame() {
  showSetup('Volná hra', [
    ['Velikost mapy', MAP_SIZES.map(s => [s, s + ' × ' + s]), newGame.size, v => { newGame.size = v; }],
    ['Krajina', Object.entries(TERRAINS).map(([k, q]) => [k, q.name]), newGame.terrain, v => { newGame.terrain = v; }],
    ['Voda', Object.entries(WATER_COUNTS).map(([k, q]) => [k, q.name]), newGame.water, v => { newGame.water = v; }],
    ['Města', Object.entries(TOWN_COUNTS).map(([k, q]) => [k, q.name]), newGame.towns, v => { newGame.towns = v; }],
    ['Průmysl', Object.entries(INDUSTRY_COUNTS).map(([k, q]) => [k, q.name]), newGame.industry, v => { newGame.industry = v; }],
    ['Konkurence', Object.entries(RIVAL_LEVELS).map(([k, q]) => [k, q.name[0].toUpperCase() + q.name.slice(1)]), newGame.rivals, v => { newGame.rivals = v; }],
  ], 'Začít hru', () => handlers.onNew({ ...newGame }));
}
function showTestWorld() {
  showSetup('Testovací svět', [['Rok', TEST_YEARS.map(y => [y, y]), testYear, v => { testYear = v; }]], 'Spustit Testovací svět', () => handlers.onNew({ test: true, year: testYear }));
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
  if (!whyNotSellOwn()) items.splice(items.length - 2, 0, ['🏢 Prodat ' + STAKE.step + ' % firmy konkurenci (+' + ownPrice() + ' Kč)', () => { const msg = sellOwn(buyers()[0].id); state.money >= 0 ? rescue(msg) : showBankrupt(msg); }]);   // podíly viz rivals.js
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
  return (i === 'auto' ? '🕒 Automaticky' : 'Pozice ' + i) + ' – ' + (s.empty ? 'prázdná' : s.old ? 'stará hra, nejde nahrát' : formatDate(s.day, s.startYear) + ' · ' + s.money + ' Kč' + (s.size ? ' · ' + s.size + '×' + s.size : ''));
}
function showLoad(note) {
  const items = [];
  for (const i of ['auto', ...Array.from({ length: SLOTS }, (q, n) => n + 1)]) items.push([slotText(i), () => { const msg = handlers.onLoad(i); if (msg) showLoad(msg); }, slotInfo(i).empty || slotInfo(i).old]);
  items.push(['📂 Nahrát ze souboru', () => pickGame(text => { const msg = handlers.onLoad(null, text); if (msg) showLoad(msg); })], ['Zpět', back]);
  show('Nahrát hru', items, note);
}
function showSave(note, sure) {   // sure = pozice se starou hrou, kterou už hráč klepnutím potvrdil
  const items = [];
  for (let i = 1; i <= SLOTS; i++) items.push([slotText(i), () => showSave(slotInfo(i).old && sure !== i ? 'V pozici ' + i + ' je hra ze starší verze. Nahrát nejde, ale uložením ji <b>nenávratně přepíšeš</b>. Klepni znovu pro potvrzení.' : saveGame(i) ? 'Uloženo do pozice ' + i + '.' : 'Uložení se nepodařilo (prohlížeč zakázal úložiště).', i)]);
  items.push(['💾 Uložit do souboru', () => showSave('Uloženo jako <b>' + downloadGame() + '</b> mezi stažené soubory. Na jiném zařízení dej Nahrát hru → Nahrát ze souboru.')]);
  if (canShare()) items.push(['📤 Poslat jinam (e-mail, Disk…)', () => shareGame().then(msg => { if (msg) showSave(msg); })]);
  items.push(['Zpět', back]);
  show('Uložit hru', items, note);
}
const INFL_NEXT = { off: 'low', low: 'mid', mid: 'high', high: 'off' };   // přepínání inflace
const COSTS_NEXT = { low: 'medium', medium: 'high', high: 'low' };   // přepínání výše provozních nákladů
const GROWTH_NEXT = { slow: 'normal', normal: 'fast', fast: 'slow' };   // přepínání rychlosti růstu měst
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
    ['Automatické ukládání: ' + (settings.autosave === false ? 'vypnuto' : 'každý rok'), () => { settings.autosave = settings.autosave === false; saveSettings(); showSettings(); }],
    ['Roční období: ' + (settings.seasons === false ? 'vypnuto' : 'zapnuto'), () => { settings.seasons = settings.seasons === false; saveSettings(); state.redraw = true; showSettings(); }],
    ['Počasí na obrazovce: ' + (settings.weather === false ? 'vypnuto' : 'zapnuto'), () => { settings.weather = settings.weather === false; saveSettings(); state.redraw = true; showSettings(); }],
    ...(isTestWorld() ? [['🧪 Skočit na: ' + seasonName(), () => { jumpSeason(); showSettings(); }], ['🧪 Skočit na déšť', () => { jumpWeather(false); showSettings(); }], ['🧪 Skočit na sněžení', () => { jumpWeather(true); showSettings(); }]] : []),   // jen Testovací svět
    ['Celá obrazovka: ' + (settings.fullscreen ? 'zapnuta' : 'vypnuta'), toggle('fullscreen')],
    ['Ukazatel FPS: ' + (settings.fps ? 'zapnut' : 'vypnut'), toggle('fps')],
    ['Noviny: ' + (NEWS_NAME[settings.news] || NEWS_NAME.notice), () => { settings.news = NEWS_NEXT[settings.news] || 'off'; saveSettings(); showSettings(); }],
    ['Provozní náklady: ' + (RUNNING[settings.costs] || RUNNING.medium).name, () => { settings.costs = COSTS_NEXT[settings.costs] || 'high'; saveSettings(); showSettings(); }],
    ['Růst měst: ' + (GROWTH_SPEED[settings.growth] || GROWTH_SPEED.normal).name, () => { settings.growth = GROWTH_NEXT[settings.growth] || 'fast'; saveSettings(); showSettings(); }],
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
