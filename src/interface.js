// Horní lišta, tlačítka dole, panel náhledu stavby, panel půjčky a panel auta.
import { COST, START_YEAR, LOAN_MAX } from './config.js';
import { state } from './state.js';
import { settings } from './settings.js';
import { buyTruck, resolveOrders, cycleOrder, truckStatus, stationById } from './trucks.js';
import { moveGhost, confirmGhost, cancelGhost, buildingInfo } from './buildings.js';
import { borrow, repay, monthlyInterest } from './economy.js';
import { cycleSpeed } from './gameLoop.js';

const el = id => document.getElementById(id);
const h = (tag, html, cls) => { const e = document.createElement(tag); if (html !== undefined) e.innerHTML = html; if (cls) e.className = cls; return e; };
const btn = (text, fn, cls) => { const b = h('button', text, cls); b.addEventListener('click', fn); return b; };
const IDLE_TEXT = 'Táhni prstem pro posun, dva prsty pro přiblížení.';
const BUTTONS = [['station', '🚏', 'Zastávka'], ['depot', '🏠', 'Depo'], ['road', '🛣️', 'Silnice'], ['bridge', '🌉', 'Most'], ['bulldoze', '🚜', 'Buldozer'], ['truck', '🚚', 'Auto']];
const MODE_HELP = {
  station: 'Klepni na <b>trávu</b> u lesní těžby nebo pily. Náhled pak šipkami doladíš.',
  depot: 'Klepni na <b>trávu</b>, kde má stát depo. Náhled pak šipkami doladíš.',
  road: 'Táhni prstem po <b>trávě</b> a stavíš silnici (10 Kč za pole).',
  bridge: 'Táhni prstem přes <b>vodu</b> a stavíš most (50 Kč za pole). Musí navazovat na břeh nebo silnici.',
  bulldoze: 'Klepni na zastávku nebo depo, nebo táhni prstem přes les (15 Kč), silnici a most.',
};
const SPEED_LABELS = ['▶ ×1', '▶▶ ×2', '▶▶▶ ×4', '⏸'];
const btns = {};
let confirmBtn, shownTruck = null, shownInfo = null;

// Datum z čísla dne (rok má 12 měsíců po 30 dnech).
export function formatDate(day) {
  const yr = START_YEAR + Math.floor(day / 360), mo = Math.floor(day % 360 / 30) + 1, dd = day % 30 + 1;
  return dd + '. ' + mo + '. ' + yr;
}

export const say = html => { el('i').innerHTML = html; };
// Nápověda se zobrazí jen když je zapnutá v Nastavení. Důležité hlášky (chyby, výsledky) jdou přes say().
export const sayHint = html => say(settings.hints ? html : '');

export function refreshHud() {
  el('m').innerHTML = '<b>' + state.money + ' Kč</b>' + (state.loan ? ' · dluh ' + state.loan : '') + ' ▾';
  el('d').textContent = formatDate(state.day);
  if (state.truckSel) el('ts').textContent = truckStatus(state.truckSel);
  if (state.infoSel) {
    const info = buildingInfo(state.infoSel);
    if (!info) { state.infoSel = null; refreshPanels(); } else el('bl').innerHTML = info.lines.join('<br>');
  }
}

// Otevře panel s informacemi o budově (o = její levý horní roh).
export function openInfo(o) {
  state.truckSel = null; state.infoSel = { x: o.x, y: o.y }; state.redraw = true; refreshPanels(); say('');
}
function showInfo() {
  const bp = el('bp'), info = buildingInfo(state.infoSel);
  bp.replaceChildren();
  if (!info) { state.infoSel = null; shownInfo = null; bp.style.display = 'none'; return; }
  bp.appendChild(h('div', '<b>' + info.title + '</b>', 'full'));
  const l = h('div', info.lines.join('<br>'), 'full'); l.id = 'bl'; bp.appendChild(l);
  bp.appendChild(btn('Zavřít', () => { state.infoSel = null; state.redraw = true; refreshPanels(); }));
  bp.style.display = 'flex';
}

export function refreshButtons() { for (const k in btns) btns[k].className = k === state.mode ? 'on' : ''; }

