// Vzhled panáčka (chůze i parašutista): co si hráč může vybrat a co má vybrané. Ukládá se do nastavení hráče (settings.hero), takže platí ve všech hrách.
// Nezná obrazovku: panel je heroui.js, model lab/world3d/figure.js. Výběr je volný a zadarmo, na hru nemá vliv.
import { settings, saveSettings } from './settings.js';

const HAIRS = [['tmavě hnědá', '#3b2314'], ['černá', '#1b1a1c'], ['hnědá', '#6b4423'], ['zrzavá', '#a8481c'], ['blond', '#d3ac5a'], ['šedá', '#8b8b88'], ['bílá', '#eeece4']];
const CLOTHS = [['oranžová', '#e2592b'], ['červená', '#b3202a'], ['vínová', '#6d1f33'], ['žlutá', '#e3b22c'], ['zelená', '#3c7a42'], ['khaki', '#6f6a45'], ['tyrkysová', '#1c8a92'], ['modrá', '#2c5aa8'], ['tmavě modrá', '#1f2d52'], ['hnědá', '#6d4a2f'], ['šedá', '#7d8288'], ['černá', '#26282c'], ['bílá', '#eceae2']];
// Skupiny panelu: [klíč, nadpis, volby]; volba = [hodnota, název], u barev (color) [název, barva]. První je výchozí.
export const HERO = [
  { id: 'hlava', name: '🧔 Hlava', rows: [
    { key: 'beard', name: 'Vousy', list: [['full', 'Plnovous'], ['long', 'Dlouhý plnovous'], ['goatee', 'Bradka'], ['mous', 'Knír'], ['stub', 'Strniště'], ['none', 'Bez vousů']] },
    { key: 'hair', name: 'Vlasy', list: [['none', 'Holá hlava'], ['ring', 'Jen kolem uší'], ['short', 'Krátké'], ['curly', 'Kudrnaté'], ['long', 'Dlouhé']] },
    { key: 'hairC', name: 'Barva vlasů a vousů', color: true, list: HAIRS },
    { key: 'skin', name: 'Pleť', color: true, list: [['světlá', '#e0b08c'], ['velmi světlá', '#f0c9ab'], ['opálená', '#c98f66'], ['snědá', '#a36c47'], ['tmavá', '#6e4530']] }] },
  { id: 'doplnky', name: '🧢 Doplňky', rows: [
    { key: 'hat', name: 'Na hlavě', list: [['none', 'Nic'], ['cap', 'Kšiltovka'], ['rail', 'Výpravčí'], ['brim', 'Klobouk'], ['knit', 'Kulich'], ['hard', 'Přilba']] },
    { key: 'hatC', name: 'Barva čepice', color: true, list: [CLOTHS[1], CLOTHS[0], ...CLOTHS.slice(2)] },
    { key: 'glass', name: 'Brýle', list: [['none', 'Žádné'], ['round', 'Kulaté'], ['sun', 'Sluneční'], ['pilot', 'Letecké']] },
    { key: 'scarf', name: 'Šála', list: [['none', 'Žádná'], ['red', 'Červená'], ['blue', 'Modrá'], ['green', 'Zelená']] }] },
  { id: 'obleceni', name: '🧥 Oblečení', rows: [
    { key: 'coat', name: 'Svršek', list: [['jacket', 'Bunda'], ['knit', 'Svetr'], ['vest', 'Reflexní vesta'], ['uni', 'Uniforma']] },
    { key: 'coatC', name: 'Barva svršku', color: true, list: CLOTHS },
    { key: 'legC', name: 'Barva kalhot', color: true, list: [['džíny', '#2a3a5c'], ...CLOTHS] },
    { key: 'shoeC', name: 'Barva bot', color: true, list: [['hnědá', '#3a2a20'], ['černá', '#1c1c1f'], ['světlá', '#a77a48'], ['bílá', '#e6e4dc'], ['červená', '#a3242b']] }] },
];
export const ROWS = HERO.flatMap(g => g.rows), valueOf = (r, o) => o[r.color ? 1 : 0], nameOf = (r, o) => o[r.color ? 0 : 1];
let now = null, n = 0;
export const heroRev = () => n;   // číslo se zvedne s každou změnou, model se podle něj přestaví
// Platný vzhled; co v nastavení chybí nebo nedává smysl, je výchozí.
export function hero() { if (!now) { const s = settings.hero || {}; now = {}; for (const r of ROWS) now[r.key] = r.list.some(o => valueOf(r, o) === s[r.key]) ? s[r.key] : valueOf(r, r.list[0]); } return now; }
function keep(o) { settings.hero = o; now = null; n++; saveSettings(); }
export const setHero = (key, v) => keep({ ...hero(), [key]: v });
export const resetHero = () => keep({});
export function randomHero(rnd = Math.random) { const o = {}; for (const r of ROWS) o[r.key] = valueOf(r, r.list[Math.floor(rnd() * r.list.length)]); keep(o); }
