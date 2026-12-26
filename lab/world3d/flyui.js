// Ruční řízení letadla a vrtulníku a výskok s padákem ve 3D světě: páka vlevo, plyn vpravo, přístroje dole, dotazy a výsledky. Pravidla letu jsou v src/fly.js, skoku v src/jump.js, pádu v src/crash.js.
// Kameru a zavírání kabiny řeší ride.js; tady se mu jen řekne, na co se má dívat místo letadla (S.see = skokan nebo místo pádu).
import { czk } from '../../src/currency.js';
import { state } from '../../src/state.js';
import { settings, saveSettings } from '../../src/settings.js';
import { isPlane, isHeli, modelOf, truckKmh, vehName } from '../../src/trucks.js';
import { canFly, flying, flyInfo, setStick, takeFly, CEIL } from '../../src/fly.js';
import { canJump, canLeave, endJump, jump, openChute, steerJump } from '../../src/jump.js';
import { crashed } from '../../src/crash.js';
import { handOver } from '../../src/drive.js';
import { playSound } from '../../src/wreck.js';
import { M, groundY } from './land.js';
import { jumperPose } from './skydive.js';

const METRES = 300, clamp = (v, a, b) => v < a ? a : v > b ? b : v, kc = n => n.toLocaleString('cs-CZ') + ' ' + czk(), $ = id => document.getElementById(id);
let k = null, root = null, R = null, gas = 0, last = '', beep = 0, wreck = null, done = false, bestWas = 0, tipEnd = 0;   // R = rozhraní z ride.js: { see(fn, back), mode(m), close(), name() }
const stick = { id: null, x: 0, y: 0 }, keys = new Set(); let slide = null;
const spotSee = { x: 0, z: 0 };
const jumping = () => !!state.jump, air = () => !!k && (isPlane(k) || isHeli(k));

// ---------- stavba tlačítek ----------
export function mountFly(r, ride) {
  root = r; R = ride; const d = document.createElement('div'); d.id = 'fl'; d.innerHTML = '<button id="flsafe"></button><div id="fltop"><button id="fltake">🎮 Řídit</button><button id="flgo">🛫 Odletět hned</button><button id="fljump">🪂 Vyskočit</button></div><div id="flstick"><i>▲</i><i>▼</i><i>◀</i><i>▶</i><b></b></div><div id="flgas"><span>Plyn</span><i></i><b></b></div><button id="flopen">🪂 Otevřít padák</button><div id="flp"></div><div id="flwarn"></div><div id="fltip"></div><div id="flask"></div>'; root.append(d);
  $('fltake').onclick = () => { if (!k) return; if (flying(k)) handOver(k); else if (settings.flyOk) take(); else first(); }; $('flgo').onclick = () => { if (k && flying(k)) { k.drive.go = 1; state.paused = false; } }; $('fljump').onclick = askJump; $('flsafe').onclick = () => { setSafe(settings.crashDamage !== false); note = t0() + 5000; last = ''; }; $('flopen').onclick = () => openChute();
  const st = $('flstick'), move = e => { const b = st.getBoundingClientRect(), q = b.width / 2 - 14; stick.x = (e.clientX - b.left - b.width / 2) / q; stick.y = -(e.clientY - b.top - b.height / 2) / q; const l = Math.hypot(stick.x, stick.y); if (l > 1) { stick.x /= l; stick.y /= l; } };
  st.addEventListener('pointerdown', e => { stick.id = e.pointerId; grab(st, e); move(e); }); st.addEventListener('pointermove', e => { if (stick.id === e.pointerId) move(e); }); free(st, e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; } });
  const g = $('flgas'), lever = e => { const b = g.getBoundingClientRect(); gas = clamp((b.bottom - 12 - e.clientY) / (b.height - 50), 0, 1); };
  g.addEventListener('pointerdown', e => { slide = e.pointerId; grab(g, e); lever(e); }); g.addEventListener('pointermove', e => { if (slide === e.pointerId) lever(e); }); free(g, e => { if (e.pointerId === slide) slide = null; });
  // klávesy: šipky nebo A/D zatáčí, šipky nahoru a dolů stoupá a klesá, W/S plyn, mezerník otevře padák
  const MAP = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', arrowdown: 'd', w: 'w', s: 's', ' ': 'open' };
  const key = (e, down) => { const n = MAP[e.key.toLowerCase()]; if (!n || !k || !(flying(k) || jumping()) || $('flask').classList.contains('go')) return; e.preventDefault(); e.stopImmediatePropagation(); if (n === 'open') { if (down) openChute(); } else if (down) keys.add(n); else keys.delete(n); };
  addEventListener('keydown', e => key(e, true), true); addEventListener('keyup', e => key(e, false), true); const drop = () => { keys.clear(); stick.id = slide = null; stick.x = stick.y = 0; }; addEventListener('blur', drop); document.addEventListener('touchend', e => { if (!e.touches.length) { stick.id = slide = null; stick.x = stick.y = 0; } }); document.addEventListener('visibilitychange', drop);
}
const grab = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch (q) { /* syntetická událost */ } e.preventDefault(); e.stopPropagation(); };
const free = (el, fn) => { for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, fn); el.addEventListener('contextmenu', e => e.preventDefault()); };

