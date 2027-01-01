// Velké stavby příběhu: zvednou se z materiálu, který hráč doveze do jejich města do termínu. Jen data a stav, nezná obrazovku. Úkoly k nim jsou ve story.js, rozestavěná podoba v lab/world3d/site3d.js.
// Kdo termín nestihne nebo úkol přeskočí, tomu stavbu dostaví jiní, jen bez odměny: město tak vypadá pokaždé tak, jak má.
// state.firm.story.sites = { klíč stavby: { zboží: dovezeno, …, a: den zadání, b: termín, done: true, skip: true, miss: true } }. Záznam vznikne, až když stavba začne; do té doby je tu to, co před ní (sights.js: before).
// Materiál se vozí na obyčejnou zastávku ve městě a město za něj platí jako vždycky.
import { state } from './state.js';
import { CARGO } from './config.js';
import { damNow } from './dams.js';

// klíč = památka ze sights.js, nebo dam = přehrada z mapy (dams.js). until = skutečné dokončení [rok, měsíc, den]
export const SITES = {
  veletrh:     { town: 'Praha',   need: { bricks: 80 }, from: 1925, until: [1928, 10, 28] },
  hradcany:    { town: 'Praha',   need: { planks: 40 }, from: 1926, until: [1929, 9, 28] },
  novaradnice: { town: 'Ostrava', need: { bricks: 80, planks: 20 }, from: 1927, until: [1930, 10, 28] },
  vranov:      { town: 'Znojmo',  need: { bricks: 40, goods: 40 }, dam: 'Vranov', from: 1931, until: [1934, 1, 1] },
  bata21:      { town: 'Zlín',    need: { bricks: 80, goods: 40 }, from: 1936, until: [1938, 12, 1] },
};
const LEAST = 540;   // nejkratší termín ve dnech, když hráč začne pozdě
const dayOf = ([y, m, d]) => (y - state.startYear) * 360 + (m - 1) * 30 + d - 1;
export const storyGame = () => !!state.real && !!(state.firm && state.firm.story && state.firm.story.on);   // hra založená v menu jako Příběh
const recs = () => state.firm.story.sites || (state.firm.story.sites = {});
export const siteHere = k => { const q = SITES[k], t = q && state.towns.find(p => p.name === q.town); return !t ? null : q.dam ? (state.dams || []).some(d => d.name === q.dam) ? t : null : state.sights.some(s => s.k === k) ? t : null; };   // město stavby, když je na mapě
export const openSite = k => { if (!recs()[k]) { recs()[k] = { a: state.day, b: Math.max(dayOf(SITES[k].until), state.day + LEAST) }; state.redraw = true; } };
export const siteRec = k => storyGame() ? recs()[k] || null : null;
export const siteHas = (k, c) => Math.floor(got(k, c));   // kolik kusů zboží c už na stavbu přišlo
const got = (k, c) => Math.min(SITES[k].need[c], (recs()[k] || {})[c] || 0);
export const siteSize = k => Object.values(SITES[k].need).reduce((a, b) => a + b, 0), siteGot = k => Object.keys(SITES[k].need).reduce((s, c) => s + got(k, c), 0);
export const siteLeft = k => Math.max(0, recs()[k].b - state.day);
// Co je teď vidět: null = rozhoduje rok jako v běžné hře, −1 = ještě se nestaví, 0 až 0,99 = rozestavěno, 1 = hotovo. Přeskočená stavba roste sama podle času.
export function sitePhase(k) {
  if (!SITES[k] || !storyGame()) return null; const r = recs()[k]; if (!r) return -1; if (r.done || r.miss) return 1;
  return Math.min(0.99, Math.max(siteGot(k) / siteSize(k), r.skip ? (state.day - r.a) / (r.b - r.a) : 0));
}
// Do města se dovezlo n kusů zboží (volá growth.js u každé dodávky). Dvě stavby v jednom městě si materiál nedělí: plní se ta, která začala dřív.
export function siteGet(town, cargo, n) {
  if (!storyGame()) return; for (const k of Object.keys(SITES)) {
    const q = SITES[k], r = recs()[k]; if (q.town !== town || !r || r.done || r.skip || r.miss || !q.need[cargo]) continue;
    const a = got(k, cargo); r[cargo] = Math.min(q.need[cargo], a + n); n -= r[cargo] - a; if (r[cargo] > a) { state.hudDirty = true; state.redraw = true; } if (siteGot(k) >= siteSize(k)) stand(k, 'done'); if (!(n > 0)) return;
  }
}
function stand(k, how) { recs()[k][how] = true; state.redraw = true; if (SITES[k].dam) damNow(SITES[k].dam); }
export function skipSite(k) { openSite(k); if (!recs()[k].done) recs()[k].skip = true; state.redraw = true; }
// Jednou za den: které stavby právě prošvihly termín (dostavěli je jiní). Vrací jejich klíče.
export function lateSites() { const l = []; for (const k of Object.keys(recs())) { const r = recs()[k]; if (SITES[k] && !r.done && !r.miss && state.day >= r.b) { stand(k, 'miss'); if (!r.skip) l.push(k); } } return l; }
export const siteList = k => Object.keys(SITES[k].need).map(c => CARGO[c].name + ' ' + Math.floor(got(k, c)) + ' z ' + SITES[k].need[c]).join(', ');
