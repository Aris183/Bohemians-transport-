// Horní lišta, tlačítka dole, panel náhledu stavby, panel půjčky a panel auta.
import { COST, START_YEAR, LOAN_MAX, TRUCK_SELL, B } from './config.js';
import { state } from './state.js';
import { settings } from './settings.js';
import { buyTruck, sellTruck, dispatchTruck, recallTruck, trucksOf, depotAt, resolveOrders, cycleOrder, truckStatus, stationById } from './trucks.js';
import { moveGhost, confirmGhost, cancelGhost, buildingInfo } from './buildings.js';
import { borrow, repay, monthlyInterest } from './economy.js';
import { cycleSpeed } from './gameLoop.js';

const el = id => document.getElementById(id);
const h = (tag, html, cls) => { const e = document.createElement(tag); if (html !== undefined) e.innerHTML = html; if (cls) e.className = cls; return e; };
const btn = (text, fn, cls) => { const b = h('button', text, cls); b.addEventListener('click', fn); return b; };
const IDLE_TEXT = 'Táhni prstem pro posun, dva prsty pro přiblížení.';
const BUTTONS = [['station', '🚏', 'Zastávka'], ['depot', '🏠', 'Depo'], ['road', '🛣️', 'Silnice'], ['bridge', '🌉', 'Most'], ['bulldoze', '🚜', 'Buldozer']];
const MODE_HELP = {
  station: 'Klepni na <b>trávu</b> u lesní těžby nebo pily. Náhled pak šipkami doladíš.',
  depot: 'Klepni na <b>trávu</b>, kde má stát depo. Náhled pak šipkami doladíš.',
  road: 'Táhni jedním prstem: vytyčíš <b>rovnou čáru</b> silnice (10 Kč za pole), postaví se po puštění prstu. Mapu posouváš <b>dvěma prsty</b>.',
  bridge: 'Táhni jedním prstem přes <b>vodu</b>: vytyčíš rovný most (50 Kč za pole), musí navazovat na břeh. Mapu posouváš <b>dvěma prsty</b>.',
  bulldoze: 'Klepni na zastávku nebo depo, nebo táhni rovnou čáru přes les (15 Kč), silnici a most. Mapu posouváš <b>dvěma prsty</b>.',
};
const SPEED_LABELS = ['▶ ×1', '▶▶ ×2', '▶▶▶ ×4', '⏸'];
const btns = {};
let confirmBtn, shownTruck = null, shownInfo = null, truckSig = '', depotSig = '';
const sigOf = k => k.id + ':' + k.out + ':' + k.returning;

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
  if (state.truckSel) {
    if (sigOf(state.truckSel) !== truckSig) showTruck(state.truckSel);   // vlaječka se změnila (auto dojelo do depa)
    else el('ts').innerHTML = truckStatus(state.truckSel);
  }
  if (state.infoSel) {
    const info = buildingInfo(state.infoSel);
    if (!info) { state.infoSel = null; refreshPanels(); }
    else if (state.bld[state.infoSel.y][state.infoSel.x] === B.DEPOT && depotAt(state.infoSel) && trucksOf(depotAt(state.infoSel)).map(sigOf).join() !== depotSig) showInfo();
    else el('bl').innerHTML = info.lines.join('<br>');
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
  const depot = state.bld[state.infoSel.y][state.infoSel.x] === B.DEPOT ? depotAt(state.infoSel) : null;
  if (depot) {
    const mine = trucksOf(depot); depotSig = mine.map(sigOf).join();
    // nabídka vozidel (zatím jen nákladní auto na dřevo)
    const offer = h('div', '', 'orow');
    offer.appendChild(h('span', '🚚 <b>Nákladní auto na dřevo</b><br>' + COST.truck + ' Kč · veze 20 ks'));
    offer.appendChild(btn('Koupit', () => { say(buyTruck(depot)); refreshHud(); showInfo(); }, 'ok'));
    bp.appendChild(offer);
    mine.forEach(k => {
      const row = h('div', '', 'orow');
      row.appendChild(h('span', 'Auto <b>' + k.id + '</b> ' + (k.out ? '🟢 jede' : '🔴 v depu')));
      row.appendChild(btn('Nastavit', () => { state.infoSel = null; state.truckSel = k; state.redraw = true; refreshPanels(); }));
      row.appendChild(btn(k.out ? '🔴 Do depa' : '🟢 Vyslat', () => { say(k.out ? recallTruck(k) : dispatchTruck(k)); refreshHud(); showInfo(); }));
      bp.appendChild(row);
    });
  }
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
  state.infoSel = null; truckSig = sigOf(k);
  const tp = el('tp'); tp.replaceChildren(); resolveOrders(k);
  tp.appendChild(h('div', '<b>Auto ' + k.id + '</b> · <span id="ts"></span>', 'full'));
  [['from', 'Odkud'], ['to', 'Kam']].forEach(([field, label]) => {
    const st = stationById(k[field]), row = h('div', '', 'orow');
    row.appendChild(h('span', label + ': <b>' + (st ? st.name : 'žádná zastávka') + '</b>'));
    row.appendChild(btn('◀', () => { cycleOrder(k, field, -1); showTruck(k); }));
    row.appendChild(btn('▶', () => { cycleOrder(k, field, 1); showTruck(k); }));
    tp.appendChild(row);
  });
  // vlaječka: zelená = jede podle trasy, červená = stojí v depu (jedoucí auto se pošle zpět)
  if (k.out) tp.appendChild(btn(k.returning ? '🔴 Vrací se do depa' : '🔴 Poslat do depa', () => { say(recallTruck(k)); showTruck(k); }, 'wide'));
  else {
    tp.appendChild(btn('🟢 Poslat na cestu', () => { say(dispatchTruck(k)); showTruck(k); }, 'wide ok'));
    tp.appendChild(btn('Prodat auto (+' + TRUCK_SELL + ' Kč)', () => { say(sellTruck(k)); state.truckSel = null; refreshHud(); refreshPanels(); }, 'wide'));
  }
  tp.appendChild(btn('Zavřít', () => { state.truckSel = null; state.redraw = true; refreshPanels(); }));
  tp.style.display = 'flex'; el('ts').innerHTML = truckStatus(k);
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
