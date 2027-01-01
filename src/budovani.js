// Příběh, kapitola 3 Velké stavby (od listopadu 1949): úkoly, zprávy a co díky materiálu vyroste. Jen data a pravidla, nezná obrazovku; splnění a odměny hlídá story.js, které sem předá své pomocníky (t).
// Ocel, byty, přehrady, dráha a autobusy. Konec je na sklonku roku 1968 (story.js). Zdroje všech údajů jsou v NAVRH-kapitola3.md.
// state.firm.story.up = { id úkolu: kolik dílů stavby už díky materiálu vyrostlo }, said3 = kolik zpráv už padlo.
import { state, notify } from './state.js';
import { INDUSTRY_LEVELS } from './config.js';
import { dayAt } from './valka.js';
import { fixer } from './story2.js';
import { damOf, openWorks, worksHas, worksSum } from './staveniste.js';
import { inValley } from './udoli.js';
import { dayText } from './zones.js';

const story = () => (state.real && state.firm && state.firm.story) || null, Y = n => state.towns.find(q => q.name === n) || null;
const nearest = (l, p) => l.reduce((b, m) => { const d = Math.hypot(m.x - p.x, m.y - p.y); return !b || d < b.d ? { m, d } : b; }, null);
const hutAt = () => { const o = Y('Ostrava'), q = o && nearest(state.inds.smelter || [], o); return q && q.m; };   // huť nejblíž Ostravě
let homesAt = () => null;   // město, odkud se rozváží materiál na Havířov (sám na mapě není)

// Hráze, na které se vozí materiál (staveniste.js): od kterého roku a kolik čeho.
const DAMS = { 'Orlík': { from: 1954, need: { stone: 200, sand: 100, steel: 60 } }, 'Lipno': { from: 1956, need: { stone: 160, sand: 80 } } };
export function openDams() { const y = state.startYear + Math.floor(state.day / 360); for (const n in DAMS) if (y >= DAMS[n].from) openWorks(n, DAMS[n].need); }
const filled = () => (state.dams || []).filter(d => d.deep && d.st === 3), wallSpot = n => { const w = (state.walls || []).find(q => q.name === n); return w && { x: w.x + (w.ax === 'x' ? 0 : w.n >> 1), y: w.y + (w.ax === 'x' ? w.n >> 1 : 0), name: 'hráz ' + n }; };

