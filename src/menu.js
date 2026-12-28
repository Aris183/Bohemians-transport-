// Hlavní menu, pauza (☰), výběr pozice pro ukládání a načítání, Nastavení.
import { czk, signOn } from './currency.js';
import { LEVELS, DIFF_DEFAULT, levelNote } from './difficulty.js';
import { REAL_MAPS } from './cesko.js';
import { state } from './state.js';
import { settings, saveSettings, applySettings } from './settings.js';
import { resize } from './renderer.js';
import { goFull, setFull, awake, canInstall, install } from './phone.js';
import { INFLATION, RUNNING, BREAKDOWNS, HOLES, TERRAINS, MAP_SIZES, sizeName, DEFAULT_SIZE, TOWN_COUNTS, INDUSTRY_COUNTS, WATER_COUNTS, START_YEAR } from './config.js';
import { syncPrices } from './economy.js';
import { bankruptOffer } from './bankrupt.js';
import { saveGame, slotInfo, SLOTS, gameText } from './saves.js';
import { downloadGame, shareGame, canShare, pickGame } from './savefile.js';
import { formatDate } from './interface.js';
import { syncTrains3d, trains3dState } from './train3d.js';
import { CHANGELOG, GAME_VERSION } from './changelog.js';
import { ABOUT } from './credits.js';
import { soundRows } from './sound.js';
import { musicRows } from './music.js';
import { openNews } from './newspaper.js';
import { openHelp } from './help.js';
import { RIVAL_LEVELS, RIVAL_DEFAULT } from './rivals.js';
import { rawOf, infoOf, newest, freePlace, copyTo3d, drop3d, carry, takeCarry, hasGL, PLACES, placeName } from './gamelist.js';
import { STRESS } from './stress.js';
import { isTestWorld, seasonName, jumpSeason, jumpWeather } from './testworld.js';

const el = id => document.getElementById(id);
const h = (tag, html, cls) => { const e = document.createElement(tag); if (html !== undefined) e.innerHTML = html; if (cls) e.className = cls; return e; };
let flat = !!window.BT_LAB;   // true = hráč je na záložní 2D mapě: nabídky pak zakládají a otevírají hry na ní, jinak ve 3D světě (lab/svet.html)
let handlers, context = 'main';   // context: 'main' (hlavní menu) nebo 'pause' (☰ ve hře)

// Vykreslí obrazovku menu: nadpis, volitelný text a tlačítka [text, funkce, vypnuto?].
// Položka bez funkce je nadpis skupiny. two = dva sloupce (telefon na šířku má málo výšky).
function show(title, items, note, two) {
  const menu = el('menu'), panel = h('div', '', two ? 'panel two' : 'panel'), old = menu.firstChild, keep = old && old.dataset.title === title ? [menu.scrollTop, old.scrollTop] : [0, 0];   // přepnutí volby na stejné obrazovce neodskočí nahoru
  panel.dataset.title = title; menu.replaceChildren();
  panel.appendChild(h('h1', title));
  if (note) panel.appendChild(h('div', note, 'note'));
  items.forEach(([text, fn, disabled, cls]) => {
    if (!fn) { panel.appendChild(h('div', text, 'sec')); return; }
    const b = h('button', text, cls); if (disabled) b.disabled = true;
    b.addEventListener('click', fn); panel.appendChild(b);
  });
  menu.appendChild(panel); menu.style.display = 'flex'; [menu.scrollTop, panel.scrollTop] = keep;
}

export function hideMenu() { el('menu').style.display = 'none'; }
// Adresa: ?2d = rovnou záložní 2D mapa, ?prenos = 2D mapa s hrou předanou ze 3D světa, ?nova a ?hry = obrazovky pro tlačítka ve 3D světě.
export function initMenu(h2) {
  handlers = h2; const q = new URLSearchParams(location.search); if (flat) return showMain();
  if (q.has('prenos')) { setFlat(true); const t = takeCarry(), msg = t ? handlers.onLoad(null, t) : ''; if (!t || msg) show2d(msg); return; }
  if (q.has('2d')) return show2d(); if (q.has('konec')) { setFlat(false); quit(); return; } showMain(); if (q.has('nova')) showNewGame(); else if (q.has('hry')) showLoad(); warm();
}
function setFlat(on) { flat = on; try { history.replaceState(null, '', location.pathname + (on ? '?2d' : '')); } catch (e) { /* jen adresa */ } }
// Návrat tlačítkem Zpět z telefonu: stránka může být v paměti i s nápisem „Načítám“, menu se vykreslí znovu.
addEventListener('pageshow', e => { if (e.persisted && handlers && !flat && state.paused) showMain(); });
// Dokud hráč čte menu, stáhne se na pozadí největší soubor 3D světa, ať se pak nečeká.
function warm() { setTimeout(() => { if (flat || !hasGL()) return; for (const f of ['vendor/three.min.js', 'world3d/main.js']) { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = new URL('../lab/' + f, import.meta.url).href; document.head.append(l); } }, 1200); }

