// Pád letadla nebo vrtulníku, který řídil hráč (fly.js) nebo ho nechal bez pilota (jump.js). Simulace, nezná obrazovku.
// Zničí se jedno pole, u velkého letadla až 3×3: dům, cesta, depo, zastávka, nádraží, koleje s trolejí, most, les a vozidla, která tam právě jsou. Boří se stejnými funkcemi jako buldozerem (crashRaze v buildings.js), takže zůstane v pořádku i všechno, co na stavbě závisí.
// Vydrží: podniky, elektrárny, měnírny, sídlo, letiště, heliport, přístav, kostel, tunel a posledních pár domů malého města. Nikomu se nic nestane, všichni vyváznou.
import { czk } from './currency.js';
import { B, COST, N, T } from './config.js';
import { state, notify } from './state.js';
import { bfs } from './pathfinding.js';
import { inMap, inTunnel } from './world.js';
import { crashRaze, spend } from './buildings.js';
import { change, ratingOf, ratingName } from './rating.js';
import { townOfStreet } from './townwork.js';
import { isCrossing } from './crossing.js';
import { trainPoints } from './traffic.js';
import { book } from './finance.js';
import { destroyVehicle, playSound } from './wreck.js';
import { firmNews } from './hq.js';
import { isHeli, isTrain, modelOf, vehName } from './trucks.js';

const TOWN_LOSS = 60, TOWN_MAX = 350;   // o kolik klesne hodnocení nejbližšího města (navíc k domům, ulicím a stromům) a nejvýš celkem za jeden pád
export const crashed = { last: null };   // poslední pád pro obrazovku: { x, y, id, big, water, lost, fine, list, town }; neukládá se
const kc = n => n.toLocaleString('cs-CZ') + ' ' + czk();
const WHAT = { house: ['dům', 'domy', 'domů'], depot: ['depo', 'depa', 'dep'], station: ['zastávka nebo nádraží', 'zastávky', 'zastávek'], bridge: ['most', 'mosty', 'mostů'], rail: ['pole kolejí', 'pole kolejí', 'polí kolejí'], road: ['pole silnice', 'pole silnice', 'polí silnice'], street: ['pole městské ulice', 'pole městských ulic', 'polí městských ulic'], forest: ['pole lesa', 'pole lesa', 'polí lesa'], pline: ['pole vedení', 'pole vedení', 'polí vedení'] };
const count = (n, w) => n === 1 ? w[0] : n + ' ' + (n < 5 ? w[1] : w[2]);

// Pole, která pád zasáhne. Velké letadlo: kříž a z rohů jen některé, ať stopa nevypadá jako čtverec.
export function blast(x, y, big) {
  const out = []; for (let j = big ? -1 : 0; j <= (big ? 1 : 0); j++) for (let i = big ? -1 : 0; i <= (big ? 1 : 0); i++) if (inMap(x + i, y + j) && (!i || !j || (x * 7 + y * 3 + i * 5 + j * 11) % 2)) out.push({ x: x + i, y: y + j });
  return out.sort((a, b) => Math.abs(a.x - x) + Math.abs(a.y - y) - Math.abs(b.x - x) - Math.abs(b.y - y));
}
// Je vozidlo v na některém z polí? I auto, které na pole právě vjíždí, a kterýkoli vagón vlaku. V tunelu je v bezpečí.
function on(v, list) {
  const has = (x, y) => list.some(t => t.x === Math.round(x) && t.y === Math.round(y)) && !(inMap(Math.round(x), Math.round(y)) && inTunnel(Math.round(x), Math.round(y)));
  if (!v.out || v.air || v.heli) return false; const g = v.path && v.path[0]; if (has(v.x, v.y)) return true;
  if (g && Math.hypot(v.x - Math.round(v.x), v.y - Math.round(v.y)) > 0.01 && !v.ship && has(g.x, g.y)) return true;
  if (!isTrain(v)) return false; const p = trainPoints(v); return p.some((q, i) => has(q.x, q.y) || (p[i + 1] && has((q.x + p[i + 1].x) / 2, (q.y + p[i + 1].y) / 2)));
}
// Depo: vozidla, která v něm mají domov, se přestěhují do nejbližšího jiného, kam vede cesta. Když žádné není, firma depo hned postaví znovu na svoje náklady. Vrací text, nebo null = vozidel tu není.
function moveOut(t) {
  const o = state.org[t.y][t.x], d = state.depots.find(q => q.x === o.x && q.y === o.y), mine = state.trucks.filter(k => k.home && k.home.x === o.x && k.home.y === o.y); if (!d || !mine.length) return null;
  const others = state.depots.filter(q => q !== d && !q.co && !!q.rail === !!d.rail && !q.air && !q.port && !q.heli); let to = null;
  if (others.length) bfs(d.x, d.y, (x, y) => { to = others.find(q => q.x === x && q.y === y) || null; return !!to; }, !!d.rail);
  if (!to) { const c = d.rail ? COST.railDepot : COST.depot; spend(c, d.x, d.y, true, 'crash'); return { keep: true, text: 'poslední depo dostalo zásah a firma ho hned postavila znovu (' + kc(c) + ')' }; }
  mine.forEach(k => { k.home = { x: to.x, y: to.y }; if (!k.out) { k.x = to.x; k.y = to.y; } k.path = []; }); return { text: 'vozidla z depa (' + mine.length + ') se přestěhovala do depa na poli ' + to.x + ', ' + to.y };
}

