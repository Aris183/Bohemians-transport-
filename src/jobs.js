// Zakázky pro auto, které řídí hráč: odvézt zboží z podniku k odběrateli do termínu. Simulace a pravidla, nezná obrazovku (nabídka: jobui.js, cesta ve 3D: lab/world3d/jobs3d.js).
// k.job = { c: zboží, n: kusů, a: odkud, b: kam (obojí { x, y: kde u silnice zastavit, t: druh podniku nebo 'town', i, j: jeho poloha, nebo id: město }), d: vzdálenost (pole), pay: plná odměna, due: do kdy (den), limit: dní na jízdu, got: kolik je na autě, t: jak dlouho už stojí u podniku, dmg: o kolik procent se auto cestou poškodilo, cond: jeho poslední stav }. Uloží se s vozidlem, staré uložené hry ho nemají.
// have = kolik kusů už podnik pro zakázku odložil. Dokud nemá všechno, termín neběží (due = 0, since = den převzetí).
// Zboží nikdy nevzniká dvakrát: podnik ho odkládá ze svého skladu (u skladu, který běžná auta hned odvezou, z nové výroby), takže na ně zbude o tolik míň. Odběratel ho při vykládce dostane jako od běžného auta. Zrušená zakázka ho vrátí.
// Vyvážení: odměna je BONUS × to, co by za tutéž cestu dostalo běžné auto. Auto, které hráč řídí, zatím nevydělává na své trase, rozjetá může být jen jedna zakázka a víc zboží, než podnik vyrobí, se odvézt nedá.
import { czk } from './currency.js';
import { DAY_TICKS, B, CARGO, RATE, FREIGHT_DIST, SIZE, INDUSTRY_TYPES, bldH } from './config.js';
import { state, notify } from './state.js';
import { bfs } from './pathfinding.js';
import { isPassable, inMap, rectDist } from './world.js';
import { SOURCE, SINK, RATE_KEY, SINK_MAX, topSource, isNearOf, stationById, isTrain, isPlane, isMail, modelOf, vehName } from './trucks.js';
import { canFree } from './drive.js';
import { hasLoadStop, forestNear } from './production.js';
import { noteTown } from './growth.js';
import { tally } from './tally.js';
import { book } from './finance.js';
import { playSound } from './wreck.js';

export const BONUS = 1.5, OFFERS = 4;
const MIN_N = 6, NEAR_ROAD = 5, REACH = 1.5, MIN_D = 12, MAX_D = 110, FRESH = 30, TICKS = 3, SLOW = 1.5, SPARE = 12, FLOOR = 0.25, TRIES = 24, PATIENCE = 90;   // nejmenší náklad; jak daleko smí být silnice od podniku; z jaké dálky od místa se nakládá; kratší a delší cesty se nenabízejí; po kolika dnech se nabídka promění; kroků na kus; rezerva v termínu (násobek a dny); nejmenší díl odměny; kolik cest se nejvýš hledá; kolik dní se čeká, než podnik zboží připraví

