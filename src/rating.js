// Hodnocení firmy městem (jako v OpenTTD): −1000 až 1000, u města v t.rate (chybí = RATING.start, proto se VERSION ukládání nemění).
// Zlepšuje ho doprava, zboží a sázení stromů, zhoršuje kácení lesa a bourání domů. S dobrým hodnocením smí hráč vykoupit a zbourat dům.
import { czk } from './currency.js';
import { COST, DEMOLISH_COST, HOUSE_NAMES, N, NY, NEEDS, GROWTH_GROUPS, RATING, REGROW_DAYS, T, TOWN_COST } from './config.js';
import { state } from './state.js';
import { townOfHouse, houseType, housePop } from './towns.js';

const NAMES = [[-400, 'Úděsné'], [-200, 'Velmi špatné'], [0, 'Špatné'], [RATING.demolish, 'Průměrné'], [400, 'Dobré'], [600, 'Velmi dobré'], [800, 'Vynikající'], [1e9, 'Skvělé']];
export const ratingOf = t => t.rate ?? RATING.start;
export const ratingName = t => NAMES.find(([to]) => ratingOf(t) < to)[1];
export const change = (t, d, top = 1000) => { const r = ratingOf(t); t.rate = Math.round(d > 0 ? Math.max(r, Math.min(top, r + d)) : Math.max(-1000, r + d)); };

// Jednou za měsíc, ještě než se dodávky měsíce uzavřou (growth.js): každá skupina (doprava, zásobování, stavby), do které firma tento měsíc něco přivezla, zlepší hodnocení, víc při větší dodávce.
// Města, o která se nikdo nestará, pomalu zapomínají na dobré i na špatné.
export function monthlyRating() {
  state.towns.forEach(t => {
    let up = 0; GROWTH_GROUPS.forEach(g => { const a = NEEDS.reduce((s, n) => s + (n.group === g.id ? Math.max(0, ((t.got || {})[n.id] || 0) - (n.id === 'pax' ? t.rv || 0 : 0)) / n.step : 0), 0); if (a > 0) up += RATING.need * (g.bonus ? 0.5 : 1) * (1 + Math.min(1, a / 2)); });
    delete t.rv;   // t.rv = lidé, které tento měsíc odvezla konkurence (rivals.js); hráči se do hodnocení nepočítají
    if (up) change(t, up); else { const r = ratingOf(t), goal = RATING.start; if (r !== goal) t.rate = r + Math.sign(goal - r) * Math.min(RATING.forget, Math.abs(goal - r)); }
  });
}
// Stromy v okolí města: n > 0 vysázené, n < 0 pokácené. Samotnými stromy se dá dostat nejvýš těsně nad hranici pro bourání.
export function noteTrees(x, y, n) {
  state.towns.forEach(t => { if (Math.hypot(x - t.x, y - t.y) <= t.r + RATING.near) change(t, n * (n > 0 ? RATING.plant : RATING.cut), RATING.demolish + 50); });
}
const LOSS = [0, 40, 60, 110, 180], PRICE = [0, 1, 1.3, 2, 3], big = t => 1 + t.kind / 2;   // big = větší město stojí víc   // podle druhu domu (HOUSE_NAMES)
// Smí se dům zbourat? { ok, cost, msg }. force = vyvlastnění: na hodnocení nezáleží, ale stojí RATING.seize× tolik.
export function houseDemolition(x, y, force) {
  const t = townOfHouse(x, y), type = houseType(x, y); if (!t) return { ok: false, msg: 'Tenhle dům zbourat nejde.' };
  if (type === 5) return { ok: false, msg: 'Kostel město nikdy zbourat nedovolí.' };
  if (t.houses <= RATING.minHouses) return { ok: false, msg: '<b>' + t.name + '</b> má jen ' + t.houses + ' domů, další zbourat nejde.' };
  if (!force && ratingOf(t) < RATING.demolish) return { ok: false, msg: '<b>' + t.name + '</b> ti dům zbourat nedovolí. Hodnocení firmy: <b>' + ratingName(t) + '</b> (' + ratingOf(t) + '), potřebuješ Dobré (' + RATING.demolish + '). Zlepšíš ho dopravou lidí a zboží do města.' };
  return { ok: true, cost: Math.round(DEMOLISH_COST.house * PRICE[type] * (force ? RATING.seize : 1)), loss: Math.round(LOSS[type] * (force ? RATING.seizeLoss : 1)) };
}
// Dům právě zmizí z mapy: město přijde o obyvatele a zhorší hodnocení. Vrací text pro hráče.
export function houseGone(x, y, force) {
  const t = townOfHouse(x, y), type = houseType(x, y); if (!t) { state.house[y][x] = state.hyr[y][x] = 0; return 'Dům zbourán.'; } t.pop = Math.max(0, t.pop - housePop(x, y, type)); t.houses--; change(t, -LOSS[type] * (force ? RATING.seizeLoss : 1));
  state.house[y][x] = 0; state.hyr[y][x] = 0;
  return HOUSE_NAMES[type] + (force ? ' vyvlastněn' : ' vykoupen') + ' a zbourán. Hodnocení v <b>' + t.name + '</b>: ' + ratingName(t) + ' (' + ratingOf(t) + ').';
}
export const ratingLine = t => '<b>Hodnocení firmy:</b> ' + ratingName(t) + ' (' + ratingOf(t) + ')' + (ratingOf(t) >= RATING.demolish ? ' – můžeš tu bourat domy' : ' – domy smíš bourat od ' + RATING.demolish);

