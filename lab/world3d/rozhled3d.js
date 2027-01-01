// Výhled z rozhledny: tlačítko 👁 v okně stavby (src/sightinfo.js) postaví kameru na ochoz, sama se pomalu otáčí a nad obzorem ukazuje názvy (vyhled3d.js).
import { state } from '../../src/state.js';
import { yearOf } from '../../src/eras.js';
import { sightDef } from '../../src/sights.js';
import { M, groundY } from './land.js';
import { openView } from './vyhled3d.js';

// Výhled: [výška ochozu nad zemí, jak daleko od středu kamera stojí]
const DECK = { klet: () => [17, 4.5], sneznik: () => [31.2, 4.2], libin: () => [22.8, 4.1], stepanka: () => [21.6, 3.9], diana: () => [33.4, 4], praded: y => y < 1959 ? [28.6, 4.6] : [60, 6.2], kravihora: () => [13.2, 2.7], minaret: () => [29.6, 2.4], reistna: () => [11.4, 2], petrin: () => [28.4, 2.7], snezka: () => [9, 9] };
export function towerView(id) {
  const s = state.sights.find(q => q.id === id), f = s && DECK[s.k]; if (!f) return false; const [h, r] = f(yearOf(state.day, state.startYear)), cx = s.x + s.w / 2, cy = s.y + s.h / 2, base = groundY(cx, cy), name = sightDef(s).name;
  openView('👁 ' + name, (P, look) => { P.yaw = 0.6; const a = P.yaw + look; P.x = cx * M + Math.cos(a) * r; P.z = cy * M + Math.sin(a) * r; P.y = Math.max(base + h, groundY(P.x / M, P.z / M)) + 1.7; return true; }, -0.1, { spin: 0.045, names: s }); return true;
}
export const initTowers = () => document.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) towerView(+b.dataset.view); });
