// Zvuky hry: nahrávky (samples.js, výběr podle okolí v ambience.js) a k nim jednoduché zvuky z Web Audio, které zazní, když nahrávka chybí nebo je vypnutá. Jen poslouchá stav hry; simulace o zvuku neví,
// jen občas vloží název události do state.sfxQ (stavba). Prohlížeč pustí zvuk až po prvním klepnutí, proto se AudioContext vytváří tam.
import { state } from './state.js';
import { settings } from './settings.js';
import { cam } from './camera.js';
import { TW, TH } from './config.js';
import { isTrain, locoOf } from './trucks.js';
import { cabOpen, cabTruck } from './cabview.js';
import { PACE } from './eras.js';
import { inMap } from './world.js';
import { weatherNow } from './weatherart.js';
import { initSamples, shot, setLoops } from './samples.js';
import { trainLoops, roadLoops, airLoops, placeLoops } from './ambience.js';

let ctx = null, master = null, noise = null, hum = null, humGain = null, eng = null, engGain = null, rainGain = null;
const lastAt = {}, stuck = new WeakMap();   // stuck: auto → od kdy stojí
let chuffT = 0, wasAt = new Map();

// Hlasitost 0–100 % (zvolená v Nastavení) se přepočítá na zisk; zvuk vypnutý = 0.
export function applyVolume() {
  if (!master) return;
  master.gain.value = settings.sound === false ? 0 : Math.pow(Math.max(0, Math.min(100, settings.volume ?? 60)) / 100, 2) * 0.9;
}
function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); 
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 4; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.15; master.connect(lim); lim.connect(ctx.destination);   // víc zvuků naráz nepřebudí reproduktor
    initSamples(ctx, master);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // stálé tóny: motor vlaku (nafta / elektrika) a motor auta; hlasitost se mění podle okolí
    const mk = (type, f, cut) => { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cut; g.gain.value = 0; o.connect(fl); fl.connect(g); g.connect(master); o.start(); return [o, g]; };
    [hum, humGain] = mk('sawtooth', 70, 260); [eng, engGain] = mk('square', 50, 220);
    // déšť: tichý šum dokola
    const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(); rainGain = ctx.createGain(); s.buffer = noise; s.loop = true; hp.type = 'highpass'; hp.frequency.value = 900; lp.type = 'lowpass'; lp.frequency.value = 5200; rainGain.gain.value = 0; s.connect(hp); hp.connect(lp); lp.connect(rainGain); rainGain.connect(master); s.start();
  }
  if (ctx.state === 'suspended') ctx.resume();
  applyVolume();
}
export function initSound() {
  ['pointerdown', 'keydown', 'touchstart'].forEach(e => document.addEventListener(e, unlock, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });   // na pozadí ticho
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) sfx('click'); });
}

const tone = (f, dur, type = 'sine', vol = 0.2, at = 0, slide = 0) => {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
};
const burst = (dur, vol, type, freq, q = 1, at = 0) => {
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
};
const horn = (vol = 0.22) => {   // píšťala: dva tóny s pomalým náběhem
  [392, 494].forEach(f => { const t = ctx.currentTime, o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 1300;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.06); g.gain.setValueAtTime(vol, t + 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95); o.connect(fl); fl.connect(g); g.connect(master); o.start(t); o.stop(t + 1); });
};

const recorded = () => settings.recorded !== false;   // Nastavení → Zvuky: nahrávky / jednoduché
const SHOT = { horn: 'whistle' };   // název události → nahrávka, když se liší
export function sfx(name, vol = 1, as = SHOT[name] || name) {
  if (!ctx || settings.sound === false) return;
  const now = performance.now();
  const gap = { build: 110, raze: 110, coin: 90, horn: 1500, click: 40 }[name]; if (gap) { if (now - (lastAt[name] || -1e9) < gap) return; lastAt[name] = now; }
  if (recorded() && shot(as, vol)) return;
  if (name === 'click') tone(880, 0.035, 'triangle', 0.12 * vol);
  else if (name === 'crash') { burst(0.5, 0.9, 'lowpass', 900); tone(70, 0.5, 'sawtooth', 0.5, 0, 30); }
  else if (name === 'bump') { burst(0.18, 0.8, 'lowpass', 700); tone(110, 0.16, 'square', 0.25, 0, 45); }
  else if (name === 'splash') { burst(0.9, 0.8, 'bandpass', 900, 0.6); burst(0.5, 0.5, 'highpass', 2600, 0.7, 0.05); }
  else if (name === 'bubble') [0, 0.09, 0.2].forEach((t, i) => tone(240 + i * 90, 0.09, 'sine', 0.16, t, 520 + i * 120));
  else if (name === 'build' || name === 'raze') { burst(0.12, 0.5, 'lowpass', 520); tone(120, 0.16, 'sine', 0.35, 0, 55); }
  else if (name === 'coin') { tone(1320, 0.08, 'square', 0.07 * vol); tone(1760, 0.16, 'square', 0.07 * vol, 0.07); }
  else if (name === 'horn') horn(0.2 * vol);
  else if (name === 'error') tone(170, 0.2, 'sawtooth', 0.18, 0, 110);
}
// Chybová hláška v rozhraní (nedostatek peněz, nejde postavit) se ozve bzučením.
export function soundForMessage(html) { if (/^(Nemáš dost|Tady nejde|Nejde|Nelze|Nesmí)/.test(html)) sfx('error'); }

