// Příběh, první krok: tři úkoly starého výpravčího na skutečné mapě (Česko a Československo). Jen data a čtení stavu, nezná obrazovku (okno: lab/world3d/story3.js). Návrh celého příběhu: NAVRH-pribeh.md.
// state.firm.story = { done: [id splněných úkolů], seen: true, když hráč okno už otevřel }. Splněný úkol zůstane splněný, i když linka zanikne.
import { state, notify } from './state.js';
import { priceOf } from './config.js';
import { isBus, ordersOf, stationById, townOfStop } from './trucks.js';
import { castles } from './sights.js';

export const GUIDE = 'Starý výpravčí', GREET = 'Čtyřicet let jsem vypravoval vlaky, teď poradím tobě. Nic nespěchá.';
const story = () => state.firm.story || (state.firm.story = { done: [] });
export const storyOn = () => !!state.real && !!state.firm;
const praha = () => state.towns.find(t => t.name === 'Praha') || null, karlstejn = () => castles().find(c => c.k === 'karlstejn') || null;
const near = (l, p) => l.reduce((b, m) => { const d = Math.abs(m.x - p.x) + Math.abs(m.y - p.y); return !b || d < b.d ? { m, d } : b; }, null);
// Důl pro první fůru: hlavně blízko elektrárny (delší silnice je na začátek drahá), teprve pak blízko Prahy. { m: důl, d: polí do elektrárny }
function mine() { const p = praha() || { x: 0, y: 0 }; let b = null; for (const m of state.inds.coal || []) { const e = near(state.inds.power || [], m); if (!e) continue; const w = e.d * 4 + Math.hypot(m.x - p.x, m.y - p.y); if (!b || w < b.w) b = { m, d: e.d, w }; } return b; }
// Autobusy, které spojují Prahu s jiným městem.
const toPraha = () => { const p = praha(); return p ? state.trucks.filter(k => isBus(k) && !k.air && !k.heli && !k.ship && k.earned > 0 && ordersOf(k).length > 1).filter(k => { const l = new Set(ordersOf(k).map(o => { const s = stationById(o.id), t = s && townOfStop(s); return t ? t.id : null; })); l.delete(null); return l.has(p.id) && l.size > 1; }) : []; };

// have() = [kolik je hotovo, kolik je potřeba, jednotka], ask() = zadání, place() = pole na mapě, after = kousek historie po splnění (každý údaj je ověřený, viz NAVRH-pribeh.md).
export const TASKS = [
  { id: 'uhli', icon: '⚫', name: 'První fůra', ask: () => { const q = mine(), t = q && near(state.towns, q.m); return 'Odvez fůru uhlí do elektrárny.' + (t ? ' Důl: ' + t.m.name + ', elektrárna je ' + q.d + ' polí od něj.' : ''); }, have: () => [((state.fin || {}).total || {}).coal > 0 ? 1 : 0, 1, 'fůra'],
    place: () => { const q = mine(); return q && { x: q.m.x, y: q.m.y }; }, after: 'Nákladní Pragu L vyráběla pražská Libeň v letech 1912 až 1936.' },
  { id: 'praha', icon: '🚌', name: 'Autobus do Prahy', ask: () => 'Spoj autobusem Prahu s jiným městem a vydělej na cestujících.', have: () => [toPraha().reduce((s, k) => s + k.earned, 0), priceOf(1000), 'Kč'],
    place: () => { const p = praha(); return p && { x: p.x, y: p.y }; }, after: 'K Praze se 1. ledna 1922 připojily okolní obce a vznikla Velká Praha.' },
  { id: 'karlstejn', icon: '🏰', name: 'Na Karlštejn!', ask: () => 'Postav zastávku hned u hradu a přivez na Karlštejn turisty z města.', have: () => [(karlstejn() || {}).total || 0, 100, 'turistů'],
    place: () => { const c = karlstejn(); return c && { x: c.x + 1, y: c.y + 1 }; }, after: 'Karlštejn založil okolo roku 1348 Karel IV. a dal tu ukládat říšské korunovační klenoty.' },
];
export const isDone = t => story().done.includes(t.id);
export const progress = t => { const [n, need, unit] = t.have(); return { n: Math.min(need, Math.floor(n)), need, unit, part: Math.max(0, Math.min(1, n / need)) }; };
export const firstLook = () => !story().seen, looked = () => { story().seen = true; };
// Jednou za herní den: co je nově splněné.
export function storyDaily() {
  if (!storyOn()) return; const s = story(); if (s.done.length >= TASKS.length) return;
  for (const t of TASKS) if (!s.done.includes(t.id)) { const [n, need] = t.have(); if (n < need) continue; s.done.push(t.id); notify('✅ <b>Úkol splněný: ' + t.name + '.</b> ' + t.after + (s.done.length === TASKS.length ? ' ' + GUIDE + ': „To je všechno, co jsem ti zatím chtěl ukázat. Dobrá práce!“' : '')); }
}
