// Peníze: půjčky a úroky.
import { LOAN_STEP, LOAN_MAX, INTEREST } from './config.js';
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

// Volá se jednou za měsíc.
export function chargeInterest() {
  if (state.loan) { state.money -= monthlyInterest(); state.hudDirty = true; }
}
