// Okno Nastavení: vlevo skupiny, vpravo přepínače, volby a posuvníky. Stejné okno otevírá hlavní menu, záložní 2D mapa i 3D svět (vzhled v settings.css).
// env = { flat: 2D mapa?, view: nastavení pohledu 3D světa { quality, fixed, eco, fps, grid }, changed(klíč): co po změně překreslit, closed(): kam zpět, to2d(): přejít na 2D mapu }
// Nová volba = nový řádek ve skupině: sw (zapnuto/vypnuto), pick (jedna z možností), slide (0–100 %), act (tlačítko). Klíč k je i data-s pro testy.
import { settings, saveSettings } from './settings.js';
import { RUNNING, INFLATION, BREAKDOWNS, HOLES, TEMPOS, yearMinutes } from './config.js';
import { applyVolume, sfx } from './sound.js';
import { hasMusic, nowPlaying, nextTrack, syncMusic, musicVolume } from './music.js';
import { setFull, awake, canInstall, install } from './phone.js';
import { syncPrices } from './economy.js';
import { trains3dState, syncTrains3d } from './train3d.js';
import { SEASONS, seasonPick, pickSeason } from './seasons.js';
import { isTestWorld, seasonName, jumpSeason, jumpWeather } from './testworld.js';
import { GAME_VERSION, CHANGELOG } from './changelog.js';
import { ABOUT } from './credits.js';
import { czk } from './currency.js';

const VIEW = 'bohemian-transport-svet-view';   // tady si 3D svět pamatuje svůj pohled (lab/world3d/main.js)
// Pohled 3D světa pro hlavní menu, kde 3D svět neběží: přečte se a zapíše rovnou do úložiště, ostatní údaje v něm zůstanou.
export function storedView() { let v = {}; try { v = JSON.parse(localStorage.getItem(VIEW) || '{}') || {}; } catch (e) { /* výchozí */ } const o = { quality: 'medium', fixed: false, eco: false, fps: false, grid: 'build', ...v }; return { view: o, keep: () => { try { localStorage.setItem(VIEW, JSON.stringify(o)); } catch (e) { /* zakázané úložiště */ } } }; }

const names = all => Object.entries(all).map(([k, q]) => [k, q.name[0].toUpperCase() + q.name.slice(1)]), h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
let env = null, tab = 'obraz', text = null, box = null;

