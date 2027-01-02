// Noviny: titulní strana s událostmi roku, obrázkem a rubrikou „Nové stroje v prodeji“, malé upozornění na Nový rok a archiv.
// Jen čte stav hry (rok), nic do něj nepíše; archiv = roky od startYear do dneška. Události (newsdata.js) a obrázky (newsart.js) se stáhnou až při první potřebě.
import { czk } from './currency.js';
import { state } from './state.js';
import { settings } from './settings.js';
import { TRUCK_KMH, TRUCK_SPEED, priceOf } from './config.js';
import { introducedIn, eraOf } from './eras.js';
import { currentYear } from './trucks.js';
import { cabOpen } from './cabview.js';
import { firmNews } from './rivals.js';
import { firmName, firmColor, ownNews } from './hq.js';
import { paintEmblem } from './hqart.js';

export const PAPER_NAME = 'Bohemský Návěstník';   // vymyšlený název
const NOTICE_MS = 12000;   // jak dlouho visí malé upozornění
// Vzhled podle doby: [od roku, třída v main.css, druh tisku obrázku (newsart.js), barva inkoustu]
const STYLES = [[1918, 'p20', 'engrave', [44, 30, 16]], [1945, 'p50', 'dots', [30, 27, 24]], [1969, 'p70', 'dots', [28, 30, 38]], [1990, 'p90', 'ink'], [2008, 'web', 'color']];
const styleOf = year => STYLES.filter(s => year >= s[0]).pop() || STYLES[0];
const KIND = { unit: ['🚄', 'rychlá elektrická jednotka'], maglev: ['🚅', 'maglev'], truck: ['🚚', 'nákladní auto'], bus: ['🚌', 'autobus'], minibus: ['🚐', 'malý autobus'], plane: ['✈️', 'letadlo'], heli: ['🚁', 'vrtulník'], ship: ['🚢', 'nákladní loď'], shipPax: ['⛴️', 'osobní loď'], steam: ['🚂', 'parní lokomotiva'], diesel: ['🚂', 'motorová lokomotiva'], electric: ['🚆', 'elektrická lokomotiva (jen pod trolej)'] };

const el = id => document.getElementById(id);
const add = (parent, tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; parent.appendChild(e); return e; };
const button = (parent, text, fn, cls) => { const b = add(parent, 'button', text, cls); b.addEventListener('click', fn); return b; };

let NEWS = null, drawNewsArt = null, shown = null, timer = 0;
// Stáhne události a kresby; když to nejde (výpadek připojení), noviny ukážou aspoň nové stroje a zkusí to příště znovu.
async function load() {
  if (NEWS && drawNewsArt) return;
  try { const [d, a] = await Promise.all([import('./newsdata.js'), import('./newsart.js')]); NEWS = d.NEWS; drawNewsArt = a.drawNewsArt; } catch (e) { NEWS = null; }
}
const eventsOf = year => (NEWS && NEWS[year]) || [];
const hasNews = year => eventsOf(year).length > 0 || introducedIn(year).length > 0 || firmNews(year).length > 0 || ownNews(year).length > 0;
const archiveYears = () => { const list = []; for (let y = state.startYear; y <= currentYear(); y++) if (hasNews(y)) list.push(y); return list; };

// Nový rok (volá main.js). Vrací false, když jsou noviny vypnuté (pak stačí hláška dole). Nikdy se nehromadí: nové upozornění nahradí staré a otevřené noviny se nepřepínají.
export function newsYear(year) {
  if (settings.news === 'off') return false;
  load().then(() => {
    if (!hasNews(year)) return;
    if (settings.news === 'full' && shown === null && !cabOpen() && !state.paused) openNews(year); else showNotice(year);
  });
  return true;
}
function hideNotice() { clearTimeout(timer); el('nt').style.display = 'none'; }
function showNotice(year) {
  const nt = el('nt'), ev = eventsOf(year)[0], models = introducedIn(year).map(v => v.name).join(', '); nt.replaceChildren(); clearTimeout(timer);
  const b = button(nt, '', () => openNews(year), 'nto'); add(b, 'b', '📰 Noviny ' + year);
  const fn = firmNews(year); if (!ev && !models && fn.length) add(b, 'small', fn[0]);
  if (ev) add(b, 'small', ev[0]); if (models) add(b, 'small', 'V prodeji: ' + models);
  button(nt, '✕', hideNotice, 'ntx').title = 'Skrýt';
  nt.style.display = 'flex'; timer = setTimeout(hideNotice, NOTICE_MS);
}

