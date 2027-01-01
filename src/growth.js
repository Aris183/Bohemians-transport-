// Růst měst: město dostává nové domy a větší domy podle toho, co se do něj vozí. Dodávky patří do tří skupin (GROWTH_GROUPS a NEEDS v config.js) a v každé stačí jedna věc.
// Další zboží se přidá řádkem v NEEDS a voláním noteTown.
import { smoothStreets } from './raillinks.js';
import { warGet } from './valka.js';
import { B, N, T, DAY_TICKS, TOWN_R_MAX, TOWN_SIZES, NEEDS, GROWTH_GROUPS, GROWTH_DECAY, GROWTH_IDLE_DAYS, GROWTH_BASE_DAYS, GROWTH_MIN_DAYS, GROWTH_AMOUNT_CAP, GROWTH_AMOUNT_W, GROWTH_SIZE, GROWTH_NEW_HOUSE, BRICK_HOUSE } from './config.js';
import { state, notify } from './state.js';
import { crownAt } from './zones.js';
import { inMap, isFlat, setBuilding, tileCorners, streetEnd } from './world.js';
import { housePop, pickType, usable, street, setHouseYear } from './towns.js';
import { civic, hasChurch, mayRise, newType } from './squares.js';
import { clearable, clearHouse, estateRise, estateType, foundEstates, keepGreen } from './estates.js';
import { yearOf } from './eras.js';
import { rivalGrow, rivalTownLines } from './rivals.js';
import { monthlyRating } from './rating.js';
import { syncNad, nadAt } from './nadrazi.js';
import { keptFree, suchdolMonth } from './suchdol.js';
import { siteGet } from './sites.js';
import { tally } from './tally.js';
import { fundStep, monthlyTowns } from './townwork.js';

const inGroup = g => NEEDS.filter(n => n.group === g.id && n.on);
const groups = () => GROWTH_GROUPS.filter(g => inGroup(g).length);
// Dodávky: do města id se dovezlo / z něj odvezlo n kusů potřeby need (ukládá se za měsíc).
export function noteTown(id, need, n) {
  const t = state.towns.find(x => x.id === id); if (!t || !(n > 0)) return;
  if (state.asCo) { n *= rivalGrow(); if (!n) return; if (need === 'pax') t.rv = (t.rv || 0) + n; t.got = t.got || {}; t.got[need] = (t.got[need] || 0) + n; return; }   // odvezl to soupeř: město roste jen podle obtížnosti konkurence
  t.got = t.got || {}; t.got[need] = (t.got[need] || 0) + n; siteGet(t.name, need, n); warGet(t.name, need, n); tally(need, 'town', n);   // i na stavbu příběhu (sites.js)
}
// Kolik se potřeby dodalo v poslední době: tento měsíc + díl dřívějších měsíců (t.last se každý měsíc zmenšuje, takže stav neblikne).
export const amountOf = (t, need) => ((t.got || {})[need] || 0) + GROWTH_DECAY * ((t.last || {})[need] || 0);
export const served = (t, need) => amountOf(t, need) >= 1;

// Skupina je obsloužená, když se do města v poslední době vozilo aspoň něco z ní.
export const groupServed = (t, id) => NEEDS.some(n => n.group === id && served(t, n.id));

