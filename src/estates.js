// Panelová sídliště: město je staví jen v 1 až 3 čtvrtích na kraji (t.est), jinde zůstanou činžáky a rodinné domy. Jen pravidla, tvary kreslí lab/world3d/houses3d.js a estate3d.js.
// t.est = [{ x, y, r, from }]: střed čtvrti, poloměr v polích a rok, od kterého se tu staví. Starší hry pole nemají, čtvrti se vyberou při nejbližším růstu města (hlavně tam, kde už paneláky stojí).
import { B, HOUSE_POP, N, NY, T } from './config.js';
import { state } from './state.js';

export const PANEL = [1957, 1991], ESTATE_MAX = 3;
const PANEL_LOOK = 1994;   // do tohoto roku stavby má činžovní dům podobu paneláku (houseart.js)
const h2 = (x, y) => { const h = Math.sin(x * 47.13 + y * 91.7 + 3.3) * 24634.63; return h - Math.floor(h); };
// Pět druhů. Skupiny 2 × 2 pole mají stejný druh a sousední skupiny vždy jiný, takže vedle sebe nestojí víc než dva stejné domy.
export const KINDS = [
  { id: 'nizky', pop: 60, name: 'Nízký panelák', text: 'čtyřpatrový panelový dům' }, { id: 'dlouhy', pop: 85, name: 'Dlouhý panelák', text: 'dlouhý panelový dům s osmi patry' },
  { id: 'vezak12', pop: 100, name: 'Věžák', text: 'věžový panelový dům s dvanácti patry' }, { id: 'stupne', pop: 70, name: 'Panelák se stupňovitou střechou', text: 'panelový dům s odstupňovanou střechou' },
  { id: 'obchody', pop: 60, name: 'Panelák s obchody', text: 'panelový dům s obchody v přízemí' }];
export const kindIx = (x, y) => (((x >> 1) + 2 * (y >> 1)) % 5 + 5) % 5;
// Volné pole sídliště (trávník, hřiště, parkoviště): v řadě i ve sloupci každé čtvrté.
export const greenAt = (x, y) => (x + 3 * y) % 4 === 0;
export const inEstate = (t, x, y) => (t && t.est || []).find(e => Math.hypot(x - e.x, y - e.y) <= e.r) || null;
const townAt = (x, y) => { const id = Math.floor((state.house[y][x] || 0) / 8), q = state.towns[id - 1]; return q && q.id === id ? q : state.towns.find(t => t.id === id); };
export const isPanel = year => year >= PANEL[0] && year <= PANEL_LOOK;
// Druh paneláku na poli, nebo null, když tam stojí něco jiného. year = rok stavby.
export const panelAt = (x, y, type, year) => type === 4 && isPanel(year) ? KINDS[kindIx(x, y)] : null;
// Obyčejný bytový dům ze 60. až 80. let: obchodní střediska (podoba prior v houseart.js) by jinak stála v celých ulicích, takhle jen tu a tam.
const BYTOVKA = { id: 'bytovka', name: 'Bytovka', text: 'zděný bytový dům ze 60. až 80. let' };
export const lookAt = (x, y, type, year) => type === 3 && year >= 1962 && year <= 1991 && h2(x + 23, y + 41) > 0.12 ? BYTOVKA : panelAt(x, y, type, year);
// Obyvatelé bytového domu: v sídlišti podle druhu, jinde základ. Paneláky postavené dřív, než město čtvrti mělo, mají počty beze změny.
export function flatPop(x, y, t) {
  const year = (state.hyr[y] && state.hyr[y][x] || 0) + 1700; if (!isPanel(year)) return HOUSE_POP[4]; const e = inEstate(t || townAt(x, y), x, y); return e && year >= e.from ? KINDS[kindIx(x, y)].pop : HOUSE_POP[4];
}

// ---------- kde sídliště stojí ----------
// tiles = [{ x, y, d, w }]: pole u ulic i s domy, w = jak moc se hodí. Vybere n míst s nejvíc poli aspoň 0,6 poloměru od středu.
export function pickSites(t, tiles, n, from) {
  const r = Math.max(2.5, Math.min(4.5, t.r * 0.32)), out = [];
  const all = tiles.filter(q => q.d >= Math.max(t.r * 0.6, t.sq ? r + 2.2 : 0)).map(q => ({ q, s: tiles.reduce((a, p) => a + (Math.hypot(p.x - q.x, p.y - q.y) <= r ? p.w : 0), 0) * (1 + 0.2 * h2(q.x, q.y)) })).sort((a, b) => b.s - a.s);
  for (const { q, s } of all) { if (out.length >= n || s < 5) break; if (out.every(e => Math.hypot(e.x - q.x, e.y - q.y) > 2 * r + 2)) out.push({ x: q.x, y: q.y, r: Math.round(r * 10) / 10, from }); }
  return out;
}
export const wantSites = t => t.kind >= 3 ? (t.houses > 60 ? 3 : 2) : t.kind === 2 ? 1 : 0;
const weight = (type, year) => type === 4 ? isPanel(year) ? 3 : 0 : type === 5 ? 0 : 1;
// Založí městu čtvrti, když na ně přišel čas; větší město dostane další. Volá se při růstu (growth.js).
export function foundEstates(t, houses, spots, year) {
  const n = wantSites(t), old = t.est || []; if (year < PANEL[0] || year > PANEL_LOOK || old.length >= n || t.estH === t.houses) return; t.estH = t.houses;
  const tiles = [...houses.map(h => ({ ...h, w: weight(h.type, state.hyr[h.y][h.x] + 1700) })), ...spots.map(s => ({ ...s, w: 1.2 }))];
  const add = pickSites(t, tiles, n + old.length, year).filter(e => old.every(o => Math.hypot(e.x - o.x, e.y - o.y) > e.r + o.r + 1)).slice(0, n - old.length); if (add.length) t.est = [...old, ...add];
}