export function closeNews() { shown = null; el('nw').style.display = 'none'; el('nw').replaceChildren(); }
// Otevře noviny daného roku, bez roku nejnovější (archiv je ve 3D v Přehled → Zprávy). Hra pod nimi běží dál, jak běžela.
export async function openNews(year) {
  await load(); hideNotice();
  const years = archiveYears(); if (!years.length) return;
  if (!years.includes(year)) year = years[years.length - 1];
  shown = year;
  const nw = el('nw'), i = years.indexOf(year); nw.replaceChildren(); nw.style.display = 'flex';
  paintPaper(nw, year);
  const bar = add(nw, 'div', '', 'nbar');
  button(bar, '◀', () => openNews(years[i - 1])).disabled = i === 0;
  const sel = add(bar, 'select'); sel.title = 'Archiv novin'; years.forEach(y => { const o = add(sel, 'option', y + (eventsOf(y)[0] ? ' – ' + eventsOf(y)[0][0] : ' – nové stroje')); o.value = y; }); sel.value = year;
  sel.addEventListener('change', () => openNews(+sel.value));
  button(bar, '▶', () => openNews(years[i + 1])).disabled = i === years.length - 1;
  button(bar, '✕ Zavřít', closeNews, 'ok');
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && shown !== null) closeNews(); });

function paintPaper(nw, year) {
  const [, cls, print, ink] = styleOf(year), events = eventsOf(year), models = introducedIn(year), pics = [];
  const paper = add(nw, 'div', '', 'paper ' + cls), head = add(paper, 'div', '', 'nhead');
  add(head, 'div', 'Ročník ' + (year - 1917) + ' · smyšlené noviny'); add(head, 'h1', PAPER_NAME); add(head, 'div', '1. ledna ' + year + ' · události roku', 'r');
  const cols = add(paper, 'div', '', 'ncols' + (events.length ? '' : ' one'));
  const article = (parent, ev, tag) => {
    add(parent, 'div', ev[2], 'ntag'); add(parent, tag, ev[0]);
    const cv = add(parent, 'canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Ilustrace: ' + ev[3]); pics.push([cv, ev]); add(parent, 'p', ev[1]);
  };
  if (events[0]) article(add(cols, 'div', '', 'nmain'), events[0], 'h2');
  const side = add(cols, 'div', '', 'nside'); if (events[1]) article(side, events[1], 'h3');
  if (models.length) machines(side, models, year);
  const era = eraOf(year), fresh = era !== eraOf(year - 1);
  if (fresh || events.length < 2 && events.length) { const b = add(side, 'div', '', 'nbox'); add(b, 'h4', (fresh ? 'Nová doba: ' : 'Doba: ') + era.name); add(b, 'div', era.tone); }
  const firms = firmNews(year), own = ownNews(year).slice(-2);   // rubrika o firmách: nejdřív hráčova se znakem, za ní konkurence (vše v jednom odstavci, ať se noviny vejdou na telefon)
  if (firms.length || own.length) {
    const b = add(paper, 'div', '', 'nfirms'); add(b, 'b', 'Z dopravních firem za loňský rok: ');
    if (own.length) { paintEmblem(add(b, 'canvas', '', 'flogo'), state.firm.logo, firmColor(), 16, 3); add(b, 'b', firmName()); b.append(': ' + own.join(' ') + ' '); }
    b.append(firms.slice(own.length ? -1 : -3).join(' '));
  }
  if (drawNewsArt) pics.forEach(([cv, ev]) => { if (cv.clientWidth) drawNewsArt(cv, ev, year, print, ink, cv.clientWidth, Math.min(3, window.devicePixelRatio || 1)); });   // až po rozvržení: rastr sedí na displej; skrytý obrázek (malý displej) se nekreslí
}
// Rubrika „Nové stroje v prodeji“ (data z eras.js). Cena se píše jen v letošních novinách, dřívější ceny by neplatily.
function machines(side, models, year) {
  const box = add(side, 'div', '', 'nbox'); add(box, 'h4', 'Nové stroje v prodeji');
  models.forEach(v => {
    const [icon, kind] = KIND[v.unit ? 'unit' : v.drive || v.kind], row = add(box, 'div'); add(row, 'span', icon, 'ico'); add(row, 'b', v.name);
    row.append((' – ' + (v.electric ? v.kind === 'bus' ? 'elektrický ' : 'elektrické ' : '') + kind + ', ' + Math.round(v.speed / TRUCK_SPEED * TRUCK_KMH) + ' km/h, ' + (v.kind === 'loco' ? 'utáhne ' + v.power + (v.power < 5 ? ' vagóny' : ' vagónů') : v.cap + (v.kind === 'truck' ? ' ks nákladu' : ' míst')) + (year === currentYear() ? ', ' + priceOf(v.cost) + ' ' + czk() : '')).replace(/(\d) /g, '$1\u00a0'));   // číslo a jednotka zůstanou pohromadě
  });
}
