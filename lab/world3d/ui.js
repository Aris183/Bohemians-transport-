// Rozhraní 3D krajiny: horní lišta, tlačítka kamery, panel vybraného objektu, jména měst a nabídka (nová krajina, uložení, moje hry, kvalita).
import { B, MAP_SIZES, TERRAINS, TOWN_COUNTS, SPEEDS } from '../../src/config.js';
import { state } from '../../src/state.js';
import { buildingInfo, describeTile } from '../../src/buildings.js';
import { vehName, truckStatus, trainStatus, isTrain } from '../../src/trucks.js';
import { saveGame, slotInfo, SLOTS } from '../../src/saves.js';
import { S3, start, project, view, keepView, applyQuality } from './main.js';
import { syncSeason } from './season.js';
import { settings } from '../../src/settings.js';
import { HQ_TOP } from '../../src/hqart.js';
import { M, groundY } from './land.js';

const el = id => document.getElementById(id), MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
const dateText = (day, y0) => Math.floor(day % 30) + 1 + '. ' + MONTHS[Math.floor(day % 360 / 30)] + ' ' + (y0 + Math.floor(day / 360)), kc = v => Math.round(v).toLocaleString('cs-CZ') + ' Kč';
let sel = null, hintT = 0, nTick = 0, lastDate = '', lastMoney = '';

// ---------- výška staveb pro klepnutí ----------
const TALL = { [B.HOUSE]: 7, [B.DEPOT]: 6, [B.RDEPOT]: 7, [B.TOWER]: 16, [B.WIND]: 40, [B.POWER]: 14, [B.NUCLEAR]: 20, [B.SMELTER]: 10, [B.MILL]: 13, [B.HOPYARD]: 7, [B.BREWERY]: 14, [B.VINEYARD]: 3, [B.FACTORY]: 9, [B.AIRPORT]: 1, [B.AIRPORT_L]: 1, [B.PORT]: 6, [B.STOP]: 0.6, [B.RSTOP]: 0.6 };
export const height = (x, y) => { const b = state.bld[y][x]; if (b === B.HELIPORT) return state.org[y][x].y === y ? 5 : 0.4; if (b === B.HQ) return HQ_TOP[(state.firm.hq || { lv: 1 }).lv - 1]; return b ? TALL[b] ?? 5 : 0; };
// Klepnutí při prohlížení: nejdřív vozidlo, pak stavba, jinak pole. Se zapnutým nástrojem patří prst stavění (build.js).
export function tapped(px, py) {
  const v = S3.fleet.hit(px, py, 26, project); if (v) { sel = { car: v }; return panel(); }
  const h = S3.rig.pick(px, py, height); if (!h) { sel = null; return panel(); } const o = state.org[h.y][h.x]; sel = o ? { o } : { t: h }; S3.lastPick = h; panel();
}
function panel() {
  const box = el('info'); if (!sel) { box.hidden = true; return; } let title = '', lines = [], act = '';
  if (sel.car) { const k = sel.car.k; if (!state.trucks.includes(k)) { sel = null; return panel(); } title = vehName(k); lines = [(isTrain(k) ? trainStatus : truckStatus)(k), 'Stav: <b>' + Math.round(k.cond) + ' %</b> · najeto ' + Math.round((k.driven || 0) * 12 / 1000) + ' km · výdělek ' + kc(k.earned || 0)]; act = '<button class="b" data-a="follow">' + (S3.rig.follow === sel.car ? '■ Přestat sledovat' : '🎥 Sledovat') + '</button>'; }
  else if (sel.o) { const i = buildingInfo(sel.o); if (!i) { sel = null; return panel(); } title = i.title; lines = i.lines; } else { title = 'Pole ' + sel.t.x + ', ' + sel.t.y; lines = [describeTile(sel.t)]; }
  const html = '<h3>' + title + '</h3><button class="x" data-a="x" aria-label="Zavřít">✕</button><div>' + lines.join('<br>') + '</div>' + act; if (box.dataset.h !== html) { box.dataset.h = html; box.innerHTML = html; } box.hidden = false;
}
export function refresh(now) {
  if (now) { sel = now === true && sel && sel.car && S3.fleet.list.includes(sel.car) ? sel : null; panel(); } if (!now && ++nTick % 10) return;
  const d = dateText(state.day, state.startYear), m = kc(state.money); if (d !== lastDate) el('date').textContent = lastDate = d; if (m !== lastMoney) el('money').textContent = lastMoney = m; const s = SPEEDS[state.speedIndex], q = s ? '▶ ×' + s : '⏸ stojí'; if (el('speed').textContent !== q) el('speed').textContent = q; if (!now && sel && !el('info').hidden) panel();
}
// ---------- jména měst ----------
let tags = [], nBox = 0; const BOX = new Float32Array(600);   // obsazená místa: menší město ustoupí většímu
const P = { x: 0, y: 0, z: 0 };
export function names(again) {
  if (again) { el('names').textContent = ''; tags = state.towns.slice().sort((a, b) => b.pop - a.pop).map(t => { const e = document.createElement('div'); e.textContent = t.name; el('names').append(e); return { t, e, w: e.offsetWidth, on: true, x: 0, y: 0 }; }); }
  const far = Math.max(900, S3.rig.d * 2.6), c = S3.rig.cam.position; nBox = 0; for (const g of tags) { const X = (g.t.x + 0.5) * M, Z = (g.t.y + 0.5) * M; project(X, groundY(g.t.x, g.t.y) + 26, Z, P); let on = P.z < 1 && P.x > -60 && P.x < S3.rig.w + 60 && P.y > 40 && P.y < S3.rig.h && Math.hypot(X - c.x, Z - c.z) < far && S3.rig.d > 60; if (on) { const l = P.x - g.w / 2, t = P.y - 22; for (let i = 0; i < nBox; i += 3) if (l < BOX[i + 1] && l + g.w > BOX[i] && Math.abs(t - BOX[i + 2]) < 25) { on = false; break; } if (on && nBox < 594) { BOX[nBox] = l; BOX[nBox + 1] = l + g.w; BOX[nBox + 2] = t; nBox += 3; } } if (on !== g.on) { g.on = on; g.e.style.display = on ? '' : 'none'; } if (!on) continue; const x = Math.round(P.x - g.w / 2), y = Math.round(P.y - 22); if (x !== g.x || y !== g.y) { g.x = x; g.y = y; g.e.style.transform = 'translate(' + x + 'px,' + y + 'px)'; } }
}
// Hláška dole. Text je z hry (smí mít značky <b>), nikdy od hráče.
export function hint(t, s = 6) { const e = el('hint'); e.innerHTML = t; e.className = ''; clearTimeout(hintT); hintT = setTimeout(() => { e.className = 'off'; }, s * 1000); }

