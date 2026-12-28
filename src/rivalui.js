// Záložka Přehled → Konkurence: žebříček firem, jejich linky a obchod s podíly. Data a pravidla jsou v rivals.js, tady se jen kreslí tlačítka.
import { czk } from './currency.js';
import { state } from './state.js';
import { STAKE, RIVAL_LEVELS, rivalsOn, rivalValue, playerValue, controlled, lineName, cutOf, buyPrice, sellStakePrice, takeoverCash, buyStake, sellStake, ownSold, ownPrice, backPrice, whyNotSellOwn, sellOwn, buyBack, buyers, ownerName, inNeed } from './rivals.js';
import { firmName, firmColor, esc } from './hq.js';
import { yearOf } from './eras.js';
import { mark } from './rivalinfo.js';

const kc = n => Math.round(n).toLocaleString('cs-CZ') + ' ' + czk(), plural = (n, a, b, c) => n + ' ' + (n === 1 ? a : n > 1 && n < 5 ? b : c);
let sure = null, buyer = 0;   // sure = nevratnější krok čeká na druhé klepnutí; buyer = komu prodat podíl vlastní firmy
// ui = { h, btn, say, refresh } z interface.js
export function showRivals(p, { h, btn, say, refresh, show }) {
  const act = fn => () => { sure = null; say(fn()); refresh(); }, small = (box, html) => box.appendChild(h('small', html, 'rvt'));
  if (!rivalsOn()) { p.appendChild(h('div', '<b>🏢 Konkurence je v této hře vypnutá.</b><br><small>Zapneš ji v Nové hře (volba Konkurence). Starší uložené hry pokračují bez ní.</small>', 'full')); return; }
  const R = state.rivals, sold = ownSold(), all = [{ name: esc(firmName()), color: firmColor(), v: playerValue(), me: true }, ...R.firms.map(f => ({ name: f.name, color: f.color, v: rivalValue(f) }))].sort((a, b) => b.v - a.v), top = Math.max(1, ...all.map(q => q.v));
  p.appendChild(h('div', '<b>Hodnota firem</b> <small>(konkurence ' + RIVAL_LEVELS[R.level].name + ')</small>' + all.map(q => '<div class="rvb' + (q.me ? ' me' : '') + '"><span>' + q.name + '</span><i><u style="width:' + Math.max(1, Math.round(Math.max(0, q.v) / top * 100)) + '%;background:' + q.color + '"></u></i><b' + (q.v < 0 ? ' class="neg"' : '') + '>' + kc(q.v) + '</b></div>').join(''), 'full'));
  if (!R.firms.length) p.appendChild(h('div', '<small>Zatím tu žádný konkurent není. Časem nějaký vznikne.</small>', 'full'));
  R.firms.forEach(f => {
    const box = h('div', '', 'rv'), cars = f.lines.reduce((s, l) => s + l.cars.length, 0), yr = f.hist.reduce((s, v) => s + v, 0);
    box.style.borderLeftColor = f.color;
    box.appendChild(h('div', '<b>' + f.name + '</b> <small>od roku ' + yearOf(f.founded, state.startYear) + ' · ' + plural(cars, 'vozidlo', 'vozidla', 'vozidel') + '</small>'));
    small(box, 'Zisk za poslední rok: <b' + (yr < 0 ? ' class="neg"' : '') + '>' + kc(yr) + '</b> · ' + (f.money < 0 ? '<b class="neg">v mínusu ' + kc(-f.money) + '</b>' : 'v pokladně ' + kc(f.money)) + (f.loan ? ' · dluh ' + kc(f.loan) : ''));
    f.lines.forEach(l => { const c = cutOf(l.a, l.b); small(box, mark(l) + lineName(l) + (l.ready === false ? ' <i>(staví se)</i>' : '') + (c >= 0.01 && !controlled(f) ? ' · <b class="neg">bere ti ' + Math.round(c * 100) + ' % lidí</b>' : '')); });
    if (!f.lines.length) small(box, 'Zatím nemá žádnou linku.');
    if (f.pct) small(box, 'Tvůj podíl: <b>' + f.pct + ' %</b>' + (controlled(f) ? ' (rozhoduješ, nekonkuruje ti)' : '') + ' · zaplaceno ' + kc(f.paid) + ' · minulý měsíc ti vyplatila ' + kc(f.div || 0));
    if (f.pct + STAKE.step >= 100) small(box, 'Posledních 10 % firmu převezme: zanikne a připadne ti asi ' + kc(takeoverCash(f)) + '.');
    const row = h('div', '', 'rvr'), pr = buyPrice(f), buy = btn('+10 % za ' + kc(pr), act(() => buyStake(f.id)), 'ok'); buy.disabled = state.money < pr; row.appendChild(buy);
    if (f.pct) row.appendChild(btn('−10 % za ' + kc(sellStakePrice(f)), act(() => sellStake(f.id))));
    if (f.hq && show) row.appendChild(btn('📍 Sídlo', () => show(f.hq)));
    box.appendChild(row); p.appendChild(box);
  });
  // vlastní firma
  const own = h('div', '', 'rv'), why = whyNotSellOwn(), list = buyers(); own.style.borderLeftColor = firmColor();
  own.appendChild(h('div', '<b>' + esc(firmName()) + '</b> <small>patří ti ' + (100 - sold) + ' %</small>'));
  if (sold) small(own, 'Zbytek drží: ' + [...new Set(R.sold.map(s => s.id))].map(id => ownerName(id) + ' ' + R.sold.filter(s => s.id === id).length * STAKE.step + ' %').join(', ') + '. Dostávají ' + Math.round(sold * STAKE.pay) + ' % tvého měsíčního zisku.');
  small(own, why || 'Prodej podílu přinese peníze hned. Za každých 10 % pak odevzdáš 5 % měsíčního zisku, dokud podíl neodkoupíš.');
  const row = h('div', '', 'rvr');
  if (inNeed() && !why) {
    const f = list[buyer % list.length], go = sure === 'own';
    if (list.length > 1) row.appendChild(btn('Komu: ' + f.name, () => { buyer++; refresh(); }));
    row.appendChild(btn(go ? 'Opravdu prodat za ' + kc(ownPrice()) + '?' : '−10 % za ' + kc(ownPrice()), go ? act(() => sellOwn(f.id)) : () => { sure = 'own'; refresh(); }));
  }
  if (sold) { const b = btn('+10 % zpět za ' + kc(backPrice()), act(buyBack), 'ok'); b.disabled = state.money < backPrice(); row.appendChild(b); }
  if (row.firstChild) own.appendChild(row); p.appendChild(own);
  if (R.news.length) p.appendChild(h('div', '<b>Zprávy z dopravy</b>' + R.news.slice(-6).reverse().map(n => '<br><small>' + n.y + ' · <b>' + n.n + '</b>: ' + n.t + '</small>').join(''), 'full'));
}