export function crashPlane(k) {
  const x = Math.round(k.x), y = Math.round(k.y), big = !!modelOf(k).big, heli = isHeli(k), here = inMap(x, y), water = here && state.map[y][x] === T.WATER && !state.bridge[y][x] && !state.bld[y][x], tiles = water ? [{ x, y }] : blast(x, y, big), name = vehName(k), list = [], gone = [], n = {};
  const lost = destroyVehicle(k, { text: '', quiet: true, sound: water ? 'splash' : 'boom', pop: water ? '🌊 žbluňk' : '💥 pád letadla' }), town = here ? townOfStreet(x, y) : null, rate = town && ratingOf(town);
  const hit = state.trucks.filter(v => on(v, tiles)); let value = 0; hit.forEach(v => { gone.push(vehName(v)); value += destroyVehicle(v, { text: '', quiet: true, pop: '💥 ' + vehName(v) }); });
  const busy = l => state.trucks.some(v => on(v, l)); let saved = false;
  if (!water) for (const t of tiles) for (let i = 0; i < 6; i++) {   // na poli může být víc vrstev: zastávka na silnici, silnice s kolejí
    const b = state.bld[t.y][t.x]; if (b === B.DEPOT || b === B.RDEPOT) { const r = moveOut(t); if (r) list.push(r.text); if (r && r.keep) { saved = true; break; } }
    const kind = crashRaze(t, busy); if (!kind) { if (b || state.bridge[t.y][t.x] || state.tunnel[t.y][t.x]) saved = true; break; } n[kind] = (n[kind] || 0) + 1;
  }
  const fell = Object.keys(WHAT).filter(q => n[q]).map(q => count(n[q], WHAT[q])); if (gone.length) list.unshift('zničeno: ' + gone.join(', ')); if (fell.length) list.unshift('zbořeno: ' + fell.join(', ')); state.badGates = state.badGates.filter(q => isCrossing(q.x, q.y));
  const near = town && Math.hypot(town.x - x, town.y - y) <= town.r + 4; if (near) { change(town, -TOWN_LOSS); town.rate = Math.max(ratingOf(town), rate - TOWN_MAX, -1000); }
  const fine = COST.crash * (big ? 2 : 1); state.money -= fine; book('crash', -fine);
  if (here && !water) state.wrecks.push({ x, y, day: state.day, air: 1, big: big ? 1 : 0 });
  if (saved && !list.length) list.push('stavba náraz vydržela');
  crashed.last = { x: k.x, y: k.y, id: k.id, big, water, lost, value, fine, list, town: near ? town.name : null, tiles };
  notify('📰 <b>Bohemský Návěstník:</b> ' + name + (heli ? ' spadl ' : ' spadlo ') + (water ? 'do vody. Všichni vystoupili do člunů' : near ? 'u města <b>' + town.name + '</b>. Všichni vyvázli' : 'do krajiny. Všichni vyvázli') + ' jen s leknutím.' + (list.length ? '<br>💥 ' + list.join('; ') + '.' : '') +
    '<br>Přišel jsi o ' + (heli ? 'vrtulník' : 'letadlo') + ' za ' + kc(lost) + (value ? ' a o další vozidla za ' + kc(value) : '') + ', pokuta ' + kc(fine) + '.' + (near ? ' Hodnocení ve městě: ' + ratingName(town) + ' (' + ratingOf(town) + ').' : ''));
  firmNews((heli ? 'vrtulník firmy spadl' : 'letadlo firmy spadlo') + (water ? ' do vody' : near ? ' u města ' + town.name : '') + ', všichni vyvázli bez zranění.'); state.redraw = true; state.hudDirty = true; return true;
}
