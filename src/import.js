// Dovoz ze zahraničí: hraniční nádraží (state.inds.border) na okraji mapy a zboží, které se v něm nakládá: jaderné palivo a od roku IRON_END železná ruda.
// Hraniční nádraží staví hra sama, a to až ve chvíli, kdy má dovoz na mapě odběratele (do té doby se nikde neukazuje, ani vagón v depu).
// Stojí jen na volném místě: hráčovy stavby, koleje ani silnice se kvůli němu nikdy neruší a terén se nemění (na svahu dostane základ).
import { reserved } from './zones.js';
import { mapSide, N, NY, T, B, SIZE, CARGO, WAGONS, IMPORT, IRON_END, DAY_TICKS, nearOf } from './config.js';
import { state, notify } from './state.js';
import { inMap, rawCorners, setBuilding, rectDist, stW, stH } from './world.js';
import { neighbour } from './power.js';
import { takesFuel, plantTitle } from './nuclear.js';

const S = SIZE[B.BORDER], steps = () => 360 * DAY_TICKS;   // S = strana nádraží v polích, steps = kolikrát za rok běží výroba
// Odběratelé dováženého paliva: jaderné elektrárny, které už palivo berou (rok před spuštěním a dál).
const buyers = () => state.inds.nuclear.filter(takesFuel);
// Ruda ze zahraničí: těžba železné rudy u nás skončila (IRON_END), vozí se z hranice do hutí. Doly, které na mapě stojí, těží dál.
export const oreAbroad = () => state.inds.smelter.length > 0 && state.startYear + Math.floor(state.day / 360) >= IRON_END;
const users = () => [...buyers(), ...(oreAbroad() ? state.inds.smelter : [])], goodsText = () => [buyers().length && 'jaderné palivo', oreAbroad() && 'železná ruda'].filter(Boolean).join(' a ');
// Má zboží smysl nabízet? Dovážené jen tehdy, když ho má kdo odebrat; ostatní vždy.
export const cargoOn = id => !CARGO[id] || CARGO[id].from !== 'border' || buyers().length > 0;
export const wagonsOn = () => WAGONS.filter(w => cargoOn(w.cargo));   // vagóny, které depo právě nabízí

// ---- umístění ----
// Strana mapy, u které nádraží s rohem (x, y) stojí: směr ven z mapy.
export const borderOut = m => m.x + S >= N ? [1, 0] : m.y + S >= NY ? [0, 1] : m.x === 0 ? [-1, 0] : [0, -1];
export const borderEdge = m => { const [dx, dy] = borderOut(m); return { x: dx > 0 ? N - 1 : dx < 0 ? 0 : m.x + 1, y: dy > 0 ? NY - 1 : dy < 0 ? 0 : m.y + 1 }; };   // prostřední krajní pole
export const borderLand = m => { const e = borderEdge(m); return neighbour(e.x, e.y); };   // soused za hranicí (stejně jako u hraniční rozvodny)
const land = (x, y) => state.map[y][x] !== T.WATER;
const empty = (x, y) => !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.pline[y][x];
// Výška plošiny pro stavbu o straně s s rohem (x, y), nebo null, když tam stát nemůže. slope = smí na svah (základ zvedne rohy nejvýš o 2 výšky). Pás 1 pole kolem musí být taky volný.
export function siteLevel(x, y, slope, s = S) {
  for (let b = y - 1; b <= y + s; b++) for (let a = x - 1; a <= x + s; a++) if (inMap(a, b) && !empty(a, b)) return null;
  let lo = Infinity, hi = -Infinity;
  for (let b = y; b < y + s; b++) for (let a = x; a < x + s; a++) { if (!land(a, b) || reserved(a, b)) return null; rawCorners(a, b).forEach(h => { lo = Math.min(lo, h); hi = Math.max(hi, h); }); }
  return hi - lo <= (slope ? 2 : 0) ? hi : null;
}
// Kolik okolí (do 4 polí) je volná souš, 0 až 1: aby šlo ke stavbě dovést kolej.
export function siteRoom(x, y, s = S) {
  let n = 0, all = 0;
  for (let b = y - 4; b < y + s + 4; b++) for (let a = x - 4; a < x + s + 4; a++) if (inMap(a, b) && !(a >= x && b >= y && a < x + s && b < y + s)) { all++; if (land(a, b) && empty(a, b)) n++; }
  return n / all;
}
// Připraví pozemek o straně s: vykácí les a na svahu udělá základ ve výšce lv (terén se nemění).
export function prepareSite(x, y, lv, s = S) {
  for (let b = y; b < y + s; b++) for (let a = x; a < x + s; a++) { state.map[b][a] = T.GRASS; state.stock[b][a] = 0; state.fnd[b][a] = lv === undefined || rawCorners(a, b).every(h => h === lv) ? 0 : lv + 1; }
}
export function placeBorder(x, y, lv) {
  prepareSite(x, y, lv); setBuilding(x, y, B.BORDER);
  const m = { x, y, lv: 1, fuel: IMPORT.start, frac: 0, mined: 0 }; state.inds.border.push(m); state.redraw = true; return m;
}
// Postaví chybějící hraniční nádraží (malá mapa jedno, větší dvě na různých stranách). Vrací, kolik jich přibylo.
// První stojí nejradši na východě (palivo se vozilo ze SSSR) a co nejdál od odběratele: delší trasa = vyšší výdělek.
export function placeBorders() {
  const want = mapSide() >= IMPORT.twoFrom ? 2 : 1, near = users(), list = state.inds.border, fresh = []; let added = 0;
  while (list.length < want) {
    let best = null;
    for (const [slope, min] of [[false, 0.7], [true, 0.7], [true, 0.4]]) {
      for (let i = 0; i <= Math.max(N, NY) - S; i++) for (const [x, y] of [[N - S, i], [i, 0], [i, NY - S], [0, i]]) {
        if (x > N - S || y > NY - S) continue;
        const m = { x, y }, o = borderOut(m); if (list.some(q => borderOut(q).join() === o.join() || Math.hypot(q.x - x, q.y - y) < mapSide() / 2)) continue;
        const lv = siteLevel(x, y, slope); if (lv === null) continue;
        const r = siteRoom(x, y); if (r < min) continue;
        const far = near.length ? Math.min(...near.map(u => Math.abs(u.x - x) + Math.abs(u.y - y))) : 0, h = Math.sin(x * 12.9 + y * 78.2 + state.seed % 1000) * 43758.5;
        const score = Math.min(far, mapSide() * 0.8) / mapSide() + r * 0.5 + (o[0] > 0 && y < NY / 2 && !list.length ? 0.5 : 0) + (h - Math.floor(h)) * 0.2;
        if (!best || score > best.score) best = { x, y, lv, score };
      }
      if (best) break;
    }
    if (!best) break;   // není kam: hra to zkusí znovu příští měsíc
    const m = placeBorder(best.x, best.y, best.lv); added++;
    state.pops.push({ x: m.x + 1, y: m.y + 1, t: 0, text: 'Hraniční nádraží' }); fresh.push(borderLand(m));
  }
  if (added) notify('🚉 Na okraji mapy ' + (added > 1 ? 'vznikla <b>hraniční nádraží</b>' : 'vzniklo <b>hraniční nádraží</b>') + ' (za hranicí: ' + fresh.join(', ') + '). Dováží se tam ' + goodsText() + ': postav vedle nádraží a náklad odvez vlakem' + (oreAbroad() ? ' do hutě' : '') + (buyers().length ? (oreAbroad() ? ' nebo' : '') + ' do jaderné elektrárny' : '') + '.');
  return added;
}

