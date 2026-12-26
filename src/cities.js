// Stavby, podle kterých se pozná konkrétní české město (Ještěd, Petrov, …): které město kterou má a kam se na nové mapě postaví. Seznam staveb s texty je SIGHTS v sights.js, tvary lab/world3d/cities3d.js.
// Stojí jen na nových mapách a nic neubírají ulicím: na náměstí a kolem něj se staví dřív než boční ulice (jako pražské památky), ostatní až po ulicích a domech na kraj města. Co se nevejde, vynechá se.
import { N, NY, T } from './config.js';
import { state } from './state.js';
import { DOORS, inMap } from './world.js';
import { bareTile, levelled, midLevel, placeSight, spanOf, terrace } from './sights.js';
import { fronts, pave, putAt, wayTo } from './squares.js';

// at: square = uprostřed náměstí, front = v řadě domů u náměstí, corner = totéž, nejraději na nároží, edge = na kraji města.
// core = další stavby na náměstí, more = druhá stavba na kraji. size = velikost města, ke které jméno patří (0 vesnice až 3 velké město). U edge: up = jak moc láká výška, wet = voda, hill = o kolik hladin se místo smí zvednout, far = nejdál za okrajem města, road = dovést k ní ulici.
export const CITIES = {
  'Liberec': { k: 'jested', size: 3, at: 'edge', up: 3, hill: 2, far: 12, out: 2 }, 'Ostrava': { k: 'vitkovice', size: 3, at: 'edge', up: -0.3, wet: 2.5, far: 6, out: 0, road: 1, more: { k: 'novaradnice', at: 'edge', far: 3, road: 1 } },
  'Kutná Hora': { k: 'barbora', size: 2, at: 'edge', up: 1, hill: 1, far: 3, road: 1 }, 'Brno': { k: 'petrov', size: 3, at: 'edge', up: 1.6, hill: 1, far: 2, road: 1 },
  'Olomouc': { k: 'trojice', size: 3, at: 'square' }, 'Plzeň': { k: 'prazdroj', size: 3, at: 'edge', far: 2, road: 1 }, 'České Budějovice': { k: 'cernavez', size: 3, at: 'corner', core: [['samson', 'square'], ['cbradnice', 'front']] },
  'Hradec Králové': { k: 'bilavez', size: 3, at: 'corner' }, 'Pardubice': { k: 'zelena', size: 3, at: 'corner' }, 'Zlín': { k: 'bata21', size: 3, at: 'edge', far: 2, road: 1 },
  'Karlovy Vary': { k: 'mlynska', size: 2, at: 'edge', wet: 2.5, far: 3, road: 1 }, 'Cheb': { k: 'spalicek', size: 2, at: 'square' }, 'Jičín': { k: 'valdicka', size: 2, at: 'corner' },
  'Lednice': { k: 'lednice', size: 1, at: 'edge', up: -0.5, wet: 0.6, far: 5, road: 1 }, 'Žďár nad Sázavou': { k: 'zelenahora', size: 2, at: 'edge', up: 1.5, hill: 1, far: 5, road: 1 },
  'Mikulov': { k: 'mikulov', size: 2, at: 'edge', up: 1.5, hill: 1, far: 2, road: 1 }, 'Děčín': { k: 'decin', size: 2, at: 'edge', up: 0.5, hill: 1, wet: 2.5, far: 4, road: 1 },
  'Kroměříž': { k: 'kromeriz', size: 2, at: 'edge', far: 4, road: 1 }, 'Litomyšl': { k: 'litomysl', size: 2, at: 'edge', up: 0.8, far: 3, road: 1 },
  'Třebíč': { k: 'bazilika', size: 2, at: 'edge', up: 0.3, wet: 2, far: 3, road: 1 }, 'Karviná': { k: 'karvina', size: 2, at: 'edge', up: -0.8, far: 6, out: 1, road: 1 }, 'Domažlice': { k: 'domazlice', size: 2, at: 'corner' },
  'Mariánské Lázně': { k: 'marianky', size: 2, at: 'edge', far: 3, road: 1 }, 'Luhačovice': { k: 'jurkovic', size: 1, at: 'edge', wet: 1, far: 3, road: 1 }, 'Most': { k: 'mostkostel', size: 2, at: 'edge', far: 6, out: 1, road: 1 },
  'Klatovy': { k: 'klatovy', size: 2, at: 'corner' }, 'Tábor': { k: 'kotnov', size: 2, at: 'edge', up: 1, hill: 1, far: 2, road: 1 }, 'Poděbrady': { k: 'podebrady', size: 2, at: 'edge', wet: 2.5, far: 3, road: 1 },
  'Třeboň': { k: 'trebon', size: 2, at: 'edge', up: -0.3, wet: 2.5, far: 3, road: 1 },
  'Opava': { k: 'hlaska', size: 2, at: 'front' }, 'Štramberk': { k: 'truba', size: 1, at: 'edge', up: 2, hill: 1, far: 3 },
};
const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// Náměstí hotové, boční ulice ještě ne. t = rozestavěné město { id, name, sq, … }
export function cityCore(t) {
  const c = CITIES[t.name], q = t.sq && t.sq[0]; if (!c || !q || c.at === 'edge') return;
  one(c.k, c.at, q, t); for (const [k, at] of c.core || []) one(k, at, q, t);
}
function one(k, at, q, t) {
  if (at === 'square') { if (Math.min(q.w, q.h) < 2) return; const x = q.x + ((q.w - 1) >> 1), y = q.y + ((q.h - 1) >> 1); placeSight(k, x, y, q.ax === 'x' ? 1 : 0, t.id); return; }
  putAt(k, fronts(q), p => at === 'corner' ? p.end : p.mid + (q.w === q.h || (q.ax === 'x') === (p.d % 2 === 1) ? 0 : 5), t.id);
}
// Město už má ulice i domy: stavba na kraji (kopec, řeka, konec ulice). roads = pole ulic města
export function cityEdge(t, roads, c = CITIES[t.name]) {
  if (!c || c.at !== 'edge') return null;
  const R = t.r + c.far, list = [], others = state.towns.filter(q => near(q, t) < R + q.r + 4);
  const wet = (x, y, w, h) => { let n = 0; for (let b = y - 2; b < y + h + 2; b++) for (let a = x - 2; a < x + w + 2; a++) if (inMap(a, b) && state.map[b][a] === T.WATER) n++; return Math.min(1, n / 8); };
  for (let d = 0; d < 4; d++) { const [w, h] = spanOf(c.k, d), [dx, dy] = DOORS[d];
    for (let y = Math.max(3, t.y - R); y <= Math.min(NY - 4 - h, t.y + R); y++) for (let x = Math.max(3, t.x - R); x <= Math.min(N - 4 - w, t.x + R); x++) {
      const cx = x + w / 2, cy = y + h / 2, far = Math.hypot(cx - t.x - 0.5, cy - t.y - 0.5); if (far > R || far < (c.out === undefined ? 2.5 : t.r + c.out) || !bareTile(x, y) || !bareTile(x + w - 1, y + h - 1)) continue;
      const vx = t.x + 0.5 - cx, vy = t.y + 0.5 - cy; let ok = true, road = 0; if ((vx * dx + vy * dy) / far < 0.6) { if (c.hill === 2) continue; }
      for (let b = y; b < y + h && ok; b++) for (let a = x; a < x + w; a++) if (!bareTile(a, b)) { ok = false; break; } if (!ok || others.some(q => Math.hypot(q.x - cx, q.y - cy) < q.r + 3)) continue;
      for (let i = 0; i < (dx ? h : w); i++) { const a = dx ? (dx > 0 ? x + w : x - 1) : x + i, b = dx ? y + i : dy > 0 ? y + h : y - 1; if (state.road[b] && state.road[b][a]) road++; }
      list.push({ x, y, w, h, d, road, s: midLevel(x, y, w, h) * (c.up || 0) + (c.wet ? wet(x, y, w, h) * c.wet : 0) + (c.road ? Math.min(2, road) * 0.8 : 0) + (vx * dx + vy * dy) / far * 0.5 - Math.max(0, far - t.r) * (c.hill === 2 ? 0.05 : 0.25) });
    }
  }
  list.sort((a, b) => b.s - a.s);
  for (const r of list.slice(0, 80)) {
    const L = midLevel(r.x, r.y, r.w, r.h); let run = null; for (let i = c.hill || 0; i > 0 && !run; i--) run = terrace(r.x, r.y, r.w, r.h, L + i, 140); run = run || levelled(r.x, r.y, r.w, r.h, 70); if (!run) continue; run();
    const s = placeSight(c.k, r.x, r.y, r.d, t.id); for (let b = r.y - 1; b <= r.y + r.h; b++) for (let a = r.x - 1; a <= r.x + r.w; a++) if (inMap(a, b) && state.map[b][a] === T.FOREST) { state.map[b][a] = T.GRASS; state.stock[b][a] = 0; }   // les těsně u stavby ustoupí, ať je vidět
    if (c.road && !r.road) { const [dx, dy] = DOORS[r.d], way = wayTo(roads, (x, y) => { const a = x - dx, b = y - dy; return a >= r.x && a < r.x + r.w && b >= r.y && b < r.y + r.h; }, 200); if (way) pave(way, roads); }
    return s;
  }
  return null;
}
export const cityOf = t => { const c = CITIES[t.name]; return c && state.sights.some(s => s.town === t.id && s.k === c.k) ? c : null; };

