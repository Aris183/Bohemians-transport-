// Bankrot: co může firmu zachránit a co se hráči napíše. Společné pro nabídku 2D hry (menu.js) i 3D svět (lab/world3d/ops.js).
import { czk } from './currency.js';
import { state } from './state.js';
import { LOAN } from './config.js';
import { borrow } from './economy.js';
import { fireSaleValue, fireSale } from './trucks.js';
import { STAKE, whyNotSellOwn, ownPrice, sellOwn, buyers } from './rivals.js';
import { myTrucks } from './owner.js';

// done(zpráva) = firma je zachráněná a hra jede dál; again(zpráva) = nestačilo to, okno se ukáže znovu. Vrací { items: [[text, funkce], …], text }.
export function bankruptOffer(done, again, note) {
  const items = [], room = Math.max(0, LOAN.max - state.loan), after = state.money + room, fire = fireSaleValue();
  const rescue = msg => { state.bankrupt = false; state.redMonths = 0; state.paused = false; state.hudDirty = true; done(msg); };
  if (room >= LOAN.step) items.push(['🏦 Půjčit si v bance ' + LOAN.step + ' ' + czk(), () => { borrow(); state.money >= 0 ? rescue('Banka půjčila a firma je zpátky v plusu (' + state.money + ' ' + czk() + ').') : again('Půjčka nestačila, stále chybí ' + (-state.money) + ' ' + czk() + '.'); }]);
  if (room < LOAN.step && myTrucks().length && state.money + fire >= 0)
    items.push(['🚚 Nouzově prodat všechna vozidla (+' + fire + ' ' + czk() + ')', () => { const msg = fireSale(); state.money >= 0 ? rescue(msg + ' Firma je zpátky v plusu, ale bez vozidel.') : again(msg); }]);
  const hint = room < LOAN.step ? (items.length ? 'Půjčka je vyčerpaná, ale prodej vozidel firmu zachrání.' : 'Půjčka je vyčerpaná a prodej vozidel by firmu nezachránil.') :
    after >= 0 ? 'Půjčka by firmu mohla zachránit.' : 'I s plnou půjčkou zůstane firma v mínusu (' + after + ' ' + czk() + '); dál zkus prodat vozidla.';
  if (!whyNotSellOwn()) items.push(['🏢 Prodat ' + STAKE.step + ' % firmy konkurenci (+' + ownPrice() + ' ' + czk() + ')', () => { const msg = sellOwn(buyers()[0].id); state.money >= 0 ? rescue(msg) : again(msg); }]);   // podíly viz rivals.js
  return { items, text: (note ? note + '<br>' : '') + 'Firma byla příliš dlouho v mínusu (' + state.money + ' ' + czk() + ').<br>' + hint };
}