function groups() {
  const S = settings, v = env.view, has = k => S[k] !== false, out = {};
  const row = (type, k, name, note, get, set, list) => ({ type, k, name, note, get, set: x => { set(x); saveSettings(); env.changed(k); draw(); }, list }), sw = (k, name, note, get = () => has(k), set = x => { S[k] = x; }) => row('sw', k, name, note, get, set), pick = (k, name, note, list, get, set) => row('pick', k, name, note, get, set, list), act = (k, name, note, label, fn) => ({ type: 'act', k, name, note, label, fn });
  const see = (k, name, note) => sw(k, name, note, () => !!v[k], x => { v[k] = x; });
  out.obraz = ['🖥️', 'Obraz', [
    env.flat ? pick('quality', 'Kvalita', '', [['low', 'Nízká'], ['medium', 'Střední'], ['high', 'Vysoká']], () => S.quality || 'medium', x => { S.quality = x; })
      : pick('quality', 'Kvalita', '', [['auto', 'Automaticky'], ['low', 'Nízká'], ['medium', 'Střední'], ['high', 'Vysoká'], ['ultra', 'Ultra']], () => (v.fixed ? v.quality : 'auto'), x => { v.fixed = x !== 'auto'; v.quality = x === 'auto' ? 'medium' : x; }),
    ...(env.flat ? [] : [see('eco', 'Úspora baterie', 'méně snímků za sekundu, telefon se méně hřeje')]),
    sw('weather', 'Počasí', 'déšť a sněžení na obrazovce'), pick('season', 'Roční období', '', SEASONS.map(q => [q[0], q[2]]), seasonPick, pickSeason),
    sw('fullscreen', 'Celá obrazovka', '', () => !!S.fullscreen, setFull), sw('awake', 'Nezhasínat displej', 'dokud hra běží', undefined, x => { S.awake = x; awake.check(); }),
    ...(env.flat ? [sw('bigButtons', 'Velká tlačítka', '', () => !!S.bigButtons)] : []),
  ]];
  const vol = (k, d) => () => S[k] ?? d, song = nowPlaying();
  out.zvuk = ['🔊', 'Zvuk', [
    sw('sound', 'Zvuky', '', undefined, x => { S.sound = x; applyVolume(); }), { type: 'slide', k: 'volume', name: 'Hlasitost zvuků', get: vol('volume', 60), set: x => { S.volume = x; saveSettings(); applyVolume(); }, done: () => sfx('coin') },
    ...(hasMusic() ? [sw('musicOn', 'Hudba', '', () => S.musicOn === true, x => { S.musicOn = x; syncMusic(); }), { type: 'slide', k: 'musicVol', name: 'Hlasitost hudby', get: vol('musicVol', 40), set: x => { S.musicVol = x; saveSettings(); musicVolume(); } }, ...(S.musicOn === true ? [act('next', 'Právě hraje', song ? song.name : 'načítá se…', 'Další skladba', () => { nextTrack(); setTimeout(draw, 400); draw(); })] : [])] : []),
    sw('recorded', 'Skutečné nahrávky', 'vypnuté = jednoduché zvuky, nic se nestahuje', undefined, x => { S.recorded = x; applyVolume(); }),
  ]];
  out.hra = ['🎮', 'Hra', [
    sw('autosave', 'Automatické ukládání', 'každý Nový rok'), pick('news', 'Noviny na Nový rok', '', [['full', 'Ukázat'], ['notice', 'Upozornit'], ['off', 'Vypnuto']], () => (['full', 'notice', 'off'].includes(S.news) ? S.news : 'notice'), x => { S.news = x; }),
    ...(env.flat ? [sw('hints', 'Rady u nástrojů', '', () => !!S.hints), ...(window.BT_LAB ? [] : [sw('trains3d', 'Vozidla: ' + trains3dState(), '', undefined, x => { S.trains3d = x; syncTrains3d(); })])] : [sw('pops', 'Bubliny s částkami', 'výdělky a platby nad mapou'), sw('stopNames', 'Názvy zastávek', ''), pick('grid', 'Mřížka terénu', '', [['build', 'Při stavění'], ['always', 'Vždy'], ['never', 'Nikdy']], () => v.grid || 'build', x => { v.grid = x; })]),
  ]];
  const r = RUNNING[S.costs] || RUNNING.medium, f = INFLATION[S.inflation] || INFLATION.mid, kc = ' ' + czk();
  out.pravidla = ['⚖️', 'Pravidla', [
    pick('tempo', 'Tempo času', 'rok trvá při ×1 asi ' + yearMinutes((TEMPOS[S.tempo] || TEMPOS.normal).ticks) + ' minut, vozidla jezdí stejně rychle', names(TEMPOS), () => (TEMPOS[S.tempo] ? S.tempo : 'normal'), x => { S.tempo = x; syncPrices(); }),
    pick('costs', 'Provozní náklady', 'auto ' + r.truck + kc + ' měsíčně, 10 polí cesty ' + (r.road ? r.road + kc : 'zdarma') + ' (v cenách 1930)', names(RUNNING), () => (RUNNING[S.costs] ? S.costs : 'medium'), x => { S.costs = x; }),
    pick('inflation', 'Inflace cen', 'ceny, provoz i výdělky o ' + Math.round(f.rate * 100) + ' % ročně', names(INFLATION), () => (INFLATION[S.inflation] ? S.inflation : 'mid'), x => { S.inflation = x; syncPrices(); }),
    pick('breakdowns', 'Poruchy vozidel', '', names(BREAKDOWNS), () => (BREAKDOWNS[S.breakdowns] ? S.breakdowns : 'low'), x => { S.breakdowns = x; }), pick('holes', 'Výmoly na silnicích', '', names(HOLES), () => (HOLES[S.holes] ? S.holes : 'low'), x => { S.holes = x; }),
    pick('crashDamage', 'Nehody letadel', '', [[true, 'Se škodami'], [false, 'Bezpečný režim']], () => has('crashDamage'), x => { S.crashDamage = x; }),
  ]];
  const read = (title, html) => () => { text = { title, html }; draw(); };
  out.ohre = ['ℹ️', 'O hře', [
    act('log', 'Co je nového', 'verze ' + GAME_VERSION, 'Zobrazit', read('Co je nového', CHANGELOG.slice(0, 40).map(e => '<h4>v' + e.v + ' – ' + e.name + (e.d ? ' <small>(' + e.d + ')</small>' : '') + '</h4><ul>' + e.items.map(i => '<li>' + i + '</li>').join('') + '</ul>').join(''))), act('about', 'O hře a zdroje', 'autoři dat, zvuků a hudby', 'Zobrazit', read('O hře a zdroje', ABOUT)),
    ...(canInstall() ? [act('install', 'Přidat hru na plochu', 'spouští se pak jako aplikace', 'Přidat', () => { install(); draw(); })] : []),
    env.flat ? sw('fps', 'Ukazatel výkonu', 'snímky za sekundu', () => !!S.fps) : see('fps', 'Ukazatel výkonu', 'snímky za sekundu v rohu'),
    ...(env.to2d ? [act('to2d', 'Záložní 2D mapa', env.inGame ? 'stejná hra nakreslená ploše, hra se předem uloží' : 'pro telefon, kde je 3D svět pomalý', 'Přejít', () => { shut(); env.to2d(); })] : []),
  ]];
  if (isTestWorld()) { const go = (k, name, f) => act(k, name, '', 'Skočit', () => { f(); env.changed('seasons'); draw(); }); out.test = ['🧪', 'Zkoušení', [go('jump', 'Další roční období: ' + seasonName(), jumpSeason), go('rain', 'Déšť', () => jumpWeather(false)), go('snow', 'Sněžení', () => jumpWeather(true))]]; }
  return out;
}
function control(q) {
  if (q.type === 'sw') { const b = h('button', 'sw'), on = !!q.get(); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on); b.setAttribute('aria-label', q.name); b.onclick = () => q.set(!on); return b; }
  if (q.type === 'pick') { const g = h('div', 'pick'), now = q.get(); g.setAttribute('role', 'group'); g.setAttribute('aria-label', q.name); q.list.forEach(([k, name]) => { const b = h('button', k === now ? 'on' : '', name); b.setAttribute('aria-pressed', k === now); b.onclick = () => q.set(k); g.append(b); }); return g; }
  if (q.type === 'slide') { const w = h('label', 'slide'), i = h('input'), t = h('span', '', q.get() + ' %'); i.type = 'range'; i.min = 0; i.max = 100; i.step = 10; i.value = q.get(); i.setAttribute('aria-label', q.name); const fill = () => { i.style.setProperty('--p', i.value + '%'); t.textContent = i.value + ' %'; }; fill(); i.oninput = () => { q.set(+i.value); fill(); }; i.onchange = () => q.done && q.done(); w.append(i, t); return w; }
  const b = h('button', 'act', q.label); b.onclick = q.fn; return b;
}
function draw() {
  if (!box) return; const G = groups(); if (!G[tab]) tab = 'obraz'; const win = h('div', 'win'), left = h('nav'), right = h('section'), x = h('button', 'x', '✕'), old = box.querySelector('.rows'), keep = old && old.dataset.t === tab + !!text ? old.scrollTop : 0;
  left.append(h('b', '', 'Nastavení')); for (const k in G) { const b = h('button', k === tab ? 'on' : ''); b.append(h('i', '', G[k][0]), h('span', '', G[k][1])); b.dataset.g = k; b.setAttribute('aria-pressed', k === tab); b.onclick = () => { tab = k; text = null; draw(); }; left.append(b); }
  x.setAttribute('aria-label', 'Zavřít nastavení'); x.onclick = closeSettings; const head = h('header'), rows = h('div', 'rows'); rows.dataset.t = tab + !!text;
  if (text) { const b = h('button', 'back', '‹ Zpět'); b.onclick = () => { text = null; draw(); }; head.append(b, h('b', '', text.title)); rows.classList.add('text'); rows.innerHTML = text.html; } else { head.append(h('b', '', G[tab][1]));
    for (const q of G[tab][2]) { const r = h('div', 'row r-' + q.type), l = h('div', 'name', q.name); r.dataset.s = q.k; if (q.note) l.append(h('small', '', q.note)); r.append(l, control(q)); rows.append(r); } }
  head.append(x); right.append(head, rows); win.append(left, right); box.replaceChildren(win); rows.scrollTop = keep;
}
addEventListener('keydown', e => { if (!box) return; if (e.key === 'Escape') closeSettings(); e.stopImmediatePropagation(); }, true);   // na počítači: Esc zavře okno a klávesy pod ním nic nedělají
const shut = () => { if (box) box.remove(); box = null; text = null; };
export const settingsOpen = () => !!box;
export function closeSettings() { shut(); if (env.closed) env.closed(); }
// start = skupina, kterou otevřít, nebo 'log' = rovnou Co je nového; bez ní ta, kde byl hráč naposledy.
export function openSettings(e, start) { env = e; if (start) tab = start === 'log' ? 'ohre' : start; shut(); box = h('div'); box.id = 'set'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Nastavení'); box.onclick = q => { if (q.target === box) closeSettings(); }; document.body.append(box); draw(); if (start === 'log') box.querySelector('[data-s=log] button').click(); }
