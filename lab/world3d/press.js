// Noviny a nápověda ve 3D světě: tytéž obrazovky jako ve 2D hře (src/newspaper.js, src/help.js). Stáhnou se, až když jsou potřeba.
import { state } from '../../src/state.js';
import { settings } from '../../src/settings.js';
import { hint } from './ui.js';
import { riding } from './ride.js';

const paper = () => import('../../src/newspaper.js'), fail = () => hint('Nepodařilo se to načíst. Zkontroluj připojení a zkus to znovu.');
// Nový rok: upozornění nebo celé noviny podle nastavení; novoroční hlášku dole pak není třeba opakovat (stejně jako main.js).
export function pressTick() {
  const y = state.newsYear; if (!y || riding()) return;   // z kabiny se noviny neotevírají, počkají na návrat
  state.newsYear = null; if (settings.news === 'off') return;
  if (state.notice) state.notice = state.notice.split('<br>').filter(s => !s.startsWith('📰')).join('<br>') || null;
  paper().then(m => m.newsYear(y)).catch(() => { /* bez připojení se noviny vynechají */ });
}
export const openPaper = () => { paper().then(m => m.openNews()).catch(fail); };
export const openGuide = () => { import('../../src/help.js').then(m => m.openHelp()).catch(fail); };
