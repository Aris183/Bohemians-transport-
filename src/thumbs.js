// Malé obrázky vozidel v depu (nákup, seznam, sestava vlaku). Kreslí je ze skutečných 3D modelů vedlejší vlákno (lab/thumbworker.js), jeden po druhém, až když jsou potřeba;
// hotové zůstanou v paměti. Nepotřebují WebGL, takže nezdrží obraz a jdou i na telefonu bez 3D. Než je obrázek hotový (nebo když se nepovede), je na jeho místě ikonka.
// Klíč obrázku: L číslo lokomotivy · W náklad vagónu · T model.náklad (auto) · B model (autobus) · A model (letadlo) · H model (vrtulník) · S model.náklad (loď) · C model.barva (auto nebo loďka z garáže).
import { modelOf, isTrain, isBus, isMail, locoOf } from './trucks.js';

const done = new Map(), asked = new Set(); let worker, busy = 0, idle = 0;
export const thumbStats = { worker: 0, main: 0, failed: [] };   // kdo kolik nakreslil (pro testy)
export const th = (key, icon, cls = '') => '<i class="th' + cls + '" data-th="' + key + '">' + icon + '</i>';
export function keyOf(k) { if (isTrain(k)) return 'L' + locoOf(k).id; const id = modelOf(k).id; return k.heli ? 'H' + id : k.air ? 'A' + id : k.ship ? 'S' + id + '.' + (isBus(k) ? 'pax' : k.cargo) : isBus(k) ? 'B' + id : 'T' + id + '.' + (isMail(k) ? 'mail' : k.cargo || 'wood'); }

function show(e, img) {
  if (e.dataset.ok) return; e.dataset.ok = 1; const r = Math.min(3, devicePixelRatio || 1), W = e.clientWidth || 60, H = e.clientHeight || 26, c = document.createElement('canvas'), s = Math.min(W / img.width, H / img.height); c.width = Math.round(W * r); c.height = Math.round(H * r);
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, (W - img.width * s) / 2 * r, (H - img.height * s) * r, img.width * s * r, img.height * s * r); e.replaceChildren(c);
}
function got(key, d) {
  busy = Math.max(0, busy - 1); if (!d) { thumbStats.failed.push(key); return; }
  const c = document.createElement('canvas'); c.width = d.w; c.height = d.h; c.getContext('2d').putImageData(new ImageData(d.px, d.w, d.h), 0, 0); done.set(key, c); for (const e of document.querySelectorAll('[data-th="' + key + '"]')) show(e, c);
}
// Bez vedlejšího vlákna: po jednom obrázku v hlavním, s pauzami.
let line = Promise.resolve(); function here(key) { line = line.then(() => import('../lab/thumb3d.js')).then(m => new Promise(r => setTimeout(() => { try { got(key, m.thumbOf(key)); thumbStats.main++; } catch (e) { got(key, null); } r(); }, 120))).catch(() => got(key, null)); }
function start() { try { worker = new Worker(new URL('../lab/thumbworker.js', import.meta.url), { type: 'module' }); } catch (e) { worker = null; return; } worker.onmessage = e => { asked.delete(e.data.key); thumbStats.worker++; got(e.data.key, e.data.d); rest(); }; worker.onerror = () => { worker = null; for (const k of asked) here(k); asked.clear(); }; }
function rest() { clearTimeout(idle); idle = setTimeout(() => { if (worker && !asked.size) { worker.terminate(); worker = undefined; } }, 30000); }   // vlákno se po chvíli nečinnosti ukončí, ať nebere paměť
const wanted = new Set();
function ask(key) { if (wanted.has(key)) return; wanted.add(key); busy++; if (worker === undefined) start(); if (!worker) return here(key); asked.add(key); worker.postMessage(key); rest(); }
// Doplní obrázky do všech míst v panelu.
export function fillThumbs(root) { for (const e of root.querySelectorAll('[data-th]')) { const c = done.get(e.dataset.th); if (c) show(e, c); else ask(e.dataset.th); } }
export const thumbsLeft = () => busy;
