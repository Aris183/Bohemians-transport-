// Firma hráče a její sídlo (jako v OpenTTD): název, logo, barva a jedna budova 2×2, která roste s hodnotou firmy.
// state.firm = { name ('' = výchozí), logo (číslo v LOGOS), color (číslo v FIRM_COLORS), hq: null nebo { x, y, lv 1–5, y0 rok podoby }, log: [{ y, t }] události do novin }.
// Nic neví o obrazovce: panel je v hqui.js, kresba budovy a znaků v hqart.js, model pro 3D v cabtown.js.
import { czk } from './currency.js';
import { B, N, SIZE, priceOf, KEEP_CLEAR_DAYS } from './config.js';
import { state, notify } from './state.js';
import { yearOf } from './eras.js';
import { clearBuilding } from './world.js';
import { firmSquareAt } from './firmplace.js';
import { firmById, playerValue, operProfit, ownSold, RIVAL_NAMES } from './rivals.js';

export const DEFAULT_NAME = 'Tvoje firma', NAME_MAX = 24;
// Barvy se schválně nekryjí s barvami konkurence (RIVAL_COLORS); hlídá to tools/smoke-hq.js.
export const FIRM_COLORS = [['krémová', '#eef2e6'], ['tmavě zelená', '#2f6b3a'], ['tmavě modrá', '#23408e'], ['vínová', '#7c1f33'], ['černá', '#2b2d31'], ['hnědá', '#8a5a2b'], ['fialová', '#4b2a7b'], ['červená', '#c1121f'], ['limetková', '#9acd32'], ['tyrkysová', '#0d8f92']];
// value = od jaké hodnoty firmy (Kč v cenách začátku hry, zdražuje se s inflací) budova vyroste; dolů se nikdy nevrací. V OpenTTD rozhoduje hodnocení 170 / 350 / 520 / 720 z 1000, to tu hra nemá.
// move = přestěhování za díl hodnoty firmy (OpenTTD: 1 %), min = nejméně kolik stojí, eras = od kterého roku se staví v novějším slohu.
export const HQ = { value: [0, 60000, 150000, 400000, 1000000], move: 0.01, min: 200, eras: [1948, 1990], names: ['Malá kancelář', 'Kancelářský dům', 'Správní budova', 'Ústředí', 'Výšková budova'] };
const LOG_MAX = 40, year = () => yearOf(state.day, state.startYear);