// ---- podniky a místa ----
const lists = () => state.inds, codeOf = t => t === 'lumber' ? B.LUMBER : INDUSTRY_TYPES[t].code;
const sourceOf = c => c === 'wood' ? 'lumber' : SOURCE[c][0];
const stockOf = (c, m) => c === 'wood' ? state.bw[m.y][m.x] : m[SOURCE[c][2]] || 0;
const addStock = (c, m, n) => { if (c === 'wood') state.bw[m.y][m.x] += n; else m[SOURCE[c][2]] = (m[SOURCE[c][2]] || 0) + n; state.hudDirty = true; };
// Kolik zboží podnik pro zakázku sežene: ze skladu, z ložiska nebo lesa (když těží), nebo ze surovin, které už má.
function supply(c, t, m) {
  const n = stockOf(c, m), ins = Object.keys(SINK).filter(q => SINK[q].some(D => D[0] === t)); if (ins.length && t !== 'hopyard') { const l = ins.map(q => m[sinkField(q, t)] || 0); return n + (t === 'smelter' || t === 'brewery' ? Math.min(...l) : l.reduce((s, v) => s + v, 0)); }   // huť a pivovar potřebují obě suroviny
  if (!hasLoadStop(m, codeOf(t))) return n; return n + (t === 'lumber' ? forestNear(m).wood : m.reserve === undefined ? 100 : m.reserve);
}
const sinkField = (c, t) => (SINK[c].find(D => D[0] === t) || [])[2];
const roomOf = (c, t, m) => { const x = SINK_MAX[t], max = typeof x === 'function' ? x(m) : x; return max === undefined ? Infinity : max - (m[sinkField(c, t)] || 0); };
const plant = p => (lists()[p.t] || []).find(m => m.x === p.i && m.y === p.j) || null;
const townOf = p => state.towns.find(t => t.id === p.id) || null;
export const placeOf = p => { if (p.t === 'town') { const t = townOf(p); return t ? t.name : 'zaniklé město'; } let b = null, bd = 1e9; for (const t of state.towns) { const d = Math.abs(t.x - p.i) + Math.abs(t.y - p.j); if (d < bd) { bd = d; b = t; } } return INDUSTRY_TYPES[p.t].name + (b ? ' (' + b.name + ')' : ''); };
// Nejbližší místo na silnici, kde se dá u podniku nebo na návsi zastavit.
const stopTile = (x, y) => inMap(x, y) && state.road[y][x] && isPassable(x, y) && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x];
function spotAt(x, y, w = 1, h = w) { let b = null, bd = 1e9; for (let j = y - NEAR_ROAD; j < y + h + NEAR_ROAD; j++) for (let i = x - NEAR_ROAD; i < x + w + NEAR_ROAD; i++) { if (!stopTile(i, j)) continue; const d = rectDist(i, j, 1, x, y, w, h) + (Math.abs(i - x) + Math.abs(j - y)) / 100; if (d < bd) { bd = d; b = { x: i, y: j }; } } return b; }
const spotOf = (t, m) => spotAt(m.x, m.y, SIZE[codeOf(t)], bldH(codeOf(t)));

// ---- nabídka ----
export const jobKind = k => !k.fun && !k.co && k.type === 'truck' && !isTrain(k) && !isPlane(k) && !k.heli && !k.ship && !isMail(k) && !k.sink && !k.dead;   // nákladní auto, třeba i v depu
export const canJob = k => !k.fun && !k.co && k.type === 'truck' && !isTrain(k) && !isMail(k) && canFree(k);
export const jobTruck = () => state.trucks.find(k => k.job) || null;   // rozjetá smí být jen jedna zakázka
// Nejbližší silnice u auta (může stát i na trávě) a všechna pole, kam z ní po silnici dojede.
export const roadBy = (x, y) => { x = Math.round(x); y = Math.round(y); for (let r = 0; r < 4; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && inMap(x + i, y + j) && isPassable(x + i, y + j)) return { x: x + i, y: y + j }; return null; };
const placeNow = k => k.out ? k : k.home, reachOf = k => { const p = placeNow(k), a = roadBy(p.x, p.y), s = new Set(); if (a) { s.add(a.x + ',' + a.y); bfs(a.x, a.y, (x, y) => { s.add(x + ',' + y); return false; }, false); } return s; };
// Vede od auta silnice k místu, kam má teď se zakázkou jet?
export const jobRoad = k => { const p = jobSpot(k); return reachOf(k).has(p.x + ',' + p.y); };
const mix = (...a) => { let h = 7; for (const v of a) { h = Math.imul(h ^ v, 1274126177); h ^= h >>> 15; } return (h >>> 0) / 4294967296; };
// Zakázky pro auto k. Nic se neukládá: výběr plyne ze skladů, polohy auta a z toho, který je měsíc nabídky, takže zavřením a otevřením okna se nezmění.
export function jobOffers(k) {
  if (!jobKind(k)) return []; const reach = reachOf(k), at = placeNow(k), spots = new Map(), spot = (t, m) => { const q = t + m.x + ',' + m.y; if (!spots.has(q)) spots.set(q, spotOf(t, m)); return spots.get(q); }, near = o => { const a = spot(o.from, o.m); return !!a && reach.has(a.x + ',' + a.y); }; const when = Math.floor(state.day / FRESH), cap = modelOf(k).cap, all = [], out = [], used = {}; let tries = 0;
  Object.keys(CARGO).forEach((c, ci) => {
    if (c === 'fuel') return; const from = sourceOf(c), to = CARGO[c].to === 'town' ? state.towns.map(t => ['town', t]) : SINK[c].flatMap(D => lists()[D[0]].map(m => [D[0], m]));
    for (const m of lists()[from]) { const have = supply(c, from, m); if (have < MIN_N) continue; for (const [t, q] of to) { const d = Math.abs(m.x - q.x) + Math.abs(m.y - q.y); if (d < MIN_D || d > MAX_D) continue; const n = Math.floor(Math.min(cap, have, t === 'town' ? Infinity : roomOf(c, t, q))); if (n >= MIN_N) all.push({ c, n, from, m, t, q, w: mix(when, ci, m.x, m.y, q.x, q.y) + (Math.abs(m.x - at.x) + Math.abs(m.y - at.y)) / 60 }); } }
  });
  all.forEach(o => { o.road = near(o); }); all.sort((a, b) => a.w - b.w);
  for (const road of [true, false]) for (let pass = 0; pass < 2; pass++) for (const o of all) {   // nejdřív podniky, kam auto dojede, pak ostatní; každé zboží jednou, pak nejvýš podruhé
    if (o.road !== road) continue;
    if (out.length >= OFFERS || tries >= TRIES) break; if (o.done || (used[o.c] || 0) > pass) continue; const a = spot(o.from, o.m), b = o.t === 'town' ? spotAt(o.q.x, o.q.y) : spotOf(o.t, o.q); if (!a || !b) { o.done = true; continue; }
    const d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y); o.done = true; if (d < MIN_D) continue; tries++; const p = bfs(a.x, a.y, (x, y) => x === b.x && y === b.y, false); if (!p) continue; used[o.c] = (used[o.c] || 0) + 1;
    const day = modelOf(k).speed * 20 * DAY_TICKS, go = Math.abs(a.x - at.x) + Math.abs(a.y - at.y);   // polí za den
    out.push({ c: o.c, n: o.n, road, a: { ...a, t: o.from, i: o.m.x, j: o.m.y }, b: { ...b, t: o.t, ...(o.t === 'town' ? { id: o.q.id } : { i: o.q.x, j: o.q.y }) }, d, limit: Math.ceil((go * 1.3 + p.length) / day * SLOW + SPARE), pay: Math.round(o.n * RATE[RATE_KEY[o.c] || o.c] * FREIGHT_DIST(d) * BONUS) });
  }
  return out.sort((a, b) => b.road - a.road || b.pay - a.pay);   // road = auto k podniku dojede, jinak musí hráč nejdřív postavit silnici
}

