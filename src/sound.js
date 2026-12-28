// Zvuky hry: nahrávky (samples.js, výběr podle okolí v ambience.js) a k nim jednoduché zvuky z Web Audio, které zazní, když nahrávka chybí nebo je vypnutá. Jen poslouchá stav hry; simulace o zvuku neví,
// jen občas vloží název události do state.sfxQ (stavba). Prohlížeč pustí zvuk až po prvním klepnutí, proto se AudioContext vytváří tam.
import { lockList } from './locks.js';
import { state } from './state.js';
import { settings, saveSettings } from './settings.js';
import { cam } from './camera.js';
import { TW, TH } from './config.js';
import { isTrain, locoOf, modelOf } from './trucks.js';
import { cabOpen, cabTruck } from './cabview.js';
import { PACE } from './eras.js';
import { inMap } from './world.js';
import { weatherNow } from './weatherart.js';
import { initSamples, shot, sample, setLoops } from './samples.js';
import { trainLoops, roadLoops, airLoops, shipLoops, placeLoops, setSide } from './ambience.js';

let ctx = null, master = null, noise = null, hum = null, humGain = null, eng = null, engGain = null, rainGain = null, humPan = null, engPan = null;
const lastAt = {}, stuck = new WeakMap();   // stuck: auto → od kdy stojí
let chuffT = 0, wasAt = new Map();

// Posluchač: 2D mapa poslouchá střed obrazovky, 3D svět si nastaví vlastní (lab/world3d/sound3d.js).
// f() vrátí { x, y: místo v polích, zoom: hlasitost okolí 0–1,3, own: sledované vozidlo nebo null, side(x, y): strana −1 až 1 }.
let ear = null; export function setEar(f) { ear = f; setSide(f && ((x, y) => f().side(x, y))); }
export const warm = name => { sample(name); };   // stáhne nahrávku předem, aby zazněla hned napoprvé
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
    const mk = (type, f, cut) => { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cut; g.gain.value = 0; o.connect(fl); fl.connect(g); const p = sided(0); g.connect(p); o.start(); return [o, g, p]; };
    [hum, humGain, humPan] = mk('sawtooth', 70, 260); [eng, engGain, engPan] = mk('square', 50, 220);
    // déšť: tichý šum dokola
    const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(); rainGain = ctx.createGain(); s.buffer = noise; s.loop = true; hp.type = 'highpass'; hp.frequency.value = 900; lp.type = 'lowpass'; lp.frequency.value = 5200; rainGain.gain.value = 0; s.connect(hp); hp.connect(lp); lp.connect(rainGain); rainGain.connect(master); s.start();
  }
  if (ctx.state === 'suspended') ctx.resume();
  applyVolume();
}
export function initSound() {
  ['pointerdown', 'pointerup', 'keydown', 'touchstart', 'touchend'].forEach(e => document.addEventListener(e, unlock, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });   // na pozadí ticho
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) sfx('click'); });
}

// Výstup pro stranu pan: na 2D mapě (bez posluchače) rovnou hlavní výstup.
const sided = pan => { if (!ear || !ctx.createStereoPanner) return master; const p = ctx.createStereoPanner(); p.pan.value = pan || 0; p.connect(master); return p; };
const panTo = (p, k) => { if (p && p.pan && k) p.pan.setTargetAtTime(ear().side(k.x, k.y), ctx.currentTime, 0.15); };
const tone = (f, dur, type = 'sine', vol = 0.2, at = 0, slide = 0) => {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
};
const burst = (dur, vol, type, freq, q = 1, at = 0) => {
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
};
const horn = (vol = 0.22, pan) => { const to = sided(pan);   // píšťala: dva tóny s pomalým náběhem
  [392, 494].forEach(f => { const t = ctx.currentTime, o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 1300;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.06); g.gain.setValueAtTime(vol, t + 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95); o.connect(fl); fl.connect(g); g.connect(to); o.start(t); o.stop(t + 1); });
};

