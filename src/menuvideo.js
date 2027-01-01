// Dvacetisekundová smyčka v pozadí hlavního menu (src/menu.webm, natočená z hry: tools/smycka-menu.js). Dokud se nerozjede, je vidět obrázek menu.webp.
// Nestahuje se při šetření dat, při úspoře baterie (Nastavení → Obraz) a když si hráč v telefonu vypnul animace.
import { storedView } from './settingsui.js';

let v = null;
const calm = () => (navigator.connection && navigator.connection.saveData) || matchMedia('(prefers-reduced-motion: reduce)').matches || storedView().eco;
export function menuVideo(on) {
  const live = ok => document.body.classList.toggle('menuV', ok); if (!on || calm()) { live(false); if (v) { v.pause(); v.hidden = true; } return; }
  if (!v) {
    v = document.createElement('video'); v.id = 'menuV'; v.muted = v.loop = v.playsInline = true; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.preload = 'auto';
    v.addEventListener('playing', () => live(!v.hidden)); v.addEventListener('error', () => { live(false); v.hidden = true; }); v.src = new URL('menu.webm', import.meta.url).href; document.body.append(v);
  }
  if (v.error) return; v.hidden = false; if (v.paused) v.play().catch(() => live(false));   // když prohlížeč přehrání nedovolí, zůstane obrázek
}
