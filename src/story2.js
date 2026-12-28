// Úkoly kapitoly 2: Válka a obnova (od 28. října 1938). Jen data; pravidla kapitoly jsou ve valka.js, splnění a odměny hlídá story.js, které sem předá své pomocníky (t).
// Stejný tvar jako úkoly kapitoly 1. fresh = počítá se až to, co přibylo od chvíle, kdy se úkol ukázal (firma z kapitoly 1 už má něco za sebou). Zdroje údajů: NAVRH-kapitola2.md.
import { state } from './state.js';
import { BORDER, GAS_WOOD, dayAt, gasDone, gasLeft, warGot } from './valka.js';

export function warTasks(t) {
  const big = () => { const s = state.firm.story, have = s.food && state.towns.find(q => q.name === s.food); if (have) return have; const p = t.pair('farm', 'mill'), l = state.towns.filter(q => !q.castle).sort((a, b) => b.pop - a.pop).slice(0, 12), c = p && t.near(l, p.e); if (c) s.food = c.m.name; return c && c.m; };   // velké město nejblíž mlýnu
  const edge = () => { const l = state.towns.filter(q => BORDER.includes(q.name)), c = l.length ? t.near(l, t.home()) : null; return c && c.m; };
  const since = (...d) => state.day >= dayAt(...d), pce = () => state.towns.find(q => q.name === 'Pardubice'), kra = () => { const [x, y] = t.tileAt(50.241, 14.311), c = t.near(state.towns.filter(q => !q.castle), { x, y }); return c && c.m; };   // Kralupy na mapě nejsou, jídlo pro ně svezou z nejbližšího města
  const food = (c, n) => [c ? Math.max(0, warGot(c.name, 'food')) : 0, n, 'kusů'], spot = c => c && { x: c.x, y: c.y };
  const away = k => { const l = [...t.townsOf(k)].map(id => state.towns.find(q => q.id === id)).filter(Boolean); return l.some(q => BORDER.includes(q.name)) && l.some(q => !BORDER.includes(q.name)); };   // jezdí mezi pohraničím a vnitrozemím
  return [
    { id: 'pohranici', icon: '🧳', name: 'Lidé z pohraničí', pay: 3000, fresh: true, can: () => !!edge(), ask: () => 'Odvez 150 lidí z pohraničí do vnitrozemí, autobusem nebo vlakem. Nejblíž je ' + edge().name + '.',
      have: () => [state.trucks.filter(k => !k.co && !k.fun && t.people(k) && away(k)).reduce((s, k) => s + (k.carried || 0), 0), 150, 'lidí'], place: () => { const c = edge(); return c && { x: c.x, y: c.y }; },
      after: 'Do konce roku 1938 opustilo pohraničí přes 114 tisíc Čechů a s nimi tisíce německých antifašistů a Židů. Dveře výpravny jsme tehdy nezamykali ani v noci.' },
    { id: 'chleba', icon: '🍞', name: 'Aby bylo co jíst', pay: 4000, can: () => !!big(), ask: () => 'Voz obilí do mlýna a jídlo do města ' + big().name + '.' + ' Mlýn je ' + t.pair('farm', 'mill').d + ' polí od statku.',
      have: () => { const c = big(); return [c ? warGot(c.name, 'food') : 0, 200, 'kusů']; }, place: () => { const p = t.pair('farm', 'mill'); return p && { x: p.m.x, y: p.m.y }; },
      after: 'Potravinové lístky zavedli 1. října 1939 a poslední zmizely až v roce 1953.' },
    { id: 'drevoplyn', icon: '🪵', name: 'Auta na dřevo', from: 1940, pay: 3000, can: () => gasDone() + gasLeft() >= 3 && t.any('lumber'), ask: () => 'Paliva je málo. Dovez dřevo na nákladní zastávku u svého depa a přestav 3 vozidla na dřevoplyn (' + GAS_WOOD + ' dřeva na jedno).',
      have: () => [gasDone(), 3, 'vozidel'], place: () => { const d = state.depots.find(q => !q.rail && !q.air && !q.heli && !q.port && !q.co); return d && { x: d.x, y: d.y }; },
      after: 'Na dřevoplyn jezdila třeba i Tatra 81. Než se s takovým autem vyjelo, muselo se v něm nejdřív zatopit.' },
    { id: 'topeni', icon: '⚫', name: 'Uhlí na zimu', from: 1939, pay: 4000, fresh: true, can: () => !!t.pair('coal', 'power'), ask: () => 'Zimy jsou tuhé a uhlí chybí. Vydělej na uhlí do elektráren, ať města nezůstanou bez proudu.',
      have: () => [t.total('coal'), t.kc(4000), t.czk()], place: () => { const p = t.pair('coal', 'power'); return p && { x: p.m.x, y: p.m.y }; },
      after: 'Uhlí bylo za protektorátu taky na lístky. Kdo ho dovezl včas, toho na nádraží zdravili jménem.' },
    { id: 'pardubice', icon: '🍲', name: 'Jídlo pro Pardubice', from: 1944, pay: 4000, fresh: true, can: () => since(1944, 8, 25) && !!pce(), ask: () => 'Pardubice jsou po náletu a lidem chybí jídlo. Dovez ho tam 80 kusů.', have: () => food(pce(), 80), place: () => spot(pce()),
      after: 'Pardubice zažily v roce 1944 tři nálety na rafinerii a letiště. Nejhorší byl 24. srpna, bomby dopadly i na město.' },
    { id: 'most', icon: '🚧', name: 'Zavřený most', from: 1944, pay: 3000, can: () => { const s = t.shut(); return !!s && !!s.was && (s.ok || s.on); }, ask: () => { const s = t.shut(); return 'Poškozený most u města ' + s.name + ' je zavřený. Postav k němu objížďku, nebo ho nech opravit.'; },
      have: () => { const s = t.shut(); return [s && s.ok ? 1 : 0, 1, 'cesta']; }, place: () => { const s = t.shut(); return s && { x: s.x, y: s.y }; }, act: () => { const s = t.shut(); return s && s.on && !s.ok ? { text: '🔧 Opravit za ' + t.shutCost(), run: t.repairShut } : null; },
      after: 'Když je cesta zavřená, jede se jinudy. Dispečer, který má v hlavě dvě trasy, nikdy nestojí.' },
    { id: 'kralupy', icon: '🍲', name: 'Jídlo pro Kralupy', from: 1945, pay: 4000, fresh: true, can: () => since(1945, 3, 23) && !!kra(), ask: () => 'Kralupy jsou po náletu a jejich nádraží nejezdí. Dovez 80 kusů jídla do města ' + kra().name + ', odtud ho rozvezou.', have: () => food(kra(), 80), place: () => spot(kra()),
      after: 'Nálet 22. března 1945 zničil velkou část Kralup i nádraží. Město se pak stavělo skoro znovu.' },
    { id: 'domu', icon: '🚆', name: 'Vlak domů', from: 1945, pay: 4000, fresh: true, can: () => since(1945, 5, 9), ask: () => 'Válka skončila a lidé se vracejí domů. Převez 150 lidí osobním vlakem.', have: () => [state.trucks.filter(k => !k.co && !k.fun && t.paxTrain(k)).reduce((s, k) => s + (k.carried || 0), 0), 150, 'lidí'], place: () => spot(edge()),
      after: 'Po válce jezdily vlaky plné lidí, kteří se vraceli domů. Na nádražích se čekalo celé noci.' },
  ];
}
