// Příběh, kapitola 4 Sídliště a dálnice (od ledna 1969): úkoly a zprávy. Jen data a pravidla, nezná obrazovku; splnění a odměny hlídá story.js, které sem předá své pomocníky (t).
// Sídliště, dálnice, metro, stěhování kostela v Mostě, plynovod, Dukovany a Temelín. Konec je na sklonku roku 1988 (story.js). Zdroje všech údajů jsou v NAVRH-kapitola4.md.
import { state } from './state.js';
import { dayAt } from './valka.js';
import { fixer } from './story2.js';

const story = () => (state.real && state.firm && state.firm.story) || null, Y = n => state.towns.find(q => q.name === n) || null;

export function roadTasks(t) {
  const fix = fixer(t);
  const nearest = (lat, lon) => { const [x, y] = t.tileAt(lat, lon); let b = null, bd = Infinity; for (const m of state.towns) { if (m.castle) continue; const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; b = m; } } return b; };
  const duk = () => nearest(49.085, 16.149), tem = () => nearest(49.18, 14.376), d1 = () => Y('Praha') && Y('Brno');
  return [
    fix('jizni', () => Y('Praha'), { bricks: 150, planks: 60, goods: 60 }, { icon: '🏘️', name: 'Jižní Město', from: 1971, until: [1976, 1, 1], pay: 8000, can: () => !!Y('Praha'), why: 'Na kraji Prahy roste sídliště pro 80 tisíc lidí.', after: 'Jižní Město se začalo stavět roku 1971. Od roku 1976 dostávali lidé byty hned po dostavbě, i když okolí ještě nebylo hotové.' }),
    { id: 'd1', icon: '🛣️', name: 'Z Prahy do Brna', from: 1971, pay: 6000, fresh: true, can: () => !!d1(), ask: () => 'Vydělej autobusem, který jezdí mezi Prahou a Brnem.', have: () => [t.sum(k => t.road(k) && t.townsOf(k).has(Y('Praha').id) && t.townsOf(k).has(Y('Brno').id)), t.kc(3000), t.czk()], way: () => d1() ? t.lines('Autobus', '🚌', Y('Praha'), Y('Brno')) : [],
      after: 'První úsek dálnice D1 z Prahy do Mirošovic otevřeli 12. července 1971. Do Brna se po ní dojelo až v roce 1980.' },
    { id: 'metro', icon: '🚇', name: 'Praha pod zemí', from: 1973, pay: 5000, fresh: true, can: () => !!Y('Praha'), ask: () => 'Autobus, který má aspoň tři zastávky a všechny v Praze, ať vozí lidi, než se rozjede metro.', have: () => [t.sum(t.inPraha), t.kc(1500), t.czk()], place: () => { const p = Y('Praha'); return p && { x: p.x, y: p.y, name: p.name }; },
      after: 'Metro v Praze se rozjelo 9. května 1974. První trať vedla z Kačerova na dnešní Florenc.' },
    fix('kostel', () => Y('Most'), { bricks: 80, planks: 60 }, { icon: '⛪', name: 'Kostel na kolejích', from: 1974, until: [1976, 1, 1], pay: 7000, can: () => !!Y('Most'), why: 'Starý Most ustupuje uhlí, ale kostel má přežít. Pojede po kolejích.', after: 'Kostel v Mostě se v roce 1975 posunul o 841 metrů. Vážil asi 12 tisíc tun a jel necelé čtyři týdny.' }),
    { id: 'plyn', icon: '🔩', name: 'Trubky pro plynovod', from: 1975, pay: 7000, fresh: true, can: () => state.inds.smelter.length > 0 && state.inds.factory.length > 0, ask: () => 'Ocel z hutě do továrny, ať je z čeho dělat trubky.', have: () => [t.sent('steel', 'factory'), 150, 'kusů'],
      way: () => { const h = state.inds.smelter[0], q = h && t.near(state.inds.factory, h); return q ? t.row('Ocel', '🔩', t.endI('smelter', h), t.endI('factory', q.m)) : []; }, any: true, after: 'Tranzitní plynovod přes Československo se stavěl v letech 1975 až 1979.' },
    fix('dukovany', duk, { bricks: 200, planks: 80 }, { icon: '⚛️', name: 'Dukovany', from: 1978, until: [1985, 1, 1], pay: 12000, can: () => !!duk(), why: 'U Dukovan roste první velká jaderná elektrárna v zemi.', after: 'V Dukovanech proběhla první štěpná řetězová reakce 12. února 1985.' }),
    { id: 'spoje', icon: '🚌', name: 'Dvacet měst v jízdním řádu', from: 1980, pay: 8000, can: () => state.towns.filter(c => !c.castle).length >= 20, ask: () => 'Spoj autobusy aspoň dvacet měst. Počítá se autobus, který už něco vydělal.', have: () => [t.linkedBus(), 20, 'měst'], after: 'Každé ráno se za prací přesouvaly celé kraje. Bez autobusu by továrny stály.' },
    { id: 'dratky', icon: '⚡', name: 'Elektrické tratě', from: 1982, pay: 7000, can: () => true, ask: () => 'Ať aspoň tři vlaky s elektrickou lokomotivou vydělají.', have: () => [t.trains('electric'), 3, 'vlaky'], after: 'Pod dráty jede vlak do kopce i s plnými vagony a strojvedoucí nemá co zatápět.' },
    fix('temelin', tem, { bricks: 200, planks: 80, goods: 40 }, { icon: '🏗️', name: 'Temelín', from: 1987, until: [1990, 1, 1], pay: 12000, can: () => !!tem(), why: 'Na jihu Čech se začíná stavět druhá jaderná elektrárna.', after: 'Temelín se začal stavět v roce 1987. Proud z něj ale šel do sítě až na konci roku 2000.' }),
    { id: 'flotila', icon: '🚛', name: 'Velká firma', from: 1986, pay: 8000, can: () => true, ask: () => 'Měj 40 vozidel najednou.', have: () => [t.fleet(), 40, 'vozidel'], after: 'Pamatuješ první fůru uhlí? Dneska bys ji ve frontě na vrátnici skoro přehlédl.' },
  ];
}
// Zprávy kapitoly: [datum, nadpis, text]. Vážně a věcně, každý údaj má zdroj v NAVRH-kapitola4.md.
const NEWS = [
  [[1969, 1, 2], 'Federace', 'Od 1. ledna 1969 je Československo federací: tvoří ho Česká a Slovenská socialistická republika.'],
  [[1971, 7, 12], 'První dálnice', 'Z Prahy do Mirošovic vede první úsek dálnice D1.'],
  [[1973, 2, 22], 'Most nad údolím', 'V Praze se otevřel Nuselský most. Pod vozovkou v něm povede metro.'],
  [[1974, 5, 9], 'Metro jezdí', 'V Praze se rozjelo metro z Kačerova na dnešní Florenc.'],
  [[1985, 2, 12], 'Atom svítí', 'V Dukovanech proběhla první štěpná řetězová reakce.'],
];
export function roadNews() {
  const s = story(), out = []; if (!s || s.ch !== 4) return out; if (s.said4 === undefined) s.said4 = NEWS.filter(n => dayAt(...n[0]) < state.day).length;
  while (s.said4 < NEWS.length && dayAt(...NEWS[s.said4][0]) <= state.day) { const n = NEWS[s.said4++]; out.push({ head: n[1], text: n[2] }); } return out;
}