// ---------- nabídka ----------
const opt = { size: 128, terrain: 'hills', towns: 'mid', industry: 'mid', water: 'mid' };
function open(title, note, body) { const o = el('ov'); o.textContent = ''; const w = document.createElement('div'); w.className = 'win'; w.innerHTML = '<h2>' + title + '</h2>' + (note ? '<p>' + note + '</p>' : ''); body(w); o.append(w); o.hidden = false; }
const close = () => { el('ov').hidden = true; };
function list(w, items) { const d = document.createElement('div'); d.className = 'list'; items.forEach(([t, fn, off, main]) => { const b = document.createElement('button'); b.textContent = t; b.disabled = !!off; if (main) b.className = 'main'; b.onclick = fn; d.append(b); }); w.append(d); }
function run(o) { el('busy').className = ''; setTimeout(() => { const m = start(o); if (m) { el('busy').className = 'off'; showStart(m); return; } close(); state.paused = false; hint('Prst posouvá, dva prsty přibližují a otáčejí, oba prsty nahoru nebo dolů naklánějí. Klepni na vozidlo nebo stavbu. Stavíš ikonami vlevo.', 8); }, 30); }
export function showStart(note) {
  open('🏔️ 3D krajina (beta)', (note ? '<b>' + note + '</b><br>' : '') + 'Celá mapa jako skutečný 3D svět. Jde v ní stavět silnice a koleje a bourat (ikony vlevo), další stavby přibudou. Má vlastní uložené hry, tvoje běžná hra se nemění.', w => list(w, [
    ['🧪 Testovací svět', () => run({ test: true }), false, true], ['🌄 Nová krajina', showNew], ['📂 Moje hry z běžné hry (kopie)', () => showMine('bohemian-transport-save-', 'Kopie z běžné hry')], ['💾 Uložené 3D krajiny', () => showMine('bohemian-transport-svet-save-', 'Uložené 3D krajiny')], ['🚂 3D modely na dnešní mapě', () => { location.href = './'; }], ['← Zpět do hry', () => { location.href = '../'; }]]));
}
function showNew() {
  const rows = [['Mapa', 'size', MAP_SIZES.map(s => [s, s + '×' + s])], ['Terén', 'terrain', Object.entries(TERRAINS).map(([k, v]) => [k, v.name])], ['Města', 'towns', Object.entries(TOWN_COUNTS).map(([k, v]) => [k, v.name])]];
  open('Nová krajina', 'Nová mapa je bez dopravy: krajina, města a podniky. Silnice a koleje si postavíš, vozidla se zatím kupují jen v běžné hře. Provoz je v Testovacím světě a ve tvých hrách.', w => { rows.forEach(([n, k, vs]) => { const r = document.createElement('div'); r.className = 'row'; r.innerHTML = '<b>' + n + '</b>'; vs.forEach(([v, t]) => { const b = document.createElement('button'); b.textContent = t; b.className = opt[k] === v ? 'on' : ''; b.onclick = () => { opt[k] = v; showNew(); }; r.append(b); }); w.append(r); }); list(w, [['▶ Vytvořit', () => run({ ...opt }), false, true], ['Zpět', () => showStart()]]); });
}
// Hra se vždy nahraje z vlastní pozice téhle stránky; hra odjinud se do ní nejdřív zkopíruje (pozice „kopie“), originál zůstane, jak je.
function showMine(key, title) {
  const own = key.includes('svet'), slots = [1, 2, 3, 'auto'], items = slots.map(i => { let raw = null; try { raw = localStorage.getItem(key + i); } catch (e) { /* zakázané úložiště */ } let t = 'prázdná', ok = false; if (raw) try { localStorage.setItem('bohemian-transport-svet-save-kopie', raw); const s = slotInfo('kopie'); ok = !s.old && !s.empty; t = s.old ? 'stará hra, nejde nahrát' : dateText(s.day, s.startYear) + ' · ' + s.size + '×' + s.size; } catch (e) { t = 'nejde přečíst'; } return [(i === 'auto' ? 'Automaticky' : 'Pozice ' + i) + ' – ' + t, () => { if (own) return run({ slot: i }); localStorage.setItem('bohemian-transport-svet-save-kopie', raw); run({ slot: 'kopie' }); }, !ok]; });
  try { localStorage.removeItem('bohemian-transport-svet-save-kopie'); } catch (e) { /* nic */ } open(title, own ? '' : 'Otevře se kopie, tvoje uložená hra zůstane beze změny.', w => list(w, [...items, ['Zpět', () => showStart()]]));
}
function showMenu(note) {
  state.paused = true; const Q = { low: 'nízká', medium: 'střední', high: 'vysoká' };
  open('Pozastaveno', note || '', w => list(w, [['▶ Pokračovat', () => { close(); state.paused = false; }, false, true], ['Kvalita: ' + (view.fixed ? '' : 'automaticky, teď ') + Q[view.quality], () => { if (!view.fixed) { view.fixed = true; view.quality = 'low'; } else if (view.quality === 'high') { view.fixed = false; view.quality = 'medium'; } else view.quality = view.quality === 'low' ? 'medium' : 'high'; applyQuality(); keepView(); showMenu(); }], ['Roční období: ' + (settings.seasons === false ? 'ne' : 'ano'), () => { view.seasons = settings.seasons = settings.seasons === false; syncSeason(); keepView(); showMenu(); }], ['Ukazatel výkonu: ' + (view.fps ? 'zapnut' : 'vypnut'), () => { view.fps = !view.fps; keepView(); showMenu(); }],
    ...Array.from({ length: SLOTS }, (_, i) => ['💾 Uložit do pozice ' + (i + 1) + (slotInfo(i + 1).empty ? '' : ' (přepsat)'), () => showMenu(saveGame(i + 1) ? 'Uloženo do pozice ' + (i + 1) + '.' : 'Uložení se nepodařilo.')]), ['Jiná krajina…', () => showStart()], ['← Zpět do hry', () => { location.href = '../'; }]]));
}
// Bez WebGL: srozumitelná zpráva a cesta zpět.
export function noWebGL(why) {
  el('busy').className = 'off'; for (const i of ['top', 'ctl', 'tools', 'hint', 'info']) el(i).style.display = 'none';
  open('3D krajina tady nejde spustit', (why || 'Tenhle prohlížeč nebo telefon neumí 3D kreslení (WebGL 2), nebo ho má vypnuté.') + '<br>Běžná hra funguje dál bez něj. Zkus případně novější Chrome nebo Firefox, nebo zavři ostatní karty.', w => list(w, [['← Zpět do hry', () => { location.href = '../'; }, false, true], ['Zkusit znovu', () => location.reload()]]));
}
export function initUI() {
  const r = S3.rig, on = (id, fn) => { el(id).onclick = fn; }; on('home', () => r.home()); on('rl', () => r.turn(-Math.PI / 4)); on('rr', () => r.turn(Math.PI / 4)); on('tu', () => { r.gtilt += 0.2; r.limit(); }); on('td', () => { r.gtilt -= 0.2; r.limit(); }); on('zi', () => r.zoom(0.7)); on('zo', () => r.zoom(1 / 0.7));
  on('speed', () => { state.speedIndex = (state.speedIndex + 1) % SPEEDS.length; refresh(false); el('speed').textContent = SPEEDS[state.speedIndex] ? '▶ ×' + SPEEDS[state.speedIndex] : '⏸ stojí'; }); on('menuB', () => showMenu());
  el('info').onclick = e => { const a = e.target.dataset && e.target.dataset.a; if (a === 'x') { sel = null; panel(); } else if (a === 'follow') { r.follow = r.follow === sel.car ? null : sel.car; if (r.follow && r.gd > 160) r.gd = 130; panel(); } };
}