// ---------- jména podle velikosti ----------
// Velká města a městečka navíc k běžnému seznamu v towns.js. Vesnice u hradů a elektráren, které hra staví sama jinam, tu schválně nejsou.
const BIG = ['Brno', 'Ostrava', 'Plzeň', 'Liberec', 'Olomouc', 'České Budějovice', 'Hradec Králové', 'Pardubice', 'Zlín', 'Ústí nad Labem'];
export const MORE_TOWNS = ['Varnsdorf', 'Vrchlabí', 'Jeseník', 'Šternberk', 'Karviná', 'Třinec', 'Kopřivnice', 'Bohumín', 'Český Těšín'];
const SMALL = ['Štramberk', 'Železná Ruda', 'Plasy', 'Františkovy Lázně', 'Loket', 'Jáchymov', 'Terezín', 'Frýdlant', 'Harrachov', 'Broumov', 'Náměšť nad Oslavou', 'Slavkov u Brna', 'Lednice', 'Luhačovice', 'Buchlovice', 'Javorník', 'České Velenice'];
const VILLAGES = ['Holašovice', 'Český Šternberk', 'Lány', 'Třebíz', 'Přerov nad Labem', 'Lužná', 'Orlík nad Vltavou', 'Rabí', 'Dobřív', 'Konstantinovy Lázně', 'Boží Dar', 'Valeč', 'Hřensko', 'Zubrnice', 'Ctiněves', 'Kořenov', 'Sychrov', 'Kryštofovo Údolí', 'Kuks', 'Adršpach', 'Stará Paka', 'Ráby', 'Kladruby nad Labem', 'Svojanov', 'Lipnice nad Sázavou', 'Želiv', 'Nedvědice', 'Vranov nad Dyjí', 'Petrov', 'Černá Hora', 'Křtiny', 'Velehrad', 'Vlčnov', 'Velké Karlovice', 'Bouzov', 'Velké Losiny', 'Příkazy', 'Hukvaldy', 'Karlova Studánka', 'Stonava', 'Mosty u Jablunkova'];
// Další jména vesnic pro velké mapy (běžná česká místní jména). Berou se, až když dojdou všechna předchozí; pak se přidá Horní a Dolní.
const MANY = 'Lhota,Lhotka,Nová Ves,Újezd,Hradiště,Mezilesí,Doubrava,Březina,Březová,Borovany,Bukovany,Dubá,Dubnice,Javornice,Jedlová,Jasenná,Olešnice,Olešná,Lipová,Lipnice,Vrbice,Vrbno,Habrovany,Habří,Lesná,Lesnice,Lomnice,Lomec,Kamenice,Kamenná,Kamenný Újezd,Skalice,Skalka,Skály,Hůrka,Hory,Horka,Kopec,Chlum,Chlumec,Chlumčany,Vrchy,Závrší,Podhradí,Podlesí,Podolí,Podmokly,Zálesí,Záhoří,Zábrdí,Zálužice,Lužany,Lužice,Louka,Loučka,Loučany,Lučice,Paseky,Pasečnice,Mýto,Mýtina,Žďár,Žďárek,Žďírec,Rybníček,Rybná,Rybníky,Potůčky,Studená,Studenec,Studnice,Studénka,Bystřice,Bystrá,Bystřany,Říčany,Říčky,Brod,Brodek,Brodec,Broďany,Mostek,Mostiště,Mlýny,Mlýnec,Hamry,Hutě,Huťka,Kovářov,Kováry,Kovanice,Kolovraty,Uhelnice,Uhřice,Zlatníky,Stříbrnice,Štítary,Štítov,Psáře,Ovčáry,Kravaře,Koníkov,Kozlany,Kozlov,Kozojedy,Vlčice,Vlkov,Vlkovice,Medvědice,Jelení,Jelenice,Srnín,Sokoleč,Sokolnice,Orlice,Orlovice,Krahulčí,Jestřabí,Holubice,Čápice,Labuť,Husinec,Kačice,Ryzec,Hřibojedy,Malinová,Jahodov,Jablonná,Jablonec,Jabloňany,Hruškovice,Hrušov,Třešňovec,Višňová,Slivenec,Švestkov,Ořechov,Ořešany,Lískovec,Lísek,Trnová,Trnovany,Trnávka,Hlohová,Růžená,Růžďka,Květnice,Květinov,Žitná,Žitnice,Ovesné,Ječmeniště,Pšenice,Prosíčka,Hrachovec,Hrachoviště,Čočkov,Makov,Lnáře,Konopnice,Chmeliště,Chmelík,Vinařice,Vinaře,Vinohrádky,Medonosy,Medlice,Včelnice,Včelákov,Bohdalice,Bohdaneč,Bohumilice,Bohuslavice,Boleslavice,Božejov,Bratřice,Břetislav,Budislav,Chotěboř,Chotěšice,Chvalovice,Dalešice,Dobroslavice,Dobřany,Dobřichov,Drahonice,Drahotice,Hodějice,Hostěrádky,Hostomice,Jaroměřice,Jaroslavice,Jaroslav,Jiřice,Jiříkov,Kojetice,Krasoňov,Křešice,Libčany,Liběšice,Libějovice,Libochovice,Lubenec,Ludmírov,Luběnice,Mečíchov,Milešov,Milotice,Miroslav,Mirovice,Mojné,Myslibořice,Neratovice,Neslovice,Oldřichov,Oldřiš,Ondřejov,Ostrovec,Pavlov,Pavlovice,Petrovice,Přemyslov,Přibyslavice,Radějov,Radimovice,Radonice,Radostice,Ratibořice,Rousínov,Sedlec,Sedlice,Sedliště,Semtice,Slavětín,Slavíkov,Smilovice,Soběšice,Sudice,Svatobořice,Svatoňovice,Svojšice,Štěpánov,Štěpánovice,Tasovice,Těšany,Těšetice,Tomice,Tuchoměřice,Václavice,Vilémov,Vítkov,Vladislav,Vojkovice,Vojtěchov,Vracov,Vratislavice,Všestary,Zbraslavice,Zdislavice,Zvěstov,Zvole'.split(',');
const spare = () => { const n = MANY.length, l = MANY.map((q, i) => MANY[(i * 97 + 13) % n]); return [...l, ...l.map(q => 'Horní ' + q), ...l.map(q => 'Dolní ' + q), ...l.map(q => 'Zadní ' + q)]; };
// Vrací funkci pick(kind): jméno pro další město dané velikosti, každé jen jednou. names = zamíchaný běžný seznam, rng = vlastní náhoda (mapa se kvůli jménům nemění).
export function namer(names, rng) {
  const mix = l => { const q = l.slice(); for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } return q; }, own = k => mix(Object.keys(CITIES).filter(n => CITIES[n].size === k));
  const rest = names.concat(mix(MORE_TOWNS)), towns = rest.filter(n => !BIG.includes(n)), used = new Set(), big = own(3).concat('Ústí nad Labem'), mid = own(2), tiny = own(1), small = mix(SMALL), vil = mix(VILLAGES), all = [...big, ...towns, ...small, ...vil, ...spare()], free = l => l.find(n => !used.has(n));
  return kind => {
    const r = rng(), from = kind === 3 ? [big, mid, towns] : kind === 2 ? (r < 0.6 ? [mid, towns] : [towns]) : kind === 1 ? (r < 0.2 ? [tiny, towns] : r < 0.45 ? [mid, towns] : r < 0.7 ? [small, towns] : [towns, small]) : [vil, small, towns]; let name = null;
    for (const l of [...from, all]) if ((name = free(l))) break; name = name || names[used.size % names.length]; return { name, take: () => used.add(name) };
  };
}