// ---------- pravidla růstu ----------
const familyAt = (t, x, y) => Math.hypot(x - t.x, y - t.y) > 0.5 * t.r && h2(x + 11, y + 5) < 0.55;   // na kraji města zůstane přes polovinu rodinných domů
// Smí město zvýšit dům h? null = o tom rozhodne dosavadní pravidlo (squares.js). Mimo sídliště se po roce 1957 nestaví paneláky a později jen občas bytový dům ve středu.
export function estateRise(t, h, year) {
  if (year < PANEL[0]) return null; const e = inEstate(t, h.x, h.y);
  if (e) return h.type === 3 ? !greenAt(h.x, h.y) : !greenAt(h.x, h.y) || null;
  if (h.type === 2 && familyAt(t, h.x, h.y)) return false;
  return h.type === 3 && (year <= PANEL_LOOK || familyAt(t, h.x, h.y) || h2(h.x + 3, h.y + 29) > 0.35) ? false : null;
}
export const estateType = (t, x, y, type, year, flats) => year < PANEL[0] ? null : inEstate(t, x, y) ? (flats ? 4 : 3) : type === 4 && (year <= PANEL_LOOK || familyAt(t, x, y)) ? 3 : type === 3 && familyAt(t, x, y) ? 2 : null;
// Pole sídliště, které zůstane volné; starý domek na něm město zbourá.
export const keepGreen = (t, x, y) => !!inEstate(t, x, y) && greenAt(x, y);
export const clearable = (t, h, year) => year >= PANEL[0] && year <= PANEL[1] && h.type < 3 && keepGreen(t, h.x, h.y);
export function clearHouse(x, y) { state.bld[y][x] = 0; state.org[y][x] = null; state.house[y][x] = 0; state.hyr[y][x] = 0; }

// ---------- nové mapy ----------
// Rok stavby bytového domu na mapě, která začíná po roce 1957: v sídlišti panelový, jinde starší činžák.
export const flatYear = (est, x, y, year, before) => !isPanel(year) && !est ? year : est ? Math.min(before - 1, PANEL[0] + 1 + Math.floor(h2(x + 7, y) * Math.min(PANEL[1] - PANEL[0] - 1, before - PANEL[0] - 2))) : 1890 + Math.floor(h2(x, y + 7) * 60);
export const builtShare = start => Math.max(0, Math.min(0.6, (start - PANEL[0]) / 36));   // jak velká část sídliště už stojí
export const estateHouse = (x, y, start) => !greenAt(x, y) && h2(x + 19, y + 2) < builtShare(start);
// Volná pole všech sídlišť (pro kreslení): přepočítají se, jen když přibude čtvrť. syncLawns() volá svět jednou za průchod.
const NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let lawns = new Set(), lawnKey = '';
export function syncLawns() {
  let key = N + ''; for (const t of state.towns) if (t.est) key += ',' + t.id + ':' + t.est.length + ':' + t.est[0].x + ':' + t.est[0].y; if (key === lawnKey) return; lawnKey = key; lawns = new Set();
  for (const t of state.towns) for (const e of t.est || []) for (let y = Math.ceil(e.y - e.r); y <= e.y + e.r; y++) for (let x = Math.ceil(e.x - e.r); x <= e.x + e.r; x++) if (x >= 0 && y >= 0 && x < N && y < NY && greenAt(x, y) && Math.hypot(x - e.x, y - e.y) <= e.r) lawns.add(y * N + x);
}
export const lawnAt = (x, y) => lawns.size > 0 && lawns.has(y * N + x) && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.pline[y][x] && state.map[y][x] === T.GRASS && NEXT.some(([i, j]) => state.bld[y + j] && state.bld[y + j][x + i] === B.HOUSE);   // jen vedle domu
// Ukázka v Testovacím světě: na volné rovině 6 × 4 polí všech pět druhů a volná pole mezi nimi. free(x, y) = pole je volné, put(x, y) = postaví dům. Vrací počet domů.
export function sampleEstate(t, free, put) {
  let best = null; for (let y = 2; y < NY - 6; y++) for (let x = 2; x < N - 8; x++) { if ((x & 1) || (y & 1)) continue; let ok = true; for (let j = 0; j < 4 && ok; j++) for (let i = 0; i < 6 && ok; i++) ok = free(x + i, y + j); const d = Math.hypot(x - t.x, y - t.y); if (ok && (!best || d < best.d)) best = { x, y, d }; }
  if (!best) return 0; let n = 0; t.est = [{ x: best.x + 2.5, y: best.y + 1.5, r: 3, from: PANEL[0] }]; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const x = best.x + i, y = best.y + j; if (!greenAt(x, y)) { put(x, y, 1960 + (i * 7 + j * 3) % 28); n++; } } return n;
}
