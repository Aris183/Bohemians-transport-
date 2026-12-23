// Nahrané zvuky (audio/sfx, zdroje a licence v audio/ZDROJE.md). Jen přehrává; co kdy zazní, rozhoduje sound.js.
// Soubor se stáhne až ve chvíli, kdy je poprvé potřeba (a hráč už klepnul). Dokud není připravený nebo se nepovede načíst, funkce vrátí false a sound.js zahraje jednoduchý zvuk.
const BASE = new URL('../audio/sfx/', import.meta.url).href;

// vol = hlasitost v poměru k ostatním. loop = [začátek, délka] smyčky v sekundách: soubor je periodický s touto délkou a má přesah, takže nevadí ani tichý kousek, který na začátek přidává mp3.
export const SAMPLES = {
  steam: { file: 'steam.mp3', vol: 0.5, loop: [0.1, 7.8150] },
  whistle: { file: 'whistle.mp3', vol: 0.4 },
  hornElectric: { file: 'hornElectric.mp3', vol: 0.45 },
  coin: { file: 'coin.mp3', vol: 0.35 },
  splash: { file: 'splash.mp3', vol: 0.9 },
  raze: { file: 'raze.mp3', vol: 0.8 },
};
const MAX_SHOTS = 6, MAX_LOOPS = 5;   // kolik jednorázových zvuků a smyček smí hrát naráz
const shots = new Map(), loops = new Map(), bufs = new Map();   // bufs: název → AudioBuffer / 'wait' / 'bad'
let ctx = null, out = null;

export function initSamples(audio, target) { ctx = audio; out = target; }
export const sampleState = name => { const b = bufs.get(name); return !SAMPLES[name] ? 'none' : !b ? 'new' : typeof b === 'string' ? b : 'ready'; };
export const playing = () => ({ shots: [...shots.values()].flat().length, loops: [...loops].filter(([, l]) => l.want > 0).map(([n]) => n) });   // pro test
// Vrátí připravený zvuk, nebo null a na pozadí ho začne stahovat.
export function sample(name) {
  const s = SAMPLES[name], b = bufs.get(name); if (!s || !ctx) return null;
  if (b) return typeof b === 'string' ? null : b;
  bufs.set(name, 'wait');
  fetch(BASE + s.file).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(a => new Promise((ok, no) => { const p = ctx.decodeAudioData(a, ok, no); if (p && p.catch) p.catch(no); }))   // starší iPhone umí jen tvar s funkcemi
    .then(q => bufs.set(name, q)).catch(() => bufs.set(name, 'bad'));
  return null;
}
// Jednorázový zvuk; false = zahraj náhradu. Když jich hraje moc, další se vynechá (true).
export function shot(name, vol = 1, rate = 1) {
  const b = sample(name); if (!b) return false;
  let n = 0; shots.forEach(l => { n += l.length; }); const mine = shots.get(name) || []; if (n >= MAX_SHOTS || mine.length >= 2) return true;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = SAMPLES[name].vol * vol; s.connect(g); g.connect(out); s.start();
  mine.push(s); shots.set(name, mine); s.onended = () => mine.splice(mine.indexOf(s), 1);
  return true;
}
// Smyčky: want = { název: [hlasitost 0–1, rychlost] }. Hraje jen několik nejhlasitějších, změny jsou plynulé. Vrátí množinu názvů, které opravdu hrají z nahrávky.
export function setLoops(want) {
  const now = ctx.currentTime, on = new Set(), list = Object.entries(want).filter(([, q]) => q[0] > 0.01).sort((a, b) => b[1][0] - a[1][0]);
  for (const [name, [vol, rate]] of list) {
    if (on.size >= MAX_LOOPS) break;
    const b = sample(name); if (!b) continue;
    on.add(name); let l = loops.get(name);
    if (!l) {
      const s = ctx.createBufferSource(), g = ctx.createGain(), [from, len] = SAMPLES[name].loop; s.buffer = b; s.loop = true; s.loopStart = from; s.loopEnd = from + len; g.gain.value = 0;
      s.connect(g); g.connect(out); s.start(0, from); loops.set(name, l = { s, g, want: 0, t: 0 });
    }
    l.want = vol; l.t = now; l.g.gain.setTargetAtTime(vol * SAMPLES[name].vol, now, 0.15); l.s.playbackRate.setTargetAtTime(rate || 1, now, 0.25);
  }
  loops.forEach((l, name) => {
    if (on.has(name)) return;
    if (l.want) { l.want = 0; l.t = now; l.g.gain.setTargetAtTime(0, now, 0.2); } else if (now - l.t > 1.5) { l.s.stop(); l.g.disconnect(); loops.delete(name); }
  });
  return on;
}
export const loopLevel = name => { const l = loops.get(name); return l ? l.g.gain.value : 0; };   // pro test