// ---- provoz ----
export const railNear = m => state.stations.some(st => !st.co && st.kind === 'rail' && rectDist(st.x, st.y, stW(st), m.x, m.y, S, stH(st)) <= nearOf(m));   // stojí u hraničního nádraží hráčovo nádraží?
// Jeden krok výroby: palivo přijíždí na hranici (spotřebu elektráren řeší nuclear.js).
export function importStep() {
  const fuel = buyers().length > 0, ore = oreAbroad(); if (!fuel && !ore) return;
  if (state.inds.border.length < (mapSide() >= IMPORT.twoFrom ? 2 : 1) && (!state.inds.border.length || state.day % 30 === 0)) placeBorders();
  state.inds.border.forEach(m => {
    if (!railNear(m)) return;   // bez nádraží u hranice se nic neobjednává
    if (ore) { m.of = (m.of || 0) + IMPORT.ore / 2 / 360; const k = Math.min(Math.floor(m.of), IMPORT.oreMax - (m.ore || 0)); m.ore = (m.ore || 0) + Math.max(0, k); m.of = Math.min(1, m.of - Math.max(0, k)); if (k > 0) { m.oreIn = (m.oreIn || 0) + k; state.hudDirty = true; } }
    if (!fuel) return;
    m.frac += IMPORT.perYear / steps(); const k = Math.min(Math.floor(m.frac), IMPORT.stock - m.fuel); m.frac = Math.min(1, m.frac - Math.max(0, k));
    if (k > 0) { m.fuel += k; m.mined += k; state.hudDirty = true; }
  });
}

// ---- texty panelů ----
const waitText = m => [buyers().length && m.fuel + ' ks paliva' + (m.fuel >= IMPORT.stock ? ' (plný sklad)' : ''), oreAbroad() && (m.ore || 0) + ' ks rudy' + (m.ore >= IMPORT.oreMax ? ' (plný sklad)' : '')].filter(Boolean).join(', ') || 'nic';
export const borderInfo = m => ({ title: 'Hraniční nádraží', lines: [
  '<b>Za hranicí:</b> ' + borderLand(m), '<b>Dováží:</b> ' + [buyers().length && 'jaderné palivo, ' + IMPORT.perYear + ' ks za rok', oreAbroad() && 'železnou rudu, ' + IMPORT.ore * DAY_TICKS / 2 + ' ks za rok'].filter(Boolean).join(' a ') + ', jen vlakem',
  railNear(m) ? '<b>Čeká na odvoz:</b> ' + waitText(m) : '<b>Nic nového nepřijíždí:</b> do ' + nearOf(m) + ' polí postav nádraží a doveď k němu kolej. Čeká tu ' + waitText(m) + '.',
  '<b>Dovezeno celkem:</b> ' + (m.mined ? m.mined + ' ks paliva' : '') + (m.mined && m.oreIn ? ', ' : '') + (m.oreIn ? m.oreIn + ' ks rudy' : '') + (m.mined || m.oreIn ? '' : 'nic')] });
export const importStationLines = near => [
  ...near('border', B.BORDER).map(m => '<b>Hraniční nádraží:</b> k nabrání ' + waitText(m)),
  ...near('nuclear', B.NUCLEAR).map(p => '<b>' + plantTitle(p) + ':</b> palivo ' + p.fuel + ' / ' + IMPORT.storeMax + ' ks' + (takesFuel(p) ? '' : ', zatím ho nebere'))];