const recorded = () => settings.recorded !== false;   // Nastavení → Zvuky: nahrávky / jednoduché
const SHOT = { horn: 'whistle' };   // název události → nahrávka, když se liší
export function sfx(name, vol = 1, as = SHOT[name] || name, pan = undefined) {
  if (!ctx || settings.sound === false) return;
  const now = performance.now();
  const gap = { build: 110, raze: 110, coin: 90, horn: 1500, click: 40 }[name]; if (gap) { if (now - (lastAt[name] || -1e9) < gap) return; lastAt[name] = now; }
  if (recorded() && shot(as, vol, 1, pan)) return;
  if (name === 'click') tone(880, 0.035, 'triangle', 0.12 * vol);
  else if (name === 'crash') { burst(0.5, 0.9, 'lowpass', 900); tone(70, 0.5, 'sawtooth', 0.5, 0, 30); }
  else if (name === 'bump') { burst(0.18, 0.8, 'lowpass', 700); tone(110, 0.16, 'square', 0.25, 0, 45); }
  else if (name === 'boom') { burst(1.4, 1, 'lowpass', 420); burst(0.5, 0.7, 'lowpass', 1400); tone(58, 1.1, 'sawtooth', 0.5, 0, 24); }
  else if (name === 'tick') tone(1500, 0.05, 'square', 0.1 * vol);   // odpočet nálože (sabotaz.js)
  else if (name === 'chute') { burst(0.35, 0.5, 'bandpass', 1500, 0.6); burst(0.5, 0.4, 'lowpass', 500, 1, 0.22); }
  else if (name === 'door') { burst(0.07, 0.4, 'lowpass', 900); tone(130, 0.09, 'square', 0.12, 0, 60); burst(0.05, 0.18, 'bandpass', 2400, 2, 0.05); }
  else if (name === 'step') burst(0.06, 0.07, 'lowpass', 620);   // krok (walk.js)
  else if (name === 'skid') { burst(0.32, 0.16, 'bandpass', 1150, 5); burst(0.3, 0.1, 'bandpass', 1700, 7, 0.03); }   // pneumatiky ve smyku
  else if (name === 'stall') { tone(620, 0.12, 'square', 0.1); tone(620, 0.12, 'square', 0.1, 0.2); }
  else if (name === 'splash') { burst(0.9, 0.8, 'bandpass', 900, 0.6); burst(0.5, 0.5, 'highpass', 2600, 0.7, 0.05); }
  else if (name === 'gate') { burst(0.5, 0.3 * vol, 'bandpass', 420, 4); tone(95, 0.45, 'sawtooth', 0.07 * vol, 0, 62); burst(0.12, 0.35 * vol, 'lowpass', 500, 1, 0.4); }   // vrata zdymadla
  else if (name === 'bubble') [0, 0.09, 0.2].forEach((t, i) => tone(240 + i * 90, 0.09, 'sine', 0.16, t, 520 + i * 120));
  else if (name === 'build' || name === 'raze') { burst(0.12, 0.5, 'lowpass', 520); tone(120, 0.16, 'sine', 0.35, 0, 55); }
  else if (name === 'coin') { tone(1320, 0.08, 'square', 0.07 * vol); tone(1760, 0.16, 'square', 0.07 * vol, 0.07); }
  else if (name === 'horn') horn(0.2 * vol, pan);
  else if (name === 'error') tone(170, 0.2, 'sawtooth', 0.18, 0, 110);
}
// Chybová hláška v rozhraní (nedostatek peněz, nejde postavit) se ozve bzučením.
export function soundForMessage(html) { if (/^(Nemáš dost|Tady nejde|Nejde|Nelze|Nesmí)/.test(html)) sfx('error'); }

// Střed obrazovky v polích mapy (pro vzdálenost od vozidel).
const centre = () => { const wx = (innerWidth / 2 - cam.x) / cam.z, wy = (innerHeight / 2 - cam.y) / cam.z; return [(wy / (TH / 2) + wx / (TW / 2)) / 2, (wy / (TH / 2) - wx / (TW / 2)) / 2]; };

