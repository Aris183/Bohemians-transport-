// Semafory ve 3D světě: lišta s výběrem typu a rozestupu, klepnutí a tah po trati, náhled návěstidel se šipkami. Pravidla a cena jsou v src/siglay.js a src/traffic.js, vzhled v sigmodel.js.
import { czk } from '../../src/currency.js';
import { Mesh, MeshLambertMaterial } from '../vendor/three.min.js';
import { COST } from '../../src/config.js';
import { state } from '../../src/state.js';
import { settings, saveSettings } from '../../src/settings.js';
import { SIGNAL_TYPES, signalType, isPathSignal } from '../../src/signals.js';
import { GAPS, GAP, trackPath, planSignals, commitSignals } from '../../src/siglay.js';
import { signalIcon } from '../../src/icons.js';
import { S3 } from './main.js';
import { note } from './place.js';
import { Buf } from './buf.js';
import { signalModel, signalSpots, signalsMoved, arrow } from './sigmodel.js';

const el = id => document.getElementById(id), GOOD = '#46e05a', TRACK = '#f4e9a0', GONE = '#f0412f', KEEP = '#8fa0a8';
// Jedna věta do výběru; podrobný popis je pod ⓘ (src/signals.js).
const BRIEF = { block: 'V úseku za ním jede jen jeden vlak. Pro začátek stačí.', entry: 'Před výhybky: pustí vlak, jen když je za ním volná kolej.', exit: 'Za výhybku na každou kolej, hlásí se vjezdovému.', combo: 'Vjezdový i výjezdový v jednom, mezi dvě výhybky.', path: 'Vlak si zamluví cestu, výhybkami jede víc vlaků naráz.', path1: 'Jako cestový, ale v protisměru je zavřeno. Na dvoukolejku.' };
let remove = false, open = null, last = '';   // open = otevřený výběr: 'type' | 'gap' | null
const gap = () => GAPS.includes(settings.sigGap) ? settings.sigGap : GAP, path1 = () => isPathSignal({ type: state.sigType }), both = () => !!settings.sigBoth && !path1();

// ---------- tah ----------
// d = tah z build.js; vrací náhled ve stejném tvaru jako planLine.
export function signalPlan(d) { d.path = trackPath(d.path || trackPath(null, d.start), d.end); return planSignals(d.path, { gap: gap(), both: both(), remove }); }
export const signalCommit = plan => { const m = commitSignals(plan); signalsMoved(); return m; };
// Pole náhledu: dráha tahu žlutě, na ní místa semaforů zeleně (červeně co zmizí, šedě co zůstane beze změny).
export function signalTiles(plan) { const own = new Map(plan.list.map(s => [s.x + ',' + s.y, s])); if (!plan.ok) return plan.tiles.map(t => ({ ...t, c: GONE })); return plan.path.map(t => { const s = own.get(t.x + ',' + t.y); return { x: t.x, y: t.y, c: !s ? TRACK : plan.remove ? GONE : s.same ? KEEP : GOOD }; }); }
export function signalTip(plan) { return plan.ok ? '<b>' + plan.msg + '</b>' + (plan.cost ? ' · ' + plan.cost.toLocaleString('cs-CZ') + ' ' + czk() : plan.remove ? '' : ' · zdarma') + (plan.tap || plan.remove ? '' : '<br>po ' + gap() + ' polích, ' + (both() ? 'oba směry' : 've směru tahu')) + (plan.poor ? '<br><em>na víc nejsou peníze</em>' : '') : '<em>' + plan.msg.replace(/<[^>]+>/g, '') + '</em>'; }
const buf = new Buf(2048); let ghost = null, mat = null;
export function signalGhost(plan) {   // plan = null: uklidit
  if (ghost) { S3.scene.remove(ghost); ghost.geometry.dispose(); ghost = null; } if (!plan || !plan.ok || plan.remove) return; const b = buf.reset(), k = Math.max(1, Math.min(3, S3.rig.d / 130));   // z výšky větší šipky
  for (const s of plan.list) { const list = signalSpots({ x: s.x, y: s.y, type: s.type, dir: s.dir }); for (const p of list) { if (!s.same) signalModel(b, p, s, true); arrow(b, p, (list.length > 1 ? 0.8 : 1.35) * k, 1.5, 0, 0.75, s.same ? '#c9d2d6' : '#ffffff', '#12351a'); } }   // velká šipka přímo na koleji
  mat = mat || new MeshLambertMaterial({ vertexColors: true, emissive: '#333333' }); ghost = new Mesh(b.geometry(), mat); ghost.frustumCulled = false; ghost.renderOrder = 6; S3.scene.add(ghost);
}

