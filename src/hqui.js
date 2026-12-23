// Panel firmy: znak, název, údaje a úprava názvu, loga a barvy. Ukazuje se po klepnutí na sídlo i v Přehled → Firma. Pravidla jsou v hq.js, znaky v hqart.js.
import { state } from './state.js';
import { FIRM_COLORS, NAME_MAX, firmName, firmColor, firmLines, renameFirm, setLook, hqCost } from './hq.js';
import { LOGOS, paintEmblem, inkOn } from './hqart.js';

let edit = false, err = '';
export const editingFirm = () => edit;   // při psaní názvu se panel nesmí sám překreslit
export const closeFirmEdit = () => { edit = false; err = ''; };
const emblem = (size, logo = state.firm.logo, color = firmColor()) => { const cv = paintEmblem(document.createElement('canvas'), logo, color, size); cv.className = 'flogo'; cv.style.width = cv.style.height = size + 'px'; return cv; };
// ui = { h, btn, say, refresh, build (zapne stavbu sídla), show (ukáže sídlo na mapě; jen v Přehledu) }
export function showFirm(p, { h, btn, say, refresh, build, show }) {
  const top = h('div', '', 'full firmh'), t = h('b', ''); t.textContent = firmName(); top.appendChild(emblem(40)); top.appendChild(t); top.style.borderColor = firmColor(); p.appendChild(top);
  if (edit) {
    const row = h('div', '', 'full firmn'), inp = h('input'), done = () => { if (inp.value.trim() !== state.firm.name) { err = renameFirm(inp.value); if (err) { say('⚠️ ' + err.replace(/</g, '&lt;')); return refresh(); } } closeFirmEdit(); refresh(); };
    inp.type = 'text'; inp.maxLength = NAME_MAX; inp.value = state.firm.name; inp.placeholder = firmName(); inp.setAttribute('aria-label', 'Název firmy'); inp.enterKeyHint = 'done'; inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(); });
    row.appendChild(inp); row.appendChild(btn('Hotovo', done, 'ok')); p.appendChild(row); if (err) p.appendChild(h('div', '<small class="neg">' + err.replace(/</g, '&lt;') + '</small>', 'full'));
    const pick = (key, i, name, el) => { const b = btn('', () => { const text = inp.value; setLook(key, i); refresh(); const n = p.querySelector('.firmn input'); if (n) n.value = text; }, state.firm[key] === i ? 'on' : ''); b.title = name; b.setAttribute('aria-label', name); if (el) b.appendChild(el); return b; };
    const logos = h('div', '', 'full firmg'); LOGOS.forEach(([name], i) => logos.appendChild(pick('logo', i, 'Logo: ' + name, emblem(30, i)))); p.appendChild(logos);
    const cols = h('div', '', 'full firmg'); FIRM_COLORS.forEach(([name, c], i) => { const b = pick('color', i, 'Barva: ' + name); b.style.background = c; b.style.color = inkOn(c); b.textContent = state.firm.color === i ? '✓' : ''; b.classList.add('fcol'); cols.appendChild(b); }); p.appendChild(cols); return;
  }
  const l = h('div', firmLines().join('<br>'), 'full'); l.id = 'bl'; p.appendChild(l);
  p.appendChild(btn('✏️ Upravit', () => { edit = true; err = ''; refresh(); }, 'ok'));
  if (state.firm.hq && show) p.appendChild(btn('📍 Ukázat sídlo', show));
  p.appendChild(btn(state.firm.hq ? 'Přestěhovat (' + hqCost().toLocaleString('cs-CZ') + ' Kč)' : '🏢 Postavit sídlo (zdarma)', build));
}
