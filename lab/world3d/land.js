// Tvar krajiny: výšky v metrech, napojení silnic a kolejí a poloha vozovky (mosty, tunely, oblouky). Jen čte stav hry; na těchhle funkcích stojí vše ostatní ve 3D světě
// (krajina, vozidla, klepnutí) a mají je používat i budoucí ruční řízení auta a pilotování letadla.
import { HIGH_LEN } from '../../src/lift.js';
import { isRailBridge, N, NY, T, B, TILE_M, HSTEP } from '../../src/config.js';
import { state } from '../../src/state.js';
import { isMouth, tileCorners, foundLevel, inTunnel, inTube, tunnelAxis, bridgeAxis, isWallRamp, rampCorners, bridgeRun, bridgeBase, lowUnder, deckHeight, btype, stopAxis, slopeAxis, dgLinks, isWired, railJoined, roadJoined, stubY, rampLevel } from '../../src/world.js';
import { curveTile } from '../../src/curves.js';

export const M = TILE_M;                               // metrů na pole
export const LEV = 4.9;                                // metrů na jednu hladinu: 8 px mapy ÷ (cos 30° × 1,886 px/m), takže výchozí pohled má kopce stejně vysoké jako dnešní mapa
export const PX = LEV / HSTEP;                         // pixel výšky na mapě v metrech
export const WATER_Y = -0.7, BED = -3.4;               // hladina a dno řeky
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const inM = (x, y) => x >= 0 && y >= 0 && x < N && y < NY;
export const isWater = (x, y) => inM(x, y) && state.map[y][x] === T.WATER;
// Hladina v metrech v poli (x, y): řeka vždy WATER_Y, kanál podle své výšky.
export const surfaceY = (x, y) => WATER_Y + (isWater(x, y) ? state.hgt[y][x] * LEV : 0);
export const hash = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Plynulý šum (skvrny trávy, porosty): 0 až 1.
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; }

// Povrch terénu v metrech v bodě (fx, fy) v polích; stejné dva trojúhelníky, jaké kreslí ground.js. Nad vodou vrací 0 (břeh).
export const flip = c => Math.abs(c[0] - c[2]) > Math.abs(c[1] - c[3]);   // úhlopříčka vede mezi rohy s menším rozdílem výšek
export const CUT = 0.36;   // polovina šířky zářezu u vjezdu do tunelu (v polích)
// Výška podlahy stavby (hladina), nebo −1 = pole kopíruje terén. Základ ze hry (foundLevel), a kde ho dům města ve svahu nemá, podezdívka po nejvyšší roh: jen vzhled ve 3D, pravidla ani výšky se nemění.
export function floorLevel(x, y) {
  const f = foundLevel(x, y); if (f >= 0 || !state.bld[y][x] || state.road[y][x] || state.rail[y][x]) return f; const a = state.hgt[y], b = state.hgt[y + 1], p = a[x], q = a[x + 1], r = b[x + 1], s = b[x];
  return p === q && q === r && r === s ? -1 : Math.max(p, q, r, s);
}
let c0 = 0, c1 = 0, c2 = 0, c3 = 0;   // rohy naposledy čteného pole (bez vytváření polí v paměti: volá se i při každém snímku)
function corners(x, y) { const a = state.hgt[y], b = state.hgt[y + 1]; if (state.fnd[y][x] || state.bld[y][x]) { const f = floorLevel(x, y); if (f >= 0) { c0 = c1 = c2 = c3 = f; return; } if (isWallRamp(x, y)) { [c0, c1, c2, c3] = rampCorners(state.fnd[y][x]); return; } } c0 = a[x]; c1 = a[x + 1]; c2 = b[x + 1]; c3 = b[x]; }
export function groundY(fx, fy) {
  const x = Math.max(0, Math.min(N - 1, Math.floor(fx))), y = Math.max(0, Math.min(NY - 1, Math.floor(fy))), u = Math.max(0, Math.min(1, fx - x)), v = Math.max(0, Math.min(1, fy - y)); corners(x, y);
  if (state.tunnel[y][x] && isMouth(x, y) && Math.abs((state.tunnel[y][x] % 2 ? v : u) - 0.5) < CUT) return LEV * Math.min(c0, c1, c2, c3);   // vjezd: rovné dno zářezu, po stranách zůstává svah
  if (Math.abs(c0 - c2) > Math.abs(c1 - c3)) return LEV * (u + v <= 1 ? c0 + u * (c1 - c0) + v * (c3 - c0) : c2 + (1 - u) * (c3 - c2) + (1 - v) * (c1 - c2));
  return LEV * (v <= u ? c0 + u * (c1 - c0) + v * (c2 - c1) : c0 + v * (c3 - c0) + u * (c2 - c3));
}