// Za kolik ekonomických kroků (DAY_TICKS na den) město udělá další krok růstu.
export function growthInterval(t) {
  let f = 1;
  groups().forEach(g => { const a = inGroup(g).reduce((s, n) => s + amountOf(t, n.id) / n.step, 0); if (a > 0) f += g.w * (1 + GROWTH_AMOUNT_W * Math.min(a, GROWTH_AMOUNT_CAP)); });
  const days = f > 1 ? Math.max(GROWTH_MIN_DAYS, GROWTH_BASE_DAYS / f) : GROWTH_IDLE_DAYS;
  return Math.max(1, Math.round(days * DAY_TICKS / (Math.floor((t.houses || 0) / GROWTH_SIZE) + 1)));
}
// Jednou za měsíc: tento měsíc se přičte k dřívějším (ty se zmenší) a počítá se znovu.
export function rollGrowthMonth() {
  suchdolMonth(); monthlyTowns();   // obnova ulic a konec reklamy
  monthlyRating();   // hodnocení firmy podle dodávek za tento měsíc
  state.towns.forEach(t => {
    const last = {}; NEEDS.forEach(n => { const v = amountOf(t, n.id); if (v >= 0.5) last[n.id] = v; });
    t.last = last; t.got = {};
  });
}
// Jednou za den: postup růstu každého města; při dosažení 1 přibude dům nebo se něco přestaví.
export function dailyGrowth() {
  state.towns.forEach(t => {
    fundStep(t, growTown);   // domy z dotace hráče
    t.gp = (t.gp || 0) + 1 / growthInterval(t);
    if (t.gp < 1) return;
    t.gp = growTown(t) ? 0 : 0.8;   // nebylo kam růst: zkusí to za pětinu času
  });
}

const maxType = kind => kind === 0 ? 2 : kind === 1 ? 3 : 4;   // největší dům, který město té velikosti přestavuje
const pick = (list, weight) => {
  const w = list.map(weight), sum = w.reduce((s, v) => s + v, 0); let r = Math.random() * sum;
  for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
  return list[list.length - 1];
};
// Jeden krok růstu města t. Vrací true, když se něco změnilo.
function growTown(t) {
  syncNad();   // kde stojí nádražní budova, tam město dům nepostaví
  const R = t.r + 1.5, houses = [], spots = [], year = yearOf(state.day, state.startYear);   // nový i přestavěný dům má podobu svého roku
  for (let b = t.y - t.r - 2; b <= t.y + t.r + 2; b++) for (let a = t.x - t.r - 2; a <= t.x + t.r + 2; a++) {
    if (!inMap(a, b)) continue;
    const d = Math.hypot(a - t.x, b - t.y);
    if (state.bld[b][a] === B.HOUSE) { const v = state.house[b][a]; if (Math.floor(v / 8) === t.id) houses.push({ x: a, y: b, type: v % 8, d }); continue; }
    if (d > R || !usable(a, b) || state.road[b][a] || state.pline[b][a] || state.map[b][a] === T.FOREST) continue;   // les město nekácí (zůstane lesníkovi)
    if (state.keepClear[b * N + a] > state.day || keptFree(a, b) || nadAt(a, b)) continue;   // hráč tu nedávno boural, ať má čas postavit znovu
    const c = tileCorners(a, b); if (Math.max(...c) - Math.min(...c) > 1) continue;
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inMap(a + dx, b + dy) && state.road[b + dy][a + dx])) continue;   // u ulice města nebo hráčovy silnice
    if (streetEnd(a, b)) continue;   // konec ulice zůstane volný
    spots.push({ x: a, y: b, d });
  }
  foundEstates(t, houses, spots, year); if (t.est) for (let i = spots.length - 1; i >= 0; i--) if (keepGreen(t, spots[i].x, spots[i].y)) spots.splice(i, 1);   // sídliště (estates.js)
  const brick = groupServed(t, 'build');   // činžáky (BRICK_HOUSE) jen s dodávkou prken nebo cihel
  const ups = houses.filter(h => clearable(t, h, year) || (estateRise(t, h, year) ?? mayRise(t, h, year)) && h.type >= 1 && h.type < maxType(t.kind) && (brick || h.type + 1 < BRICK_HOUSE));
  // skoro plné město si prodlouží ulici (poloměr města se tím zvětší); domy přibudou při dalších krocích
  if (spots.length < 3 && (Math.random() < 0.7 || !ups.length)) {
    const ok = Math.random() < 0.5 ? branchStreet(t) || extendStreet(t) : extendStreet(t) || branchStreet(t);   // nová boční ulice, nebo delší stávající
    if (ok) { state.redraw = true; state.hudDirty = true; return true; }
  }
  if (!spots.length && !ups.length) return false;
  if (civic(t, year, houses.length, spots)) { state.redraw = true; return true; }   // hasičárna, sokolovna
  if (spots.length && (!ups.length || Math.random() < GROWTH_NEW_HOUSE)) {
    const s = pick(spots, p => 1.3 - p.d / R), picked = pickType(t.kind, Math.min(1, s.d / t.r), Math.random), type = estateType(t, s.x, s.y, picked, year, brick) ?? newType(t, s, !brick && picked >= BRICK_HOUSE ? BRICK_HOUSE - 1 : picked, year);
    setBuilding(s.x, s.y, B.HOUSE); state.house[s.y][s.x] = t.id * 8 + type; setHouseYear(s.x, s.y, year); houses.push({ x: s.x, y: s.y, type, d: s.d });
  } else {
    const h = pick(ups, p => estateRise(t, p, year) || clearable(t, p, year) ? 0.8 : 1.3 - p.d / R); if (clearable(t, h, year)) { clearHouse(h.x, h.y); houses.splice(houses.indexOf(h), 1); } else {
    h.type++; state.house[h.y][h.x] = t.id * 8 + h.type; setHouseYear(h.x, h.y, year); }
  }
  t.houses = houses.length; t.pop = houses.reduce((s, h) => s + housePop(h.x, h.y, h.type), 0);
  const real = t.houses < 6 ? 0 : t.houses < 14 ? 1 : t.houses < 28 ? 2 : 3;
  if (real > t.kind) {
    t.kind = real; t.r = Math.max(t.r, TOWN_SIZES[real].r);   // větší město má větší poloměr
    if (real >= 2 && !houses.some(h => h.type === 5) && !hasChurch(t)) {   // větší město má kostel u středu
      const c = houses.filter(h => h.type >= 1 && h.type <= 3).sort((p, q) => p.d - q.d)[0];
      if (c) { c.type = 5; state.house[c.y][c.x] = t.id * 8 + 5; setHouseYear(c.x, c.y, year); t.pop = houses.reduce((s, h) => s + housePop(h.x, h.y, h.type), 0); }
    }
    notify('🏘️ <b>' + t.name + '</b> vyrostlo: je z něj ' + TOWN_SIZES[real].name + '.');
  }
  state.redraw = true; state.hudDirty = true;
  return true;
}

