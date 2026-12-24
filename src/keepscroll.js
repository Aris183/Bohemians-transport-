// Panely hry se překreslují celé (replaceChildren), i když jen přibudou peníze. Bez pomoci by se přitom posunutý seznam vrátil nahoru, zastavila by se jeho setrvačnost
// a klepnutí, během kterého se tlačítko vyměnilo, by propadlo. Tady jsou dvě pojistky pro všechny panely 2D i 3D:
//   keep(panel, klíč, kresli)  překreslí panel a vrátí posun všech seznamů v něm (jen když klíč zůstal stejný, tedy je to pořád tentýž panel),
//   touching() / whenFree(fn)  dokud je na panelu prst nebo seznam dojíždí, samovolné překreslení počká a udělá se hned potom.
import { fillThumbs } from './thumbs.js';

let down = false, upAt = -1e9, movedAt = -1e9, timer = 0; const waiting = new Set(), now = () => performance.now();
const onWorld = t => !t || !t.closest || !!t.closest('#v, #c, #cab');   // prst na krajině panely nezdržuje
function press(e) { const n = e.touches ? e.touches.length : 1; if (onWorld(e.target)) return; down = n > 0; if (down && e.touches) for (const t of ['touchend', 'touchcancel']) e.target.addEventListener(t, lift, { once: true }); }   // i přímo na prvku: kdyby ho něco vyměnilo, konec dotyku už k dokumentu nedojde
function lift(e) { if (e && e.touches && e.touches.length && !onWorld(e.target)) return; if (down) { down = false; upAt = now(); } }
addEventListener('touchstart', press, { capture: true, passive: true }); for (const t of ['touchend', 'touchcancel']) addEventListener(t, lift, { capture: true, passive: true });
addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') press(e); }, true); addEventListener('pointerup', e => { if (e.pointerType === 'mouse') lift(); }, true);
addEventListener('scroll', () => { if (down || now() - upAt < 5000) movedAt = now(); }, true); addEventListener('blur', () => { lift(); }); document.addEventListener('visibilitychange', () => { lift(); });

export const touching = () => down || now() - upAt < 150 || now() - movedAt < 200;
export function whenFree(fn) { waiting.add(fn); if (!timer) timer = setInterval(() => { if (touching()) return; clearInterval(timer); timer = 0; const l = [...waiting]; waiting.clear(); l.forEach(f => f()); }, 50); }

// Seznam uvnitř panelu se pozná podle data-s, jinak podle třídy a pořadí mezi stejnými.
function lists(root) { const seen = {}, m = new Map(); for (const e of [root, ...root.querySelectorAll('*')]) { const id = e === root ? '' : e.dataset.s || e.id || e.className; if (typeof id !== 'string' || e !== root && !id) continue; const n = seen[id] = (seen[id] || 0) + 1; m.set(id + '#' + n, e); } return m; }
export function keep(root, key, draw) {
  const same = root.dataset.kept === String(key), old = []; if (same) for (const [id, e] of lists(root)) if (e.scrollTop || e.scrollLeft || (e.tagName === 'DETAILS' && e.open)) old.push([id, e.scrollTop, e.scrollLeft, e.open]);
  draw(); root.dataset.kept = key; fillThumbs(root);
  if (old.length) { const m = lists(root); for (const [id, , , open] of old) { const e = m.get(id); if (e && open) e.open = true; } for (const [id, t, l] of old) { const e = m.get(id); if (e) { e.scrollTop = t; e.scrollLeft = l; } } } else if (!same) root.scrollTop = 0;
}