// Střed obrazovky v polích mapy (pro vzdálenost od vozidel).
const centre = () => { const wx = (innerWidth / 2 - cam.x) / cam.z, wy = (innerHeight / 2 - cam.y) / cam.z; return [(wy / (TH / 2) + wx / (TW / 2)) / 2, (wy / (TH / 2) - wx / (TW / 2)) / 2]; };

const HORN = { steam: 'whistle', diesel: 'hornDiesel', electric: 'hornElectric' };
// Volá se z hlavní smyčky každých 50 ms (dt v sekundách): události, mince, píšťaly, šum vlaku a aut podle blízkosti.
export function soundTick(dt) {
  const q = state.sfxQ; if (q && q.length) { const names = q.splice(0), raze = names.includes('raze'); if (ctx) names.forEach(n => { if (!raze || n !== 'build') sfx(n); }); }   // bourání se platí stejně jako stavba, zní ale jinak
  if (!ctx || settings.sound === false) { if (humGain) { humGain.gain.value = 0; engGain.gain.value = 0; rainGain.gain.value = 0; setLoops({}); } return; }
  for (const p of state.pops) if (!p.heard) { p.heard = true; if (/^\+/.test(p.text || '')) sfx('coin'); }
  const cab = cabOpen(), own = cab ? cabTruck() : null, [cx, cy] = own ? [own.x, own.y] : centre();   // v kabině je slyšet okolí vozidla, ne místo na mapě, odkud se do ní vstoupilo
  let bestTrain = null, bestD = 1e9, bestCar = 1e9; const t0 = performance.now();
  for (const k of state.trucks) {
    if (!k.out) continue;
    const d = Math.hypot(k.x - cx, k.y - cy);
    if (isTrain(k)) { if (d < bestD) { bestD = d; bestTrain = k; } const at = !!k.at, was = wasAt.get(k); if (at && !was && d < 14) sfx('horn', k === own ? 1.2 : Math.max(0.3, 1 - d / 16), HORN[locoOf(k).kind]); wasAt.set(k, at); }
    else if (d < bestCar && !k.air && !k.heli && !k.ship && (k.v || 0) > 0) bestCar = d;
    if (!isTrain(k) && !k.air && !k.heli && !k.ship) {   // auto, které stojí na silnici mimo zastávku déle než 4 s, zatroubí (jednou za zastavení)
      if (k.v > 0 || k.at || state.paused || k.dead || !inMap(Math.round(k.x), Math.round(k.y)) || state.bld[Math.round(k.y)][Math.round(k.x)]) stuck.delete(k); else if (!stuck.has(k)) stuck.set(k, t0); else if (d < 8 && t0 - stuck.get(k) > 4000 && t0 - (lastAt.carHorn || -1e9) > 15000 && recorded()) { stuck.set(k, Infinity); if (shot('carHorn', 1 - d / 10)) lastAt.carHorn = t0; }
    }
  }
  const zoom = Math.min(1.3, Math.max(0.5, cam.z / 2));   // blíž přiblížená mapa = hlasitěji
  let hv = 0, chuff = 0, rate = 0.3, on = null;
  if (recorded()) on = setLoops(state.paused ? {} : { ...trainLoops(bestTrain, bestTrain === own ? 1.3 : Math.max(0, 1 - bestD / (cab ? 7 : 22)) * (cab ? 0.7 : zoom)), ...roadLoops(cx, cy, zoom, own), ...airLoops(cx, cy, zoom, own), ...placeLoops(cx, cy, cab ? 0.7 : zoom) });
  else setLoops({});
  const simple = name => !on || !on.has(name);   // nahrávka hraje = syntetická náhrada mlčí
  if (!state.paused && bestTrain && (bestTrain.v || 0) > 0) {
    const loco = locoOf(bestTrain), sp = bestTrain.v / loco.speed, near = bestTrain === own ? 1.5 : Math.max(0, 1 - bestD / (cab ? 7 : 22)) * (cab ? 0.7 : zoom);   // v kabině vlastní vlak naplno, cizí jen zblízka
    if (!simple(loco.kind)) { /* zní nahrávka */ } else if (loco.kind === 'steam') { chuff = near * 0.6; rate = 0.32 / Math.max(0.3, bestTrain.v / (0.1 * PACE)); }
    else { hv = near * 0.09 * (0.5 + sp); if (hum) hum.frequency.value = 55 + 40 * sp; }
  }
  chuffT += dt; if (chuff > 0.02 && chuffT >= rate) { chuffT = 0; burst(0.08, chuff * 0.45, 'bandpass', 380, 0.8); tone(70, 0.07, 'sine', chuff * 0.3, 0, 45); }
  const ev = !state.paused && simple('car') && bestCar < 12 ? Math.max(0, 1 - bestCar / 12) * zoom * 0.035 : 0;
  if (humGain) humGain.gain.value = hv; if (engGain) engGain.gain.value = ev; if (rainGain) rainGain.gain.value = weatherNow().rain * (cab ? 0.075 : 0.045);   // déšť jen tiše v pozadí
}
