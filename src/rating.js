// Hodnocení firmy městem (jako v OpenTTD): −1000 až 1000, u města v t.rate (chybí = RATING.start, proto se VERSION ukládání nemění).
// Zlepšuje ho doprava, zboží a sázení stromů, zhoršuje kácení lesa a bourání domů. S dobrým hodnocením smí hráč vykoupit a zbourat dům.
import { DEMOLISH_COST, HOUSE_NAMES, NEEDS, RATING } from './config.js';
import { state } from './state.js';
import { townOfHouse, houseType, housePop } from './towns.js';

const NAMES = [[-400, 'Úděsné'], [-200, 'Velmi špatné'], [0, 'Špatné'], [RATING.demolish, 'Průměrné'], [400, 'Dobré'], [600, 'Velmi dobré'], [800, 'Vynikající'], [1e9, 'Skvělé']];
export const ratingOf = t => t.rate ?? RATING.start;
export const ratingName = t => NAMES.find(([to]) => ratingOf(t) < to)[1];
const change = (t, d, top = 1000) => { const r = ratingOf(t); t.rate = Math.round(d > 0 ? Math.max(r, Math.min(top, r + d)) : Math.max(-1000, r + d)); };

// Jednou za měsíc, ještě než se dodávky měsíce uzavřou (growth.js): každá potřeba, kterou firma tento měsíc plnila, zlepší hodnocení, víc při větší dodávce.
// Města, o která se nikdo nestará, pomalu zapomínají na dobré i na špatné.
export function monthlyRating() {
  state.towns.forEach(t => {
    let up = 0; NEEDS.forEach(n => { const a = ((t.got || {})[n.id] || 0) - (n.id === 'pax' ? t.rv || 0 : 0); if (n.on && a > 0) up += RATING.need * (1 + Math.min(1, a / (n.step * 2))); });
    delete t.rv;   // t.rv = lidé, které tento měsíc odvezla konkurence (rivals.js); hráči se do hodnocení nepočítají
    if (up) change(t, up); else { const r = ratingOf(t), goal = RATING.start; if (r !== goal) t.rate = r + Math.sign(goal - r) * Math.min(RATING.forget, Math.abs(goal - r)); }
  });
}
// Stromy v okolí města: n > 0 vysázené, n < 0 pokácené. Samotnými stromy se dá dostat nejvýš těsně nad hranici pro bourání.
export function noteTrees(x, y, n) {
  state.towns.forEach(t => { if (Math.hypot(x - t.x, y - t.y) <= t.r + RATING.near) change(t, n * (n > 0 ? RATING.plant : RATING.cut), RATING.demolish + 50); });
}
const LOSS = [0, 40, 60, 110, 180], PRICE = [0, 1, 1.6, 3, 7];   // podle druhu domu (HOUSE_NAMES)
// Smí se dům zbourat? { ok, cost, msg }
export function houseDemolition(x, y) {
  const t = townOfHouse(x, y), type = houseType(x, y); if (!t) return { ok: false, msg: 'Tenhle dům zbourat nejde.' };
  if (type === 5) return { ok: false, msg: 'Kostel město nikdy zbourat nedovolí.' };
  if (t.houses <= RATING.minHouses) return { ok: false, msg: '<b>' + t.name + '</b> má jen ' + t.houses + ' domů, další zbourat nejde.' };
  if (ratingOf(t) < RATING.demolish) return { ok: false, msg: '<b>' + t.name + '</b> ti dům zbourat nedovolí. Hodnocení firmy: <b>' + ratingName(t) + '</b> (' + ratingOf(t) + '), potřebuješ Dobré (' + RATING.demolish + '). Zlepšíš ho dopravou lidí a zboží do města.' };
  return { ok: true, cost: Math.round(DEMOLISH_COST.house * PRICE[type]) };
}
// Dům právě zmizí z mapy: město přijde o obyvatele a zhorší hodnocení. Vrací text pro hráče.
export function houseGone(x, y) {
  const t = townOfHouse(x, y), type = houseType(x, y); t.pop = Math.max(0, t.pop - housePop(x, y, type)); t.houses--; change(t, -LOSS[type]);
  state.house[y][x] = 0; state.hyr[y][x] = 0;
  return HOUSE_NAMES[type] + ' vykoupen a zbourán. Hodnocení v <b>' + t.name + '</b>: ' + ratingName(t) + ' (' + ratingOf(t) + ').';
}
export const ratingLine = t => '<b>Hodnocení firmy:</b> ' + ratingName(t) + ' (' + ratingOf(t) + ')' + (ratingOf(t) >= RATING.demolish ? ' – můžeš tu bourat domy' : ' – domy smíš bourat od ' + RATING.demolish);
