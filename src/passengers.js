// Cestující: domy v dosahu osobní zastávky posílají na zastávku lidi, kteří chtějí do jiného města.
// Na zastávce čekají podle cíle (st.pax = { číslo města: počet }). Odvezou je autobusy (trucks.js).
// Kam chtějí: do ostatních měst, víc do velkých a blízkých (váha = obyvatelé / vzdálenost²).
import { NEAR, B, PAX_PER_POP, PAX_WAIT_MAX } from './config.js';
import { state } from './state.js';
import { inMap, stW, stH } from './world.js';
import { housePop } from './towns.js';

export const townById = id => state.towns.find(t => t.id === id) || null;

// Domy v dosahu NEAR polí od zastávky (x, y) velikosti s. Vrací { houses, pop, town }:
// town = číslo města, které má v dosahu nejvíc obyvatel (null = v dosahu nejsou domy).
export function catchment(x, y, s, h = s) {
  let houses = 0, pop = 0, town = null, best = 0; const per = {};
  for (let b = y - NEAR; b < y + h + NEAR; b++) for (let a = x - NEAR; a < x + s + NEAR; a++) {
    if (!inMap(a, b) || state.bld[b][a] !== B.HOUSE) continue;
    const v = state.house[b][a], type = v % 8, id = Math.floor(v / 8);
    if (type === 5) continue;   // v kostele nikdo nebydlí
    const p = housePop(a, b, type); houses++; pop += p; per[id] = (per[id] || 0) + p;
  }
  for (const id in per) if (per[id] > best) { best = per[id]; town = +id; }
  return { houses, pop, town };
}
// Kolik cestujících měsíčně zastávka (přibližně) dostane.
export const paxPerMonth = c => Math.round(c.pop / PAX_PER_POP);
export const waitingTotal = st => Object.values(st.pax || {}).reduce((s, n) => s + n, 0);

// Cílová města pro cestující z města home s váhami (velká a blízká města víc).
function destinations(home) {
  return state.towns.filter(t => t.id !== home.id).map(t => ({ id: t.id, w: t.pop / Math.max(8, Math.hypot(t.x - home.x, t.y - home.y)) ** 2 }));
}

// Jednou za den: na každou osobní zastávku přijdou noví cestující. Na plnou zastávku (PAX_WAIT_MAX) už další nepřijdou.
export function dailyPassengers() {
  state.stations.forEach(st => {
    if (st.kind !== 'pax') return;
    const c = catchment(st.x, st.y, stW(st), stH(st));
    st.town = c.town;   // město zastávky (pro panel a pro autobusy)
    st.pax = st.pax || {};
    const home = townById(c.town);
    if (!home || state.towns.length < 2) return;
    st.paxAcc = (st.paxAcc || 0) + c.pop / PAX_PER_POP / 30;
    let n = Math.floor(st.paxAcc); if (!n) return;
    st.paxAcc -= n; n = Math.min(n, PAX_WAIT_MAX - waitingTotal(st));
    const dest = destinations(home), sum = dest.reduce((s, d) => s + d.w, 0);
    if (!sum) return;
    for (; n > 0; n--) {   // každý cestující si vylosuje cíl podle vah
      let r = Math.random() * sum, d = 0;
      while (d < dest.length - 1 && r >= dest[d].w) { r -= dest[d].w; d++; }
      st.pax[dest[d].id] = (st.pax[dest[d].id] || 0) + 1;
    }
  });
}
// Popis čekajících pro panel: „45 – Tábor 20, Písek 15, jinam 10“ (jména měst se neskloňují).
export function waitingText(st) {
  const total = waitingTotal(st);
  if (!total) return '0';
  const list = Object.entries(st.pax).sort((a, b) => b[1] - a[1]), top = list.slice(0, 3), rest = total - top.reduce((s, e) => s + e[1], 0);
  return total + (total >= PAX_WAIT_MAX ? ' (plno)' : '') + ' – ' + top.map(([id, n]) => (townById(+id) || { name: '?' }).name + ' ' + n).join(', ') + (rest ? ', jinam ' + rest : '');
}