const when = s => formatDate(s.day, s.startYear) + ' · ' + sizeName(s.size, s.sizeY);
export function showMain() {
  context = 'main'; if (window.BT_LAB) { show('Bohemian Transport', [['Nová hra', () => showNewGame()], ['Nahrát hru', () => showLoad()], ['❓ Nápověda', () => openHelp()], ['Nastavení', showSettings]], 'verze ' + GAME_VERSION); return; }
  if (flat) return show2d(); const last = newest('d3'), old = last ? null : newest('d2');
  show('Bohemian Transport', [
    ...(last ? [['▶ Pokračovat <small>' + when(last.s) + '</small>', () => go3d('hra=' + last.i), false, 'main full']] : old ? [['▶ Pokračovat <small>hra z 2D mapy: ' + when(old.s) + '</small>', () => showCopy(old.i), false, 'main full']] : []),
    ['🚂 Nová hra', () => showNewGame(), false, last || old ? '' : 'main'], ['📂 Uložené hry', () => showLoad()], ['❓ Nápověda', () => openHelp()], ['⚙️ Nastavení', showSettings], ['🗺️ Záložní 2D mapa <small>když je 3D pomalé</small>', () => show2d(), false, 'quiet'], ['🚪 Ukončit hru', quit, false, 'quiet'],
  ], 'verze ' + GAME_VERSION, true);
}
// Konec: vypne celou obrazovku a zkusí zavřít okno. Kartu, kterou otevřel hráč, prohlížeč stránce zavřít nedovolí, proto rozloučení. Hru uložil už odchod ze 3D světa.
function quit() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); const l = newest('d3'); window.close();
  show('Na shledanou', [['▶ Zpět do hry', () => { goFull(); showMain(); }, false, 'main']], (l ? 'Hra je uložená: ' + when(l.s) + '.<br>' : '') + 'Teď můžeš zavřít kartu prohlížeče nebo aplikaci.');
}
// Záložní 2D mapa: stejná hra kreslená ploše. Má vlastní pozice a nic nového do ní nepřibývá.
export function show2d(note) {
  if (!flat) setFlat(true); context = 'main'; const last = newest('d2');
  show('Záložní 2D mapa', [
    ...(last ? [['▶ Pokračovat <small>' + when(last.s) + '</small>', () => { const msg = handlers.onLoad(last.i); if (msg) show2d(msg); }, false, 'full']] : []),
    ['Nová hra', () => showNewGame()], ['Nahrát hru', () => showLoad()], ['❓ Nápověda', () => openHelp()], ['Nastavení', showSettings], ['🏔️ Zpět do 3D světa', () => { setFlat(false); showMain(); warm(); }, false, 'full main'],
  ], note || 'Stejná hra, jen nakreslená ploše. Hodí se pro telefon, kde je 3D svět pomalý nebo nejde spustit. Má vlastní uložené hry a nové věci už přibývají jen ve 3D.', true);
}
// Přechod do 3D světa. plain = [text, funkce] co nabídnout na 2D mapě, když prohlížeč neumí WebGL 2.
function go3d(query, plain) {
  if (!hasGL()) { show('3D svět tady nejde spustit', [...(plain ? [[...plain, false, 'main']] : []), ['🗺️ Záložní 2D mapa', () => show2d(), false, plain ? '' : 'main'], ['Zpět', () => (flat ? showPause() : showMain())]], 'Tenhle prohlížeč nebo telefon neumí 3D kreslení (WebGL 2), nebo ho má vypnuté. Pomoci může novější Chrome nebo Firefox.<br>Hrát můžeš i tak: na <b>záložní 2D mapě</b> je stejná hra, jen nakreslená ploše.'); return; }
  const w = h('div', '<b>Načítám 3D svět…</b><i></i>', 'load'); el('menu').replaceChildren(w); el('menu').style.display = 'flex'; const url = new URL('../lab/svet.html?' + query, import.meta.url).href; requestAnimationFrame(() => setTimeout(() => { location.href = url; }, 0));
}
const SABOTAGE = [['1', 'Povolená'], ['0', 'Zakázaná']];   // jen s konkurencí a pěšky ve 3D světě (sabotaz.js)
const newGame = { sabotage: '1', size: DEFAULT_SIZE, terrain: 'hills', towns: 'mid', industry: 'mid', water: 'mid', rivals: RIVAL_DEFAULT, diff: DIFF_DEFAULT };
const TEST_YEARS = [1918, 1930, 1950, 1970, 1990, 2005, 2020];   // rok začátku Testovacího světa (běžná hra začíná vždy v START_YEAR)
let testYear = 0;   // 0 = hráč nevybral: ve 3D světě 1970 (jezdí všechny druhy vozidel), na 2D mapě první rok
// Nová hra: nejdřív druh hry, jeho volby až na další obrazovce (aby seznam nebyl dlouhý).
function showNewGame() {
  show('Nová hra', [
    ['📖 Příběh <small>' + (flat ? 'jen ve 3D světě' : 'dvě kapitoly, od roku 1918 nebo 1938') + '</small>', () => showStory(), flat],   // úkoly a velké stavby (story.js)
    ['🚂 Volná hra', () => showFreeGame()],
    ['🗺️ Skutečná mapa (Česko, Československo)', () => showCesko()],
    ['🧪 Testovací svět', () => showTestWorld()],
    ...(window.BT_LAB ? [BACK_HOME] : flat ? [['🚂 2D mapa s 3D modely', () => { location.href = new URL('../lab/', import.meta.url).href; }]] : []),   // adresa podle umístění tohoto souboru, ne podle otevřené stránky (z lab/ by vedla na lab/lab/ = 404)
    ['Zpět', state.bankrupt ? showBankrupt : showMain],
  ], '<b>Příběh:</b> úkoly, velké stavby a kousek historie na mapě republiky.<br><b>Volná hra:</b> vlastní firma od roku ' + START_YEAR + ' na náhodné mapě.<br><b>Skutečná mapa:</b> totéž na Česku nebo celém Československu se skutečným terénem, řekami, městy a průmyslem.<br><b>Testovací svět:</b> malá mapa, kde je všechno postavené, na zkoušení novinek.' + (flat ? '' : '<br>Hraje se ve 3D světě.'), !flat);
}
// Okno s parametry nové hry: tabulka, kde jsou všechny možnosti vidět najednou a vybraná je zvýrazněná.
// rows = [název, [[hodnota, popisek], …], vybraná hodnota, co udělat po výběru, (nepovinně) věta k vybrané hodnotě]. Nový parametr = nový řádek.
const sizeNote = s => { const [w, h = w] = String(s).split('x').map(Number); return w * h > 512 * 512 ? 'Obrovská mapa, zatím na zkoušku. Na slabším telefonu může být pomalá.' : w * h > 256 * 256 ? 'Velká mapa, na slabším telefonu může být pomalá.' : ''; };
const SHORT = ['Města', 'Průmysl', 'Konkurence', 'Sabotáž', 'Poruchy', 'Výmoly'];   // krátké řádky, na nízkém telefonu po dvou vedle sebe
function showSetup(title, rows, start, run) {
  const menu = el('menu'), win = h('div', '', 'setup'), head = h('div', '<b>' + title + '</b>', 'head'), x = h('button', '✕', 'x'), tab = h('table'), go = h('button', '▶ ' + start, 'go');
  x.setAttribute('aria-label', 'Zavřít'); x.addEventListener('click', () => showNewGame()); head.appendChild(x);
  rows.forEach(([name, list, value, set, note]) => {
    const tr = h('tr', '', note ? 'noted' : SHORT.includes(name) ? 'half' : ''), td = h('td'), say = note && h('small', note(value)); tr.append(h('th', name), td);
    list.forEach(([v, text]) => {
      const b = h('button', text, v === value ? 'on' : ''); b.setAttribute('aria-pressed', v === value);
      b.addEventListener('click', () => { set(v); if (say) say.textContent = note(v); td.querySelectorAll('button').forEach(q => { q.className = q === b ? 'on' : ''; q.setAttribute('aria-pressed', q === b); }); }); td.appendChild(b);
    });
    if (say) td.appendChild(say); tab.appendChild(tr);
  });
  go.addEventListener('click', run); win.append(head, tab, go); menu.replaceChildren(win); menu.style.display = 'flex'; menu.scrollTop = 0;
}
const cap = t => t[0].toUpperCase() + t.slice(1), after = (all, k) => { const l = Object.keys(all); return l[(l.indexOf(k) + 1) % l.length]; };   // další volba v pořadí
function showFreeGame() {
  showSetup('Volná hra', [
    ['Velikost mapy', MAP_SIZES.map(s => { const [w, h = w] = String(s).split('x').map(Number); return [s, sizeName(w, h)]; }), newGame.size, v => { newGame.size = v; }, sizeNote],
    ['Obtížnost', Object.entries(LEVELS).map(([k, q]) => [k, q.name]), newGame.diff, v => { newGame.diff = v; }, levelNote],
    ['Krajina', Object.entries(TERRAINS).map(([k, q]) => [k, q.name]), newGame.terrain, v => { newGame.terrain = v; }],
    ['Voda', Object.entries(WATER_COUNTS).map(([k, q]) => [k, q.name]), newGame.water, v => { newGame.water = v; }],
    ['Města', Object.entries(TOWN_COUNTS).map(([k, q]) => [k, q.name]), newGame.towns, v => { newGame.towns = v; }],
    ['Průmysl', Object.entries(INDUSTRY_COUNTS).map(([k, q]) => [k, q.name]), newGame.industry, v => { newGame.industry = v; }],
    ['Konkurence', Object.entries(RIVAL_LEVELS).map(([k, q]) => [k, q.name[0].toUpperCase() + q.name.slice(1)]), newGame.rivals, v => { newGame.rivals = v; }],
    ['Sabotáž', SABOTAGE, newGame.sabotage, v => { newGame.sabotage = v; }],
    ['Poruchy', Object.entries(BREAKDOWNS).map(([k, q]) => [k, cap(q.name)]), BREAKDOWNS[settings.breakdowns] ? settings.breakdowns : 'low', v => { settings.breakdowns = v; saveSettings(); }],
    ['Výmoly', Object.entries(HOLES).map(([k, q]) => [k, cap(q.name)]), HOLES[settings.holes] ? settings.holes : 'low', v => { settings.holes = v; saveSettings(); }],
  ], 'Začít hru', () => (flat ? handlers.onNew({ ...newGame }) : go3d('nova&' + new URLSearchParams(newGame), ['▶ Začít tuhle hru na 2D mapě', () => { setFlat(true); handlers.onNew({ ...newGame }); }])));
}
const real = { sabotage: '1', terrain: 'cesko', size: REAL_MAPS.cesko.size, towns: 'mid', industry: 'mid', water: 'mid', rivals: RIVAL_DEFAULT, diff: DIFF_DEFAULT };
function showCesko() {
  showSetup('Skutečná mapa', [
    ['Mapa', Object.entries(REAL_MAPS).map(([k, m]) => [k, m.name + ' ' + sizeName(...String(m.size).split('x'))]), real.terrain, v => { real.terrain = v; real.size = REAL_MAPS[v].size; }, v => v === 'csr2' ? 'Vzdálenosti jsou dvojnásobné a mezi městy je víc místa. Hodí se na počítač, na telefonu může být pomalá nebo se nevejde do paměti.' : ''],
    ['Obtížnost', Object.entries(LEVELS).map(([k, q]) => [k, q.name]), real.diff, v => { real.diff = v; }, levelNote],
    ['Města', [['mid', 'Všechna'], ['apart', 'Dál od sebe'], ['few', 'Jen větší']], real.towns, v => { real.towns = v; }],
    ['Průmysl', Object.entries(INDUSTRY_COUNTS).map(([k, q]) => [k, q.name]), real.industry, v => { real.industry = v; }],
    ['Konkurence', Object.entries(RIVAL_LEVELS).map(([k, q]) => [k, q.name[0].toUpperCase() + q.name.slice(1)]), real.rivals, v => { real.rivals = v; }],
    ['Sabotáž', SABOTAGE, real.sabotage, v => { real.sabotage = v; }],
    ['Poruchy', Object.entries(BREAKDOWNS).map(([k, q]) => [k, cap(q.name)]), BREAKDOWNS[settings.breakdowns] ? settings.breakdowns : 'low', v => { settings.breakdowns = v; saveSettings(); }],
    ['Výmoly', Object.entries(HOLES).map(([k, q]) => [k, cap(q.name)]), HOLES[settings.holes] ? settings.holes : 'low', v => { settings.holes = v; saveSettings(); }],
  ], 'Začít hru', () => (flat ? handlers.onNew({ ...real }) : go3d('nova&' + new URLSearchParams(real), ['▶ Začít tuhle hru na 2D mapě', () => { setFlat(true); handlers.onNew({ ...real }); }])));
}
// Příběh: skutečná mapa s úkoly, konkurence vypnutá. Obtížnost je předvolená Lehká, ať první kapitola nekončí bankrotem.
const tale = { terrain: 'csr', diff: 'easy', kapitola: '1' }, TALE_NOTE = { 1: 'Od roku 1918: rozjeď firmu a pomoz postavit velké stavby.', 2: 'Od října 1938: udrž města zásobená v těžkých letech. Začínáš s trojnásobkem peněz. Kapitola ještě není celá.' };
function showStory() {
  showSetup('Příběh', [
    ['Kapitola', [['1', '1. První republika'], ['2', '2. Válka a obnova']], tale.kapitola, v => { tale.kapitola = v; }, v => TALE_NOTE[v]],
    ['Mapa', [['csr', 'Československo'], ['cesko', 'Jen Česko (menší)']], tale.terrain, v => { tale.terrain = v; }],
    ['Obtížnost', Object.entries(LEVELS).map(([k, q]) => [k, q.name]), tale.diff, v => { tale.diff = v; }, levelNote],
    ['Poruchy', Object.entries(BREAKDOWNS).map(([k, q]) => [k, cap(q.name)]), BREAKDOWNS[settings.breakdowns] ? settings.breakdowns : 'low', v => { settings.breakdowns = v; saveSettings(); }],
    ['Výmoly', Object.entries(HOLES).map(([k, q]) => [k, cap(q.name)]), HOLES[settings.holes] ? settings.holes : 'low', v => { settings.holes = v; saveSettings(); }],
  ], 'Začít příběh', () => go3d('nova&pribeh&' + new URLSearchParams({ ...real, ...tale, size: REAL_MAPS[tale.terrain].size, towns: 'mid', industry: 'mid', rivals: 'off' })));
}
let stressN = 0;   // kolik vozidel v zátěžové zkoušce (0 = obyčejný Testovací svět)
function showTestWorld() {
  testYear = testYear || (flat ? TEST_YEARS[0] : 1970);
  showSetup('Testovací svět', [['Rok', TEST_YEARS.map(y => [y, y]), testYear, v => { testYear = v; }], ...(flat ? [] : [['Zátěžová zkouška', [[0, 'Ne'], ...STRESS.sizes.map(n => [n, n + ' vozidel'])], stressN, v => { stressN = v; }, v => (v ? 'Velké Československo v roce ' + STRESS.year + ' a ' + v + ' vozidel na trasách. Příprava trvá minutu i déle, pak se minutu měří plynulost.' : 'Malý svět se všemi stavbami a vozidly.')]])], 'Spustit Testovací svět', () => (stressN && !flat ? go3d('zatez=' + stressN) : flat ? handlers.onNew({ test: true, year: testYear }) : go3d('test=' + testYear, ['▶ Spustit ho na 2D mapě', () => { setFlat(true); handlers.onNew({ test: true, year: testYear }); }])));
}
// Bankrot: firma je moc dlouho v mínusu. Zachránit ji může půjčka v bance, a když je půjčka vyčerpaná, nouzový výprodej vozidel (jen když by to pomohlo).
// Nepomůže-li nic, hra končí.
export function showBankrupt(note) {
  context = 'main'; const q = bankruptOffer(msg => { hideMenu(); if (msg) state.notice = msg; }, showBankrupt, note);
  show('Bankrot', [...q.items, ['Nová hra', () => showNewGame()], ['Nahrát hru', () => showLoad()]], q.text + '<br>Datum: ' + formatDate(state.day));
}
const BACK_HOME = ['← Zpět do běžné hry', () => { location.href = new URL('../', import.meta.url).href; }];   // jen v Testu 3D
export function showPause() {
  context = 'pause';
  show('Pozastaveno', [['Pokračovat', () => { hideMenu(); state.paused = false; }], ['Uložit hru', () => showSave()], ['Nahrát hru', () => showLoad()], ['❓ Nápověda', () => openHelp()], ['📰 Archiv novin', () => openNews()], ['Nastavení', showSettings], ...(window.BT_LAB ? [BACK_HOME] : [['🏔️ Pokračovat ve 3D světě (kopie)', () => offerCopy(gameText(), 'Rozehraná hra', showPause)], ['Hlavní menu', showMain]])], '', !window.BT_LAB);
}
const back = () => (context === 'pause' ? showPause() : showMain());