export const firmNews = t => log(t);   // jiná událost firmy pro noviny (crash.js, jump.js)
export const newFirm = () => ({ name: '', logo: 0, color: 0, hq: null, log: [] });
const firm = () => state.firm || (state.firm = newFirm());
export const firmName = () => firm().name || DEFAULT_NAME;
export const firmColor = () => (FIRM_COLORS[firm().color] || FIRM_COLORS[0])[1];
// Barva vozidel: null = každý typ ve svém historickém laku, jinak barva firmy (state.firm.paint zapíná hráč v panelu firmy).
export const firmPaint = k => (k && k.co ? (firmById(k.co) || {}).color || null : firm().paint ? firmColor() : null);   // soupeřův autobus má vždy barvu své firmy
export function setPaint(v) { if (v) firm().paint = true; else delete firm().paint; state.redraw = true; }
// Text od hráče se do stránky vypisuje jen přes esc() nebo textContent.
export const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// Proč název nejde použít ('' = jde). Znaky < > \ " by rozbily uložené hry (loadText v saves.js je odmítá).
export function nameError(text) {
  const t = String(text).trim();
  if (t.length > NAME_MAX) return 'Název smí mít nejvýš ' + NAME_MAX + ' znaků.';
  if (/[<>\\"\u0000-\u001f\u007f\u2028\u2029]/.test(t)) return 'V názvu nesmí být znaky < > \\ a uvozovky.';
  const low = t.toLowerCase(), taken = RIVAL_NAMES.concat(state.rivals ? state.rivals.firms.map(f => f.name) : []);
  return taken.some(n => n.toLowerCase() === low) ? 'Tak se jmenuje konkurenční firma.' : '';
}
export function renameFirm(text) { const e = nameError(text); if (!e) firm().name = String(text).trim(); return e; }
export function setLook(key, i) { firm()[key] = i; state.redraw = true; }   // key = 'logo' nebo 'color'

// ---- sídlo ----
export const hqHere = o => { const q = firm().hq; return !!q && !!o && q.x === o.x && q.y === o.y; };
export const hqCost = () => (firm().hq ? Math.max(priceOf(HQ.min), Math.round(playerValue() * HQ.move)) : 0);   // první stavba je zdarma
export const hqLevelFor = value => HQ.value.reduce((lv, v, i) => (value >= priceOf(v) ? i + 1 : lv), 1);
const log = t => { const l = firm().log || (firm().log = []); l.push({ y: year(), t }); if (l.length > LOG_MAX) l.shift(); };   // bez HTML (uložená hra)
// Zapíše nové sídlo na (x, y); starou budovu zboří. Pole už obsadil confirmGhost v buildings.js, který také zaplatil hqCost().
export function placeHq(x, y) {
  const f = firm(), old = f.hq; if (old) { const s = SIZE[B.HQ]; clearBuilding(old.x, old.y); const back = firmSquareAt(old.x, old.y); if (back) for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { state.bld[old.y + j][old.x + i] = B.PLAZA; state.org[old.y + j][old.x + i] = { x: old.x + i, y: old.y + j }; }   // náměstí se vrátí městu
    else for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) state.keepClear[(old.y + j) * N + old.x + i] = state.day + KEEP_CLEAR_DAYS; }
  f.hq = { x, y, lv: Math.max(old ? old.lv : 1, hqLevelFor(playerValue())), y0: year() }; log(old ? 'firma přestěhovala své sídlo.' : 'firma otevřela své sídlo.');
  return old ? '🏢 Sídlo je přestěhované.' : '🏢 <b>Sídlo postaveno.</b> Klepni na něj: zvolíš název, logo a barvu firmy. S hodnotou firmy poroste.';
}
// Jednou za měsíc (gameLoop.js): budova vyroste, když na to hodnota firmy stačí (nejvýš o stupeň, ať je každá podoba vidět).
export function hqMonthly() {
  const q = firm().hq; if (!q || q.lv >= HQ.value.length || hqLevelFor(playerValue()) <= q.lv) return;
  q.lv++; q.y0 = year(); state.redraw = true; log('sídlo firmy vyrostlo: ' + HQ.names[q.lv - 1].toLowerCase() + '.');
  notify('🏢 <b>Sídlo firmy vyrostlo!</b> Nová podoba: ' + HQ.names[q.lv - 1].toLowerCase() + ' (' + q.lv + ' z ' + HQ.value.length + ').');
}

// ---- texty ----
const kc = n => Math.round(n).toLocaleString('cs-CZ') + ' ' + czk();
const KINDS = [['🚚', 'nákladní auta', k => k.type === 'truck' && !k.air && !k.heli && !k.ship], ['🚌', 'autobusy', k => k.type === 'bus' && !k.air && !k.heli && !k.ship], ['🚢', 'lodě', k => !!k.ship], ['🚆', 'vlaky', k => k.type === 'train'], ['✈️', 'letadla', k => k.air && !k.heli], ['🚁', 'vrtulníky', k => k.heli]];
export function firmLines() {
  const q = firm().hq, v = playerValue(), yr = (state.fin ? state.fin.hist : []).slice(0, 12).reduce((s, m) => s + operProfit(m), 0), cars = KINDS.map(([i, n, f]) => [i, n, state.trucks.filter(k => !k.fun && !k.co && f(k)).length]).filter(c => c[2]);
  const out = ['<b>Založena:</b> ' + state.startYear, '<b>Hodnota firmy:</b> ' + kc(v), '<b>Zisk za poslední rok:</b> <span' + (yr < 0 ? ' class="neg"' : '') + '>' + kc(yr) + '</span>', '<b>Vozidla:</b> ' + (cars.length ? cars.map(c => '<span title="' + c[1] + '">' + c[0] + ' ' + c[2] + '</span>').join(' · ') : 'zatím žádná')];
  if (state.rivals) out.push('<b>Tvůj podíl:</b> ' + (100 - ownSold()) + ' %' + (ownSold() ? ' (zbytek drží konkurence)' : ''));
  out.push('<b>Sídlo:</b> ' + (q ? HQ.names[q.lv - 1].toLowerCase() + ' (' + q.lv + ' z ' + HQ.value.length + ')' + (q.lv < HQ.value.length ? (v >= priceOf(HQ.value[q.lv]) ? ', příští měsíc vyroste' : ', vyroste při hodnotě ' + kc(priceOf(HQ.value[q.lv]))) : '') : 'zatím nemáš, první je zdarma'));
  return out;
}
export const hqInfo = o => (hqHere(o) ? { title: '🏢 ' + esc(firmName()), lines: firmLines() } : null);
// Noviny: události firmy za loňský rok (čistý text, vypisuje se přes textContent).
export const ownNews = y => (firm().log || []).filter(n => n.y === y - 1).map(n => n.t);
