// Vzhled krajiny podle ročního období: barvy trávy a listí, kolik sněhu leží na střechách a na zemi. Jen kreslení – simulace o tom nic neví.
// Zdroj sněhu je weather.js (stejný sníh zpomaluje auta), barvy listí závisí jen na datu. Vypíná se v Nastavení (settings.seasons).
// Období má jen pár pevných STUPŇŮ (look.key). Hotové obrázky (domy, stromy, podniky, bloky podkladu) se překreslí, jen když se stupeň změní,
// a to postupně; podklad se navíc prolíná (renderer.js). Sníh se nekreslí zvlášť: díly otočené nahoru dostanou při kreslení obrázku bílou barvu.
import { state } from './state.js';
import { settings } from './settings.js';
import { snowCover } from './weather.js';

// leaf: listí summer / spring / aut1–aut3 (žloutne, barevné, řídké) / bare (holé větve). snow: 0 až 1, level: stupeň 0–3. key: otisk pro mezipaměti.
export const look = { leaf: 'summer', snow: 0, level: 0, key: 'summer0' };
// Od kterého dne v roce (rok má 360 dní, měsíc 30) která podoba listí platí.
const LEAF = [[0, 'bare'], [90, 'spring'], [150, 'summer'], [252, 'aut1'], [270, 'aut2'], [294, 'aut3'], [312, 'bare']];
const LEAF_LOW = [[0, 'bare'], [90, 'summer'], [264, 'aut2'], [306, 'bare']];   // nízká kvalita grafiky: méně změn = méně překreslování
export const isBare = () => look.leaf === 'bare';
export const inSeason = () => look.leaf === 'summer' || look.leaf === 'spring';

// Zjistí dnešní podobu. Volá se na začátku snímku; vrací true, když se změnila.
export function syncLook() {
  let leaf = 'summer', level = 0;
  if (settings.seasons !== false) {
    const low = settings.quality === 'low', c = snowCover(), d = state.day % 360;
    for (const [from, name] of low ? LEAF_LOW : LEAF) if (d >= from) leaf = name;
    level = low ? (c > 0.5 ? 3 : 0) : c > 0.8 ? 3 : c > 0.45 ? 2 : c > 0.12 ? 1 : 0;
  }
  const key = leaf + level; if (key === look.key) return false;
  Object.assign(look, { leaf, level, snow: [0, 0.4, 0.72, 1][level], key }); return true;
}

// ---------- barvy ----------
export const SNOW_RGB = [240, 245, 250];
const rgbOf = c => { const m = c[0] === '#' ? null : c.match(/[\d.]+/g); if (m) return m.map(Number); const n = parseInt(c.length === 4 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const memo = new Map();
// Barva plochy otočené nahoru: k = jak moc na ní sníh drží (0–1), f = jas plochy. Bez sněhu vrátí barvu beze změny.
export function snowOn(col, k = 1, f = 1) {
  const w = look.snow * k * 0.94; if (!w) return col;
  const id = col + w.toFixed(3) + f; let r = memo.get(id); if (r) return r; if (memo.size > 4000) memo.clear();
  const a = rgbOf(col); r = 'rgb' + (a.length > 3 ? 'a' : '') + '(' + SNOW_RGB.map((s, i) => Math.round(Math.min(255, a[i] + (s * f - a[i]) * w))).join(',') + (a.length > 3 ? ',' + a[3] : '') + ')';
  memo.set(id, r); return r;
}
// Průhledná bílá vrstva přes hotovou plochu (textury): a = krytí při plném sněhu.
export const snowVeil = (a, f = 1) => 'rgba(' + SNOW_RGB.map(v => Math.min(255, Math.round(v * f))).join(',') + ',' + (a * look.snow).toFixed(3) + ')';
// Kolik sněhu udrží plocha s normálou n (z složka 0–1): strmá střecha míň.
export const snowHold = nz => nz <= 0.3 ? 0 : Math.min(1, (nz - 0.3) / 0.3);

// Závoj přes louku podle období (barva a krytí); v létě žádný.
export const GRASS_VEIL = { spring: 'rgba(128,200,64,.14)', aut1: 'rgba(196,176,76,.16)', aut2: 'rgba(196,158,76,.27)', aut3: 'rgba(164,136,86,.36)', bare: 'rgba(158,142,104,.4)' };
// Barva louky a lesa v pohledu z kabiny [r, g, b]
export const CAB_GRASS = { spring: [92, 164, 66], summer: [84, 152, 66], aut1: [112, 146, 68], aut2: [136, 138, 72], aut3: [138, 126, 78], bare: [136, 126, 88] };
export const CAB_FOREST = { spring: [50, 96, 46], summer: [46, 90, 46], aut1: [70, 88, 44], aut2: [112, 84, 44], aut3: [106, 80, 52], bare: [92, 76, 56] };
// Hrabanka v lese
export const LITTER = { aut1: ['rgba(96,96,38,.55)', 'rgba(58,82,30,.55)'], aut2: ['rgba(168,108,44,.55)', 'rgba(132,96,42,.55)'], aut3: ['rgba(150,98,50,.62)', 'rgba(126,86,48,.6)'], bare: ['rgba(112,82,54,.6)', 'rgba(96,78,54,.55)'] };
