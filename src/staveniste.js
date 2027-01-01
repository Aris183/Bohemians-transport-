// Staveniště hráze: náklad z nákladní zastávky nebo nádraží poblíž se počítá do hráze a ta podle něj roste (damPart v hraze.js, kreslí dam3d.js). Až je dovezené všechno, údolí se začne napouštět za WAIT dní.
// Staveniště otevírá příběh (budovani.js) nebo Testovací svět. Údaj je přímo u přehrady: state.dams[i].site = { need: { zboží: kusů }, got: { zboží: kusů }, full: den, kdy bylo dovezeno všechno }.
import { CARGO } from './config.js';
import { state, notify } from './state.js';
import { wallTiles } from './hraze.js';
import { dayText } from './zones.js';
import { tally } from './tally.js';

export const REACH = 5, WAIT = 60;   // jak daleko od hráze smí zastávka stát (pole); kolik dní po dovezení se začne napouštět
export const damOf = name => (state.dams || []).find(d => d.name === name) || null;
const wallOf = d => (state.walls || []).find(w => w.name === d.name) || null;
const working = d => !!d.site && d.st < 3;   // bere, dokud se údolí nenapustí: co přijede po dokončení, se zaplatí, ať auta nestojí s nákladem
export function openWorks(name, need) { const d = damOf(name); if (!d || d.site || d.st > 1 || !wallOf(d)) return; d.site = { need: { ...need }, got: {} }; state.redraw = true; }
// Staveniště v dosahu obdélníku q (zastávka), které bere zboží cargo (bez něj kterékoli).
export function worksAt(q, cargo) {
  for (const d of state.dams || []) if (working(d) && wallOf(d) && (!cargo || d.site.need[cargo]) && wallTiles(wallOf(d), 0).some(t => t.x >= q.x - REACH && t.x < q.x + q.w + REACH && t.y >= q.y - REACH && t.y < q.y + q.h + REACH)) return d;
  return null;
}
export const worksCargo = q => { const d = worksAt(q); return d ? Object.keys(d.site.need) : []; };
export const worksHas = (d, c) => d && d.site ? Math.min(d.site.need[c] || 0, Math.floor(d.site.got[c] || 0)) : 0;
export const worksSum = d => d && d.site ? [Object.keys(d.site.need).reduce((s, c) => s + worksHas(d, c), 0), Object.values(d.site.need).reduce((s, n) => s + n, 0)] : [0, 1];
// Na staveniště přehrady d se dovezlo n kusů zboží.
export function worksGet(d, cargo, n) {
  const s = d.site; s.got[cargo] = (s.got[cargo] || 0) + n; tally(cargo, 'dam', n); state.redraw = true; if (s.full !== undefined || worksSum(d)[0] < worksSum(d)[1]) return;
  s.full = state.day; d.due = Math.min(d.due, state.day + WAIT); if (d.st < 2) { d.st = 1; d.told = 1; }   // poslední upozornění pošle dams.js
  notify('🏗️ <b>Hráz přehrady ' + d.name + ' je hotová.</b> Údolí se začne napouštět ' + dayText(d.due) + '. Auta ze stavby pak pošli jinam.');
}
// Popis pro okno zastávky a náhled stavby: co ještě chybí.
export const worksText = d => 'stavba hráze ' + d.name + ': ' + Object.keys(d.site.need).map(c => CARGO[c].name + ' ' + worksHas(d, c) + ' z ' + d.site.need[c]).join(', ');
