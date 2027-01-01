// Rozhlížení z pevného nebo pohyblivého místa (lanovka, později rozhledny): kamera sedí v bodě, prst otáčí pohledem, ✕, Esc nebo Zpět v telefonu vrátí předchozí pohled.
import { S3 } from './main.js';
import { state } from '../../src/state.js';
import { closePanels } from './ops.js';

const LENS = 58, NEAR = 0.25, DEEP = 3000; let V = null, box = null, drag = null;   // V = { at(o) → x, y, z, yaw; was, look, tilt }
export const viewing = () => !!V;
function make() {
  const st = document.createElement('style'); st.textContent = 'body.vyhled :is(#top, #ctl, #tools, #subtools, #note, #sig, #place, #pick, #info, #px, #tip, #span, #lp, #fp, #tp, #bp, #hp, #nv, #mapa, #sth, #storyB, #storyN, #jobB, #hint, #full, #nt, #names, #marks, #plants, #stops, #labels, #levels, #pops) { display: none !important; } #vyhled { position: fixed; inset: 0; z-index: 48; touch-action: none; } #vyhled[hidden] { display: none; } #vyhled b { position: absolute; left: 50%; transform: translateX(-50%); top: calc(10px + env(safe-area-inset-top)); padding: 8px 14px; border-radius: 10px; background: rgba(20, 28, 26, .72); color: #fff; font: 600 15px system-ui, sans-serif; pointer-events: none; white-space: nowrap; } #vyhled button { position: absolute; right: calc(12px + env(safe-area-inset-right)); top: calc(10px + env(safe-area-inset-top)); width: 46px; height: 46px; border: 1px solid rgba(255, 255, 255, .25); border-radius: 10px; background: rgba(20, 28, 26, .72); color: #fff; font-size: 20px; }'; document.head.append(st);
  box = document.createElement('div'); box.id = 'vyhled'; box.hidden = true; box.innerHTML = '<b></b><button aria-label="Zavřít">✕</button>'; document.body.append(box); box.querySelector('button').onclick = () => closeView();
  box.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; box.setPointerCapture(e.pointerId); e.stopPropagation(); });
  box.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId || !V) return; V.look -= (e.clientX - drag.x) * 0.0045; V.tilt = Math.max(-1.1, Math.min(0.6, V.tilt + (e.clientY - drag.y) * 0.0035)); drag.x = e.clientX; drag.y = e.clientY; });
  for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, () => { drag = null; }); addEventListener('keydown', e => { if (V && e.key === 'Escape') closeView(); }); addEventListener('popstate', () => { if (V) closeView(true); });
}
const P = { x: 0, y: 0, z: 0, yaw: 0 };
export function openView(title, at, tilt = -0.12) {
  if (!box) make(); if (V) closeView(); const g = S3.rig; if (!at(P)) return; closePanels(); V = { at, look: 0, tilt, was: { x: g.gx, z: g.gz, d: g.gd, az: g.gaz, tilt: g.gtilt } }; g.follow = null; g.keys.clear(); box.querySelector('b').textContent = title; box.hidden = false; document.body.classList.add('vyhled'); history.pushState({ vyhled: 1 }, '');
  g.lens = LENS; g.size(g.w, g.h); g.auto = () => { const c = g.cam; if (!V || !V.at(P)) { closeView(); return false; } const a = P.yaw + V.look, y = V.tilt; c.position.set(P.x, P.y, P.z); c.lookAt(P.x + Math.cos(a) * Math.cos(y) * 10, P.y + Math.sin(y) * 10, P.z + Math.sin(a) * Math.cos(y) * 10); if (c.near !== NEAR || c.far !== DEEP) { c.near = NEAR; c.far = DEEP; c.updateProjectionMatrix(); } c.updateMatrixWorld(); return true; };
}
export function closeView(back) {
  if (!V) return; const g = S3.rig, w = V.was; V = null; drag = null; box.hidden = true; document.body.classList.remove('vyhled'); g.auto = null; g.lens = 0; g.size(g.w, g.h); g.look(w.x / 12, w.z / 12, w.d, w.az, w.tilt, true); state.hudDirty = true; if (!back) history.back();
}
