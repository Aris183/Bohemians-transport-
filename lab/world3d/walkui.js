// Vystoupit z auta, chodit a nastoupit do jiného (3D svět): páka vlevo, jedno velké tlačítko vpravo, údaje nahoře. Pravidla chůze jsou v src/walk.js, postava ve walk3d.js.
// Kameru drží ride.js: říká se jí jen, na koho se má dívat (S.see) a kam hráč přesedl (S.swap).
import { state } from '../../src/state.js';
import { settings } from '../../src/settings.js';
import { czk } from '../../src/currency.js';
import { vehName, isTrain } from '../../src/trucks.js';
import { canGetOut, getOut, steerWalk, endWalk, nearCar, hail, board, placeOf } from '../../src/walk.js';
import { byWater, ownCars, ownBoats, callCar, sendHome, funCar } from '../../src/garage.js';
import { takeFree, takeOver, offRoad, parkedOut } from '../../src/drive.js';
import { bombTarget, plantBomb, bombAt } from '../../src/sabotaz.js';
import { M } from './land.js';
import { S3 } from './main.js';
import { walkPose, turnView } from './walk3d.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => v < a ? a : v > b ? b : v, stick = { id: null, x: 0, y: 0 }, keys = new Set(), KEY = { w: 'u', arrowup: 'u', s: 'd', arrowdown: 'd', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r' };
let R = null, k = null, last = '', note = '', noteEnd = 0, free = false, next = 0, near = null;   // k = auto, ve kterém hráč sedí nebo ze kterého vystoupil
const tell = t => { note = t; noteEnd = performance.now() + 7000; last = ''; }, driving = () => !!(k && k.drive && !k.drive.fly && !state.walk);
export const walking = () => !!state.walk;