// Prodlouží konec některé ulice města o 2–4 pole směrem od středu. Vrací true, když se ulice prodloužila.
// Poloměr města se zvětší na vzdálenost nejvzdálenějšího nového pole (nejvýš TOWN_R_MAX).
function extendStreet(t) {
  const ends = [], R = Math.min(TOWN_R_MAX, t.r + 1);
  for (let b = t.y - R; b <= t.y + R; b++) for (let a = t.x - R; a <= t.x + R; a++) {
    if (!inMap(a, b) || state.road[b][a] !== 2 || crownAt(a, b)) continue;
    const d = Math.hypot(a - t.x, b - t.y); if (d > R) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const fx = a + dx, fy = b + dy, bx = a - dx, by = b - dy;
      if (!inMap(fx, fy) || !inMap(bx, by) || state.road[fy][fx] || state.road[by][bx] !== 2) continue;   // konec přímé ulice
      if (Math.hypot(fx - t.x, fy - t.y) <= d - 0.01) continue;   // jen směrem od středu
      ends.push({ x: a, y: b, dx, dy, d });
    }
  }
  for (let tries = 0; tries < 10 && ends.length; tries++) {
    const e = ends.splice(Math.floor(Math.random() * ends.length), 1)[0], tiles = [];
    if (state.towns.some(o => o !== t && Math.hypot(e.x - o.x, e.y - o.y) < o.r + 4)) continue;   // nesplyne s jiným městem
    street(e.x, e.y, e.dx, e.dy, 2 + Math.floor(Math.random() * 3), tiles, true);
    if (!tiles.length) continue; smoothStreets(tiles);
    const far = Math.max(...tiles.map(p => Math.hypot(p.x - t.x, p.y - t.y)));
    t.r = Math.min(TOWN_R_MAX, Math.max(t.r, Math.ceil(far)));
    return true;
  }
  return false;
}

