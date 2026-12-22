// Posouvání oken (panelů) po obrazovce: každé okno má nahoře úchyt ⠿, za který se dá přetáhnout prstem nebo myší.
// Dvojklepnutí na úchyt vrátí okno na původní místo. Poloha se pamatuje, dokud se stránka znovu nenačte.
const IDS = ['lp', 'fp', 'tp', 'bp', 'nv', 'brp', 'hp', 'shp', 'stp'];
let top = 7;   // z-index okna, které se právě posouvá (jde nad ostatní, pod tabulky nw a menu)
const MARGIN = 40;   // aspoň tolik z okna zůstane vždy na obrazovce

function clamp(p) {
  const r = p.getBoundingClientRect();
  const x = Math.min(Math.max(r.left, MARGIN - r.width), innerWidth - MARGIN), y = Math.min(Math.max(r.top, 0), innerHeight - MARGIN);
  p.style.left = x + 'px'; p.style.top = y + 'px';
}
function makeGrip(p) {
  const g = document.createElement('div'); g.className = 'grip'; g.textContent = '⠿⠿⠿'; g.title = 'Přetažením posuň okno, dvojklepnutím ho vrať na místo';
  let drag = null;
  g.addEventListener('pointerdown', e => {
    const r = p.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    p.style.right = 'auto'; p.style.bottom = 'auto'; p.style.width = r.width + 'px'; p.style.left = r.left + 'px'; p.style.top = r.top + 'px';
    p.style.zIndex = Math.min(top++, 19);
    g.setPointerCapture(e.pointerId); e.preventDefault();
  });
  g.addEventListener('pointermove', e => { if (!drag) return; p.style.left = (e.clientX - drag.dx) + 'px'; p.style.top = (e.clientY - drag.dy) + 'px'; });
  const end = () => { if (drag) { drag = null; clamp(p); } };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  g.addEventListener('dblclick', () => { ['left', 'top', 'right', 'bottom', 'width', 'zIndex'].forEach(k => { p.style[k] = ''; }); });
  return g;
}
export function initDrag() {
  IDS.forEach(id => {
    const p = document.getElementById(id); if (!p) return;
    const ensure = () => { if (!p.firstElementChild || !p.firstElementChild.classList.contains('grip')) p.insertBefore(makeGrip(p), p.firstChild); };
    ensure();
    new MutationObserver(ensure).observe(p, { childList: true });   // panely se překreslují přes replaceChildren, úchyt se vrací
  });
  addEventListener('resize', () => IDS.forEach(id => { const p = document.getElementById(id); if (p && p.style.left) clamp(p); }));
  addEventListener('scroll', () => { if (scrollX || scrollY) scrollTo(0, 0); }, { passive: true });   // stránka se nikdy neposouvá (menu neujíždí)
}