// ---- co může firma pro město udělat (tlačítka po klepnutí na dům) ----
// Místa pro stromy: volná tráva na okraji města, ob jedno pole a ne u silnice, aby město mělo kam růst.
function treeSpots(t) {
  const out = [], busy = new Set(state.regrow.map(r => r.y * N + r.x)), R = Math.ceil(t.r + RATING.near), road = (x, y) => state.road[y] && state.road[y][x];
  for (let y = Math.max(0, t.y - R); y <= Math.min(NY - 1, t.y + R); y++) for (let x = Math.max(0, t.x - R); x <= Math.min(N - 1, t.x + R); x++) {
    const d = Math.hypot(x - t.x, y - t.y); if (d > t.r + RATING.near || d < t.r - 1 || (x + y) % 2 || busy.has(y * N + x) || state.map[y][x] !== T.GRASS) continue;
    if (state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.bridge[y][x] || state.tunnel[y][x] || state.pline[y][x] || road(x + 1, y) || road(x - 1, y) || road(x, y + 1) || road(x, y - 1)) continue;
    out.push({ x, y, d: (x * 7919 + y * 104729) % 101 });
  }
  return out.sort((a, b) => a.d - b.d);
}
// Každá z těchto funkcí vrací { cost, msg }: cost > 0 = povedlo se a má se zaplatit.
export function plantTown(t) {
  if (ratingOf(t) >= RATING.demolish + 50) return { msg: 'Stromy už hodnocení v <b>' + t.name + '</b> víc nezlepší. Dál pomůže jen doprava.' };
  const l = treeSpots(t).slice(0, Math.min(RATING.trees, Math.floor(state.money / COST.plant)));
  if (state.money < COST.plant) return { msg: 'Na sázení chybí peníze.' }; if (!l.length) return { msg: 'V okolí města už není volná tráva.' };
  l.forEach(p => { state.regrow.push({ x: p.x, y: p.y, t: REGROW_DAYS }); noteTrees(p.x, p.y, 1); });
  return { cost: l.length * COST.plant, msg: '🌳 Vysazeno ' + l.length + ' stromů. Hodnocení v <b>' + t.name + '</b>: ' + ratingName(t) + ' (' + ratingOf(t) + ').' };
}
export const bribeCost = t => Math.round(TOWN_COST.bribe * big(t));
export const bribeWait = t => t.bribed == null ? 0 : Math.max(0, t.bribed + RATING.bribeWait - state.day);   // za kolik kroků dne jde uplácet znovu
export function bribeTown(t, luck = Math.random()) {
  const c = bribeCost(t), n = '<b>' + t.name + '</b>';
  if (bribeWait(t)) return { msg: 'V ' + n + ' je po posledním úplatku ještě podezřele. Zkus to později.' };
  if (ratingOf(t) >= RATING.bribeTop) return { msg: n + ' tě už má rádo dost, úplatek by nic nezměnil.' };
  if (state.money < c) return { msg: 'Na úplatek chybí peníze (' + c + ' ' + czk() + ').' };
  t.bribed = state.day;
  if (luck < RATING.caught) { t.rate = Math.min(ratingOf(t), -200); return { cost: c, msg: '🚨 Úplatek v ' + n + ' praskl! Peníze jsou pryč a hodnocení kleslo na ' + ratingName(t) + ' (' + ratingOf(t) + ').' }; }
  change(t, RATING.bribe, RATING.bribeTop); return { cost: c, msg: '🤝 Radní v ' + n + ' jsou spokojení. Hodnocení: ' + ratingName(t) + ' (' + ratingOf(t) + ').' };
}
