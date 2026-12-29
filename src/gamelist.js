// Uložené hry obou světů pohromadě: 3D svět a záložní 2D mapa mají v prohlížeči vlastní pozice. Tady se jen čtou, kopírují do 3D a předávají mezi stránkami.
// Pravidlo: do pozic 2D mapy se odtud NIKDY nezapisuje ani se nemažou. Obsah hry se nemění, kopie je bajt po bajtu stejná.
import { slotInfo, SLOTS } from './saves.js';
import { toStore, fromStore } from './zip.js';

export const KEYS = { d3: 'bohemian-transport-svet-save-', d2: 'bohemian-transport-save-' }, CARRY = 'bohemian-transport-prenos';
const nums = Array.from({ length: SLOTS }, (q, i) => i + 1);
export const PLACES = { d3: ['odchod', 'auto', ...nums], d2: ['auto', ...nums] };   // odchod = kde hráč naposled skončil (ukládá se samo při odchodu ze 3D světa)
export const placeName = i => (i === 'odchod' ? '🚪 Naposledy hraná' : i === 'auto' ? '🕒 Automaticky (Nový rok)' : 'Pozice ' + i);
const stored = (w, i) => { try { return localStorage.getItem(KEYS[w] + i); } catch (e) { return null; } };   // tak, jak leží v prohlížeči (velká hra je zhuštěná)
export const rawOf = (w, i) => { try { return fromStore(stored(w, i)); } catch (e) { return null; } };
export const infoOf = (w, i) => { try { return slotInfo(i, KEYS[w]); } catch (e) { return { empty: false, old: true }; } };   // poškozená pozice se chová jako stará: nejde otevřít, ale nic se s ní neděje
const timeOf = raw => { const m = /"time":(\d+)/.exec(raw.slice(0, 80)); return m ? +m[1] : 0; };   // čas uložení je na začátku, celá hra se číst nemusí
// Nejnovější pozice, která jde otevřít, nebo null.
export function newest(w) {
  const all = PLACES[w].map(i => ({ i, raw: stored(w, i) })).filter(q => q.raw).sort((a, b) => timeOf(b.raw) - timeOf(a.raw));
  for (const q of all) { const s = infoOf(w, q.i); if (!s.empty && !s.old) return { i: q.i, s }; } return null;
}
export const freePlace = () => nums.find(i => stored('d3', i) === null) || null;   // volná 3D pozice pro kopii
// Zapíše kopii do 3D pozice. false = nevešla se; prohlížeč pak nechá původní obsah pozice, jak byl.
export function copyTo3d(raw, i) { try { localStorage.setItem(KEYS.d3 + i, toStore(raw)); return rawOf('d3', i) === raw; } catch (e) { return false; } }
export function drop3d(i) { try { localStorage.removeItem(KEYS.d3 + i); } catch (e) { /* zakázané úložiště */ } }
// Předání hry na druhou stránku bez uložené pozice (soubor, přechod ze 3D na 2D). Drží jen v téhle kartě prohlížeče.
export function carry(raw) { try { sessionStorage.setItem(CARRY, raw); return true; } catch (e) { return false; } }
export function takeCarry() { try { const t = sessionStorage.getItem(CARRY); sessionStorage.removeItem(CARRY); return t; } catch (e) { return null; } }
let gl = null;   // umí prohlížeč WebGL 2? (zkouší se jednou, až když je potřeba)
export function hasGL() { if (gl === null) try { const c = document.createElement('canvas').getContext('webgl2'); gl = !!c; const x = c && c.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) { gl = false; } return gl; }
// Dohraná období příběhu (čísla kapitol): pamatuje si je prohlížeč, ne uložená hra, aby šlo příště začít dalším obdobím.
const PLAYED = 'bohemian-transport-pribeh'; export const played = () => { try { const l = JSON.parse(localStorage.getItem(PLAYED) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
export function markPlayed(ch) { const l = played(); if (!l.includes(ch)) try { localStorage.setItem(PLAYED, JSON.stringify([...l, ch])); } catch (e) { /* zakázané úložiště */ } }
