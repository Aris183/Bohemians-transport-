// Výhled z rozhledny: tlačítko 👁 v okně stavby (src/sightinfo.js) postaví kameru na ochoz, sama se pomalu otáčí a nad obzorem ukazuje názvy (vyhled3d.js).
import { state } from '../../src/state.js';
import { yearOf } from '../../src/eras.js';
import { sightDef } from '../../src/sights.js';
import { M, groundY } from './land.js';
import { openView } from './vyhled3d.js';
import { sightModel, angOf } from './sights3d.js';

// Výhled: [výška ochozu nad zemí, jak daleko od středu kamera stojí]
const DECK = { jested: () => [5.2, 9.4], cernavez: () => [24.4, 4.4], vysilac: () => [31, 6.6], zelena: () => [18.2, 4.8], klet: () => [17, 4.5], sneznik: () => [31.2, 4.2], libin: () => [22.8, 4.1], stepanka: () => [21.6, 3.9], diana: () => [33.4, 4], praded: y => y < 1959 ? [28.6, 4.6] : [60, 6.2], kravihora: () => [13.2, 2.7], minaret: () => [29.6, 2.4], reistna: () => [11.4, 2], petrin: () => [28.4, 2.7], snezka: () => [9, 9] };
// Věže bez ručně nastaveného ochozu: výhled z nejvyššího místa jejich 3D modelu. Vrací { x, z (metry od středu stavby), h (výška kamery) }.
function peak(s) {
  const m = sightModel(s, yearOf(state.day, state.startYear)); if (!m || !m.n) return null;
  let t = 0; for (let i = 1; i < m.n; i++) if (m.pos[i * 3 + 1] > m.pos[t * 3 + 1]) t = i;
  const tx = m.pos[t * 3], tz = m.pos[t * 3 + 2], H = m.pos[t * 3 + 1]; let x = 0, z = 0, n = 0;
  for (let i = 0; i < m.n; i++) if (m.pos[i * 3 + 1] > H - 1 && Math.hypot(m.pos[i * 3] - tx, m.pos[i * 3 + 2] - tz) < 3) { x += m.pos[i * 3]; z += m.pos[i * 3 + 2]; n++; }
  const a = angOf(s.d), c = Math.cos(a), q = Math.sin(a); x /= n; z /= n;
  return { x: x * c - z * q, z: x * q + z * c, h: H - 0.5 };
}
export function towerView(id) {
  const s = state.sights.find(q => q.id === id); if (!s) return false; const f = DECK[s.k], top = f ? null : peak(s); if (!f && !top) return false;
  const [h, r] = f ? f(yearOf(state.day, state.startYear)) : [top.h, 3.5], cx = s.x + s.w / 2 + (top ? top.x / M : 0), cy = s.y + s.h / 2 + (top ? top.z / M : 0), base = groundY(s.x + s.w / 2, s.y + s.h / 2), name = sightDef(s).name;
  openView('👁 ' + name, (P, look) => { P.yaw = 0.6; const a = P.yaw + look; P.x = cx * M + Math.cos(a) * r; P.z = cy * M + Math.sin(a) * r; P.y = Math.max(base + h, groundY(P.x / M, P.z / M)) + 1.7; return true; }, -0.1, { spin: 0.045, names: s }); return true;
}
export const initTowers = () => document.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) towerView(+b.dataset.view); });
