// Hudba na pozadí: skladby hrají po jedné v náhodném pořadí přes <audio> (stahuje se vždy jen ta, která právě hraje).
// Nová skladba = soubor v audio/hudba/ + jeden řádek v TRACKS (a zápis do audio/ZDROJE.md). Dokud je seznam prázdný, ovládání se ve hře neukáže. Hudba je ve výchozím stavu vypnutá. Simulace o hudbě neví.
import { settings, saveSettings } from './settings.js';

// ZKOUŠKA: 19 skladeb z NAVRH-hudba.md (stejná čísla) hraje přímo z Wikimedia Commons. Vybrané se pak stáhnou a zmenší do audio/hudba/, ostatní se smažou.
export const TRACKS = [
  { file: 'https://upload.wikimedia.org/wikipedia/commons/d/da/Clarinet_Marmalade_-_Dixie_Players_-_United_States_Air_Force_Heritage_of_America_Band.mp3', name: '1. Clarinet Marmalade', author: 'Dixie Players (2002)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/f/f0/Panama_-_Dixie_Players_-_United_States_Air_Force_Heritage_of_America_Band.mp3', name: '2. Panama', author: 'Dixie Players (2002)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/6/69/%22Sunflower_Slow_Drag%22_performed_by_the_United_States_Marine_Band_in_May_1994.mp3', name: '3. Sunflower Slow Drag', author: 'U.S. Marine Band (1994)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/a/a8/St._James_Infirmary_-_Stellar_Brass_-_United_States_Air_Force_Academy_Band.mp3', name: '4. St. James Infirmary', author: 'Stellar Brass (2011)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/5/53/Blues_for_Mundy_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3', name: '5. Blues for Mundy', author: 'Airmen of Note (2011)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/1/1d/Crows_Nest_-_Dimensions_in_Blue_-_United_States_Air_Force_Band_of_the_West.mp3', name: '6. Crows Nest', author: 'Dimensions in Blue (1996)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/3/36/When_the_Saints_Go_Marching_In_-_Gateway_Brass_-_United_States_Air_Force_Band_of_the_West.mp3', name: '7. When the Saints Go Marching In', author: 'Gateway Brass (1992)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/3/39/Aero_Groove_Evolution_-_Rhythm_in_Blue_-_United_States_Air_Force_Heritage_of_America_Band.mp3', name: '8. Aero Groove Evolution', author: 'Rhythm in Blue (2016)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/1/15/Mr._Bo_Hica_-_Dimensions_in_Blue_-_United_States_Air_Force_Band_of_the_West.mp3', name: '9. Mr. Bo Hica', author: 'Dimensions in Blue (1992)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/e/e9/Ernesto_and_Roberto_-_Final_Approach_-_United_States_Air_Force_Band_of_the_Pacific-Asia.mp3', name: '10. Ernesto and Roberto', author: 'Final Approach (1997)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/d/d9/%22Black_and_White_Rag%22_%281908%29%2C_by_George_Botsford.flac', name: '11. Black and White Rag', author: 'J. Brigham (kolem 2020)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/3/3a/1906_-_Scott_Joplin%27s_Maple_Leaf_Rag_%281899%29_played_by_the_United_States_Marine_Band.ogg', name: '12. Maple Leaf Rag', author: 'U.S. Marine Band (1906)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/0/09/Come_May_-_Dimensions_in_Blue_-_United_States_Air_Force_Band_of_the_West.mp3', name: '13. Come May', author: 'Dimensions in Blue (1996)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/7/7c/Power_of_Suggestion_-_Dimensions_in_Blue_-_United_States_Air_Force_Band_of_the_West.mp3', name: '14. Power of Suggestion', author: 'Dimensions in Blue (1996)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/f/f2/Valley_of_Yah_-_Dimensions_in_Blue_-_United_States_Air_Force_Band_of_the_West.mp3', name: '15. Valley of Yah', author: 'Dimensions in Blue (1996)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/1/1e/Rubber_Grommets_and_Liquor_-_Dimensions_in_Blue_-_United_States_Air_Force_Band_of_the_West.mp3', name: '16. Rubber Grommets and Liquor', author: 'Dimensions in Blue (1996)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/b/bb/Hickory_and_Twine_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3', name: '17. Hickory and Twine', author: 'Airmen of Note (2012)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/e/e9/Convergence_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3', name: '18. Convergence', author: 'Airmen of Note (2012)' },
  { file: 'https://upload.wikimedia.org/wikipedia/commons/d/d3/Intensities_in_Ten_Cities_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3', name: '19. Intensities in Ten Cities', author: 'Airmen of Note (2012)' },
];
const BASE = new URL('../audio/hudba/', import.meta.url).href;
let list = TRACKS, el = null, queue = [], now = null, armed = false, bad = 0;

export const hasMusic = () => list.length > 0;
export const nowPlaying = () => (el && !el.paused ? now : null);
const wanted = () => hasMusic() && settings.musicOn === true && !document.hidden;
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
  if (!el) { el = new Audio(); el.preload = 'none'; el.addEventListener('ended', nextTrack); el.addEventListener('playing', () => { bad = 0; }); el.addEventListener('error', () => { if (++bad < Math.min(3, list.length)) nextTrack(); else el.pause(); }); }   // nefunkční soubor přeskočí; po třech za sebou přestane zkoušet (výpadek připojení)
  el.src = /^(https|data|blob):/.test(now.file) ? now.file : BASE + now.file; volume();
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
  return [['Hudba: ' + (settings.musicOn === true ? 'zapnuta' : 'vypnuta'), () => { settings.musicOn = settings.musicOn !== true; saveSettings(); syncMusic(); again(); }],
    ['Hlasitost hudby: ' + v + ' %', () => { settings.musicVol = v >= 100 ? 0 : v + 20; saveSettings(); volume(); again(); }],
    ...(settings.musicOn !== true ? [] : [['Další skladba' + (now ? ' (hraje ' + now.name + ')' : ''), () => { nextTrack(); again(); }]])];
}
