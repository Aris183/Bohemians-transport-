// Příběh, kapitola 3 Velké stavby (od listopadu 1949): úkoly, zprávy a co díky materiálu vyroste. Jen data a pravidla, nezná obrazovku; splnění a odměny hlídá story.js, které sem předá své pomocníky (t).
// Zatím první část: ocel a byty. Přehrady, dráha a konec kapitoly přibudou (NAVRH-kapitola3.md, tam jsou i zdroje všech údajů).
// state.firm.story.up = { id úkolu: kolik dílů stavby už díky materiálu vyrostlo }, said3 = kolik zpráv už padlo.
import { state, notify } from './state.js';
import { INDUSTRY_LEVELS } from './config.js';
import { dayAt } from './valka.js';
import { fixer } from './story2.js';

const story = () => (state.real && state.firm && state.firm.story) || null, Y = n => state.towns.find(q => q.name === n) || null;
const nearest = (l, p) => l.reduce((b, m) => { const d = Math.hypot(m.x - p.x, m.y - p.y); return !b || d < b.d ? { m, d } : b; }, null);
const hutAt = () => { const o = Y('Ostrava'), q = o && nearest(state.inds.smelter || [], o); return q && q.m; };   // huť nejblíž Ostravě
let homesAt = () => null;   // město, odkud se rozváží materiál na Havířov (sám na mapě není)

export function buildTasks(t) {
  const fix = fixer(t); homesAt = () => { const [x, y] = t.tileAt(49.78, 18.423), q = nearest(state.towns.filter(m => !m.castle && m.name !== 'Ostrava'), { x, y }); return q && q.m; };
  return [
    fix('hut', () => Y('Ostrava'), { bricks: 120, planks: 60 }, { icon: '🏭', name: 'Ocel pro republiku', from: 1949, until: [1952, 1, 1], pay: 6000, can: () => !!Y('Ostrava') && !!hutAt(), why: 'V Kunčicích u Ostravy se staví nová huť.', after: 'První vysokou pec v nové huti slavnostně zapálili 1. ledna 1952. Železo z ní ale poteklo až v říjnu.' }),
    { id: 'pece', icon: '⚫', name: 'Uhlí pro vysoké pece', from: 1952, pay: 5000, fresh: true, can: () => !!hutAt() && state.inds.coal.length > 0, ask: () => 'Uhlí do kterékoli hutě. Nejlíp vlakem.', have: () => [t.sent('coal', 'smelter'), 300, 'kusů'], any: true,
      way: () => { const h = hutAt(), q = h && nearest(state.inds.coal, h); return q ? t.row('Uhlí', '⚫', t.endI('coal', q.m), t.endI('smelter', h)) : []; }, after: 'Vysoká pec uhlí přímo nespálí. Nejdřív se z něj v koksovně upeče koks a teprve ten jde do pece.' },
    fix('byty', () => homesAt(), { bricks: 120, planks: 40, goods: 40 }, { icon: '🏘️', name: 'Byty pro horníky', from: 1953, until: [1955, 12, 4], pay: 6000, can: () => !!homesAt(), why: 'Mezi Ostravou a Těšínem roste nové město pro horníky.', after: 'Nové město se 4. prosince 1955 stalo městem opravdu, i s právy. Jméno vybrala soutěž: navrhovali i Gottwaldův Horníkov, vyhrál Havířov.' }),
  ];
}
// Co z materiálu vyroste: huť u Ostravy se dvakrát zvětší, v městě u Havířova přibude až dvanáct domů. part = splněná část úkolu (0–1).
const STEPS = { hut: 2, byty: 12 };
export function buildUp(t, part) {
  const n = STEPS[t.id], s = story(); if (!n) return; const up = s.up || (s.up = {}), want = Math.floor(part * n + 1e-6);
  while ((up[t.id] || 0) < want) {
    up[t.id] = (up[t.id] || 0) + 1; state.redraw = state.hudDirty = true;
    if (t.id === 'hut') { const h = hutAt(); if (h && (h.lv || 1) < INDUSTRY_LEVELS.length) { h.lv = (h.lv || 1) + 1; notify('🏭 <b>Huť u Ostravy se rozrostla.</b> Zvládne víc rudy i uhlí.'); } }
    else { const c = homesAt(); if (c) { if (c.fund) c.fund.n++; else c.fund = { n: 1, next: state.day }; } }   // domy postaví growth.js stejně jako z dotace hráče
  }
}
// Zprávy kapitoly: [datum, nadpis, text]. Vážně a věcně, každý údaj má zdroj v NAVRH-kapitola3.md.
const NEWS = [
  [[1952, 1, 1], 'První vysoká pec', 'V Nové huti v Kunčicích u Ostravy slavnostně zapálili první vysokou pec.'],
  [[1953, 6, 1], 'Měnová reforma', 'Staré peníze se mění za nové. Do 300 korun v poměru 5 : 1, zbytek hotovosti 50 : 1. Lidé tím přišli o velkou část úspor. Končí i lístky na jídlo. Firmě se ve hře peníze nemění.'],
  [[1955, 12, 4], 'Havířov je městem', 'Nové sídliště horníků mezi Ostravou a Těšínem dostalo městská práva. Je to nejmladší město v zemi.'],
];
export function buildNews() {
  const s = story(), out = []; if (!s || s.ch !== 3) return out; if (s.said3 === undefined) s.said3 = NEWS.filter(n => dayAt(...n[0]) < state.day).length;
  while (s.said3 < NEWS.length && dayAt(...NEWS[s.said3][0]) <= state.day) { const n = NEWS[s.said3++]; out.push({ head: n[1], text: n[2] }); } return out;
}