export function openFly(v) { k = v; wreck = null; done = false; last = ''; tipEnd = 0; crashed.last = null; gas = 0; keys.clear(); if (flying(k)) gas = k.drive.gas; }
export function closeFly() { if (!k) return; hideAsk(); if (flying(k)) handOver(k); if (state.jump) endJump(); R.see(null); k = null; crashed.last = null; document.body.classList.remove('flying', 'jumping', 'flair', 'flcrash'); for (const id of ['fltop', 'flp', 'flwarn', 'fltip', 'flopen', 'flsafe']) show(id, false); }
const show = (id, on) => $(id).classList.toggle('go', !!on);
function take() { if (k && takeFly(k)) { state.paused = false; gas = k.drive.gas; last = ''; } }

// ---------- dotazy a výsledky ----------
let was = false;
function ask(html, buttons, stop = true) {
  if (!$('flask').classList.contains('go')) was = state.paused; if (stop) state.paused = true; $('flask').innerHTML = '<div>' + html + '<div class="row"></div></div>'; const row = $('flask').querySelector('.row');
  for (const [t, cls, fn] of buttons) { const b = document.createElement('button'); b.textContent = t; b.className = cls; b.onclick = () => { hideAsk(); fn(); }; row.append(b); } show('flask', true);
}
function hideAsk() { if ($('flask').classList.contains('go')) { show('flask', false); state.paused = was; } }
// Škody při pádu jdou přepnout kdykoli tlačítkem nahoře, i za letu.
let note = 0;   // do kdy se ukazuje vysvětlení po přepnutí
const isSafe = () => settings.crashDamage === false;
function setSafe(on) { settings.crashDamage = !on; saveSettings(); }
function first() {
  const go = safe => () => { settings.flyOk = true; setSafe(safe); take(); };
  ask('<b>🎮 Řízení ' + (isHeli(k) ? 'vrtulníku' : 'letadla') + '</b><br>Když do něčeho narazíš, přijdeš o stroj i náklad a dostaneš pokutu. Pád <b>zboří, co je pod ním</b>: dům, silnici, zastávku, depo, koleje i vozidla. Podniky a letiště vydrží, lidé vždy vyváznou bez zranění.<br>V <b>bezpečném režimu</b> stroj na poslední chvíli zvedne pilot a nic se nestane. Změníš to kdykoli tlačítkem nahoře.', [['Létat se škodami', 'ok', go(false)], ['Bezpečný režim', '', go(true)], ['Zrušit', '', () => {}]]);
}
function askJump() {
  if (!k || !canJump(k)) return; const b = [['Vyskočit', 'ok', () => go(false)]]; if (canLeave(k)) b.push(['Bez pilota…', 'bad', sure]); else if (isSafe()) b.push(['Zapnout škody', 'bad', () => { setSafe(false); askJump(); }]); b.push(['Zpět', '', () => {}]);
  ask('<b>🪂 Vyskočit s padákem?</b><br>' + (isHeli(k) ? 'Vrtulník' : 'Letadlo') + ' dál poletí s pilotem. Miř na červenobílý terč, padák otevři včas. Když zapomeneš, otevře se sám.' + (isSafe() ? '<br>Nechat stroj spadnout jde jen se zapnutými škodami.' : '') + (settings.jumpBest ? '<br>Tvůj nejlepší skok: <b>' + settings.jumpBest + ' bodů</b>.' : ''), b);
}
function sure() { ask('<b>⚠️ Opravdu nechat ' + (isHeli(k) ? 'vrtulník' : 'letadlo') + ' spadnout?</b><br>Nikdo v něm nezůstane. Přijdeš o něj (' + kc(k.price || modelOf(k).cost) + ') a zaplatíš pokutu. Co je pod ním, se zboří: dům, silnice, tvoje stavby i vozidla. Nikomu se nic nestane.', [['Ano, nechat spadnout', 'bad', () => go(true)], ['Ne, zpět', 'ok', () => {}]]); }
function go(leave) { state.paused = false; bestWas = settings.jumpBest || 0; if (!jump(k, leave)) return; done = false; stick.x = stick.y = 0; keys.clear(); last = ''; R.see(jumperSee, [13, 6]); }
const jumperSee = (o, now) => jumperPose(now, o);
function backToPlane() { endJump(); if (state.trucks.includes(k) && k.out) { R.see(null); last = ''; } else R.close(); }
function jumpCard(J) {
  const d = J.done, alive = state.trucks.includes(k) && k.out && !(k.drive && k.drive.mode === 'lost'), c = crashed.last; if (d.pts > (settings.jumpBest || 0)) { settings.jumpBest = d.pts; saveSettings(); }
  ask('<b>🪂 Přistání ' + d.where + '</b><div class="big">' + d.pts + ' bodů</div>' + d.m + ' m od středu terče.' + (d.pts > bestWas && d.pts > 0 ? ' <b>Nový rekord!</b>' : bestWas ? ' Rekord: ' + bestWas + '.' : '') + (c ? '<br>💥 Letadlo spadlo' + (c.list.length ? ': ' + c.list.join('; ') : '') + '.' : ''), alive ? [['Zpět do ' + (isHeli(k) ? 'vrtulníku' : 'letadla'), 'ok', backToPlane], ['Zavřít', '', () => R.close()]] : [['Zavřít', 'ok', () => R.close()]], false);
}
function crashCard(c) {
  ask('<b>💥 ' + vehName(k) + (isHeli(k) ? ' je ztracený' : ' je ztracené') + '</b><br>Všichni vyvázli bez zranění.' + (c.list.length ? '<br>' + c.list.map(t => t[0].toUpperCase() + t.slice(1)).join('<br>') : '') + '<br>Ztráta <b>' + kc(c.lost + c.value) + '</b>, pokuta <b>' + kc(c.fine) + '</b>.' + (c.town ? '<br>Město ' + c.town + ' se zlobí.' : ''), [['Zavřít', 'ok', () => R.close()]], false);
}

