// Obtížnost hry: vybírá se při založení (menu.js) a platí po celou hru. money = počáteční peníze, year = úrok z půjčky za rok, red = po kolika měsících v mínusu po sobě přijde bankrot.
// state.diff se ukládá jako nepovinný údaj; rozehraná hra bez něj zůstává Těžká, tedy s pravidly, se kterými začala.
import { START_MONEY } from './config.js';
import { state } from './state.js';

export const LEVELS = {
  easy: { name: 'Lehká', money: 2 * START_MONEY, year: 0.06, red: 12 },
  mid: { name: 'Střední', money: START_MONEY, year: 0.12, red: 6 },
  hard: { name: 'Těžká', money: START_MONEY, year: 0.24, red: 2 },
};
export const DIFF_DEFAULT = 'mid', DIFF_OLD = 'hard';
export const isDiff = v => Object.hasOwn(LEVELS, v);
export const level = () => LEVELS[state.diff] || LEVELS[DIFF_OLD];
export const monthRate = (l = level()) => l.year / 12;   // úrok za jeden měsíc
// Nová hra: volá se po resetGame().
export function startLevel(v) { state.diff = isDiff(v) ? v : DIFF_DEFAULT; state.money = level().money; }
const cz = n => n.toLocaleString('cs-CZ'), pc = n => cz(Math.round(n * 1000) / 10) + ' %';
export const levelNote = v => { const l = LEVELS[v]; return 'Začínáš s ' + cz(l.money) + ' korunami, úrok ' + pc(l.year) + ' ročně, bankrot po ' + l.red + ' měsících v mínusu.'; };