export function mountWalk(root, ride) {
  R = ride; const d = document.createElement('div'); d.id = 'wk'; d.innerHTML = '<button id="wkout">Vystoupit</button><div id="wkstick"><i>▲</i><i>▼</i><i>◀</i><i>▶</i><b></b></div><button id="wkgo"></button><button id="wkcar" aria-label="Auta a loďky z garáže">🚗</button><button id="wkbomb"></button><div id="wkcars"></div><div id="wkinfo"></div>'; root.append(d);
  $('wkout').onclick = leave; $('wkgo').onclick = act; $('wkbomb').onclick = plant; $('wkcar').onclick = () => $('wkcars').classList.contains('go') ? shut() : cars(); const st = $('wkstick'), move = e => { const b = st.getBoundingClientRect(), q = b.width / 2 - 14; stick.x = (e.clientX - b.left - b.width / 2) / q; stick.y = -(e.clientY - b.top - b.height / 2) / q; const l = Math.hypot(stick.x, stick.y); if (l > 1) { stick.x /= l; stick.y /= l; } };
  st.addEventListener('pointerdown', e => { stick.id = e.pointerId; try { st.setPointerCapture(e.pointerId); } catch (q) { /* syntetická událost */ } e.preventDefault(); e.stopPropagation(); move(e); }); st.addEventListener('pointermove', e => { if (stick.id === e.pointerId) move(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) st.addEventListener(t, e => { if (stick.id === e.pointerId) rest(); }); st.addEventListener('contextmenu', e => e.preventDefault());
  // klávesy: WASD nebo šipky = chůze, E = vystoupit, zastavit auto a nastoupit
  const key = (e, down) => { const c = e.key.toLowerCase(); if (!k || e.ctrlKey || e.metaKey) return; if (c === 'e' && (state.walk || driving())) { e.preventDefault(); e.stopImmediatePropagation(); if (down && !e.repeat) state.walk ? act() : leave(); return; } if (!state.walk || !KEY[c]) return; e.preventDefault(); e.stopImmediatePropagation(); if (down) keys.add(KEY[c]); else keys.delete(KEY[c]); };
  addEventListener('keydown', e => key(e, true), true); addEventListener('keyup', e => key(e, false), true); const all = () => { keys.clear(); rest(); }; addEventListener('blur', all); document.addEventListener('visibilitychange', all);
}
const shut = () => $('wkcars').classList.remove('go');
// Výběr auta z garáže: klepnuté se objeví vedle hráče.
function cars() {
  const box = $('wkcars'), now = funCar(); box.replaceChildren(...(byWater() ? [...ownBoats(), ...ownCars()] : [...ownCars(), ...ownBoats()]).map(c => { const b = document.createElement('button'); b.textContent = (c.boat ? '🚣 ' : '🚗 ') + c.name; if (now && now.model === c.id) b.className = 'on'; b.onclick = () => { shut(); next = 0; const v = callCar(c.id), W = state.walk; tell(v ? c.boat ? '🚣 <b>' + c.name + (Math.hypot(v.x - W.x, v.y - W.y) > 2.2 ? '</b> čeká u mola pod hrází nebo nad ní, šipka tě dovede.' : '</b> čeká na vodě vedle tebe.') : '🚗 <b>' + c.name + '</b> stojí vedle tebe.' : c.boat ? 'Loďka potřebuje vodu. Dojdi na břeh nebo k molu u hráze.' : state.walk && state.walk.swim ? 'Auto do vody nepojede. Doplav blíž k břehu.' : 'Tady se auto nevejde. Popojdi kousek na volné místo.'); }; return b; })); box.classList.add('go');
}
const rest = () => { stick.id = null; stick.x = stick.y = 0; };
export function openWalk(v) { k = v; last = note = ''; near = null; next = 0; keys.clear(); rest(); }
export function closeWalk() { if (state.walk) { endWalk(); R.see(null); } sendHome(); k = null; shut(); document.body.classList.remove('walking'); $('wkout').classList.remove('go'); $('wkgo').classList.remove('go'); $('wkbomb').classList.remove('go'); }
function leave() {
  if (!driving()) return; if (k.v > 0) return tell('Nejdřív zastav, pak můžeš vystoupit.'); if (!canGetOut(k)) return; free = !!k.drive.free; const t = getOut(k); if (!t) return; state.paused = false; keys.clear(); rest(); next = 0; tell(t); R.see((o, now) => walkPose(now, o), [9.5, 3.9]);
}
function act() {
  const q = nearCar(); if (!q) return; if (!q.ok) { if (!near || near.k !== state.walk.hail) hail(q.k); next = 0; return; }
  const v = board(); if (!v) return; k = v; state.paused = false; R.swap(v); shut(); if (v.fun) takeFree(v); else if (settings.freeOk && (free || offRoad(v))) takeFree(v); else takeOver(v) || takeFree(v); R.swap(v); last = '';
}
// Nálož na věc soupeře: první klepnutí ukáže cenu a riziko, druhé ji nastraží.
let aim = null, sure = 0;
const aimKey = q => q && (q.k || q.x + ',' + q.y);
function plant() { const q = bombTarget(); if (!q) return; if (performance.now() > sure || aimKey(q) !== aim) { aim = aimKey(q); sure = performance.now() + 6000; next = 0; return; } sure = 0; next = 0; const s = plantBomb(); if (!state.bomb) tell(s); else { note = ''; noteEnd = 0; last = ''; } }
function bombButton(t) { const q = state.walk && !$('wkcars').classList.contains('go') ? bombTarget() : null, b = $('wkbomb'), ask = q && t < sure && aimKey(q) === aim; b.classList.toggle('go', !!q); b.classList.toggle('ask', !!ask); if (!q) return; const s = (ask ? '🧨 Opravdu nastražit?' : '🧨 Nastražit nálož') + '<small>' + (ask ? q.cost.toLocaleString('cs-CZ') + ' ' + czk() + ' · uvidí tě: ' + Math.round(q.risk * 100) + ' %' : q.what) + '</small>'; if (b.innerHTML !== s) b.innerHTML = s; }
const fuse = () => { const b = state.bomb, p = b && bombAt(), W = state.walk; return !b ? '' : '🧨 <b>' + Math.ceil(b.t / 20) + ' s</b> do výbuchu' + (p && W ? Math.hypot(p.x - W.x, p.y - W.y) < 2.5 ? ', <b>uteč dál!</b>' : ', tady jsi v bezpečí.' : '.'); };
const m = d => { const v = d * M; return (v < 100 ? Math.max(5, Math.round(v / 5) * 5) : Math.round(v / 10) * 10) + ' m'; };
const arrow = a => '<svg viewBox="-20 -20 40 40"><g transform="rotate(' + Math.round(a * 57.3 / 10) * 10 + ')"><path d="M0-15 10 11 0 5-10 11z" fill="#ffd35a"/></g></svg>';
// Každý snímek. Vrací true, když hráč jde pěšky (kabina se nezavře, ani když auto mezitím zajede do depa).
export function walkUi(t) {
  const W = state.walk, B = document.body.classList, out = $('wkout'); if (!W) { B.remove('walking'); $('wkgo').classList.remove('go'); $('wkbomb').classList.remove('go'); const on = driving() && (!k.dead || k.fun); out.classList.toggle('go', on); out.classList.toggle('dim', on && k.v > 0); if (state.bomb && on) info('', fuse()); else if (t < noteEnd && on) info('', note); else info('', ''); return false; }
  B.add('walking'); $('wkcar').classList.toggle('go', ownCars().length + ownBoats().length > 0); out.classList.remove('go'); const x = clamp(stick.x + (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), -1, 1), y = clamp(stick.y + (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0), -1, 1), l = Math.min(1, Math.hypot(x, y)), view = S3.rig.gaz - Math.PI;
  steerWalk(view + Math.atan2(x, y), l < 0.12 ? 0 : l); turnView(l < 0.12 || state.paused ? 0 : x * (y < -0.3 ? 0.7 : 1.5)); $('wkstick').lastElementChild.style.transform = 'translate(' + (x * 36).toFixed(0) + 'px,' + (-y * 36).toFixed(0) + 'px)';
  if (t < next) return true; next = t + 150; bombButton(t); near = nearCar(); const go = $('wkgo'), waits = near && near.k === W.hail; go.classList.toggle('go', !!near); go.classList.toggle('ok', !!near && near.ok);
  const label = !near ? '' : (near.ok ? '🚪 Nastoupit' : near.k.boat ? '🚶 Dojdi k loďce' : waits ? '✋ Dojdi k autu' : near.k.v > 0 ? '✋ Zastavit auto' : '🚶 Dojdi k autu') + '<small>' + vehName(near.k) + '</small>'; if (go.innerHTML !== label) go.innerHTML = label;
  let b = null, bd = 1e9; for (const v of state.trucks) { if (v.co || !v.out || v.air || v.heli || v.ship || isTrain(v) || v.sink || v.dead) continue; const d = Math.hypot(v.x - W.x, v.y - W.y) * (parkedOut(v) ? 0.3 : 1); if (d < bd) { bd = d; b = v; } }   // zaparkované auto má přednost
  let nav = ''; if (b) { const p = placeOf(b), d = Math.hypot(p.x - W.x, p.y - W.y), a = Math.atan2(p.y - W.y, p.x - W.x) - view; nav = arrow(a) + '<span><b>' + m(d) + '</b><small>' + (parkedOut(b) ? '🅿️ ' : '') + vehName(b) + '</small></span>'; }
  info(nav, state.paused ? '⏸ Hra stojí.' : state.bomb ? fuse() : t < noteEnd ? note : W.hit ? 'Tudy to nejde: ' + W.hit + '.' : near && near.ok ? '' : near ? '' : W.swim ? '🏊 Plaveš. Ven vylezeš na kterémkoli břehu.' : 'Dojdi ke svému autu. Na jedoucí můžeš mávnout, zastaví ti.'); return true;
}
function info(nav, tip) { const s = nav + '|' + tip; if (s === last) return; last = s; const e = $('wkinfo'); e.innerHTML = (nav ? '<div class="nav">' + nav + '</div>' : '') + (tip ? '<div class="tip">' + tip + '</div>' : ''); e.classList.toggle('go', !!s && s !== '|'); }