// Nová boční ulice 3–5 polí dlouhá, kolmo z rovného úseku ulice města. Od sousedních rovnoběžných ulic má odstup aspoň 3 pole,
// takže mezi ulicemi vzniká blok pro domy. Poloměr města se zvětší, kam ulice dosáhne.
function branchStreet(t) {
  const R = Math.min(TOWN_R_MAX - 3, t.r + 1), cands = [], rd = (x, y) => inMap(x, y) && state.road[y][x];
  for (let b = t.y - R; b <= t.y + R; b++) for (let a = t.x - R; a <= t.x + R; a++) {
    if (state.road[b]?.[a] !== 2 || Math.hypot(a - t.x, b - t.y) > R || !isFlat(a, b) || crownAt(a, b)) continue;
    for (const [ax, ay] of [[1, 0], [0, 1]]) {   // osa ulice; kolmé směry jsou ± (ay, ax)
      if (state.road[b - ay]?.[a - ax] !== 2 || state.road[b + ay]?.[a + ax] !== 2) continue;   // přímý úsek
      for (const sg of [1, -1]) {
        const dx = ay * sg, dy = ax * sg; let free = true;
        for (let k = -2; k <= 2; k++) if (rd(a + dx + ax * k, b + dy + ay * k)) free = false;   // žádná jiná ulice těsně vedle
        if (free) cands.push({ a, b, dx, dy });
      }
    }
  }
  for (let tries = 0; tries < 10 && cands.length; tries++) {
    const c = cands.splice(Math.floor(Math.random() * cands.length), 1)[0], tiles = [];
    if (state.towns.some(o => o !== t && Math.hypot(c.a - o.x, c.b - o.y) < o.r + 5)) continue;
    street(c.a, c.b, c.dx, c.dy, 3 + Math.floor(Math.random() * 3), tiles, true);
    if (tiles.length < 2) { tiles.forEach(p => { state.road[p.y][p.x] = 0; }); continue; }   // krátký výběžek nemá smysl
    smoothStreets(tiles);
    const far = Math.max(...tiles.map(p => Math.hypot(p.x - t.x, p.y - t.y)));
    t.r = Math.min(TOWN_R_MAX, Math.max(t.r, Math.ceil(far)));
    return true;
  }
  return false;
}

// Texty pro panel města: řádek pro každou skupinu (co se vozí, nebo čím jde růst zrychlit) a odhad dalšího růstu.
export function growthLines(t) {
  const or = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' nebo ' + l[l.length - 1] : l[0];
  const lines = groups().map(g => { const on = inGroup(g).filter(n => served(t, n.id)), head = (on.length ? '🟢 ' : '⚪ ') + g.icon + ' <b>' + g.name + ':</b> ';
    if (g.bonus) return head + (on.length ? 'město má proud, malý bonus' : 'malý bonus, když město připojíš vedením');
    return head + (on.length ? 'vozíš ' + on.map(n => n.what + ' (≈ ' + Math.round(amountOf(t, n.id)) + ')').join(', ') : 'zrychlíš ' + (g.id === 'move' ? 'autobusem nebo poštou' : 'růst, když přivezeš ' + or(inGroup(g).map(n => n.what)))); });
  const iv = growthInterval(t), left = Math.max(1, Math.ceil((1 - (t.gp || 0)) * iv / DAY_TICKS)), any = groups().some(g => groupServed(t, g.id));   // iv je v ekonomických krocích, ukázat se mají dny
  if (t.kind >= 2 && !groupServed(t, 'build')) lines.push('🏢 Činžovní domy se začnou stavět s prkny nebo cihlami.');
  lines.unshift('<b>Růst:</b> ' + (any ? 'obsluhováno' : 'roste samo, jen pomalu') + ' · další krok asi za ' + (left > 360 ? (left / 360).toFixed(1).replace('.', ',') + ' roku' : left + ' d.'));
  lines.push('<small>Z každé skupiny stačí jedna věc a nic není povinné.</small>', ...rivalTownLines(t));
  return lines;
}
