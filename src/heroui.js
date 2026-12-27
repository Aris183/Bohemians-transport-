// Panel „Můj panáček“ v sídle firmy: živý náhled a výběr vzhledu. Data a pravidla jsou v hero.js, náhled kreslí 3D svět (lab/world3d/heroview.js).
import { HERO, hero, setHero, resetHero, randomHero, valueOf, nameOf } from './hero.js';
import { inkOn } from './hqart.js';

let tab = HERO[0].id, cv = null;
// ui = { h, btn, refresh, preview: plátno => začne na něj kreslit, back }
export function showHero(p, { h, btn, refresh, preview, back }) {
  const top = h('div', '', 'full herotop'); top.id = 'hero'; if (!cv) { cv = document.createElement('canvas'); cv.setAttribute('aria-label', 'Náhled panáčka, tažením ho otočíš'); } top.appendChild(cv); preview(cv, tab !== 'obleceni');
  const side = h('div', '<b>🧔 Můj panáček</b><small>Tažením ho otočíš.</small>'); side.appendChild(btn('🎲 Náhodně', () => { randomHero(); refresh(); })); side.appendChild(btn('↺ Původní', () => { resetHero(); refresh(); })); top.appendChild(side); p.appendChild(top);
  const tabs = h('div', '', 'full herotabs'); for (const g of HERO) tabs.appendChild(btn(g.name, () => { tab = g.id; refresh(); }, g.id === tab ? 'on' : '')); p.appendChild(tabs);
  const look = hero(); for (const r of HERO.find(g => g.id === tab).rows) {
    p.appendChild(h('div', '<small>' + r.name + '</small>', 'full herol')); const row = h('div', '', 'full ' + (r.color ? 'firmg' : 'herog')); row.dataset.key = r.key;
    for (const o of r.list) { const v = valueOf(r, o), on = look[r.key] === v, b = btn(r.color ? on ? '✓' : '' : nameOf(r, o), () => { setHero(r.key, v); refresh(); }, on ? 'on' : ''); b.title = r.name + ': ' + nameOf(r, o); b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', on); if (r.color) { b.classList.add('fcol'); b.style.background = v; b.style.color = inkOn(v); } row.appendChild(b); } p.appendChild(row);
  }
  p.appendChild(btn('← Zpět na firmu', back));
}
