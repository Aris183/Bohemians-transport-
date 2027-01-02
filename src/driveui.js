// Ovládání ručního řízení v pohledu z kabiny: tlačítka „Řídit“ a „Úplná kontrola“, pedály, zatáčení a tabulka s údaji.
// Jen čte stav vozidla a předává požadavky do drive.js; o jízdě samotné nic neví.
import { czk } from './currency.js';
import { state } from './state.js';
import { COST, SERVICE_AT, TILE_M } from './config.js';
import { settings, saveSettings } from './settings.js';
import { isTrain, recallTruck, inWorkshop, repairHere } from './trucks.js';
import { mountJobs, openJobs, closeJobs, jobsFrame } from './jobui.js';
import { canDrive, canFree, takeOver, takeFree, handOver, setPedals, driveInfo, wayBack, towHome, DEAD_AT } from './drive.js';

const PEDAL = 'clamp(92px,31vh,130px)', LOW = 'max(10px,env(safe-area-inset-bottom))', RIGHT = 'max(10px,env(safe-area-inset-right))', LEFT = 'max(10px,env(safe-area-inset-left))';
const CSS = `#cab .dv{position:absolute;z-index:2;border:0;border-radius:14px;color:#fff;background:rgba(0,0,0,.5);touch-action:none;user-select:none;-webkit-user-select:none;font:600 19px sans-serif;padding:0;box-shadow:none;flex:none;display:none;bottom:${LOW};height:${PEDAL}}
#cab .dv.go{display:block}#cab .dv.on{outline:3px solid #fff}
#cab #dvtop{position:absolute;z-index:2;display:flex;gap:8px;top:max(10px,env(safe-area-inset-top));right:calc(${RIGHT} + 104px)}#cab #dvtop button{display:none;flex:none;height:42px;padding:0 12px;font:600 15px sans-serif;border:0;border-radius:8px;color:#fff;background:rgba(0,0,0,.62);box-shadow:none}#cab #dvtop button.go{display:block}#cab #dvtop #dvtake.start{background:rgba(47,125,58,.94)}#cab #dvtop #dvfree.start{background:rgba(176,112,20,.94)}
#cab #dvgas{right:${RIGHT};width:clamp(104px,17vw,150px);background:rgba(47,125,58,.72)}#cab #dvbrake{right:calc(${RIGHT} + clamp(104px,17vw,150px) + 10px);width:clamp(88px,13vw,120px);background:rgba(170,45,35,.72)}
#cab #dvl,#cab #dvr{width:clamp(84px,13vw,120px);font-size:38px}#cab #dvl{left:${LEFT}}#cab #dvr{left:calc(${LEFT} + clamp(84px,13vw,120px) + 10px)}
#cab #dvinfo{position:absolute;z-index:1;display:none;padding:6px 10px;border-radius:8px;background:rgba(0,0,0,.6);color:#fff;font:14px/1.35 sans-serif;pointer-events:none;box-sizing:border-box}#cab #dvinfo b{color:#ffd35a}#cab #dvinfo b.ok{color:#8df09a}#cab #dvinfo b.bad{color:#ff9a8a}
#cab #dvask{position:absolute;inset:0;z-index:4;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.55)}#cab #dvask>div{max-width:min(520px,86vw);padding:16px 18px;border-radius:12px;background:#223226;color:#f2efe2;font:15px/1.45 sans-serif}#cab #dvask .row{display:flex;gap:10px;margin-top:12px}#cab #dvask button{min-height:46px;font-size:15px}
#cab #dvhand{right:${RIGHT};bottom:calc(${LOW} + ${PEDAL} + 10px);width:clamp(104px,17vw,150px);height:46px;font-size:15px;background:rgba(176,112,20,.78)}#cab #dvhand.on{background:#e2231a;outline-color:#ffd35a}
#cab.hit canvas{animation:dvhit .35s}@keyframes dvhit{20%{translate:-9px 5px}40%{translate:8px -6px}60%{translate:-5px 3px}80%{translate:3px -2px}}`;
let k = null, root = null, el = {}, looks = [], text = '', bumps = 0, note = '', noteEnd = 0, stuck = false, down = 0;   // down = kdy hráč sáhl na ruční brzdu; stuck = nevede odtud cesta ani do depa
const held = { gas: new Set(), brake: new Set(), hand: new Set(), l: new Set(), r: new Set() };   // čím vším se právě co drží (prst, klávesa)
const driving = () => !!(k && k.drive && !k.drive.fly), free = () => driving() && !!k.drive.free;

