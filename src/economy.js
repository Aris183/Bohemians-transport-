// Peníze: půjčky a úroky.
import { LOAN_STEP, LOAN_MAX, INTEREST, BANKRUPT_MONTHS } from './config.js';
import { state } from './state.js';

// Vrací zprávu při neúspěchu, jinak null.
export function borrow() {
  if (state.loan + LOAN_STEP > LOAN_MAX) return 'Víc než ' + LOAN_MAX + ' Kč ti banka nepůjčí.';
  state.loan += LOAN_STEP; state.money += LOAN_STEP; state.hudDirty = true;
  return null;
}

export function repay() {
  const a = Math.min(LOAN_STEP, state.loan, state.money);
  if (a <= 0) return;
  state.loan -= a; state.money -= a; state.hudDirty = true;
}

export const monthlyInterest = () => Math.round(state.loan * INTEREST);

// Volá se jednou za měsíc. Úrok se strhne vždy, i když firma nemá peníze (může jít do mínusu).
export function chargeInterest() {
  if (state.loan) { state.money -= monthlyInterest(); state.hudDirty = true; }
}

const months = n => n + (n === 1 ? ' měsíc' : n < 5 ? ' měsíce' : ' měsíců');
// Volá se jednou za měsíc po úroku: kdo je BANKRUPT_MONTHS měsíců po sobě v mínusu, zkrachuje (jako v OpenTTD).
// V mínusu nejde nic stavět ani kupovat; zachránit firmu může doprava (výdělek) nebo půjčka.
export function checkBankruptcy() {
  if (state.money >= 0) { state.redMonths = 0; return; }
  state.redMonths++;
  if (state.redMonths >= BANKRUPT_MONTHS) { state.bankrupt = true; return; }
  state.notice = '<b>Pozor, firma je v mínusu</b> (' + state.money + ' Kč). Když v mínusu zůstane ještě ' + months(BANKRUPT_MONTHS - state.redMonths) +
    ', zkrachuje. Vyděláš dopravou, nebo si půjč v bance (klepni na peníze).';
}
