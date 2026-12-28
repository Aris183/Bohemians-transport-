// Úkoly kapitoly 2: Válka a obnova (od 28. října 1938). Jen data; pravidla kapitoly jsou ve valka.js, splnění a odměny hlídá story.js, které sem předá své pomocníky (t).
// Stejný tvar jako úkoly kapitoly 1. fresh = počítá se až to, co přibylo od chvíle, kdy se úkol ukázal (firma z kapitoly 1 už má něco za sebou). Zdroje údajů: NAVRH-kapitola2.md.
import { state } from './state.js';
import { CARGO } from './config.js';
import { vehicleById } from './eras.js';
import { BORDER, GAS_WOOD, dayAt, gasDone, gasLeft, warGot } from './valka.js';

export function warTasks(t) {
  const big = () => { const s = state.firm.story, have = s.food && state.towns.find(q => q.name === s.food); if (have) return have; const p = t.pair('farm', 'mill'), l = state.towns.filter(q => !q.castle).sort((a, b) => b.pop - a.pop).slice(0, 12), c = p && t.near(l, p.e); if (c) s.food = c.m.name; return c && c.m; };   // velké město nejblíž mlýnu
  const edge = () => { const l = state.towns.filter(q => BORDER.includes(q.name)), c = l.length ? t.near(l, t.home()) : null; return c && c.m; };
  const since = (...d) => state.day >= dayAt(...d), pce = () => state.towns.find(q => q.name === 'Pardubice'), kra = () => { const [x, y] = t.tileAt(50.241, 14.311), c = t.near(state.towns.filter(q => !q.castle), { x, y }); return c && c.m; };   // Kralupy na mapě nejsou, jídlo pro ně svezou z nejbližšího města
  const food = (c, n) => [c ? Math.max(0, warGot(c.name, 'food')) : 0, n, 'kusů'], spot = c => c && { x: c.x, y: c.y };
  // Materiál na opravu: { zboží: kusů }. Počítá se od chvíle, kdy se úkol ukázal (story.mats si pamatuje, co tam firma dovezla dřív), a každé zboží jen do svého počtu.
  const mat = (id, c, need) => { const s = state.firm.story, m = s.mats || (s.mats = {}), b = m[id] || (m[id] = Object.fromEntries(Object.keys(need).map(g => [g, c ? warGot(c.name, g) : 0]))); return Object.keys(need).map(g => [g, Math.max(0, Math.min(need[g], (c ? warGot(c.name, g) : 0) - (b[g] || 0))), need[g]]); };
  const fix = (id, city, need, q) => ({ id, can: () => since(1945, 5, 9) && !!city(), ask: () => q.why + ' Do města ' + city().name + ' dovez: ' + mat(id, city(), need).map(([g, n, of]) => CARGO[g].name + ' ' + n + ' z ' + of).join(', ') + '.', have: () => { const l = mat(id, city(), need); return [l.reduce((s, g) => s + g[1], 0), l.reduce((s, g) => s + g[2], 0), 'kusů']; }, place: () => spot(city()), ...q });
  const hub = () => { const l = state.towns.filter(q => !q.castle).sort((a, b) => b.pop - a.pop).slice(0, 12), s = state.firm.story, have = s.hub && l.concat(state.towns).find(q => q.name === s.hub), c = have ? { m: have } : t.near(l, t.home()); if (c) s.hub = c.m.name; return c && c.m; };   // velké město nejblíž firmě, vybere se jednou
  const pv = k => { const m = !k.co && !k.fun && (k.type === 'truck' || k.type === 'bus') && !k.air && !k.heli && !k.ship && vehicleById(k.model); return !!m && m.from >= 1945; };
  const Y = n => state.towns.find(q => q.name === n), youth = k => { const a = Y('Zvolen'), b = Y('Banská Štiavnica'), l = t.townsOf(k); return !!a && !!b && t.paxTrain(k) && !k.co && l.has(a.id) && l.has(b.id); };
  const away = k => { const l = [...t.townsOf(k)].map(id => state.towns.find(q => q.id === id)).filter(Boolean); return l.some(q => BORDER.includes(q.name)) && l.some(q => !BORDER.includes(q.name)); };   // jezdí mezi pohraničím a vnitrozemím
  return [
    { id: 'pohranici', icon: '🧳', name: 'Lidé z pohraničí', pay: 3000, fresh: true, can: () => !!edge(), ask: () => 'Odvez 150 lidí z pohraničí do vnitrozemí, autobusem nebo vlakem. Nejblíž je ' + edge().name + '.',
      have: () => [state.trucks.filter(k => !k.co && !k.fun && t.people(k) && away(k)).reduce((s, k) => s + (k.carried || 0), 0), 150, 'lidí'], place: () => { const c = edge(); return c && { x: c.x, y: c.y }; },
      after: 'Do konce roku 1938 opustilo pohraničí přes 114 tisíc Čechů a s nimi tisíce německých antifašistů a Židů. Dveře výpravny jsme tehdy nezamykali ani v noci.' },
    { id: 'chleba', icon: '🍞', name: 'Aby bylo co jíst', pay: 4000, can: () => !!big(), ask: () => 'Voz obilí do mlýna a jídlo do města ' + big().name + '.' + ' Mlýn je ' + t.pair('farm', 'mill').d + ' polí od statku.',
      have: () => { const c = big(); return [c ? warGot(c.name, 'food') : 0, 200, 'kusů']; }, place: () => { const p = t.pair('farm', 'mill'); return p && { x: p.m.x, y: p.m.y }; },
      after: 'Potravinové lístky zavedli 1. října 1939 a poslední zmizely až v roce 1953.' },
    { id: 'drevoplyn', icon: '🪵', name: 'Auta na dřevo', from: 1940, pay: 3000, can: () => !since(1945, 5, 9) && gasDone() + gasLeft() >= 3 && t.any('lumber'), ask: () => 'Paliva je málo. Dovez dřevo na nákladní zastávku u svého depa a přestav 3 vozidla na dřevoplyn (' + GAS_WOOD + ' dřeva na jedno).',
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
    fix('opravamostu', hub, { bricks: 60, goods: 20 }, { icon: '🌉', name: 'Opravy mostů', from: 1945, until: [1947, 1, 1], pay: 6000, why: 'Mosty v kraji čekají na opravu.', after: 'Most, který se opraví, si nikdo nevšimne. Všimnou si až toho, který chybí.' }),
    fix('nadrazi', kra, { bricks: 60, planks: 30 }, { icon: '🚉', name: 'Nádraží v Kralupech', from: 1945, until: [1947, 7, 1], pay: 6000, why: 'Kralupské nádraží zničil nálet a staví se znovu.', after: 'Nádraží v Kralupech zasáhl nálet 22. března 1945. Bez nádraží je město jako dům bez dveří.' }),
    fix('plzen', () => Y('Plzeň'), { bricks: 100 }, { icon: '🧱', name: 'Cihly pro Plzeň', from: 1945, until: [1948, 1, 1], pay: 7000, why: 'Plzeň se po náletu opravuje a chybí cihly.', after: 'Nálet 25. dubna 1945 zničil asi 70 procent plzeňské Škodovky.' }),
    { id: 'zima45', icon: '❄️', name: 'První zima v míru', from: 1945, pay: 5000, fresh: true, can: () => since(1945, 9, 1) && !!t.pair('coal', 'power'), ask: () => 'Přichází zima a topit se musí i v míru. Vydělej na uhlí do elektráren.', have: () => [t.total('coal'), t.kc(6000), t.czk()], place: () => { const p = t.pair('coal', 'power'); return p && spot(p.m); },
      after: 'V té zimě se zase svítilo do oken. Po letech tmy se lidé chodili jen tak dívat na ulici.' },
    { id: 'novaauta', icon: '🚛', name: 'Nová auta', from: 1947, pay: 6000, can: () => true, ask: () => 'Stará auta dosloužila. Pořiď 5 poválečných nákladních aut nebo autobusů, třeba výměnou v depu.', have: () => [state.trucks.filter(pv).length, 5, 'vozidel'], place: () => { const d = state.depots.find(q => !q.rail && !q.air && !q.heli && !q.port && !q.co); return spot(d); },
      after: 'Nový motor chytne napoprvé. Staří řidiči tomu nevěřili a stejně nechávali auta stát z kopce.' },
    { id: 'mladez', icon: '🛤️', name: 'Trať mládeže', from: 1948, pay: 8000, can: () => !!Y('Zvolen') && !!Y('Banská Štiavnica'), ask: () => 'Spoj osobním vlakem Zvolen a Banskou Štiavnici. Na koleje dostaneš i dotaci.', have: () => [state.trucks.some(k => youth(k) && k.earned > 0) ? 1 : 0, 1, 'trať'], place: () => spot(Y('Banská Štiavnica')),
      after: 'Trať z Hronské Dúbravy do Banské Štiavnice stavěli mladí brigádníci. Od 1. dubna 1948 se jmenuje Trať mládeže a otevřeli ji na konci října 1949.' },
  ];
}
