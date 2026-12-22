// Déšť a sněžení na obrazovce (i v kabině). Jen kreslení: kdy a jak moc prší, říká weather.js. Vypíná se v Nastavení (settings.weather).
// Kapky a vločky jsou předkreslené na jedné dlaždici, která se jako vzorek posouvá přes obrazovku: jeden snímek stojí 1–2 výplně, ne stovky čar.
// Kreslí se jen do plátna hry, takže tlačítka ani dotyky neovlivní.
import { settings } from './settings.js';
import { rainNow, snowfallNow } from './weather.js';
import { state } from './state.js';

let tiles = {}, shown = { rain: 0, snow: 0, at: 0, fall: 0 }, dt = 0;
const TILE = 256;
function tile(kind, dpr) {
  const id = kind + dpr; if (tiles[id]) return tiles[id];
  const cv = document.createElement('canvas'); cv.width = cv.height = Math.round(TILE * dpr); const g = cv.getContext('2d'); g.scale(dpr, dpr); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const wrap = (x, y, m, fn) => { for (const dx of [-TILE, 0, TILE]) for (const dy of [-TILE, 0, TILE]) if (x + dx > -m && x + dx < TILE + m && y + dy > -m && y + dy < TILE + m) fn(x + dx, y + dy); };
  if (kind === 'rain') { g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const l = 9 + r() * 13, a = 0.2 + r() * 0.3, w = 0.7 + r() * 0.5; wrap(r() * TILE, r() * TILE, 30, (x, y) => { g.strokeStyle = 'rgba(206,222,238,' + a + ')'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.2, y + l); g.stroke(); }); } }
  else for (let i = 0; i < 42; i++) { const q = 0.7 + r() * 1.5, a = 0.5 + r() * 0.4; wrap(r() * TILE, r() * TILE, 8, (x, y) => { g.fillStyle = 'rgba(104,122,150,' + a * 0.35 + ')'; g.beginPath(); g.arc(x + 0.4, y + 0.5, q + 0.35, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,' + a + ')'; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }); }
  return (tiles[id] = g.createPattern(cv, 'repeat'));
}
export const weatherNow = () => shown;   // naposledy nakreslená síla (pro zvuk)
// Síla deště a sněžení pro kreslení a zvuk; mění se plynule, i když se den ve hře přehoupne skokem.
export function weatherShown() {
  const t = performance.now() / 1000, on = settings.weather !== false; dt = Math.min(1, Math.max(0, t - shown.at)); shown.at = t;
  const to = (v, w) => v + Math.max(-dt * 0.8, Math.min(dt * 0.8, w - v));
  shown.rain = to(shown.rain, on ? rainNow(state.day) : 0); shown.snow = to(shown.snow, on ? snowfallNow(state.day) : 0);
  shown.moving = shown.rain !== (on ? rainNow(state.day) : 0) || shown.snow !== (on ? snowfallNow(state.day) : 0); return shown;
}
// Vrací true, dokud se síla ještě mění (aby se dokreslila i při pauze).
// W, H = velikost plátna v jeho bodech, dpr = bodů na pixel obrazovky. low = úsporně: jedna vrstva. speed = rychlost jízdy v kabině (0–1): kapky letí šikměji a rychleji.
export function drawWeather(g, W, H, dpr, low, speed = 0) {
  const w = weatherShown(); if (w.rain < 0.06 && w.snow < 0.06) return w.moving;
  const t = performance.now() / 1000; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(46,58,78,' + (0.2 * w.rain + 0.05 * w.snow).toFixed(3) + ')'; g.fillRect(0, 0, W, H);   // pod mrakem je šero
  const layer = (kind, amount, k, dx, dy) => {   // dx, dy = o kolik je vrstva právě posunutá
    const L = Math.round(TILE * dpr) * k, x = Math.round((dx % TILE) / TILE * L), y = Math.round((dy % TILE) / TILE * L);
    g.setTransform(k, 0, 0, k, x, y); g.globalAlpha = Math.min(1, amount); g.fillStyle = tile(kind, dpr); g.fillRect(-L / k, -L / k, (W + 2 * L) / k, (H + 2 * L) / k);
  };
  if (w.rain >= 0.06) { layer('rain', 0.35 + w.rain * 0.65, 1, -150 * t, 750 * t); if (!low && w.rain > 0.3) layer('rain', w.rain * 0.8, 1.5, -130 * t, 640 * t); }
  if (w.snow >= 0.06) { const f = shown.fall = (shown.fall + dt * 46 * (1 + speed * 3)) % (TILE * 100); layer('snow', 0.4 + w.snow * 0.6, 1, -22 * t + Math.sin(t * 0.7) * 14, f); if (!low && w.snow > 0.2) layer('snow', w.snow, 1.6, -34 * t + Math.sin(t * 0.5 + 2) * 10, f + 90); }
  g.restore(); return w.moving;
}