// ---- převzetí a zrušení ----
// Náklad z běžné trasy se před zakázkou vrátí do podniku, odkud je. Náklad z překladiště ne, ten auto musí nejdřív dovézt.
function homeOf(k) { const st = !k.lot && stationById(k.src); if (!st) return null; if (SOURCE[k.cargo]) return topSource(k.cargo, st) || null; return lists().lumber.find(m => isNearOf(m, B.LUMBER, st)) || null; }
const canClear = k => !(k.load > 0) || !!homeOf(k);
function clearLoad(k) { if (!(k.load > 0)) return; addStock(k.cargo, homeOf(k), k.load); k.load = 0; k.src = k.lot = k.brd = null; }
// Vrací '' = převzato, jinak důvod, proč to nejde.
export function takeJob(k, o) {
  if (!canJob(k)) return 'Zakázku vozí jen nákladní auto, které jde řídit.'; const t = jobTruck(); if (t) return 'Jednu zakázku už veze ' + vehName(t) + '.'; const m = plant(o.a); if (!m || supply(o.c, o.a.t, m) < o.n) return 'Podnik už tolik zboží nemá.'; if (!canClear(k)) return 'Auto veze náklad, který nejde vrátit. Nejdřív ho dovez.';
  k.job = { ...o, due: 0, since: state.day, have: 0, got: 0, t: 0, dmg: 0, cond: k.cond ?? 100 }; delete k.job.road; putAside(k); state.hudDirty = true; return '';
}
// Podnik odloží pro zakázku, co má právě na skladě. Volá se hned po výrobě, dřív než zboží naberou jiná auta. Termín začne běžet, až je zboží připravené.
function putAside(k) { const J = k.job, m = plant(J.a); if (J.due || !m) return; const n = Math.min(J.n - J.have, Math.floor(stockOf(J.c, m))); if (n > 0) { addStock(J.c, m, -n); J.have += n; } if (J.have >= J.n) { J.due = Math.ceil(state.day) + J.limit; notify('📦 Zboží na zakázku je připravené: ' + CARGO[J.c].name + ' ' + J.n + ' ks, ' + placeOf(J.a) + '.'); } }
export const jobsDaily = () => { for (const k of state.trucks) if (k.job) putAside(k); };
// Zruší zakázku bez pokuty. Zboží, i to z auta, se vrátí do podniku.
export function dropJob(k) { const J = k.job; if (!J) return; const m = plant(J.a); if (m) addStock(J.c, m, J.have); delete k.job; state.hudDirty = true; state.redraw = true; }

