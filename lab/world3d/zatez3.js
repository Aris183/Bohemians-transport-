// Zátěžová zkouška ve 3D: připraví velkou mapu se stovkami vozidel (src/stress.js), minutu měří, jak to telefon stíhá, a výsledek ukáže v okně, které se dá vyfotit.
// Měří se jen, co už hra dělá: probeFrame() volá smyčka kreslení, probeTick() krok výpočtu (main.js). Nikam se nic neposílá ani neukládá.
import { setMapSize } from '../../src/config.js';
import { REAL_MAPS } from '../../src/cesko.js';
import { state, resetGame } from '../../src/state.js';
import { generateWorld } from '../../src/generation.js';
import { syncPrices } from '../../src/economy.js';
import { currentSpeed } from '../../src/gameLoop.js';
import { buildStress, STRESS, STRESS_NAMES } from '../../src/stress.js';
import { GAME_VERSION } from '../../src/changelog.js';
import { open, close, list, hint } from './ui.js';

const el = id => document.getElementById(id), REST = 4000;   // na rozjezd po načtení (ms)
const pause = () => new Promise(r => setTimeout(r, 0));
// Postaví celý svět; mezi kousky pustí prohlížeč ke slovu, aby se hýbal ukazatel.
export async function prepareStress(o) {
  TIME = o.secs * 1000; setMapSize(REAL_MAPS[o.terrain].size); resetGame(); state.startYear = STRESS.year; generateWorld(7, o.terrain, 'mid', 'mid', 'mid'); syncPrices(); let t = performance.now();
  for (const r of buildStress(o.stress)) if (performance.now() - t > 80) { el('busyT').textContent = r.text + '… ' + Math.round(r.part * 100) + ' %'; el('busyP').style.width = Math.round(r.part * 100) + '%'; await pause(); t = performance.now(); }
}

let mode = '';   // kvalita a rychlost, při kterých se měří; když je hráč změní, měří se od začátku
let TIME = 60000, from = 0, gaps = [], work = 0, calc = 0, ticks = 0, slow = 0, live = { ms: 0, n: 0 };
export const stressText = () => { const s = live.n ? ' · výpočet ' + (live.ms / live.n).toFixed(1).replace('.', ',') + ' ms' : ''; live = { ms: 0, n: 0 }; return s; };   // průměr za poslední vteřinu, k ukazateli FPS
const restart = () => { from = performance.now() + REST; gaps = []; work = calc = ticks = slow = 0; };
export function startProbe() { mode = ''; restart(); hint('Měřím minutu, jak hru telefon stíhá. Klidně mezitím hýbej mapou.', 8); }
export function probeTick(ms) { live.ms += ms; live.n++; if (!from || performance.now() < from || state.paused) return; calc += ms; ticks++; slow = Math.max(slow, ms); }
export function probeFrame(gap, ms, info, quality) {
  if (!from) return; const m = quality + '|' + state.speedIndex; if (m !== mode && !state.paused) { if (mode) { restart(); hint('Změnila se kvalita nebo rychlost, měřím minutu od začátku.', 6); } mode = m; }
  if (performance.now() < from) return; if (state.paused || document.hidden) return; if (gap < 5000) { gaps.push(gap); work += ms; }   // delší pauza = hráč byl jinde
  if (performance.now() - from > TIME && gaps.length > 5) { from = 0; result(info()); }
}
const cz = (v, n = 0) => v.toFixed(n).replace('.', ',');
export function summary() {
  const s = gaps.slice().sort((a, b) => a - b), all = s.reduce((a, b) => a + b, 0); return { fps: s.length * 1000 / all, low: 1000 / s[Math.min(s.length - 1, Math.floor(s.length * 0.99))], long: s[s.length - 1], draw: work / s.length, calc: ticks ? calc / ticks : 0, slow };
}
function result(i) {
  const r = summary(), n = state.stress.n, say = r.fps >= 40 ? 'Jede to plynule.' : r.fps >= 24 ? 'Hrát se dá, ale je to znát.' : 'Tohle už telefon nestíhá.', row = (a, b) => '<tr><td>' + a + '</td><td><b>' + b + '</b></td></tr>'; state.paused = true;
  open('Zátěžová zkouška: ' + state.trucks.length + ' vozidel', say + ' Tohle okno vyfoť a pošli.', w => {
    const d = document.createElement('table'); d.className = 'probe'; d.innerHTML = row('Snímků za sekundu', cz(r.fps)) + row('V nejhorších chvílích', cz(r.low)) + row('Nejdelší zaseknutí', cz(r.long) + ' ms') + row('Kreslení jednoho snímku', cz(r.draw, 1) + ' ms') + row('Výpočet dopravy', cz(r.calc, 1) + ' ms, nejvíc ' + cz(r.slow) + ' (vejde se 50)') +
      row('Rychlost hry', '×' + (currentSpeed() || 1)) + row('Kvalita a obraz', i.quality + ', ' + i.w + ' × ' + i.h) + row('Telefon', (navigator.hardwareConcurrency || '?') + ' jader' + (navigator.deviceMemory ? ', paměť aspoň ' + navigator.deviceMemory + ' GB' : '') + (i.gpu ? ', ' + i.gpu : '')) + row('Vozidla', Object.keys(n).filter(k => n[k]).map(k => STRESS_NAMES[k] + ' ' + n[k]).join(', ')) + row('Verze hry', GAME_VERSION); w.append(d);
    const go = () => { close(); state.paused = false; }; list(w, [['▶ Hrát dál', go, false, true], ['Změřit znovu', () => { go(); startProbe(); }]]);
  });
}