// Přepíná, který panel je vidět: náhled stavby (místo spodních tlačítek) a panel vybraného auta.
export function refreshPanels() {
  const g = state.ghost;
  el('bar').style.display = g ? 'none' : 'flex';
  el('gp').style.display = g ? 'flex' : 'none';
  if (g) confirmBtn.textContent = 'Potvrdit (' + COST[g.mode] + ')';
  if (state.truckSel !== shownTruck) {
    shownTruck = state.truckSel;
    if (shownTruck) showTruck(shownTruck); else el('tp').style.display = 'none';
  }
  const ik = state.infoSel ? state.infoSel.x + ',' + state.infoSel.y : null;
  if (ik !== shownInfo) { shownInfo = ik; if (ik) showInfo(); else el('bp').style.display = 'none'; }
}

// Po spuštění nové nebo načtené hry srovná celé rozhraní se stavem hry.
export function syncUI() {
  state.truckSel = null; state.infoSel = null; state.ghost = null; state.mode = null;
  el('lp').style.display = 'none';
  el('sp').textContent = SPEED_LABELS[state.speedIndex];
  refreshHud(); refreshButtons(); refreshPanels(); sayHint(IDLE_TEXT);
}

function showTruck(k) {
  state.infoSel = null;
  const tp = el('tp'); tp.replaceChildren(); resolveOrders(k);
  tp.appendChild(h('div', '<b>Auto ' + k.id + '</b> · <span id="ts"></span>', 'full'));
  [['from', 'Odkud'], ['to', 'Kam']].forEach(([field, label]) => {
    const st = stationById(k[field]), row = h('div', '', 'orow');
    row.appendChild(h('span', label + ': <b>' + (st ? st.name : 'žádná zastávka') + '</b>'));
    row.appendChild(btn('◀', () => { cycleOrder(k, field, -1); showTruck(k); }));
    row.appendChild(btn('▶', () => { cycleOrder(k, field, 1); showTruck(k); }));
    tp.appendChild(row);
  });
  tp.appendChild(btn('Zavřít', () => { state.truckSel = null; state.redraw = true; refreshPanels(); }));
  tp.style.display = 'flex'; el('ts').textContent = truckStatus(k);
}

function showLoan() {
  const lp = el('lp');
  lp.innerHTML = '<div style="width:100%;margin-bottom:6px">Dluh: <b>' + state.loan + ' Kč</b> · úrok 1 % měsíčně' +
    (state.loan ? ' (≈ ' + monthlyInterest() + ' Kč)' : '') + '<br>Limit půjčky: ' + LOAN_MAX + ' Kč</div>' +
    '<button id="lb">Půjčit 5 000</button><button id="lr">Splatit 5 000</button><button id="lc">Zavřít</button>';
  el('lb').onclick = () => { const msg = borrow(); if (msg) say(msg); refreshHud(); showLoan(); };
  el('lr').onclick = () => { repay(); refreshHud(); showLoan(); };
  el('lc').onclick = () => { lp.style.display = 'none'; };
}

export function initUI() {
  BUTTONS.forEach(([key, icon, name]) => {
    const b = btn(icon + ' ' + name + (COST[key] ? ' (' + COST[key] + ')' : ''), () => {
      state.infoSel = null;
      if (key === 'truck') { say(buyTruck()); refreshHud(); return; }
      cancelGhost(); state.mode = state.mode === key ? null : key; refreshButtons(); refreshPanels();
      sayHint(state.mode ? MODE_HELP[key] : IDLE_TEXT);
    });
    btns[key] = b; el('bar').appendChild(b);
  });
  // panel náhledu: šipky (po směru os izometrické mapy) + potvrdit/zrušit
  const gp = el('gp');
  [['↖', -1, 0], ['↗', 0, -1], ['↙', 0, 1], ['↘', 1, 0]].forEach(([sym, dx, dy]) => gp.appendChild(btn(sym, () => say(moveGhost(dx, dy)), 'arrow')));
  confirmBtn = btn('Potvrdit', () => { say(confirmGhost()); refreshButtons(); refreshPanels(); }, 'wide ok');
  gp.appendChild(confirmBtn);
  gp.appendChild(btn('Zrušit', () => { cancelGhost(); refreshButtons(); refreshPanels(); sayHint(IDLE_TEXT); }, 'wide'));

  el('sp').addEventListener('click', () => { cycleSpeed(); el('sp').textContent = SPEED_LABELS[state.speedIndex]; });
  el('m').addEventListener('click', () => {
    const lp = el('lp');
    if (lp.style.display === 'flex') lp.style.display = 'none'; else { lp.style.display = 'flex'; showLoan(); }
  });
  refreshHud();
}