// ---------- každý snímek ----------
// Vrací true, když se kabina nemá zavřít, i když vozidlo už neexistuje (skok, místo pádu).
export function flyFrame(t) {
  if (!air()) return false; const J = state.jump, on = flying(k) && !J, c = crashed.last, B = document.body.classList;
  if (!J && c && c.id === k.id && !wreck) { wreck = { t, c }; spotSee.x = (c.x + 0.5) * M; spotSee.z = (c.y + 0.5) * M; const y = groundY(c.x + 0.5, c.y + 0.5), yaw = k.hd || 0; R.see(o => { Object.assign(o, { x: spotSee.x, y, z: spotSee.z, yaw: yaw + (t0() - wreck.t) / 9000, pit: 0, rol: 0 }); return true; }, [52, 24]); hideAsk(); }
  if (wreck && !wreck.shown && t - wreck.t > 3000) { wreck.shown = true; crashCard(wreck.c); }
  if (J && J.done && !done && (done = true)) setTimeout(() => { if (state.jump === J && k) jumpCard(J); }, 900);
  B.toggle('flying', on || !!wreck); B.toggle('jumping', !!J); B.toggle('flcrash', !!wreck); const mode = on ? k.drive.mode : ''; B.toggle('flair', mode === 'air' || mode === 'roll');
  if (on) input(t); else if (J) { const s = axes(); steerJump(s[0], -s[1]); }
  show('flopen', J && !J.open && !J.done); show('fltop', !J && !wreck); show('flsafe', !J && !wreck && settings.flyOk); if (!J && !wreck) buttons(on, mode); draw(t, on, J); return !!(J || wreck);
}
const fields = d => { const n = Math.max(1, Math.round(d)); return n + (n < 5 ? ' pole' : ' polí'); };
const t0 = () => performance.now();
const axes = () => [clamp(stick.x + (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), -1, 1), clamp(stick.y + (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0), -1, 1)], soft = v => Math.abs(v) < 0.12 ? 0 : v * (0.35 + 0.65 * Math.abs(v));
function input(t) { const q = Math.min(0.2, (t - (input.t || t)) / 1000) * 0.9; input.t = t; gas = clamp(gas + (keys.has('w') ? q : 0) - (keys.has('s') ? q : 0), 0, 1); const [x, y] = axes(); if (k.drive.mode === 'wait') gas = isHeli(k) ? 0.4 : 0; else if (k.drive.mode !== input.m && isHeli(k)) gas = k.drive.gas; else if (k.drive.mode === 'air' && input.m === 'wait') gas = k.drive.gas; input.m = k.drive.mode; setStick(k, soft(x), soft(y), gas); }
function buttons(on, mode) {
  const jumpOk = canJump(k), q = [on, mode, jumpOk, canFly(k), k.ph, isHeli(k), isSafe()].join(); if (q === buttons.q && last) return; buttons.q = q; const b = $('fltake'); b.textContent = on ? '👤 Předat pilotovi' : '🎮 Řídit'; b.classList.toggle('start', !on); b.style.display = canFly(k) ? '' : 'none'; $('fljump').style.display = jumpOk ? '' : 'none'; $('flsafe').textContent = isSafe() ? '🛟 Bezpečně' : '💥 Se škodami'; $('flgo').style.display = on && mode === 'wait' && k.ph === 'stand' ? '' : 'none';
}
const arrow = a => '<svg viewBox="-20 -20 40 40" class="nav"><g transform="rotate(' + Math.round(a * 57.3) + ')"><path d="M0-15 10 11 0 5-10 11z" fill="#ffd35a"/></g></svg>';
function draw(t, on, J) {
  const P = $('flp'), S = $('flstick'); let html = '', tip = '', warn = '';
  if (on || J) { const [x, y] = axes(); S.lastElementChild.style.transform = 'translate(' + (x * 36).toFixed(0) + 'px,' + (-y * 36).toFixed(0) + 'px)'; const g = $('flgas'); g.children[1].style.height = (gas * 100).toFixed(0) + '%'; g.children[2].style.bottom = 'calc(12px + (100% - 50px) * ' + gas.toFixed(3) + ' - 9px)'; }
  if (J) {
    const d = Math.hypot(J.tx - J.x, J.ty - J.y), a = Math.atan2(J.ty - J.y, J.tx - J.x) - J.hd; if (!J.done) { html = '<div><b>' + Math.max(0, Math.round(J.z * METRES / 10) * 10) + ' m</b><small>výška</small></div><div>' + arrow(a) + '</div><div><b>' + Math.round(d * M) + ' m</b><small>k terči</small></div>'; tip = J.open ? 'Miř na terč: ▲ brzdí, ▼ klesá rychleji.' : 'Volný pád. Padák se nejpozději otevře sám.'; }
    if (!J.open && J.z < 1.7 && !J.done) warn = '🪂 OTEVŘI PADÁK';
  } else if (on) {
    const q = flyInfo(k), D = k.drive, v = truckKmh(k), top = Math.round(v / Math.max(k.v, 1e-6) * modelOf(k).speed * 1.1) || 100, alt = Math.max(0, Math.round((k.z || 0) * METRES / 10) * 10), vz = Math.round((D.mode === 'air' ? D.vz || 0 : 0) * 20 * METRES / 60), stall = isHeli(k) ? 0 : 0.5 / 1.1, f = clamp(k.v / modelOf(k).speed / 1.1, 0, 1);
    if (D.mode === 'wait') tip = k.ph === 'stand' ? 'Letadlo nabírá cestující. Řízení dostaneš na startu dráhy.' : isHeli(k) ? 'Pilot startuje. Řízení dostaneš ve vzduchu.' : 'Pilot pojíždí. Řízení dostaneš na startu dráhy.';
    else {
      html = '<div class="spd"><b>' + v + '</b><small>km/h</small><i class="bar"><s style="width:' + (stall * 100).toFixed(0) + '%"></s><u style="width:' + (f * 100).toFixed(0) + '%;background:' + (D.stall ? '#ff6a55' : '#8df09a') + '"></u></i></div><div><b>' + alt + ' m</b><small class="' + (vz < -9 ? 'neg' : '') + '">' + (vz > 0 ? '▲ ' : vz < 0 ? '▼ ' : '') + Math.abs(vz) + ' m/s</small></div>';
      if (q.app && D.mode === 'air') html += '<div class="ils"><svg viewBox="0 0 100 60"><rect x="1" y="1" width="98" height="58" rx="6" fill="#0c1113"/><path d="M50 4V56M6 30H94" stroke="#56636a" stroke-width="1.5"/><rect x="42" y="25" width="16" height="10" fill="none" stroke="#fff" stroke-width="2"/><circle cx="' + (50 - clamp(q.app.dy / 1.4, -1, 1) * 42 * 1).toFixed(0) + '" cy="' + (30 + clamp(q.app.off / 1.2, -1, 1) * 24).toFixed(0) + '" r="6.5" fill="' + (Math.abs(q.app.dy) < 0.35 && Math.abs(q.app.off) < 0.35 ? '#8df09a' : '#ffd35a') + '"/></svg><small>dráha ' + (q.app.u > 0.05 ? fields(q.app.u) : 'pod tebou') + '</small></div>';
      else if (q.name) html += '<div class="go2">' + arrow(q.turn) + '<small>' + q.name + '<br>' + fields(q.dist) + '</small></div>';
      if (D.mode === 'roll') tip = D.ready ? '▲ Zvedni páku a leť!' : gas < 0.8 ? '🛫 Dráha je tvoje: plyn naplno nahoru.' : 'Zrychluješ…'; else if (q.busy) tip = '✈️ Dráha je obsazená, ještě jednou obleť letiště.'; else if (q.app) tip = gas > 0.79 ? 'Na přistání uber plyn.' : D.assist && !stick.id ? 'Pomoc drží sestup. Kulička má být ve čtverečku.' : 'Kulička ukazuje, kde je dráha: leť za ní.'; else if (t < tipEnd) tip = isHeli(k) ? 'Plyn žene dopředu, páka zatáčí a mění výšku.' : 'Šipka vede k letišti. Puštěná páka drží směr i výšku.'; else if (!isHeli(k) && k.z > CEIL - 0.3) tip = 'Výš už letadlo nevystoupá.';
      if (D.mode === 'air' && !tipEnd) tipEnd = t + 9000; warn = q.warn === 'stall' ? '⚠️ PŘETAŽENÍ: skloň příď, přidej plyn' : q.warn === 'low' ? '⚠️ POZOR, ZEMĚ! Stoupej' : q.warn === 'edge' ? '↩ Okraj mapy, letadlo se otáčí' : '';
      if ((q.warn === 'stall' || q.warn === 'low') && t - beep > 900 && !state.paused) { beep = t; playSound('stall'); }
    }
  }
  if (t < note) tip = isSafe() ? '🛟 Bezpečný režim: pilot stroj na poslední chvíli zvedne a nic se nezboří.' : '💥 Se škodami: při nárazu o stroj přijdeš a zboří se, co je pod ním.';
  const s = html + '|' + tip + '|' + warn; if (s === last) return; last = s; P.innerHTML = html; show('flp', html); $('flwarn').textContent = warn; show('flwarn', warn); $('fltip').textContent = tip; show('fltip', tip && !warn);
}
