// Hudba na pozadí: skladby hrají po jedné v náhodném pořadí přes <audio> (stahuje se vždy jen ta, která právě hraje).
// Nová skladba = soubor v audio/hudba/ + jeden řádek v TRACKS (a zápis do audio/ZDROJE.md). Dokud je seznam prázdný, ovládání se ve hře neukáže. Simulace o hudbě neví.
import { settings, saveSettings } from './settings.js';

export const TRACKS = [
  // { file: 'nazev.mp3', name: 'Název skladby', author: 'Autor' },
];
const BASE = new URL('../audio/hudba/', import.meta.url).href;
let list = TRACKS, el = null, queue = [], now = null, armed = false, bad = 0;

export const hasMusic = () => list.length > 0;
export const nowPlaying = () => (el && !el.paused ? now : null);
const wanted = () => hasMusic() && settings.music !== false && !document.hidden;
// Náhodné pořadí: každá skladba zazní jednou, pak se zamíchá znovu (a nezačne tou, která právě dohrála).
export function shuffled(tracks, last) {
  const a = tracks.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if (a.length > 1 && a[0] === last) a.push(a.shift());
  return a;
}
function volume() { if (el) el.volume = Math.pow(Math.max(0, Math.min(100, settings.musicVol ?? 40)) / 100, 2); }   // iPhone hlasitost prvku <audio> řídí jen tlačítky telefonu
export function nextTrack() {
  if (!hasMusic()) return;
  if (!queue.length) queue = shuffled(list, now);
  now = queue.shift();
  if (!el) { el = new Audio(); el.preload = 'none'; el.addEventListener('ended', nextTrack); el.addEventListener('playing', () => { bad = 0; }); el.addEventListener('error', () => { if (++bad < list.length) nextTrack(); else el.pause(); }); }   // nefunkční soubor přeskočí; když nejde žádný, přestane zkoušet
  el.src = /^(data|blob):/.test(now.file) ? now.file : BASE + now.file; volume();
  if (wanted() && armed) el.play().catch(() => {});
}
// Srovná přehrávač s nastavením: volá se po změně nastavení, po prvním klepnutí a při návratu do okna.
export function syncMusic() {
  volume(); if (!wanted()) { if (el) el.pause(); return; }
  if (!armed) return;
  if (!now) nextTrack(); else if (el.paused) el.play().catch(() => {});
}
export function initMusic() {
  document.addEventListener('pointerup', () => { if (!armed) { armed = true; syncMusic(); } });   // prohlížeč dovolí hrát až po klepnutí
  document.addEventListener('visibilitychange', syncMusic);
}
export function setTracks(l) { if (el) el.pause(); list = l; queue = []; now = null; bad = 0; syncMusic(); }   // pro test a zkoušení skladeb
// Řádky do Nastavení (menu.js); prázdný seznam skladeb = žádné řádky.
export function musicRows(again) {
  if (!hasMusic()) return [];
  const v = settings.musicVol ?? 40;
  return [['Hudba: ' + (settings.music === false ? 'vypnuta' : 'zapnuta'), () => { settings.music = settings.music === false; saveSettings(); syncMusic(); again(); }],
    ['Hlasitost hudby: ' + v + ' %', () => { settings.musicVol = v >= 100 ? 0 : v + 20; saveSettings(); volume(); again(); }],
    ['Další skladba' + (now ? ' (hraje ' + now.name + ')' : ''), () => { nextTrack(); again(); }]];
}
