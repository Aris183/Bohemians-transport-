// Vítr, slunce a úložiště: počasí, výkon a pravidla stavby. Simulace, nezná obrazovku (kreslení je v renewart.js, zapojení do sítí v power.js).
// state.renew = [{ x, y, kind, mwh, charge, out }]: kind = 'wind' | 'solar' | 'store' (viz RENEW v config.js), mwh = vyrobeno celkem, charge = kolik MWh je v úložišti, out = co úložiště právě dává (+) nebo bere (−) v MW.
// Počasí se neukládá: počítá se z čísla mapy a dne, takže po nahrání hry pokračuje stejně. Na celé mapě je stejné.
import { state } from './state.js';
import { SIZE, RENEW } from './config.js';
import { rawCorners, rectDist, inMap } from './world.js';

const clamp = v => Math.max(0, Math.min(1, v));
const rnd = i => { let h = Math.imul((i | 0) ^ ((state.seed || 1) * 7919), 2654435761); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
// Plynulá náhoda: každých per dní nová hodnota, mezi nimi hladký přechod.
const noise = (day, per, salt) => { const t = day / per, i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f); return rnd(i * 3 + salt) * (1 - s) + rnd(i * 3 + 3 + salt) * s; };
export const dayNoise = noise;
export const clearSky = day => noise(day, 5, 3e5);   // 0 = zataženo, 1 = jasno; pod mrakem prší nebo sněží (weather.js)
const season = day => Math.cos((day % 360 - 10) / 360 * 2 * Math.PI);            // +1 = polovina ledna, −1 = polovina července
// Síla větru a slunce 0 až 1. Vítr je silnější v zimě, slunce v létě. Slunce je denní průměr, noc už je v něm započtená.
export const windNow = (day = state.day) => clamp((noise(day, 6, 1e5) * 0.65 + noise(day, 19, 2e5) * 0.35) * 1.7 - 0.5 + 0.12 * season(day));
export const sunNow = (day = state.day) => (0.36 - 0.24 * season(day)) * (0.45 + 0.9 * clearSky(day));

export const renewList = kind => state.renew.filter(r => r.kind === kind);
export const renewAt = o => state.renew.find(r => r.x === o.x && r.y === o.y);
// Na kopci fouká víc: 80 % v údolí, 100 % na druhé hladině, nejvýš 130 %.
export const windHill = (x, y) => Math.min(1.3, 0.8 + 0.1 * Math.max(...rawCorners(x, y)));
export const renewMax = r => r.kind === 'wind' ? RENEW.wind.mw * windHill(r.x, r.y) : r.kind === 'solar' ? RENEW.solar.mw : 0;
export const renewMW = r => renewMax(r) * (r.kind === 'wind' ? windNow() : r.kind === 'solar' ? sunNow() : 0);
export const calmText = list => { const w = list.some(r => r.kind === 'wind'), s = list.some(r => r.kind === 'solar'); return w && s ? 'málo fouká a málo svítí slunce' : w ? 'málo fouká vítr' : 'málo svítí slunce'; };

// Úložiště: kolik může teď dát a kolik přijmout (MW za jeden krok = MWh). Při nabíjení se ztratí část proudu.
export const canGive = r => Math.min(RENEW.store.mw, r.charge || 0);
export const canTake = r => Math.min(RENEW.store.mw, (RENEW.store.mwh - (r.charge || 0)) / RENEW.store.eff);
// Rozdělí výdej (give) nebo příjem (take) mezi úložiště sítě podle toho, kolik každé zvládne.
export function runStores(list, give, take) {
  const G = list.reduce((a, r) => a + canGive(r), 0), K = list.reduce((a, r) => a + canTake(r), 0);
  list.forEach(r => {
    const g = G > 0 ? give * canGive(r) / G : 0, k = K > 0 ? take * canTake(r) / K : 0;
    r.out = Math.round((g - k) * 100) / 100; r.charge = Math.round(Math.max(0, Math.min(RENEW.store.mwh, (r.charge || 0) - g + k * RENEW.store.eff)) * 1000) / 1000;
  });
}
// Proč tu stavba stát nesmí (null = smí). Větrníky si nesmějí stínit.
export function renewSpot(kind, x, y) {
  if (kind === 'wind' && renewList('wind').some(r => rectDist(x, y, 1, r.x, r.y, 1) <= RENEW.wind.gap)) return 'Větrníky by si <b>stínily vítr</b>. Nech mezi nimi aspoň ' + RENEW.wind.gap + ' volná pole.';
  return null;
}
export const renewHint = (kind, x, y) => kind === 'wind' && inMap(x, y) ? ' Tady dá nejvýš <b>' + (Math.round(RENEW.wind.mw * windHill(x, y) * 10) / 10).toLocaleString('cs-CZ') + ' MW</b>' + (windHill(x, y) < 1 ? ', na kopci víc' : '') + '.' : '';