export function buildTasks(t) {
  const dam = (id, n, q) => ({ id, icon: '🏗️', name: n, from: DAMS[n].from, can: () => { const d = damOf(n); return !!d && !!wallSpot(n) && (!!d.site || d.st < 2) && (d.st < 2 || worksSum(d)[0] >= worksSum(d)[1]); }, ask: () => { const d = damOf(n); return q.why + ' Materiál vozíš na zastávku nebo nádraží do 5 polí od hráze. Začátek napouštění: ' + dayText(d.due) + '.'; }, have: () => [...worksSum(damOf(n)), 'kusů'],
    way: () => { const d = damOf(n), b = wallSpot(n); return b ? Object.entries(DAMS[n].need).flatMap(([c, k]) => t.bring(c, b, worksHas(d, c), k)) : []; }, place: () => wallSpot(n), ...q });
  const big2 = () => { const P = Y('Praha') || state.towns.find(c => !c.castle), q = P && t.nextTo(P, 300); return q ? [P, q] : []; };   // Praha a nejbližší větší město
  const lip = () => damOf('Lipno');
  const fix = fixer(t); homesAt = () => { const [x, y] = t.tileAt(49.78, 18.423), q = nearest(state.towns.filter(m => !m.castle && m.name !== 'Ostrava'), { x, y }); return q && q.m; };
  return [
    fix('hut', () => Y('Ostrava'), { bricks: 120, planks: 60 }, { icon: '🏭', name: 'Ocel pro republiku', from: 1949, until: [1952, 1, 1], pay: 6000, can: () => !!Y('Ostrava') && !!hutAt(), why: 'V Kunčicích u Ostravy se staví nová huť.', after: 'První vysokou pec v nové huti slavnostně zapálili 1. ledna 1952. Železo z ní ale poteklo až v říjnu.' }),
    { id: 'pece', icon: '⚫', name: 'Uhlí pro vysoké pece', from: 1952, pay: 5000, fresh: true, can: () => !!hutAt() && state.inds.coal.length > 0, ask: () => 'Uhlí do kterékoli hutě. Nejlíp vlakem.', have: () => [t.sent('coal', 'smelter'), 300, 'kusů'], any: true,
      way: () => { const h = hutAt(), q = h && nearest(state.inds.coal, h); return q ? t.row('Uhlí', '⚫', t.endI('coal', q.m), t.endI('smelter', h)) : []; }, after: 'Vysoká pec uhlí přímo nespálí. Nejdřív se z něj v koksovně upeče koks a teprve ten jde do pece.' },
    fix('byty', () => homesAt(), { bricks: 120, planks: 40, goods: 40 }, { icon: '🏘️', name: 'Byty pro horníky', from: 1953, until: [1955, 12, 4], pay: 6000, can: () => !!homesAt(), why: 'Mezi Ostravou a Těšínem roste nové město pro horníky.', after: 'Nové město se 4. prosince 1955 stalo městem opravdu, i s právy. Jméno vybrala soutěž: navrhovali i Gottwaldův Horníkov, vyhrál Havířov.' }),
    dam('orlik', 'Orlík', { name: 'Hráz Orlík', until: [1960, 12, 1], pay: 12000, why: 'Na Vltavě roste obří betonová hráz.', after: 'Orlík se stavěl v letech 1954 až 1961. Hráz měří 91,5 metru. Kvůli vodě se přestěhoval i řetězový most z Podolska.' }),
    { id: 'lodka', icon: '🚣', name: 'Loďkou po nové vodě', from: 1955, pay: 2000, can: () => filled().length > 0, ask: () => 'Projeď se loďkou po nové přehradě. Vystup na hrázi, dojdi k molu a dej 🚗.', tip: 'Počítají se pole ujetá po hluboké přehradě, třeba Slapech.', have: () => [state.firm.story.boat || 0, 40, 'polí'], place: () => { const d = filled()[0]; return d && wallSpot(d.name); },
      after: 'Slapy se měly plnit týdny. V červenci 1954 ale přišla velká voda a přehrada byla plná za pár dní.' },
    { id: 'udoli', icon: '🛣️', name: 'Cesta z údolí', from: 1956, pay: 3000, can: () => { const d = lip(); return !!d && !!d.deep && d.st < 2 && (inValley(d) > 0 || (state.firm.story.at || {}).udoli !== undefined); }, ask: () => 'V údolí Lipna ti stojí polí: ' + inValley(lip()) + '. Přelož je jinam, ' + dayText(lip().due) + ' sem přijde voda.', have: () => [inValley(lip()) ? 0 : 1, 1, 'údolí'], place: () => wallSpot('Lipno'),
      after: 'Lidé z údolí se stěhovali taky. Některé vesnice pod Lipnem zůstaly pod vodou.' },
    dam('lipno', 'Lipno', { name: 'Hráz Lipno', until: [1959, 12, 1], pay: 9000, why: 'Na Šumavě roste sypaná hráz.', after: 'Elektrárna Lipno je schovaná ve skále 160 metrů pod zemí. První turbína se roztočila v červnu 1959.' }),
    { id: 'draty', icon: '⚡', name: 'Dráty nad kolejemi', from: 1957, pay: 8000, can: () => big2().length > 1, ask: () => 'Natáhni nad trať trolej a pošli po ní elektrickou lokomotivu. Třeba mezi městy ' + big2().map(c => c.name).join(' a ') + '.', tip: 'Trolej potřebuje měnírnu a proud z elektrárny. Obojí je v nabídce Energie.', any: true, way: () => { const l = big2(); return t.lines('Vlak', '⚡', l[0], l[1]); }, have: () => [t.trains('electric'), 1, 'vlak'],
      after: 'Z Prahy do Kolína jezdily osobní vlaky pod dráty od března 1958. Elektrická lokomotiva nepotřebuje vodu ani popelníky a strojvedoucí má čisté ruce.' },
    { id: 'motor', icon: '🛢️', name: 'Konec páry', from: 1958, pay: 5000, can: () => true, ask: () => 'Kup motorovou lokomotivu a ať s ní vlak poprvé vydělá.', have: () => [t.trains('diesel'), 1, 'vlak'], after: 'Motorová lokomotiva se ráno nastartuje a jede. Parní se musela zatápět hodiny předem.' },
    { id: 'vsi', icon: '🚌', name: 'Autobus do každé vsi', from: 1960, pay: 6000, can: () => state.towns.filter(c => !c.castle).length >= 10, ask: () => 'Spoj autobusy aspoň deset měst. Počítá se autobus, který už něco vydělal.', have: () => [t.linkedBus(), 10, 'měst'], after: 'Když autobus zastaví i v nejmenší vsi, pozná se to hned: lidé v ní zůstanou bydlet.' },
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
  [[1968, 8, 21], 'Vojska v zemi', 'V noci vstoupila do Československa vojska Sovětského svazu a dalších států Varšavské smlouvy. V ulicích stojí tanky a umírají lidé.'],
];
export function buildNews() {
  const s = story(), out = []; if (!s || s.ch !== 3) return out; if (s.said3 === undefined) s.said3 = NEWS.filter(n => dayAt(...n[0]) < state.day).length;
  while (s.said3 < NEWS.length && dayAt(...NEWS[s.said3][0]) <= state.day) { const n = NEWS[s.said3++]; out.push({ head: n[1], text: n[2] }); } return out;
}