function slotText(i) {
  const s = slotInfo(i);
  return (i === 'auto' ? '🕒 Automaticky' : 'Pozice ' + i) + ' – ' + (s.empty ? 'prázdná' : s.old ? 'stará hra, nejde nahrát' : formatDate(s.day, s.startYear) + ' · ' + s.money + ' ' + signOn(s.startYear, 1, 1 + s.day) + (s.size ? ' · ' + sizeName(s.size, s.sizeY) : ''));
}
// Kopie hry z 2D mapy do 3D světa. Původní pozice zůstává, jak je; do obsazené 3D pozice se zapíše až po potvrzení.
const showCopy = i => offerCopy(rawOf('d2', i), 'Hra z 2D mapy (' + placeName(i) + ', ' + when(infoOf('d2', i)) + ')', () => showLoad(), ['🗺️ Hrát ji dál na 2D mapě', () => { setFlat(true); const msg = handlers.onLoad(i); if (msg) show2d(msg); }]);
const KEEP = '<b>Otevře se kopie.</b> Původní hra na 2D mapě zůstane beze změny a můžeš se k ní kdykoli vrátit.';
function offerCopy(raw, name, no, plain) {
  const free = freePlace(), put = i => { if (copyTo3d(raw, i)) go3d('hra=' + i, plain); else showFull(raw, no); }, once = () => { if (carry(raw)) go3d('prenos', plain); else showFull(raw, no); };
  if (!hasGL()) return go3d('', plain);
  if (free) return show('Otevřít ve 3D světě', [['🏔️ Otevřít kopii ve 3D <small>uloží se do volné 3D pozice ' + free + '</small>', () => put(free), false, 'main'], ...(plain ? [plain] : []), ['Zpět', no]], name + '.<br>' + KEEP);
  show('Všechny 3D pozice jsou obsazené', [...PLACES.d3.filter(Number).map(i => ['Přepsat 3D pozici ' + i + ' <small>' + slotWhat('d3', i) + '</small>', () => show('Opravdu přepsat 3D pozici ' + i + '?', [['Ano, přepsat 3D pozici ' + i, () => put(i), false, 'danger'], ['Ne, zpět', () => offerCopy(raw, name, no, plain), false, 'main']], 'Je v ní: <b>' + slotWhat('d3', i) + '</b>. Tahle 3D hra se <b>nenávratně ztratí</b>.<br>Hry na 2D mapě zůstanou beze změny.')]),
    ['🏔️ Otevřít kopii bez uložení <small>pozici vybereš až ve hře</small>', once], ...(plain ? [plain] : []), ['Zpět', no]], name + '. Kam uložit kopii?<br>' + KEEP, true);
}
function showFull(raw, no) {
  show('Úložiště prohlížeče je plné', [['🏔️ Otevřít bez uložení kopie', () => { if (carry(raw)) go3d('prenos'); else showFull(raw, no); }], ['🗑 Uvolnit místo (smazat 3D pozici)', () => showDrop()], ['Zpět', no]], 'Kopie se nevešla. <b>Nic se nesmazalo ani nepřepsalo</b>, všechny uložené hry jsou, jak byly.<br>Místo uvolníš smazáním některé 3D pozice. Hru si předtím můžeš schovat do souboru: otevři ji a dej ☰ → Uložit hru → Uložit do souboru.');
}
// Mazat jdou jen pozice 3D světa, a to až po potvrzení.
function showDrop(note) {
  show('Smazat 3D pozici', [...PLACES.d3.filter(i => rawOf('d3', i) !== null).map(i => [placeName(i) + ' <small>' + slotWhat('d3', i) + '</small>', () => show('Opravdu smazat?', [['Ano, smazat', () => { drop3d(i); showDrop('Smazáno: 3D ' + placeName(i) + '.'); }, false, 'danger'], ['Ne, zpět', () => showDrop(), false, 'main']], '3D svět, ' + placeName(i) + ': <b>' + slotWhat('d3', i) + '</b>. Smazaná hra nejde vrátit.')]), ['Zpět', () => showLoad()]], note || 'Hry na 2D mapě se odtud smazat nedají.', true);
}
const slotWhat = (w, i) => { const s = infoOf(w, i); return s.empty ? 'prázdná' : s.old ? 'stará nebo poškozená hra, nejde nahrát' : when(s) + ' · ' + Math.round(s.money).toLocaleString('cs-CZ') + ' ' + czk(); };
// Jeden seznam: pozice světa, ve kterém hráč je, a pod nimi pozice toho druhého (z něj se otevírá kopie).
function showLoad(note) {
  if (window.BT_LAB) return showLoadHere(note);
  const fail = msg => { if (msg) showLoad(msg); }, pick = { d3: i => (flat ? fail(handlers.onLoad(null, rawOf('d3', i))) : go3d('hra=' + i, ['▶ Otevřít ji na 2D mapě', () => { setFlat(true); const msg = handlers.onLoad(null, rawOf('d3', i)); if (msg) show2d(msg); }])), d2: i => (flat ? fail(handlers.onLoad(i)) : showCopy(i)) };
  const part = w => PLACES[w].filter(i => i !== 'odchod' || rawOf(w, i)).map(i => { const s = infoOf(w, i); return ['<b class="tag ' + w + '">' + (w === 'd3' ? '3D' : '2D') + '</b> ' + placeName(i) + ' <small>' + slotWhat(w, i) + '</small>', () => pick[w](i), s.empty || s.old]; });
  const H = { d3: ['🏔️ <b>3D svět</b>' + (flat ? ' (na 2D mapě se otevře kopie, 3D pozice zůstane)' : '')], d2: ['🗺️ <b>Záložní 2D mapa</b>' + (flat ? '' : ' (ve 3D se otevře kopie, původní hra zůstane beze změny)')] }, [a, b] = flat ? ['d2', 'd3'] : ['d3', 'd2'];
  const file = text => { if (flat) return fail(handlers.onLoad(null, text)); let ok = false; try { ok = JSON.parse(text).version > 0; } catch (e) { /* není to hra */ } if (!ok) return showLoad('Tohle není soubor s uloženou hrou Bohemian Transport.'); if (carry(text)) go3d('prenos'); else showLoad('Soubor je moc velký na předání do 3D světa.'); };
  show(flat ? 'Nahrát hru' : 'Uložené hry', [H[a], ...part(a), H[b], ...part(b), ['📂 Nahrát ze souboru', () => pickGame(file), false, flat ? '' : 'third'], ...(flat ? [] : [['🗑 Smazat 3D pozici…', () => showDrop(), !PLACES.d3.some(i => rawOf('d3', i) !== null), 'third']]), ['Zpět', back, false, flat ? '' : 'third']], note, true);
}
function showLoadHere(note) {   // jen Test 3D (lab/): vlastní pozice
  const items = [];
  for (const i of ['auto', ...Array.from({ length: SLOTS }, (q, n) => n + 1)]) items.push([slotText(i), () => { const msg = handlers.onLoad(i); if (msg) showLoad(msg); }, slotInfo(i).empty || slotInfo(i).old]);
  items.push(['📂 Nahrát ze souboru', () => pickGame(text => { const msg = handlers.onLoad(null, text); if (msg) showLoad(msg); })], ['Zpět', back]);
  show('Nahrát hru', items, note);
}
function showSave(note, sure) {   // sure = pozice se starou hrou, kterou už hráč klepnutím potvrdil
  const items = [];
  for (let i = 1; i <= SLOTS; i++) items.push([slotText(i), () => showSave(slotInfo(i).old && sure !== i ? 'V pozici ' + i + ' je hra ze starší verze. Nahrát nejde, ale uložením ji <b>nenávratně přepíšeš</b>. Klepni znovu pro potvrzení.' : saveGame(i) ? 'Uloženo do pozice ' + i + '.' : 'Uložení se nepodařilo: úložiště prohlížeče je plné nebo zakázané. Co v pozici bylo, zůstalo beze změny. Použij Uložit do souboru.', i)]);
  items.push(['💾 Uložit do souboru', () => showSave('Uloženo jako <b>' + downloadGame() + '</b> mezi stažené soubory. Na jiném zařízení dej Nahrát hru → Nahrát ze souboru.')]);
  if (canShare()) items.push(['📤 Poslat jinam (e-mail, Disk…)', () => shareGame().then(msg => { if (msg) showSave(msg); })]);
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
    ...(flat ? [['Tlačítka: ' + (settings.bigButtons ? 'velká' : 'normální'), toggle('bigButtons')]] : []),
    ...soundRows(showSettings),
    ...musicRows(showSettings),
    ...(flat ? [['Kvalita grafiky: ' + QUALITY_NAME[settings.quality || 'medium'], () => { settings.quality = QUALITY_NEXT[settings.quality || 'medium']; saveSettings(); resize(); showSettings(); }]] : []),
    ...(window.BT_LAB || !flat ? [] : [['Vozidla: ' + trains3dState(), () => { settings.trains3d = settings.trains3d === false; saveSettings(); syncTrains3d(); showSettings(); }]]),
    ['Automatické ukládání: ' + (settings.autosave === false ? 'vypnuto' : 'každý rok'), () => { settings.autosave = settings.autosave === false; saveSettings(); showSettings(); }],
    ['Roční období: ' + (settings.seasons === false ? 'vypnuto' : 'zapnuto'), () => { settings.seasons = settings.seasons === false; saveSettings(); state.redraw = true; showSettings(); }],
    ['Počasí na obrazovce: ' + (settings.weather === false ? 'vypnuto' : 'zapnuto'), () => { settings.weather = settings.weather === false; saveSettings(); state.redraw = true; showSettings(); }],
    ...(isTestWorld() ? [['🧪 Skočit na: ' + seasonName(), () => { jumpSeason(); showSettings(); }], ['🧪 Skočit na déšť', () => { jumpWeather(false); showSettings(); }], ['🧪 Skočit na sněžení', () => { jumpWeather(true); showSettings(); }]] : []),   // jen Testovací svět
    ['Celá obrazovka: ' + (settings.fullscreen ? 'zapnuta' : 'vypnuta'), () => { setFull(!settings.fullscreen); saveSettings(); showSettings(); }],
    ['Nezhasínat displej při hraní: ' + (settings.awake === false ? 'vypnuto' : 'zapnuto'), () => { settings.awake = settings.awake === false; saveSettings(); awake.check(); showSettings(); }],
    ...(canInstall() ? [['📲 Přidat hru na plochu telefonu', () => { install(); showSettings(); }]] : []),
    ...(flat ? [['Ukazatel FPS: ' + (settings.fps ? 'zapnut' : 'vypnut'), toggle('fps')]] : []),
    ['Noviny: ' + (NEWS_NAME[settings.news] || NEWS_NAME.notice), () => { settings.news = NEWS_NEXT[settings.news] || 'off'; saveSettings(); showSettings(); }],
    ['Provozní náklady: ' + (RUNNING[settings.costs] || RUNNING.medium).name, () => { settings.costs = COSTS_NEXT[settings.costs] || 'high'; saveSettings(); showSettings(); }],
    ['Inflace cen: ' + (INFLATION[settings.inflation] || INFLATION.mid).name, () => { settings.inflation = INFL_NEXT[settings.inflation] || 'high'; saveSettings(); syncPrices(); showSettings(); }],
    ['Poruchy vozidel: ' + (BREAKDOWNS[settings.breakdowns] || BREAKDOWNS.low).name, () => { settings.breakdowns = after(BREAKDOWNS, settings.breakdowns); saveSettings(); showSettings(); }],
    ['Výmoly na silnicích: ' + (HOLES[settings.holes] || HOLES.low).name, () => { settings.holes = after(HOLES, settings.holes); saveSettings(); showSettings(); }],
    ['Nehody letadel: ' + (settings.crashDamage === false ? 'bezpečný režim' : 'se škodami'), () => { settings.crashDamage = settings.crashDamage === false; saveSettings(); showSettings(); }],
    ['Co je nového (seznam změn)', showChangelog], ['O hře a zdroje', () => show('O hře a zdroje', [['Zpět', showSettings]], '<div class="log">' + ABOUT + '</div>')],
    ['Zpět', back],
  ], (flat ? '' : 'Kvalitu 3D grafiky a ukazatel výkonu najdeš přímo ve hře: ☰ → Nastavení.<br>') + costsNote());
}
// Seznam změn: nejnovější nahoře.
function showChangelog() {
  const html = CHANGELOG.map(e => '<h2>v' + e.v + ' – ' + e.name + (e.d ? ' <small>(' + e.d + ')</small>' : '') + '</h2><ul>' + e.items.map(i => '<li>' + i + '</li>').join('') + '</ul>').join('');
  show('Co je nového', [['Zpět', showSettings]], '<div class="note">Aktuální verze: ' + GAME_VERSION + '</div><div class="log">' + html + '</div>');
}
// Co přesně znamená zvolená výše provozních nákladů.
function costsNote() {
  const r = RUNNING[settings.costs] || RUNNING.medium;
  return 'Provozní náklady (měsíčně): auto ' + r.truck + ' ' + czk() + (r.perTile ? ' + ' + r.perTile + ' ' + czk() + ' za ujeté pole' : '') +
    ', silnice ' + (r.road ? r.road + ' ' + czk() + ' za 10 polí' : 'zdarma') + '. Ceny provozu platí pro rok 1930; inflace zvedá ceny, provoz i výdělky o ' + Math.round((INFLATION[settings.inflation] || INFLATION.mid).rate * 100) + ' % ročně.';
}
