// Rozhlížení z pevného nebo pohyblivého místa (lanovka, později rozhledny): kamera sedí v bodě, prst otáčí pohledem, ✕, Esc nebo Zpět v telefonu vrátí předchozí pohled.
import { S3, project } from './main.js';
import { M, groundY } from './land.js';
import { state } from '../../src/state.js';
import { isCastle, sightDef } from '../../src/sights.js';
import { closePanels } from './ops.js';

const LENS = 58, NEAR = 0.25, DEEP = 3000; let V = null, box = null, drag = null;   // V = { at(o) → x, y, z, yaw; was, look, tilt }
export const viewing = () => !!V;
function make() {
  const st = document.createElement('style'); st.textContent = 'body.vyhled :is(#top, #ctl, #tools, #subtools, #note, #sig, #place, #pick, #info, #px, #tip, #span, #lp, #fp, #tp, #bp, #hp, #nv, #mapa, #sth, #storyB, #storyN, #jobB, #hint, #full, #nt, #names, #marks, #plants, #stops, #labels, #levels, #pops) { display: none !important; } #vyhled { position: fixed; inset: 0; z-index: 48; touch-action: none; } #vyhled[hidden] { display: none; } #vyhled b { position: absolute; left: 50%; transform: translateX(-50%); top: calc(10px + env(safe-area-inset-top)); padding: 8px 14px; border-radius: 10px; background: rgba(20, 28, 26, .72); color: #fff; font: 600 15px system-ui, sans-serif; pointer-events: none; white-space: nowrap; } #vyhled i { position: absolute; left: 0; top: 0; padding: 2px 7px; border-radius: 7px; background: rgba(20, 28, 26, .6); color: #fff; font: 600 12.5px system-ui, sans-serif; white-space: nowrap; pointer-events: none; } #vyhled button { position: absolute; right: calc(12px + env(safe-area-inset-right)); top: calc(10px + env(safe-area-inset-top)); width: 46px; height: 46px; border: 1px solid rgba(255, 255, 255, .25); border-radius: 10px; background: rgba(20, 28, 26, .72); color: #fff; font-size: 20px; }'; document.head.append(st);
  box = document.createElement('div'); box.id = 'vyhled'; box.hidden = true; box.innerHTML = '<b></b>' + '<i hidden></i>'.repeat(8) + '<button aria-label="Zavřít">✕</button>'; document.body.append(box); box.querySelector('button').onclick = () => closeView();
  box.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; V.spin = 0; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; box.setPointerCapture(e.pointerId); e.stopPropagation(); });
  box.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId || !V) return; V.look -= (e.clientX - drag.x) * 0.0045; V.tilt = Math.max(-1.1, Math.min(0.6, V.tilt + (e.clientY - drag.y) * 0.0035)); drag.x = e.clientX; drag.y = e.clientY; });
  for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, () => { drag = null; }); addEventListener('keydown', e => { if (V && e.key === 'Escape') closeView(); }); addEventListener('popstate', () => { if (V) closeView(true); });
}
const P = { x: 0, y: 0, z: 0, yaw: 0 };
// Názvy v dálce: nejvýš 8 měst, hor a hradů, které nezakrývá kopec ani jiný název. Výběr se přepočítá dvakrát za vteřinu, místo na obrazovce při každém snímku.
const Q = { x: 0, y: 0, z: 0 }; let tags = [], picked = 0;
function hiddenBy(c, x, y, z) { for (let i = 2; i < 30; i++) { const t = i / 30; if (groundY((c.x + (x - c.x) * t) / M, (c.z + (z - c.z) * t) / M) > c.y + (y - c.y) * t) return true; } return false; }
function names(t) {
  const c = S3.rig.cam.position, w = S3.rig.w; if (t - picked > 500) {
    picked = t; const all = [...state.towns.map(q => [q.name, q.x + 0.5, q.y + 0.5, 22, q.pop]), ...state.sights.filter(s => s !== V.names && (isCastle(s) || HILLS[s.k])).map(s => [HILLS[s.k] || sightDef(s).name, s.x + s.w / 2, s.y + s.h / 2, 30, 1500])].map(q => ({ n: q[0], x: q[1] * M, y: groundY(q[1], q[2]) + q[3], z: q[2] * M, d: Math.hypot(q[1] * M - c.x, q[2] * M - c.z), s: q[4] })).filter(q => q.d > 60 && q.d < DEEP * 0.95);
    for (const q of all) q.s /= 1 + q.d / 900; all.sort((a, b) => b.s - a.s); const got = []; for (const q of all) { if (got.length === 8) break; project(q.x, q.y, q.z, Q); if (Q.z > 1 || Q.x < 40 || Q.x > w - 40 || Q.y < 60 || Q.y > S3.rig.h - 30 || got.some(g => Math.abs(g.px - Q.x) < (g.n.length + q.n.length) * 4 + 16 && Math.abs(g.py - Q.y) < 24) || hiddenBy(c, q.x, q.y, q.z)) continue; got.push({ ...q, px: Q.x, py: Q.y }); } tags = got;
  }
  const l = box.querySelectorAll('i'); for (let i = 0; i < 8; i++) { const e = l[i], q = tags[i]; if (q) project(q.x, q.y, q.z, Q); if (!q || Q.z > 1) { e.hidden = true; continue; } e.hidden = false; if (e.textContent !== q.n) e.textContent = q.n; e.style.transform = 'translate(-50%,-100%) translate(' + Q.x.toFixed(1) + 'px,' + Q.y.toFixed(1) + 'px)'; }
}
const HILLS = { snezka: 'Sněžka', praded: 'Praděd', klet: 'Kleť', libin: 'Libín', stepanka: 'Štěpánka', sneznik: 'Děčínský Sněžník', kravihora: 'Kraví hora', jested: 'Ještěd' };
// o = { spin: pomalé otáčení (rad/s), než hráč zatáhne prstem, names: stavba, ze které se dívá (ukážou se názvy v dálce) }
export function openView(title, at, tilt = -0.12, o = {}) {
  if (!box) make(); if (V) closeView(); const g = S3.rig; if (!at(P, 0)) return; tags = []; picked = 0; for (const e of box.querySelectorAll('i')) e.hidden = true; closePanels(); V = { at, look: 0, tilt, spin: o.spin || 0, names: o.names, was: { x: g.gx, z: g.gz, d: g.gd, az: g.gaz, tilt: g.gtilt } }; g.follow = null; g.keys.clear(); box.querySelector('b').textContent = title; box.hidden = false; document.body.classList.add('vyhled'); history.pushState({ vyhled: 1 }, '');
  g.lens = LENS; g.size(g.w, g.h); g.auto = dt => { const c = g.cam; if (V) V.look += V.spin * dt; if (!V || !V.at(P, V.look)) { closeView(); return false; } const a = P.yaw + V.look, y = V.tilt; c.position.set(P.x, P.y, P.z); c.lookAt(P.x + Math.cos(a) * Math.cos(y) * 10, P.y + Math.sin(y) * 10, P.z + Math.sin(a) * Math.cos(y) * 10); if (c.near !== NEAR || c.far !== DEEP) { c.near = NEAR; c.far = DEEP; c.updateProjectionMatrix(); } c.updateMatrixWorld(); if (V.names) names(performance.now()); return true; };
}
export function closeView(back) {
  if (!V) return; const g = S3.rig, w = V.was; V = null; drag = null; box.hidden = true; document.body.classList.remove('vyhled'); g.auto = null; g.lens = 0; g.size(g.w, g.h); g.look(w.x / 12, w.z / 12, w.d, w.az, w.tilt, true); state.hudDirty = true; if (!back) history.back();
}
