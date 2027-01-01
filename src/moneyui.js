// Okno Finance (jako v OpenTTD): nahoře půjčka, pod ní tabulka příjmů a výdajů po letech nebo měsících, na třetí záložce rozpis příštího vyúčtování a vozidla, která prodělávají.
// Čísla počítají finance.js, economy.js a outlook.js, tady se jen kreslí.
import { state } from './state.js';
import { LOAN } from './config.js';
import { czk } from './currency.js';
import { borrow, repay, monthlyInterest } from './economy.js';
import { monthRate } from './difficulty.js';
import { FIN_INCOME, FIN_EXPENSE, DETAIL, lastYears, sumOf } from './finance.js';
import { monthBill, billSum, trend, monthsLeft, losers, vehAvg, whyLoss } from './outlook.js';
import { vehName } from './trucks.js';

let tab = 'years'; const TABS = [['years', 'Roky'], ['months', 'Měsíce'], ['bill', 'Náklady']];
const n0 = v => Math.abs(Math.round(v)).toLocaleString('cs-CZ').replace(/\s/g, '\u202f'), kc = v => (v < 0 ? '−' : '') + n0(v) + '\u202f' + czk(), num = v => (v ? (v > 0 ? '+' : '−') + n0(v) : '–'), cls = v => (v < 0 ? 'neg' : v > 0 ? 'pos' : '');
const row = (name, vals, c) => '<tr' + (c ? ' class="' + c + '"' : '') + '><td>' + name + '</td>' + vals.map(v => '<td class="' + cls(v) + '">' + num(v) + '</td>').join('') + '</tr>';
function table() {
  const f = state.fin || { cur: {}, hist: [], total: {} }, y = lastYears(), cols = tab === 'years' ? [['Letos', y[0].rec], ['Loni', y[1].rec], ['Celkem', f.total]] : [['Teď', f.cur], ['Minulý', f.hist[0] || {}], ['Před 2', f.hist[1] || {}], ['Před 3', f.hist[2] || {}]], n = cols.length + 1;
  const lines = (rows, sub) => rows.map(([k, name]) => (cols.some(c => c[1][k]) ? row(name, cols.map(c => c[1][k] || 0)) + (sub && DETAIL[k] || []).map(([q, m]) => (cols.some(c => c[1][q]) ? row(m, cols.map(c => c[1][q] || 0), 'sub') : '')).join('') : '')).join('');
  return '<table class="ft"><tr class="top"><th></th>' + cols.map(c => '<th>' + c[0] + '</th>').join('') + '</tr><tr class="sec"><td colspan="' + n + '">Příjmy</td></tr>' + lines(FIN_INCOME) + row('<b>Příjmy celkem</b>', cols.map(c => sumOf(c[1], FIN_INCOME)), 'sum') +
    '<tr class="sec"><td colspan="' + n + '">Výdaje</td></tr>' + lines(FIN_EXPENSE, true) + row('<b>Výdaje celkem</b>', cols.map(c => sumOf(c[1], FIN_EXPENSE)), 'sum') + row('<b>Zisk</b>', cols.map(c => sumOf(c[1], FIN_INCOME) + sumOf(c[1], FIN_EXPENSE)), 'sum big') + '</table>';
}
// Co se zaplatí příští měsíc a za co, jak dlouho vydrží peníze a která vozidla prodělávají.
function bills(p, { h, open }) {
  const bill = monthBill(), t = trend(), left = monthsLeft(), bad = losers(), box = h('div', '', 'full'); box.id = 'outlook';
  box.innerHTML = (t === null ? '' : '<div class="mtr">' + (t < 0 ? '📉' : '📈') + ' Provoz <b class="' + cls(t) + '">' + num(t) + ' ' + czk() + '</b> měsíčně' + (left !== null && left < 24 ? ' · peníze vydrží <b' + (left < 4 ? ' class="neg"' : '') + '>' + (left < 1 ? 'necelý měsíc' : left + (left === 1 ? ' měsíc' : left < 5 ? ' měsíce' : ' měsíců')) + '</b>' : '') + '</div>') +
    '<table class="ft"><tr class="sec"><td colspan="3">Příští měsíc</td></tr>' + bill.map(q => '<tr><td>' + q[0] + '</td><td>' + q[1] + '</td><td>' + kc(q[2]) + '</td></tr>').join('') + '<tr class="sum big"><td><b>Celkem</b></td><td></td><td><b>' + kc(billSum(bill)) + '</b></td></tr></table>'; p.appendChild(box);
  if (!bad.length) return; const l = h('div', '<div class="mtr"><b class="neg">Prodělávají: ' + bad.length + '</b></div>', 'full'); l.id = 'losers';
  bad.slice(0, 8).forEach(k => { const b = h('button', '<span>' + vehName(k) + '<small>' + whyLoss(k) + '</small></span><b class="neg">' + num(vehAvg(k)) + ' ' + czk() + '/měs.</b>', 'lrw'); b.addEventListener('click', () => open(k)); l.appendChild(b); }); p.appendChild(l);
}
// ui = { h, btn, say, refresh, open(vozidlo) }
export function drawMoney(p, ui) {
  const { h, btn, say, refresh } = ui, bank = h('div', '', 'full bank');
  bank.appendChild(h('span', '🏦 Půjčka <b>' + kc(state.loan) + '</b><small>z ' + kc(LOAN.max) + ' · úrok ' + (Math.round(monthRate() * 1000) / 10).toLocaleString('cs-CZ') + ' % měsíčně' + (state.loan ? ' (' + kc(monthlyInterest()) + ')' : '') + '</small>'));
  const add = btn('Půjčit ' + n0(LOAN.step), () => { const m = borrow(); if (m) say(m); refresh(); }), pay = btn('Splatit ' + n0(LOAN.step), () => { repay(); refresh(); }); add.id = 'lb'; pay.id = 'lr'; add.disabled = state.loan + LOAN.step > LOAN.max; pay.disabled = !state.loan || state.money <= 0; bank.append(add, pay); p.appendChild(bank);
  const tabs = h('div', '', 'tabs seg'); TABS.forEach(([k, name]) => { const b = btn(name, () => { tab = k; refresh(); }); if (k === tab) b.className = 'on'; tabs.appendChild(b); }); p.appendChild(tabs);
  if (tab === 'bill') bills(p, ui); else p.appendChild(h('div', table(), 'full'));
}
export const moneyTab = () => tab;
