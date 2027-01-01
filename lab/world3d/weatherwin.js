// Malé okno Počasí (klepnutí na datum): srážky na obrazovce zap/vyp a roční období podle data, nebo jedno napořád. Mění jen vzhled; datum, sníh na silnicích ani plodiny v simulaci se nemění.
import { settings, saveSettings } from '../../src/settings.js';
import { SEASONS, seasonPick, pickSeason, weatherSign } from '../../src/seasons.js';
import { formatDate } from '../../src/interface.js';
import { state } from '../../src/state.js';
import { syncSeason } from './season.js';

let box = null;
const close = () => { if (box) { box.remove(); box = null; removeEventListener('pointerdown', away, true); } }, away = e => { if (!e.target.closest('#wxw, #d')) close(); };
function draw() {
  const b = (text, on, fn, name) => { const q = document.createElement('button'); q.innerHTML = text; q.className = on ? 'on' : ''; q.setAttribute('aria-pressed', on); if (name) q.setAttribute('aria-label', name); q.onclick = () => { fn(); saveSettings(); syncSeason(); state.hudDirty = true; draw(); }; return q; };
  const w = weatherSign(), head = document.createElement('div'), row = document.createElement('div'), rain = settings.weather !== false, pick = seasonPick(); head.className = 'wxh'; head.innerHTML = '<span>' + w.icon + ' ' + formatDate(state.day) + '<small>' + w.text + '</small></span>';
  head.append(b('🌧️ Počasí: ' + (rain ? 'zap.' : 'vyp.'), rain, () => { settings.weather = !rain; }, 'Déšť a sněžení na obrazovce')); row.className = 'wxr'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Roční období');
  SEASONS.forEach(([k, i, name]) => { const q = b(i + '<small>' + name + '</small>', k === pick, () => pickSeason(k)); q.dataset.k = k; row.append(q); }); box.replaceChildren(head, row);
}
export function openWeather() { if (box) return close(); box = document.createElement('div'); box.id = 'wxw'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Počasí a roční období'); draw(); document.body.append(box); addEventListener('pointerdown', away, true); }
