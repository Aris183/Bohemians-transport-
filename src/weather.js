// Déšť, sníh a sjízdnost silnic. Simulace, nezná obrazovku ani nastavení vzhledu (barvy období jsou v seasons.js, kapky a vločky ve weatherart.js).
// Nic se neukládá: všechno se počítá z čísla mapy a dne, takže po nahrání hry pokračuje stejné počasí. Na celé mapě je stejné.
// Prší a sněží, jen když je zataženo (clearSky v renew.js), takže solární elektrárny při dešti dávají méně samy od sebe.
import { state } from './state.js';
import { SNOW } from './config.js';
import { clearSky, dayNoise } from './renew.js';

const YEAR = 360, clamp = v => Math.max(0, Math.min(1, v)), smooth = t => t * t * (3 - 2 * t);
// Síla srážek 0 až 1 (déšť, v zimě sníh). Kromě mraků záleží i na delším období: někdy je pár týdnů sušších.
export const precip = day => clamp((0.34 - clearSky(day)) / 0.2) * clamp(0.25 + 1.1 * dayNoise(day, 26, 4e5));

// ---------- kdy leží sníh ----------
// Zima číslo w začíná v prosinci roku w − 1: první sníh napadne s prvními silnějšími srážkami po 20. listopadu (nejpozději 10. prosince), taje od druhé půlky února.
let wKey = '', wCache = new Map();
function winter(w) {
  const k = state.seed || 1; if (wKey !== k) { wKey = k; wCache = new Map(); }
  let o = wCache.get(w); if (o) return o;
  const y0 = (w - 1) * YEAR; let from = y0 + 339; for (let d = y0 + 320; d < from; d++) if (precip(d) > 0.35) from = d;
  wCache.set(w, o = { from, full: from + 9, melt: w * YEAR + 48 + Math.round(12 * dayNoise(w * 31, 1, 5e5)), melted: 16 }); return o;
}
const winterOf = day => winter(Math.floor(day / YEAR) + (day % YEAR >= 180 ? 1 : 0));
// Kolik sněhu leží na krajině: 0 = nic, 1 = všude bílo.
export function snowCover(day = state.day) { const w = winterOf(day); return day < w.melt ? smooth(clamp((day - w.from) / (w.full - w.from))) : 1 - smooth(clamp((day - w.melt) / w.melted)); }
// Padá sníh (ne déšť)? Od prvního sněhu, dokud nezačne tát.
export const isSnowing = day => { const w = winterOf(day); return day >= w.from - 1 && day < w.melt; };
export const rainNow = (day = state.day) => isSnowing(day) ? 0 : precip(day);
export const snowfallNow = (day = state.day) => isSnowing(day) ? precip(day) : 0;

// ---------- silnice ----------
// Čerstvý sníh na silnici 0 až 1: napadne a auta ho za pár dní rozjezdí.
function freshSnow(day) { let s = 0; for (let i = 0; i < 12; i++) s += snowfallNow(day - i) * Math.exp(-i / SNOW.clearDays); return clamp(s * SNOW.pile); }
let gDay = -1, gSeed = 0, gVal = 1;
// Kolikrát pomaleji jedou auta a autobusy (1 = suchá silnice). Vlaků se sníh netýká.
export function roadGrip() {
  if (gDay !== state.day || gSeed !== state.seed) { gDay = state.day; gSeed = state.seed; gVal = 1 - SNOW.packed * snowCover() - SNOW.fresh * freshSnow(state.day); }
  return gVal;
}
// Jak drží pneumatiky při ručním řízení (drive.js): 1 = suchá silnice, na mokru a hlavně na sněhu méně. Dopravy řízené hrou se netýká.
export const tyreGrip = () => roadGrip() ** 2 * (1 - 0.3 * rainNow()) * (1 - 0.3 * snowCover());
// Krátký popis pro lištu a panel vozidla: { icon, text }.
export function weatherInfo(day = state.day) {
  const r = rainNow(day), s = snowfallNow(day), slow = Math.round((1 - roadGrip()) * 100), lying = snowCover(day) > 0.3;
  const icon = s > 0.15 ? '🌨️' : r > 0.45 ? '🌧️' : r > 0.15 ? '🌦️' : lying ? '❄️' : clearSky(day) > 0.55 ? '☀️' : '⛅';
  return { icon, slow, text: (s > 0.15 ? 'sněží' : r > 0.45 ? 'prší' : r > 0.15 ? 'mrholí' : clearSky(day) > 0.55 ? 'jasno' : 'polojasno') + (lying ? ', leží sníh' : '') + (slow > 0 ? '; auta a autobusy jedou o ' + slow + ' % pomaleji' : '') };
}