// ---- stav ----
export const jobSpot = k => k.job.got ? k.job.b : k.job.a;
export const atSpot = k => { const p = jobSpot(k); if (Math.max(Math.abs(k.x - p.x), Math.abs(k.y - p.y)) <= REACH) return true; if (p.t === 'town') return false; const c = codeOf(p.t); return rectDist(Math.round(k.x), Math.round(k.y), 1, p.i, p.j, SIZE[c], bldH(c)) <= 1; };
// Kolik zakázka teď vynese: každé procento termínu navíc ubere procento, poškození auta s nákladem 2 % za procento (první dvě odpustí).
export function jobPay(J) { const late = J.due ? Math.min(0.6, Math.max(0, state.day - J.due) / J.limit) : 0, hurt = Math.min(0.6, Math.max(0, J.dmg - 2) * 0.02); return { late, hurt, pay: Math.round(J.pay * Math.max(FLOOR, (1 - late) * (1 - hurt))) }; }
export const jobLeft = J => J.due ? Math.ceil(J.due - state.day) : J.limit;

// Každý krok simulace: hlídá termín a poškození, a když hráč u podniku zastaví, naloží nebo vyloží.
export function jobStep(k) {
  const J = k.job, c = k.cond ?? 100; if (J.got && c < J.cond) J.dmg += J.cond - c; J.cond = c;
  if (!J.due) { const m = plant(J.a); if (m && state.day - J.since < PATIENCE) { J.t = 0; return; } dropJob(k); notify('📦 Zakázka zrušena: ' + placeOf(J.a) + (m ? ' nestihl připravit zboží.' : ' už neexistuje.')); return; }
  if (state.day > J.due + J.limit) { dropJob(k); notify('📦 Zakázka propadla: ' + CARGO[J.c].name + ' pro ' + placeOf(J.b) + ' už nikdo nečeká. Zboží se vrátilo do podniku.'); return; }
  if (J.t < 0) { if (k.v > 0) J.t = 0; return; }   // právě naložilo, čeká se na odjezd
  if (!k.drive || k.v > 0 || k.dead || !atSpot(k)) { J.t = 0; return; } if (++J.t < J.n * TICKS) return;
  if (!J.got) { if (!canClear(k)) { J.t = -1; notify('📦 Auto veze náklad, který nejde vrátit. Nejdřív ho dovez, pak se vrať pro zakázku.'); return; } clearLoad(k); J.got = J.n; J.dmg = 0; J.t = 0; state.pops.push({ x: k.x, y: k.y, t: 0, text: '📦 ' + J.n + ' ks', color: '#9fd3ff' }); playSound('door'); state.hudDirty = state.redraw = true; return; }
  const q = jobPay(J), f = J.b.t === 'town' ? townOf(J.b) : plant(J.b); if (!f) { dropJob(k); notify('📦 Odběratel zakázky už neexistuje, zboží se vrátilo.'); return; }
  if (J.b.t === 'town') noteTown(f.id, J.c, J.n); else { const s = sinkField(J.c, J.b.t); f.n = (f.n || 0) + J.n; f[s] = (f[s] || 0) + J.n; tally(J.c, J.b.t, J.n); }
  state.money += q.pay; book('jobs', q.pay); k.earned = (k.earned || 0) + q.pay; state.pops.push({ x: k.x, y: k.y, t: 0, text: '+' + q.pay + ' ' + czk() }); delete k.job; state.hudDirty = state.redraw = true;
  const why = [q.late > 0 && 'zpoždění −' + Math.max(1, Math.round(q.late * 100)) + ' %', q.hurt > 0 && 'poškození −' + Math.round(q.hurt * 100) + ' %'].filter(Boolean).join(', ');
  notify('📦 Zakázka hotová: <b>+' + q.pay.toLocaleString('cs-CZ') + ' ' + czk() + '</b>' + (why ? ' (' + why + ')' : ', včas a v pořádku') + '.');
}
