// Panel firmy: znak, název, údaje a úprava názvu, loga a barvy. Ukazuje se po klepnutí na sídlo i v okně Společnost. Pravidla jsou v hq.js, znaky v hqart.js.
import { czk } from './currency.js';
import { COST } from './config.js';
import { state } from './state.js';
import { autoOn, setAuto } from './upkeep.js';
import { FIRM_COLORS, NAME_MAX, firmName, firmColor, firmLines, firmPaint, renameFirm, setLook, setPaint, hqCost } from './hq.js';
import { showGarage } from './garageui.js';
import { ownCars, ownBoats } from './garage.js';
import { showHero } from './heroui.js';
import { paintDirector } from './director.js';
import { LOGOS, paintEmblem, inkOn } from './hqart.js';

let edit = false, err = '', gar = false, who = false, info = false;   // gar = otevřená garáž, who = vzhled panáčka
export const editingFirm = () => edit;   // při psaní názvu se panel nesmí sám překreslit
export const closeFirmEdit = () => { edit = false; err = ''; gar = who = false; };
const emblem = (size, logo = state.firm.logo, color = firmColor()) => { const cv = paintEmblem(document.createElement('canvas'), logo, color, size); cv.className = 'flogo'; cv.style.width = cv.style.height = size + 'px'; return cv; };
// ui = { h, btn, say, refresh, build (zapne stavbu sídla), show (ukáže sídlo na mapě; jen v okně Společnost) }
export function showFirm(p, { h, btn, say, refresh, build, show, drive, preview, hall }) {
  if (who && state.firm.hq && preview) return showHero(p, { h, btn, refresh, preview, back: () => { who = false; refresh(); } });
  if (gar && state.firm.hq && drive) return showGarage(p, { h, btn, say, refresh, drive, back: () => { gar = false; refresh(); } });
  const top = h('div', '', 'full firmh'), face = btn('', () => { if (preview && state.firm.hq) { who = true; edit = false; refresh(); } }, 'face'), box = h('div', '', 'fbox'), row1 = h('div', '', 'frow'), t = h('b', ''), pen = btn('✏️', () => { edit = !edit; err = ''; refresh(); }, 'pen' + (edit ? ' on' : ''));
  face.appendChild(paintDirector(document.createElement('canvas'), edit ? 40 : 92)); face.setAttribute('aria-label', 'Ředitel'); pen.setAttribute('aria-label', 'Upravit název, logo a barvu'); pen.title = 'Upravit'; t.textContent = firmName(); row1.append(emblem(26), t, pen); box.appendChild(row1); top.append(face, box); top.style.borderColor = firmColor(); p.appendChild(top);
  const paintRow = again => { const on = !!firmPaint(); p.appendChild(btn('🎨 Vozidla v barvě firmy: ' + (on ? 'ano' : 'ne'), () => { const n = p.querySelector('.firmn input'), text = n && n.value; setPaint(!on); refresh(); const m = again && p.querySelector('.firmn input'); if (m) m.value = text; else say(on ? 'Vozidla mají zase svůj původní lak.' : '🎨 Auta a autobusy teď jezdí v barvě firmy. Barvu změníš přes ✏️.'); }, 'fpaint')); };
  if (edit) {
    const row = h('div', '', 'full firmn'), inp = h('input'), done = () => { if (inp.value.trim() !== state.firm.name) { err = renameFirm(inp.value); if (err) { say('⚠️ ' + err.replace(/</g, '&lt;')); return refresh(); } } closeFirmEdit(); refresh(); };
    inp.type = 'text'; inp.maxLength = NAME_MAX; inp.value = state.firm.name; inp.placeholder = firmName(); inp.setAttribute('aria-label', 'Název firmy'); inp.enterKeyHint = 'done'; inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(); });
    row.appendChild(inp); row.appendChild(btn('Hotovo', done, 'ok')); p.appendChild(row); if (err) p.appendChild(h('div', '<small class="neg">' + err.replace(/</g, '&lt;') + '</small>', 'full'));
    const pick = (key, i, name, el) => { const b = btn('', () => { const text = inp.value; setLook(key, i); refresh(); const n = p.querySelector('.firmn input'); if (n) n.value = text; }, state.firm[key] === i ? 'on' : ''); b.title = name; b.setAttribute('aria-label', name); if (el) b.appendChild(el); return b; };
    const logos = h('div', '', 'full firmg'); LOGOS.forEach(([name], i) => logos.appendChild(pick('logo', i, 'Logo: ' + name, emblem(30, i)))); p.appendChild(logos);
    const cols = h('div', '', 'full firmg'); FIRM_COLORS.forEach(([name, c], i) => { const b = pick('color', i, 'Barva: ' + name); b.style.background = c; b.style.color = inkOn(c); b.textContent = state.firm.color === i ? '✓' : ''; b.classList.add('fcol'); cols.appendChild(b); }); p.appendChild(cols); paintRow(true); return;
  }
  const l = h('div', firmLines().join('<br>'), 'flin'); l.id = 'bl'; box.appendChild(l); const act = h('div', '', 'full fact'), add = (...a) => act.appendChild(btn(...a)); p.appendChild(act);
  if (!state.firm.hq) add('🏢 Postavit sídlo (zdarma)', build, 'ok'); act.id = state.firm.hq ? '' : 'nohq';
  if (state.firm.hq && drive) add('🚗 Garáž (' + (ownCars().length + ownBoats().length) + ')', () => { edit = false; if (!hall) { gar = true; return refresh(); } hall(id => { const e = drive(id); if (e) say(e); }, () => { gar = true; refresh(); }); }, 'ok');
  if (state.firm.hq && preview) add('🧔 Můj panáček', () => { who = true; edit = false; refresh(); }, 'ok');
  if (state.firm.hq && show) add('📍 Sídlo', show);
  if (state.firm.hq) add('🏢 Přestěhovat (' + hqCost().toLocaleString('cs-CZ') + ' ' + czk() + ')', build);
  const auto = autoOn(), fee = COST.autoRepair.toLocaleString('cs-CZ') + ' ' + czk() + '/měs.';   // automatické opravy (upkeep.js)
  const row = h('div', '', 'full frep'), sw = btn('🔧 Automatické opravy: ' + (auto ? 'ano' : 'ne') + ' <small>' + fee + '</small>', () => { setAuto(!auto); say(auto ? 'Automatické opravy vypnuty.' : 'Automatické opravy zapnuty. Paušál se platí na začátku měsíce.'); refresh(); }), i = btn('ⓘ', () => { info = !info; refresh(); }, 'inf' + (info ? ' on' : '')); i.setAttribute('aria-label', 'Co dělají automatické opravy'); row.append(sw, i); p.appendChild(row);
  if (info) p.appendChild(h('div', '<small>Samy opraví výmoly (' + COST.holeRepair + ' ' + czk() + ') a zničené závory (' + COST.gateRepair + ' ' + czk() + ').' + (state.firm.fixed ? ' Opraveno zatím: ' + state.firm.fixed + '.' : '') + '</small>', 'full'));
  paintRow(false);
}
