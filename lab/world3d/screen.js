// Co na obrazovce právě zakrývají ovládací prvky. Popisky krajiny (jména měst, podniky, čísla zastávek) se tam nekreslí: tlačítka jsou průhledná a text by pod nimi prosvítal.
// Rozměry se čtou nejvýš 5× za vteřinu (a hned po klepnutí na tlačítko), mezi tím jen porovnání čísel.
const WHAT = '#top > *, #tools, #subtools, #ctl, #note, #sig > *, #place, #pick, #info, #span, #px, #lp, #fp, #tp, #bp, #hp, #nv, #nt button, #tip, #sth, #jobB, #cab button, #rdname, #rddash, #dvinfo, #routeB, #route .spot, #storyN';
let rects = [], at = -1e9;
export function controls() {
  const t = performance.now(); if (t - at < 200) return rects; at = t; rects = [];
  for (const e of document.querySelectorAll(WHAT)) { const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2) rects.push([r.left - 3, r.top - 3, r.right + 3, r.bottom + 3]); }
  return rects;
}
export function covered(l, t, r, b) { for (const q of controls()) if (l < q[2] && r > q[0] && t < q[3] && b > q[1]) return true; return false; }
addEventListener('click', () => { at = -1e9; }); addEventListener('resize', () => { at = -1e9; });
