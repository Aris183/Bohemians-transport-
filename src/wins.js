// Společný vzhled oken stanic, měst, podniků, dep a vozidel: nadpis s tužkou, ⓘ a (jen ve 2D, 3D má svůj) ✕; vysvětlivky se ukážou až po klepnutí na ⓘ. Jen rozhraní.
const open = new Set(); let near = '';   // otevřená ⓘ v právě otevřeném okně
// Jiné okno: všechna ⓘ se zase schovají.
export function winKey(key) { if (key !== near) { near = key; open.clear(); } }
export const infoOpen = id => open.has(id);
// Kulaté tlačítko ⓘ; redraw okno postaví znovu.
export function infoBtn(btn, id, redraw) {
  const b = btn('ⓘ', () => { if (!open.delete(id)) open.add(id); redraw(); }, 'iib' + (open.has(id) ? ' on' : '')); b.setAttribute('aria-label', 'Podrobnosti'); b.setAttribute('aria-expanded', open.has(id)); b.dataset.ii = id; return b;
}
export function closeBtn(btn, fn) { const b = btn('✕', fn, 'wx'); b.setAttribute('aria-label', 'Zavřít'); return b; }
// Barevný proužek 0 až 100 (hodnocení, stav vozidla).
export const bar = (v, title = '') => '<span class="rbar" title="' + title + '"><i style="width:' + Math.max(4, Math.min(100, Math.round(v))) + '%;background:' + (v >= 70 ? '#7ddc6f' : v >= 50 ? '#f0d35a' : '#ff8d8d') + '"></i></span>';
// Proužek hodnocení ve městě: −1000 až 1000 s nulou uprostřed.
export const townBar = r => '<span class="tbar" title="' + r + '"><i style="left:' + Math.round((r + 1000) / 20) + '%"></i></span>';