export function mountDrive(r) {
  root = r; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const mk = (id, t, to = root, cls = '') => { const b = document.createElement('button'); b.id = id; b.className = cls; b.innerHTML = t; to.appendChild(b); return b; }, box = id => { const d = document.createElement('div'); d.id = id; root.appendChild(d); return d; };
  const top = box('dvtop'); el = { top, info: box('dvinfo'), ask: box('dvask'), take: mk('dvtake', '', top), free: mk('dvfree', '🕹 Úplná kontrola', top, 'start'), home: mk('dvhome', '', top), fix: mk('dvfix', '', top), l: mk('dvl', '◀', root, 'dv'), r: mk('dvr', '▶', root, 'dv'), brake: mk('dvbrake', '■<br>Brzda', root, 'dv'), gas: mk('dvgas', '▲<br>Plyn', root, 'dv'), hand: mk('dvhand', 'Ruční brzda', root, 'dv') };
  el.fix.addEventListener('click', () => { if (driving()) tell(repairHere(k)); sync(); });
  el.take.addEventListener('click', () => {
    if (!driving()) { if (k && takeOver(k)) state.paused = false; }
    else if (free() && !k.dead && !wayBack(k)) { stuck = !wayBack(k, k.home); tell('Odtud nevede cesta k další zastávce. Dojeď na silnici, nebo auto pošli do depa.'); }   // hráč řídí dál, dokud si nevybere
    else handOver(k);
    sync();
  });
  el.home.addEventListener('click', () => { if (driving()) { if (el.home.dataset.tow) towHome(k); else { recallTruck(k); } } sync(); });
  el.free.addEventListener('click', () => { if (!settings.freeOk) ask(); else goFree(); });
  for (const n of ['gas', 'brake', 'hand', 'l', 'r']) {
    const b = el[n]; b.addEventListener('pointerdown', e => { if (n === 'hand' && !held.hand.size) down = performance.now(); held[n].add(e.pointerId); try { b.setPointerCapture(e.pointerId); } catch (_) { /* nevadí */ } e.preventDefault(); push(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => b.addEventListener(t, e => { const left = n === 'hand' && t === 'pointerup' ? TAP - (performance.now() - down) : 0; if (left > 0) { const at = down; held.hand.add('tap'); setTimeout(() => { if (at === down || !held.hand.size) held.hand.delete('tap'); push(); }, left); } held[n].delete(e.pointerId); push(); })); b.addEventListener('contextmenu', e => e.preventDefault());
  }
  // klávesnice: W/S nebo šipky nahoru a dolů = plyn a brzda, A/D nebo šipky do stran = zatáčení, mezerník = ruční brzda (když vozidlo drží trasu, obyčejná). Při řízení se klávesy nedostanou k mapě ani k rozhlížení.
  const KEY = { w: 'gas', arrowup: 'gas', s: 'brake', arrowdown: 'brake', ' ': 'hand', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r' };
  const key = (e, down) => { let n = KEY[e.key.toLowerCase()]; if (n === 'hand' && !free()) n = 'brake'; if (!n || !driving() || (!free() && (n === 'l' || n === 'r'))) return; e.preventDefault(); e.stopImmediatePropagation(); if (down) held[n].add(e.key.toLowerCase()); else held[n].delete(e.key.toLowerCase()); push(); };
  addEventListener('keydown', e => key(e, true), true); addEventListener('keyup', e => key(e, false), true);
  addEventListener('blur', drop); document.addEventListener('visibilitychange', drop);   // hra ztratila pozornost: nohy z pedálů
  mountJobs(root, () => el.free.click());   // zakázky jezdí hráč v úplné kontrole
  looks = root.getElementsByClassName('cablook');
}
const TAP = 450;   // ms: i krátké ťuknutí na ruční brzdu stačí na smyk
const drop = () => { for (const n in held) held[n].clear(); push(); };
const push = () => { if (driving()) setPedals(k, held.gas.size, held.brake.size, (held.r.size ? 1 : 0) - (held.l.size ? 1 : 0), free() && held.hand.size); if (el.gas) for (const n in held) el[n].classList.toggle('on', held[n].size > 0); };
const tell = t => { note = t; noteEnd = performance.now() + 6000; };
function goFree() { if (k && takeFree(k)) state.paused = false; drop(); sync(); }
// První převzetí úplné kontroly: auto se dá zničit, hráč to jednou potvrdí.
function ask() {
  const was = state.paused; state.paused = true; el.ask.innerHTML = '<div><b>🕹 Úplná kontrola</b><br>Zatáčíš sám, i mimo silnici. Auto jde <b>zničit</b> (voda, vlak, nárazy) a přijdeš o něj i o náklad.<br>„↩ Vrátit na trasu“ ho předá řidiči.<div class="row"></div></div>';
  const row = el.ask.querySelector('.row'), add = (t, cls, fn) => { const b = document.createElement('button'); b.textContent = t; b.className = cls; b.addEventListener('click', () => { el.ask.style.display = 'none'; state.paused = was; fn(); }); row.appendChild(b); };
  add('Rozumím, převzít', 'ok', () => { settings.freeOk = true; saveSettings(); goFree(); }); add('Zrušit', '', () => {}); el.ask.style.display = 'flex';
}
export function openDrive(v) { k = v; bumps = (k.drive && k.drive.bumps) || 0; note = ''; drop(); el.ask.style.display = 'none'; openJobs(k); sync(); }
export function closeDrive() { closeJobs(); if (el.ask && el.ask.style.display === 'flex') { el.ask.style.display = 'none'; state.paused = false; } if (driving()) handOver(k); k = null; }
const show = (b, on) => b.classList.toggle('go', !!on);
function sync() {
  if (!k) return; const on = driving(), fr = free(); text = '';
  el.take.innerHTML = fr ? '↩ Vrátit na trasu' : on ? '👤 Předat řidiči' : '🎮 Řídit'; el.take.classList.toggle('start', !on); show(el.take, !k.fun && ((on && !k.dead) || (!on && canDrive(k)))); show(el.free, !k.fun && !fr && canFree(k)); show(el.home, false); show(el.fix, false);
  show(el.gas, on); show(el.brake, on); show(el.l, fr); show(el.r, fr); show(el.hand, fr && !k.boat);
  for (const b of looks) b.style.display = on ? 'none' : ''; el.info.style.display = on ? 'block' : 'none';
}
const m = d => { const v = d * TILE_M; return (v < 100 ? Math.round(v / 5) * 5 : Math.round(v / 10) * 10) + ' m'; };
const ARROW = ['⬆', '↗', '➡', '↘', '⬇', '↙', '⬅', '↖'];
// Každý snímek kabiny: přepíše tabulku, jen když se něco změnilo, a při nárazu zatřese obrazem.
export function driveFrame(ox, oy, scale) {
  if (!k) return; const job = jobsFrame();
  if (k.drive && !k.out) { handOver(k); sync(); }   // dojelo do depa
  if (!k.drive) {
    if (el.gas.classList.contains('go')) sync(); show(el.take, canDrive(k)); show(el.free, !k.fun && canFree(k));
    const t = k.sink ? '<b class="bad">🌊 Auto se potápí!</b>' : k.back ? (k.back.park ? '🅿️ Auto tu stojí zaparkované.' : k.back.path ? 'Řidič se vrací na trasu.' : '<b class="bad">Řidič nemá kudy na trasu.</b> Zavři kabinu a v panelu auta zvol odtah.') : job || ''; if (t !== text) { text = t; el.info.innerHTML = t; el.info.style.display = t ? 'block' : 'none'; place(ox, oy, scale); } return;
  }
  const q = driveInfo(k), l = [], fr = free();
  if ((k.drive.bumps || 0) > bumps) { root.classList.remove('hit'); void root.offsetWidth; root.classList.add('hit'); } bumps = k.drive.bumps || 0;
  const lost = fr && performance.now() < noteEnd;
  if (k.dead) l.push('<b class="bad">Auto je nepojízdné.</b> ' + (k.fun ? 'Vystup, v garáži ti ho opraví.' : 'Odtáhni ho do depa.'));
  else if (k.broken > 0) l.push('<b class="bad">Porucha.</b> Vozidlo stojí, počkej na opravu.');
  else if (q.serve) l.push('<b class="ok">Stojíš v cíli: ' + q.name + '</b>', 'Nakládá se a vykládá. Podržením plynu odjedeš dřív.');
  else {
    if (q.name) l.push(q.here ? '<b class="ok">' + q.name + ': zastav tady</b>' : '📍 ' + q.name + (q.dist === null ? '' : ' <b>' + m(q.dist) + (q.turn === null ? '' : ' ' + ARROW[(Math.round(q.turn / (Math.PI / 4)) + 8) % 8]) + '</b>'));
    if (job) l.push(job);
    if (q.red !== null) l.push(q.red < 0.1 ? '<b class="bad">🔴 Stůj, červená</b>' : '<b class="bad">🔴 Červená za ' + m(q.red) + '</b>');
    if (q.gate !== null) l.push('<b class="bad">🚧 Závory dole za ' + m(q.gate) + '</b>');
    if (q.water !== null) l.push('<b class="bad">🌊 Voda za ' + m(q.water) + '</b>'); if (q.slip) l.push('<b class="bad">Smyk!</b> Pusť plyn a srovnej kola.'); else if (q.slick) l.push('Silnice klouže, brzdi dřív.'); if (q.rails) l.push('<b class="bad">Jsi na kolejích, pozor na vlak</b>');
    if (q.hit) l.push('<b class="bad">Náraz: ' + q.hit + '.</b> ' + (k.boat ? 'Zatoč, nebo couvni brzdou.' : 'Couvej brzdou.')); if (q.guard) l.push(isTrain(k) ? '<b class="bad">Brzdí zabezpečovač</b>' : '<b class="bad">Záchranná brzda</b>');
    if (lost) l.push(note);
  }
  if (!k.boat) l.push('<span style="color:' + (q.cond >= 75 ? '#8df09a' : q.cond >= SERVICE_AT ? '#ffd35a' : '#ff9a8a') + '">Stav ' + q.cond + ' %' + (q.cond < DEAD_AT ? '' : q.cond < SERVICE_AT && !k.fun ? ', potřebuje servis' : '') + '</span>');
  const tow = !k.fun && k.dead || (lost && stuck), key = l.join('<br>') + '|' + tow + lost + ox + scale; if (key === text) return; text = key;
  el.info.innerHTML = l.join('<br>'); el.info.style.display = l.length ? 'block' : 'none'; place(ox, oy, scale); show(el.home, tow || lost); const shop = inWorkshop(k), hurt = shop && ((k.cond ?? 100) < 100 || k.broken > 0); show(el.fix, shop); if (shop) { const t = !hurt ? '✔ Auto je v pořádku' : '🔧 Opravit' + (k.fun ? '' : ' (' + COST.service + ' ' + czk() + ')'); if (el.fix.innerHTML !== t) el.fix.innerHTML = t; el.fix.classList.toggle('start', !!hurt); } el.home.dataset.tow = tow ? 1 : ''; el.home.innerHTML = tow ? '🛻 Odtáhnout (' + COST.service + ' ' + czk() + ')' : '🏠 Do depa'; show(el.take, !k.dead && !k.fun);
}
const place = (ox, oy, scale) => Object.assign(el.info.style, { left: ox + 84 * scale + 'px', top: oy + 96 * scale + 'px', width: Math.max(230, 270 * scale) + 'px' });