// ---- silnice a koleje: kam z pole vedou (stejná pravidla jako mapa v renderer.js) ----
export const roadArms = (x, y) => DIRS.filter(([dx, dy]) => roadJoined(x, y, dx, dy));
export const railArmsAt = (x, y) => DIRS.filter(([dx, dy]) => railJoined(x, y, dx, dy));
// Ramena koleje na poli { dirs, curve }: rovná i šikmá.
export function trackAt(x, y) {
  const station = state.bld[y][x] === B.RSTOP, dg = state.dg[y][x], sa = dg ? null : slopeAxis(x, y) || (station ? stopAxis(x, y) : null);
  const dirs = [...railArmsAt(x, y), ...(dg ? dgLinks(x, y) : [])];
  return { dirs: dirs.length ? dirs : sa === 'y' || (!sa && stubY(x, y)) ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]], curve: curveTile(x, y) };
}
export const railBridgeAxis = (x, y) => isRailBridge(state.bridge[y][x]) ? bridgeAxis(x, y) : null;
export function wireArms(x, y) {
  return [...railArmsAt(x, y).filter(([dx, dy]) => isWired(x + dx, y + dy)), ...dgLinks(x, y).filter(([dx, dy]) => isWired(x + dx, y + dy))];
}

// ---- výška jízdní dráhy (vozovka nebo koleje) v metrech v bodě (fx, fy) ----
// Most: výška mostovky v poli (x, y) v místě t (0 až 1 podél mostu).
export function deckY(x, y, t) {
  const dx = bridgeAxis(x, y) === 'x' ? 1 : 0, r = bridgeRun(x, y, dx, 1 - dx); return deckProfile(btype(state.bridge[y][x]), bridgeBase(x, y), r.i, r.len, t, lowUnder(x - dx * r.i, y - (1 - dx) * r.i, dx, 1 - dx, r.len));
}
// Totéž pro most, který ještě nestojí (náhled): typ 1 až 3, výška konců base, i-té pole z len, hladina pod mostem low (kanál může ležet výš než řeka).
// Vysoký most (lift.js) má uprostřed mostovku aspoň HIGH_M metrů nad hladinou pod sebou, aby pod ním proplula každá loď; nájezd je dlouhý 2,3 pole a má stálý sklon s plynulým začátkem a koncem.
export const HIGH_M = 7;
export const humped = (base, len) => len >= HIGH_LEN && base * LEV < HIGH_M;
export function deckProfile(type, base, i, len, t, low = 0) {
  if (low) return low * LEV + deckProfile(type, base - low, i, len, t);
  if (humped(base, len)) { const k = Math.max(0, Math.min(1, Math.min(i + t, len - i - t) / 2.3)), e = 0.25, q = 2 * e * (1 - e); return base * LEV + (HIGH_M - base * LEV) * (k < e ? k * k / q : k > 1 - e ? 1 - (1 - k) * (1 - k) / q : (k - e / 2) / (1 - e)); }
  if (base) return base * LEV; const ramp = Math.min(2, len / 2), k = Math.max(0, Math.min(1, Math.min(i + t, len - i - t) / ramp)); return deckHeight(type, len / 2, Math.max(2, len), false) * PX * 0.16 * (1 + ramp) * k * k * (3 - 2 * k);   // nižší a delší oblouk než na 2D mapě, ve skutečném měřítku by jinak byl hrbatý
}
// Tunel: podlaha vede rovně mezi oběma vjezdy.
export function tunnelFloor(fx, fy) {
  const x = Math.floor(fx), y = Math.floor(fy), ax = tunnelAxis(x, y), dx = ax === 'x' ? 1 : 0, dy = 1 - dx; let a = 0, b = 0;
  while (inM(x - dx * (a + 1), y - dy * (a + 1)) && inTube(x - dx * (a + 1), y - dy * (a + 1))) a++;
  while (inM(x + dx * (b + 1), y + dy * (b + 1)) && inTube(x + dx * (b + 1), y + dy * (b + 1))) b++;
  const p0 = dx ? x - a : y - a, p1 = dx ? x + b + 1 : y + b + 1, lo = (i, j) => inM(i, j) ? Math.min(...tileCorners(i, j)) * LEV : 0;
  const h0 = lo(x - dx * (a + 1), y - dy * (a + 1)), h1 = lo(x + dx * (b + 1), y + dy * (b + 1)), t = ((dx ? fx : fy) - p0) / (p1 - p0); return h0 + (h1 - h0) * t;
}
// Vozidlo, které právě projíždí tunelem pod silnicí nebo domem (k.ug, src/deep.js): po dobu výpočtu jeho polohy vede cesta spodem.
let low = null; export const rideLow = k => { low = k && k.ug || null; };
export const lowAt = (x, y) => inTunnel(x, y) || (low !== null && low.includes(y * N + x) && inTube(x, y));
export function rideY(fx, fy) {
  const x = Math.floor(fx), y = Math.floor(fy); if (!inM(x, y)) return 0;
  if (state.bridge[y][x]) return deckY(x, y, bridgeAxis(x, y) === 'x' ? fx - x : fy - y);
  if (lowAt(x, y)) return tunnelFloor(fx, fy); const r = rampLevel(fx, fy); if (r !== null) return r * LEV;   // kolej na šikmém náspu
  return groundY(fx, fy);
}
