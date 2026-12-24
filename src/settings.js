// Nastavení hráče (ukládá se do prohlížeče, nezávisle na uložených hrách).
const KEY = 'bohemian-transport-settings';

export const settings = { hints: true, bigButtons: false, fullscreen: true, quality: 'medium', sound: true, volume: 60, recorded: true, musicOn: false, musicVol: 40, fps: false, costs: 'medium', inflation: 'mid', news: 'notice', trains3d: true, autosave: true, see: {}, pops: true, seasons: true, weather: true };   // news (noviny na Nový rok): full / notice / off; quality: low / medium / high; recorded = zvuky z nahrávek (false = jednoduché), music a musicVol = hudba; pops = bubliny s částkami ve 3D světě; seasons = roční období (vzhled), weather = déšť a sníh na obrazovce; costs = výše provozních nákladů (RUNNING v config.js)

export function loadSettings() {
  try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* použije se výchozí */ }
}
export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* prohlížeč úložiště zakázal */ }
}
export function applySettings() { document.body.classList.toggle('big', settings.bigButtons); document.body.classList.toggle('fps', !!settings.fps); }
