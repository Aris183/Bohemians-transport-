// Panel města (klepnutí na dům): co všechno může firma ve městě udělat. U každé volby je předem cena i účinek. Pravidla jsou v townwork.js, rating.js a buildings.js.
import { czk } from './currency.js';
import { ADS, COST, RATING } from './config.js';
import { state } from './state.js';
import { houseDemolition, bribeCost, bribeWait, ratingLine } from './rating.js';
import { townOfHouse } from './towns.js';
import { adCost, adEffect, adOf, adStops, fundCost, FUND_EFFECT } from './townwork.js';
import { seizeHouse, giveTrees, giveBribe, giveAd, giveFund, demolish } from './buildings.js';

let sureOf = '', adLv = 0;   // drahé a riskantní věci se potvrzují druhým klepnutím; adLv = vybraná velikost kampaně
const kc = v => v.toLocaleString('cs-CZ') + ' ' + czk();
// ui = { h, btn, say, redraw (znovu postaví panel), done (po akci: peníze a panel) }
export function townButtons(bp, o, { h, btn, say, redraw, done }) {
  const box = h('div', '', 'full twn'), t = townOfHouse(o.x, o.y), id = o.x + ',' + o.y; bp.appendChild(box);
  const act = (key, text, cost, note, sure, fn) => {
    const on = sureOf === key + id, b = btn(on ? sure : text + ' (' + kc(cost) + ')', () => { if (sure && !on) { sureOf = key + id; return redraw(); } sureOf = ''; say(fn(o)); done(); }, on ? 'on' : '');
    b.disabled = state.money < cost; box.appendChild(b); if (note) box.appendChild(h('small', note));
  };
  box.appendChild(h('div', ratingLine(t)));
  const run = adOf(t), n = adStops(t, adLv), pick = h('div', '', 'twp'); pick.appendChild(h('span', '📣 Reklama:'));
  ADS.forEach((a, i) => pick.appendChild(btn(a.name, () => { adLv = i; redraw(); }, adLv === i ? 'on' : ''))); box.appendChild(pick);
  act('r', 'Spustit ' + ADS[adLv].name.replace(/á$/, 'ou').replace(/í$/, 'í') + ' kampaň', adCost(t, adLv), adEffect(adLv) + '. ' + (run ? 'Teď běží ' + run.name + '.' : n ? 'Zasáhne tvých zastávek: ' + n + '. Vyplatí se, když mají vozidla volná místa.' : '<b class="neg">Zatím tu v dosahu nemáš osobní zastávku.</b>'), '', q => giveAd(q, adLv));
  act('t', '🌳 Vysadit stromy', COST.plant * RATING.trees, 'Hodnocení +' + RATING.plant * RATING.trees + ', nejvýš do ' + (RATING.demolish + 50) + '.', '', giveTrees);
  act('f', '🏗️ Dotace na domy', fundCost(t), FUND_EFFECT[0].toUpperCase() + FUND_EFFECT.slice(1) + '.', '', giveFund);
  const w = bribeWait(t); act('b', '🤝 Podplatit město', bribeCost(t), 'Hodnocení +' + RATING.bribe + ', ale z ' + Math.round(RATING.caught * 100) + ' % to praskne a klesne na -200.' + (w ? ' Znovu až za ' + w + ' dní.' : ''), 'Opravdu podplatit? Může to prasknout', giveBribe);
  const buy = houseDemolition(o.x, o.y), q = buy.ok ? buy : houseDemolition(o.x, o.y, true);
  if (q.ok) act('d', buy.ok ? '🏚 Vykoupit a zbourat' : '⚖️ Vyvlastnit a zbourat', q.cost, buy.ok ? 'Hodnocení klesne podle velikosti domu.' : 'Desetkrát dražší a hodnocení klesne víc: město s bouráním nesouhlasí.', 'Opravdu zbourat dům? (' + kc(q.cost) + ')', buy.ok ? demolish : seizeHouse);
}
