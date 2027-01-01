// Kolik čeho firma kam dovezla od začátku příběhu, ať vozila autem, vlakem, lodí nebo zakázkou: podle toho se plní úkoly „odkud kam“ (story.js, story2.js). Jen data, nezná obrazovku.
// state.firm.story.sent = { 'planks>town': kusů, 'wood>sawmill': kusů, … }; cíl je druh podniku nebo town = kterékoli město.
import { state } from './state.js';

const story = () => (state.real && state.firm && state.firm.story) || null;
export function tally(cargo, to, n) { const s = story(); if (!s || state.asCo || !(n > 0)) return; const l = s.sent || (s.sent = {}), k = cargo + '>' + to; l[k] = Math.round(((l[k] || 0) + n) * 100) / 100; }
export const sent = (cargo, to) => Math.floor(((story() || {}).sent || {})[cargo + '>' + to] || 0);
