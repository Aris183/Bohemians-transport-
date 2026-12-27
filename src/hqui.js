// Panel firmy: znak, název, údaje a úprava názvu, loga a barvy. Ukazuje se po klepnutí na sídlo i v Přehled → Firma. Pravidla jsou v hq.js, znaky v hqart.js.
import { czk } from './currency.js';
import { COST } from './config.js';
import { state } from './state.js';
import { autoOn, setAuto } from './upkeep.js';
import { FIRM_COLORS, NAME_MAX, firmName, firmColor, firmLines, firmPaint, renameFirm, setLook, setPaint, hqCost } from './hq.js';
import { showGarage } from './garageui.js';
import { ownCars } from './garage.js';
import { showHero } from './heroui.js';
import { LOGOS, paintEmblem, inkOn } from './hqart.js';

let edit = false, err = '', gar = false, who = false;   // gar = otevřená garáž, who = vzhled panáčka
export const editingFirm = () => edit;   // při psaní názvu se panel nesmí sám překreslit
export const closeFirmEdit = () => { edit = false; err = ''; gar = who = false; };
const emblem = (size, logo = state.firm.logo, color = firmColor()) => { const cv = paintEmblem(document.createElement('canvas'), logo, color, size); cv.className = 'flogo'; cv.style.width = cv.style.height = size + 'px'; return cv; };
// ui = { h, btn, say, refresh, build (zapne stavbu sídla), show (ukáže sídlo na mapě; jen v Přehledu) }
export function showFirm(p, { h, btn, say, refresh, build, show, drive, preview }) {
  if (who && state.firm.hq && preview) return showHero(p, { h, btn, refresh, preview, back: () => { who = false; refresh(); } });
  if (gar && state.firm.hq && drive) return showGarage(p, { h, btn, say, refresh, drive, back: () => { gar = false; refresh(); } });
  const top = h('div', '', 'full firmh'), t = h('b', ''); t.textContent = firmName(); top.appendChild(emblem(40)); top.appendChild(t); top.style.borderColor = firmColor(); p.appendChild(top);
  const paintRow = again => { const on = !!firmPaint(); p.appendChild(btn('🎨 Vozidla v barvě firmy: ' + (on ? 'ano' : 'ne'), () => { const n = p.querySelector('.firmn input'), text = n && n.value; setPaint(!on); refresh(); const m = again && p.querySelector('.firmn input'); if (m) m.value = text; else say(on ? 'Vozidla mají zase svůj původní lak.' : '🎨 Auta a autobusy teď jezdí v barvě firmy. Barvu změníš přes ✏️ Upravit.'); }, 'wide')); };
  if (edit) {
    const row = h('div', '', 'full firmn'), inp = h('input'), done = () => { if (inp.value.trim() !== state.firm.name) { err = renameFirm(inp.value); if (err) { say('⚠️ ' + err.replace(/</g, '&lt;')); return refresh(); } } closeFirmEdit(); refresh(); };
    inp.type = 'text'; inp.maxLength = NAME_MAX; inp.value = state.firm.name; inp.placeholder = firmName(); inp.setAttribute('aria-label', 'Název firmy'); inp.enterKeyHint = 'done'; inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(); });
    row.appendChild(inp); row.appendChild(btn('Hotovo', done, 'ok')); p.appendChild(row); if (err) p.appendChild(h('div', '<small class="neg">' + err.replace(/</g, '&lt;') + '</small>', 'full'));
    const pick = (key, i, name, el) => { const b = btn('', () => { const text = inp.value; setLook(key, i); refresh(); const n = p.querySelector('.firmn input'); if (n) n.value = text; }, state.firm[key] === i ? 'on' : ''); b.title = name; b.setAttribute('aria-label', name); if (el) b.appendChild(el); return b; };
    const logos = h('div', '', 'full firmg'); LOGOS.forEach(([name], i) => logos.appendChild(pick('logo', i, 'Logo: ' + name, emblem(30, i)))); p.appendChild(logos);
    const cols = h('div', '', 'full firmg'); FIRM_COLORS.forEach(([name, c], i) => { const b = pick('color', i, 'Barva: ' + name); b.style.background = c; b.style.color = inkOn(c); b.textContent = state.firm.color === i ? '✓' : ''; b.classList.add('fcol'); cols.appendChild(b); }); p.appendChild(cols); paintRow(true); return;
  }
  if (!state.firm.hq) {   // bez sídla je stavba hned nahoře, ať se nehledá
    const box = h('div', '<b>🏢 Sídlo firmy</b><br><small>Postav si ho, kde chceš: na rovné volné trávě (2×2 pole) nebo na náměstí ve městě. S hodnotou firmy poroste.</small>', 'full'); box.id = 'nohq'; p.appendChild(box);
    p.appendChild(btn('🏢 Postavit sídlo (zdarma)', build, 'ok wide'));
  }
  if (state.firm.hq && drive) p.appendChild(btn('🚗 Garáž (' + ownCars().length + ')', () => { gar = true; edit = false; refresh(); }, 'ok wide'));
  if (state.firm.hq && preview) p.appendChild(btn('🧔 Můj panáček', () => { who = true; edit = false; refresh(); }, 'ok wide'));
  const l = h('div', firmLines().join('<br>'), 'full'); l.id = 'bl'; p.appendChild(l);
  const auto = autoOn(), fee = COST.autoRepair.toLocaleString('cs-CZ');   // automatické opravy (upkeep.js)
  p.appendChild(h('div', '🔧 <b>Automatické opravy: ' + (auto ? 'zapnuté' : 'vypnuté') + '</b><br><small>Samy opraví výmoly (' + COST.holeRepair + ' ' + czk() + ') a zničené závory (' + COST.gateRepair + ' ' + czk() + '). Navíc ' + fee + ' ' + czk() + ' měsíčně, takže malé firmě se nevyplatí.' + (state.firm.fixed ? ' Opraveno zatím: ' + state.firm.fixed + '.' : '') + '</small>', 'full'));
  p.appendChild(btn(auto ? '🔧 Vypnout opravy' : '🔧 Zapnout opravy (' + fee + ' ' + czk() + '/měs.)', () => { setAuto(!auto); say(auto ? 'Automatické opravy vypnuty.' : 'Automatické opravy zapnuty. Paušál se platí na začátku měsíce.'); refresh(); }));
  paintRow(false);
  p.appendChild(btn('✏️ Upravit', () => { edit = true; err = ''; refresh(); }, 'ok'));
  if (state.firm.hq && show) p.appendChild(btn('📍 Ukázat sídlo', show));
  if (state.firm.hq) p.appendChild(btn('🏢 Přestěhovat sídlo (' + hqCost().toLocaleString('cs-CZ') + ' ' + czk() + ')', build));
}
