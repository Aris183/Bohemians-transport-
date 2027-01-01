// Přejmenování zastávky, nádraží, letiště nebo přístavu v panelu stavby (interface.js, drawInfo). Pravidla názvu jsou ve stopname.js.
import { STOP_MAX, renameStop } from './stopname.js';

let edit = null;   // zastávka, jejíž název se právě píše
export const closeStopEdit = () => { edit = null; };
// Místo nadpisu panelu: název s tlačítkem ✏️, nebo políčko na psaní. ui = { h, btn, say, refresh }
export function stopTitle(p, st, { h, btn, say, refresh, more }) {   // more = další tlačítko řádku (ⓘ)
  if (edit !== st) {
    const row = h('div', '', 'full stopn'), b = btn('✏️', () => { edit = st; refresh(); const i = p.querySelector('.firmn input'); if (i) { i.focus(); i.select(); } }), t = h('b', ''); t.textContent = st.name;
    b.title = 'Přejmenovat'; b.setAttribute('aria-label', 'Přejmenovat'); row.appendChild(t); row.appendChild(b); if (more) row.appendChild(more); p.appendChild(row); return;
  }
  const row = h('div', '', 'full firmn'), inp = h('input'), done = () => { const e = inp.value.trim() === st.name ? '' : renameStop(st, inp.value); if (e) return say('⚠️ ' + e); edit = null; refresh(); };
  inp.type = 'text'; inp.maxLength = STOP_MAX; inp.value = st.name; inp.setAttribute('aria-label', 'Název zastávky'); inp.enterKeyHint = 'done'; inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(); else if (e.key === 'Escape') { edit = null; refresh(); } });
  row.appendChild(inp); row.appendChild(btn('Hotovo', done, 'ok')); p.appendChild(row);
}