// Zdymadla poblízku: vrzání vrat, když se rozjedou, a šumění vody, dokud se komora plní nebo prázdní.
const lockWas = new WeakMap(); let rushT = 0;
function lockSounds(dt, cx, cy, far) {
  let rush = 0; for (const q of lockList()) {
    const v = Math.max(0, 1 - Math.hypot(q.x - cx, q.y - cy) / 14) * far, w = lockWas.get(q) || [q.gate[0], q.gate[1], q.lv, false], move = q.gate[0] !== w[0] || q.gate[1] !== w[1]; if (move && !w[3] && v > 0.03) sfx('gate', v); if (q.lv !== w[2]) rush = Math.max(rush, v); lockWas.set(q, [q.gate[0], q.gate[1], q.lv, move]);
  }
  rushT += dt; if (rush > 0.03 && rushT >= 0.22) { rushT = 0; burst(0.5, 0.16 * rush, 'bandpass', 700, 0.5); }
}
const HORN = { steam: 'whistle', diesel: 'hornDiesel', electric: 'hornElectric' };
// Volá se z hlavní smyčky každých 50 ms (dt v sekundách): události, mince, píšťaly, šum vlaku a aut podle blízkosti.
export function soundTick(dt) {
  const q = state.sfxQ; if (q && q.length) { const names = q.splice(0), raze = names.includes('raze'); if (ctx) names.forEach(n => { if (!raze || n !== 'build') sfx(n); }); }   // bourání se platí stejně jako stavba, zní ale jinak
  if (!ctx || settings.sound === false) { if (humGain) { humGain.gain.value = 0; engGain.gain.value = 0; rainGain.gain.value = 0; setLoops({}); } return; }
  for (const p of state.pops) if (!p.heard) { p.heard = true; if (/^\+/.test(p.text || '')) sfx('coin'); }
  const E = ear && ear(), own = E ? E.own : cabOpen() ? cabTruck() : null, cab = E ? !!own : cabOpen(), [cx, cy] = own ? [own.x, own.y] : E ? [E.x, E.y] : centre(), far = E ? Math.min(1, E.zoom) : 1, side = k => E ? E.side(k.x, k.y) : undefined;   // far = útlum výškou kamery, na 2D mapě žádný
    // v kabině je slyšet okolí vozidla, ne místo na mapě, odkud se do ní vstoupilo
  let bestTrain = null, bestD = 1e9, bestCar = 1e9, carK = null; const t0 = performance.now();
  for (const k of state.trucks) {
    if (!k.out) continue;
    const d = Math.hypot(k.x - cx, k.y - cy);
    if (isTrain(k)) { if (d < bestD) { bestD = d; bestTrain = k; } const at = !!k.at, was = wasAt.get(k); if (at && !was && d < 14 && far > 0.02) sfx('horn', (k === own ? 1.2 : Math.max(0.3, 1 - d / 16)) * far, HORN[locoOf(k).kind], side(k)); wasAt.set(k, at); }
    else if (d < bestCar && !k.air && !k.heli && !k.ship && !(k.boat && modelOf(k).oars) && (k.v || 0) > 0) { bestCar = d; carK = k; }
    if (!isTrain(k) && !k.air && !k.heli && !k.ship && !k.boat) {   // auto, které stojí na silnici mimo zastávku déle než 4 s, zatroubí (jednou za zastavení)
      if (k.v > 0 || k.at || state.paused || k.dead || k.back && k.back.park || !inMap(Math.round(k.x), Math.round(k.y)) || state.bld[Math.round(k.y)][Math.round(k.x)]) stuck.delete(k); else if (!stuck.has(k)) stuck.set(k, t0); else if (d < 8 && t0 - stuck.get(k) > 4000 && t0 - (lastAt.carHorn || -1e9) > 15000 && recorded()) { stuck.set(k, Infinity); if (shot('carHorn', (1 - d / 10) * far, 1, side(k))) lastAt.carHorn = t0; }
    }
  }
  if (!state.paused) lockSounds(dt, cx, cy, far);
  const zoom = E ? E.zoom : Math.min(1.3, Math.max(0.5, cam.z / 2)), around = cab ? 0.7 * far : zoom, mine = 1.2 * far;   // blíž přiblížená mapa = hlasitěji
  let hv = 0, chuff = 0, rate = 0.3, on = null;
  if (recorded()) on = setLoops(state.paused ? {} : { ...trainLoops(bestTrain, bestTrain === own ? 1.3 * far : Math.max(0, 1 - bestD / (cab ? 7 : 22)) * around), ...roadLoops(cx, cy, E ? around : zoom, own, mine), ...airLoops(cx, cy, E ? around : zoom, own, mine), ...shipLoops(cx, cy, E ? around : zoom, own, mine), ...placeLoops(cx, cy, around) });
  else setLoops({});
  const simple = name => !on || !on.has(name);   // nahrávka hraje = syntetická náhrada mlčí
  if (!state.paused && bestTrain && (bestTrain.v || 0) > 0) {
    const loco = locoOf(bestTrain), sp = bestTrain.v / loco.speed, near = bestTrain === own ? 1.5 * far : Math.max(0, 1 - bestD / (cab ? 7 : 22)) * around;   // v kabině vlastní vlak naplno, cizí jen zblízka
    if (!simple(loco.kind)) { /* zní nahrávka */ } else if (loco.kind === 'steam') { chuff = near * 0.6; rate = 0.32 / Math.max(0.3, bestTrain.v / (0.1 * PACE)); }
    else { hv = near * 0.09 * (0.5 + sp); if (hum) hum.frequency.value = 55 + 40 * sp; panTo(humPan, bestTrain); }
  }
  chuffT += dt; if (chuff > 0.02 && chuffT >= rate) { chuffT = 0; burst(0.08, chuff * 0.45, 'bandpass', 380, 0.8); tone(70, 0.07, 'sine', chuff * 0.3, 0, 45); }
  const ev = !state.paused && simple('car') && bestCar < 12 ? Math.max(0, 1 - bestCar / 12) * (E ? carK === own ? far : around : zoom) * 0.035 : 0; panTo(engPan, ev > 0 && carK);
  if (humGain) humGain.gain.value = hv; if (engGain) engGain.gain.value = ev; if (rainGain) rainGain.gain.value = weatherNow().rain * (cab && !E ? 0.075 : 0.045) * far;   // déšť jen tiše v pozadí
}
// Řádky do Nastavení, společné pro 2D menu a 3D svět.
export const soundRows = again => {
  const v = settings.volume ?? 60, set = f => () => { f(); saveSettings(); applyVolume(); again(); };
  return [['Zvuk: ' + (settings.sound === false ? 'vypnut' : 'zapnut'), set(() => { settings.sound = settings.sound === false; })],
    ['Hlasitost: ' + v + ' %', () => { set(() => { settings.volume = (v + 20) % 120 > 100 ? 0 : (v + 20) % 120; })(); sfx('coin'); }],
    ['Zvuky: ' + (settings.recorded === false ? 'jednoduché' : 'nahrávky'), set(() => { settings.recorded = settings.recorded === false; })]];
};
