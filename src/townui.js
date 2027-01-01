// Okno města (klepnutí na dům): nahoře přehled, pod ním úzký seznam toho, co smí firma ve městě udělat (ikona, název, cena, ⓘ co to udělá). Pravidla jsou v townwork.js, rating.js a buildings.js.
import { czk } from './currency.js';
import { ADS, COST, RATING, TOWN_SIZES } from './config.js';
import { state } from './state.js';
import { houseDemolition, bribeCost, bribeWait, ratingName, ratingOf } from './rating.js';
import { townOfHouse } from './towns.js';
import { paxPerMonth, waitingTotal } from './passengers.js';
import { adCost, adEffect, adOf, adStops, fundCost, FUND_EFFECT } from './townwork.js';
import { seizeHouse, giveTrees, giveBribe, giveAd, giveFund, demolish } from './buildings.js';
import { infoBtn, infoOpen, townBar } from './wins.js';

let sureOf = '', adLv = 0;   // drahé a riskantní věci se potvrzují druhým klepnutím; adLv = vybraná velikost kampaně
const kc = v => v.toLocaleString('cs-CZ') + ' ' + czk(), num = n => Math.round(n).toLocaleString('cs-CZ');
// Přehled města jedním řádkem ikon a hodnocení firmy jako proužek od −1000 do 1000.
export function townCard(t) {
  const wait = state.stations.reduce((n, s) => n + (!s.co && s.town === t.id ? waitingTotal(s) : 0), 0), r = Math.round(ratingOf(t)), run = adOf(t);
  return '<div class="crow"><span class="chip">🏘️ <b>' + t.name + '</b> <small>' + TOWN_SIZES[t.kind].name + '</small></span></div><div class="crow"><span class="chip" title="obyvatel">👥 <b>' + num(t.pop) + '</b></span><span class="chip" title="cestujících měsíčně">🧍 <b>' + num(paxPerMonth(t)) + '</b><small>/měs.</small></span><span class="chip" title="čeká na tvých zastávkách">🚏 <b>' + num(wait) + '</b></span>' +
    (run ? '<span class="chip">📣 ' + run.name + '</span>' : '') + (t.fund ? '<span class="chip">🏗️ ' + t.fund.n + '</span>' : '') + '</div><div class="crow">' + townBar(r) + '<span class="chip"><b>' + (r > 0 ? '+' : '') + r + '</b> <small>' + ratingName(t) + '</small></span></div>';
}
// ui = { h, btn, say, redraw (znovu postaví panel), done (po akci: peníze a panel) }
export function townButtons(bp, o, { h, btn, say, redraw, done }) {
  const box = h('div', '', 'full twn'), t = townOfHouse(o.x, o.y), id = o.x + ',' + o.y; bp.appendChild(box);
  const act = (key, icon, text, cost, note, sure, fn) => {
    const on = sureOf === key + id, b = btn('<i>' + icon + '</i><span>' + (on ? sure : text) + '</span><b>' + kc(cost) + '</b>', () => { if (sure && !on) { sureOf = key + id; return redraw(); } sureOf = ''; say(fn(o)); done(); }, 'tgo' + (on ? ' on' : ''));
    b.disabled = state.money < cost; const row = h('div', '', 'tact'); row.append(b, infoBtn(btn, 'a' + key, redraw)); box.appendChild(row); if (infoOpen('a' + key)) box.appendChild(h('small', note));
  };
  const n = adStops(t, adLv), pick = h('div', '', 'twp'); pick.appendChild(h('span', '📣 Reklama'));
  ADS.forEach((a, i) => pick.appendChild(btn(a.name, () => { adLv = i; redraw(); }, adLv === i ? 'on' : ''))); box.appendChild(pick);
  act('r', '📣', 'Spustit ' + ADS[adLv].name.replace(/á$/, 'ou').replace(/í$/, 'í') + ' kampaň', adCost(t, adLv), adEffect(adLv) + '. ' + (n ? 'Zasáhne tvých zastávek: ' + n + '.' : '<b class="neg">Zatím tu v dosahu nemáš osobní zastávku.</b>'), '', q => giveAd(q, adLv));
  act('t', '🌳', 'Vysadit stromy', COST.plant * RATING.trees, 'Hodnocení +' + RATING.plant * RATING.trees + ', nejvýš do ' + (RATING.demolish + 50) + '.', '', giveTrees);
  act('f', '🏗️', 'Dotace na domy', fundCost(t), FUND_EFFECT[0].toUpperCase() + FUND_EFFECT.slice(1) + '.', '', giveFund);
  const w = bribeWait(t); act('b', '🤝', 'Podplatit město', bribeCost(t), 'Hodnocení +' + RATING.bribe + ', ale z ' + Math.round(RATING.caught * 100) + ' % to praskne a klesne na -200.' + (w ? ' Znovu až za ' + w + ' dní.' : ''), 'Opravdu podplatit?', giveBribe);
  const buy = houseDemolition(o.x, o.y), q = buy.ok ? buy : houseDemolition(o.x, o.y, true);
  if (q.ok) act('d', buy.ok ? '🏚️' : '⚖️', buy.ok ? 'Vykoupit a zbourat' : 'Vyvlastnit a zbourat', q.cost, 'Hodnocení −' + q.loss + '.' + (buy.ok ? '' : ' Od ' + RATING.demolish + ' by město souhlasilo: levněji a s menší ztrátou.'), 'Opravdu zbourat dům?', buy.ok ? demolish : seizeHouse);
}
