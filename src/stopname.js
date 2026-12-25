// Názvy zastávek: nová osobní zastávka u silnice dostane jméno podle města a místa („Tábor, náměstí“, „Tábor, Lipová“), hráč ho smí změnit. Nic neví o obrazovce (panel je ve stopui.js).
import { state } from './state.js';
import { stW, stH } from './world.js';

export const STOP_MAX = 36;   // nejdelší název
const STREETS = ['Zahradní', 'Lipová', 'Na Kopečku', 'Dlouhá', 'Polní', 'Na Výsluní', 'Luční', 'Pod Kaštany', 'Krátká', 'Sadová', 'Na Rozcestí', 'Jabloňová', 'Okružní', 'Březová', 'Vyhlídka', 'Tichá', 'Dubová', 'Příčná', 'Slunečná', 'Květinová'];
const SIDES = [['Východní', 1, 0], ['Západní', -1, 0], ['Jižní', 0, 1], ['Severní', 0, -1]];
const near = (st, x, y, w = 1, h = 1) => Math.max(0, x - (st.x + stW(st) - 1), st.x - (x + w - 1)) + Math.max(0, y - (st.y + stH(st) - 1), st.y - (y + h - 1));
// Které jméno se hodí: náměstí a nádraží podle skutečných staveb, jinak ulice podle světové strany nebo ze seznamu. V jednom městě se žádné neopakuje.
function partOf(st, town) {
  const used = new Set(state.stations.filter(q => q !== st).map(q => q.name)), free = p => !used.has(town.name + ', ' + p), l = [];
  (town.sq || []).forEach((q, i) => { if (near(st, q.x, q.y, q.w, q.h) <= 2) l.push(i ? 'Dolní náměstí' : 'náměstí'); });
  if (!town.sq && near(st, town.x, town.y) <= 2) l.push(town.pop < 150 ? 'náves' : 'náměstí');
  if (state.stations.some(q => q !== st && q.rail && q.kind === 'pax' && near(st, q.x, q.y, stW(q), stH(q)) <= 4)) l.push('nádraží');
  const dx = st.x - town.x, dy = st.y - town.y; if (Math.abs(dx) + Math.abs(dy) >= 5) l.push(SIDES.slice().sort((a, b) => b[1] * dx + b[2] * dy - a[1] * dx - a[2] * dy)[0][0]);
  const from = (st.x * 7 + st.y * 13 + town.id * 5) % STREETS.length; STREETS.forEach((q, i) => l.push(STREETS[(from + i) % STREETS.length]));
  const p = l.find(free); if (p) return p; for (let n = 2; ; n++) { const q = STREETS.find(s => free(s + ' ' + n)); if (q) return q + ' ' + n; }
}
// Výchozí název. town = město v dosahu osobní zastávky (null = žádné); ostatní zastávky mají číslo.
export const defaultName = (st, town) => st.kind === 'pax' && !st.rail && town && !town.castle ? town.name + ', ' + partOf(st, town) : (st.rail ? 'Nádraží ' : 'Zastávka ') + st.id;
export const isStopWord = st => !st.rail && !st.air && !st.heli && !st.port;   // „zastávka“ je ženského rodu
// Proč název nejde použít ('' = jde). Znaky < > \ " by rozbily uložené hry (loadText v saves.js je odmítá), název se vypisuje i do HTML.
export function stopNameError(text, st) {
  const t = String(text).trim(); if (!t) return 'Název nesmí být prázdný.'; if (t.length > STOP_MAX) return 'Název smí mít nejvýš ' + STOP_MAX + ' znaků.';
  if (/[<>\\"&\u0000-\u001f\u007f\u2028\u2029]/.test(t)) return 'V názvu nesmí být znaky &lt; &gt; \\ &amp; a uvozovky.';
  return state.stations.some(q => q !== st && q.name.toLowerCase() === t.toLowerCase()) ? 'Takový název už jiná zastávka má.' : '';
}
export function renameStop(st, text) { const e = stopNameError(text, st); if (!e) { st.name = String(text).trim(); state.hudDirty = true; } return e; }
