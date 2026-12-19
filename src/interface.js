// Horní lišta, tlačítka dole, panel náhledu stavby, panel půjčky a panel auta.
import { COST, START_YEAR, LOAN_MAX } from './config.js';
import { state } from './state.js';
import { buyTruck, resolveOrders, cycleOrder, truckStatus, stationById } from './trucks.js';
import { moveGhost, confirmGhost, cancelGhost } from './buildings.js';
import { borrow, repay, monthlyInterest } from './economy.js';
import { cycleSpeed } from './gameLoop.js';

const el = id => document.getElementById(id);
const h = (tag, html, cls) => { const e = document.createElement(tag); if (html !== undefined) e.innerHTML = html; if (cls) e.className = cls; return e; };
const btn = (text, fn, cls) => { const b = h('button', text, cls); b.addEventListener('click', fn); return b; };
const IDLE_TEXT = 'Táhni prstem pro posun, dva prsty pro přiblížení.';
const BUTTONS = [['station', 'Zastávka'], ['depot', 'Depo'], ['road', 'Silnice'], ['bulldoze', 'Buldozer'], ['truck', 'Auto']];
const MODE_HELP = {
  station: 'Klepni na <b>trávu</b> u lesní těžby nebo pily. Náhled pak šipkami doladíš.',
  depot: 'Klepni na <b>trávu</b>, kde má stát depo. Náhled pak šipkami doladíš.',
  road: 'Táhni prstem po <b>trávě</b> a stavíš silnici (10 Kč za pole).',
  bulldoze: 'Klepni na silnici, zastávku nebo depo, které chceš zbourat.',
};
const SPEED_LABELS = ['▶ ×1', '▶▶ ×2', '▶▶▶ ×4', '⏸'];
const btns = {};
let confirmBtn, shownTruck = null;

export const say = html => { el('i').innerHTML = html; };

export function refreshHud() {
  el('m').innerHTML = '<b>' + state.money + ' Kč</b>' + (state.loan ? ' · dluh ' + state.loan : '') + ' ▾';
  const yr = START_YEAR + Math.floor(state.day / 360), mo = Math.floor(state.day % 360 / 30) + 1, dd = state.day % 30 + 1;
  el('d').textContent = dd + '. ' + mo + '. ' + yr;
  if (state.truckSel) el('ts').textContent = truckStatus(state.truckSel);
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
}

function showTruck(k) {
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
  BUTTONS.forEach(([key, name]) => {
    const b = btn(name + (COST[key] ? ' (' + COST[key] + ')' : ''), () => {
      if (key === 'truck') { say(buyTruck()); refreshHud(); return; }
      cancelGhost(); state.mode = state.mode === key ? null : key; refreshButtons(); refreshPanels();
      say(state.mode ? MODE_HELP[key] : IDLE_TEXT);
    });
    btns[key] = b; el('bar').appendChild(b);
  });
  // panel náhledu: šipky (po směru os izometrické mapy) + potvrdit/zrušit
  const gp = el('gp');
  [['↖', -1, 0], ['↗', 0, -1], ['↙', 0, 1], ['↘', 1, 0]].forEach(([sym, dx, dy]) => gp.appendChild(btn(sym, () => say(moveGhost(dx, dy)), 'arrow')));
  confirmBtn = btn('Potvrdit', () => { say(confirmGhost()); refreshButtons(); refreshPanels(); }, 'wide ok');
  gp.appendChild(confirmBtn);
  gp.appendChild(btn('Zrušit', () => { cancelGhost(); refreshButtons(); refreshPanels(); say(IDLE_TEXT); }, 'wide'));

  el('sp').addEventListener('click', () => { cycleSpeed(); el('sp').textContent = SPEED_LABELS[state.speedIndex]; });
  el('m').addEventListener('click', () => {
    const lp = el('lp');
    if (lp.style.display === 'flex') lp.style.display = 'none'; else { lp.style.display = 'flex'; showLoan(); }
  });
  refreshHud();
}