// ---------- lišta ----------
const button = (cls, html, name, fn) => { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; b.setAttribute('aria-label', name); b.onclick = () => { b.blur(); el('hint').className = 'off'; fn(); draw(); }; return b; };   // hláška dole nesmí zakrýt výběr
function tell() { const t = signalType(state.sigType); return '<b>' + t.name + ' semafor</b><br>' + t.what + '<br>🔴 <b>Červená:</b> ' + t.red + '<br>📍 <b>Kam:</b> ' + t.where; }
function draw() {
  const box = el('sig'), T = signalType(state.sigType); box.textContent = ''; const bar = document.createElement('div'); bar.className = 'bar'; box.append(bar);
  const t = button('t' + (open === 'type' ? ' on' : ''), '<span><small>Typ</small>' + T.name + '</span>', 'Typ semaforu: ' + T.name, () => { open = open === 'type' ? null : 'type'; note(''); }); t.id = 'sgType'; t.prepend(signalIcon(T.id)); bar.append(t);
  const add = (id, big, small, name, fn, on) => { const b = button(on ? 'on' : '', '<b>' + big + '</b><small>' + small + '</small>', name, fn); b.id = id; bar.append(b); return b; };
  add('sgGap', gap() + ' polí', 'rozestup', 'Rozestup semaforů při tažení', () => { open = open === 'gap' ? null : 'gap'; note(''); }, open === 'gap');
  add('sgDir', both() ? '⇄' : '➜', both() ? 'oba směry' : 'směr tahu', 'Kterým směrem platí semafory postavené tahem', () => { settings.sigBoth = !settings.sigBoth; saveSettings(); }).disabled = path1();
  add('sgDel', '🗑', 'odebrat', 'Odebírat semafory', () => { remove = !remove; open = null; }, remove);
  add('sgInfo', 'ⓘ', 'popis', 'Popis vybraného typu', () => { open = null; const h = tell(); note(el('note').hidden || el('note').dataset.h !== h ? h : ''); });
  if (!open) return; const list = document.createElement('div'); list.className = open === 'type' ? 'types' : 'gaps'; box.append(list);
  if (open === 'type') for (const q of SIGNAL_TYPES) { const b = button(q.id === T.id ? 'on' : '', '<span><b>' + q.name + '</b><small>' + BRIEF[q.id] + '</small></span>', q.name, () => { state.sigType = q.id; open = null; remove = false; }); b.dataset.t = q.id; b.prepend(signalIcon(q.id)); list.append(b); }
  else { for (const g of GAPS) { const b = button(g === gap() ? 'on' : '', '<b>' + g + '</b><small>' + (g * 12) + ' m</small>', 'Rozestup ' + g + ' polí', () => { settings.sigGap = g; saveSettings(); open = null; }); b.dataset.gap = g; list.append(b); } const p = document.createElement('p'); p.innerHTML = 'Mezi dva semafory se má vejít celý vlak: lokomotiva se 4 vagóny má skoro 7 polí. Hustší semafory = víc vlaků za sebou.'; list.append(p); }
}
// Volá build.js při každé změně nástroje.
export function signalBar(key) { const on = key === 'signal', box = el('sig'); if (!on && !last) return; last = on ? key : ''; box.hidden = !on; document.body.classList.toggle('sigs', on); remove = false; open = null; signalGhost(null); if (on) { note(''); draw(); } }
export const closeSignalMenu = () => { if (open) { open = null; draw(); } if (!el('note').hidden) note(''); };   // začal tah: nic nezakrývá mapu
export const signalHelp = () => 'Klepni na <b>kolej</b> (' + COST.signal + ' ' + czk() + '). Další klepnutí na totéž místo mění směr. <b>Tahem po trati</b> postavíš celou řadu ve směru tahu.';
