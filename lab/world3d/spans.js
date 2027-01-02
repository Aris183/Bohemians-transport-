// Mosty a tunely ve 3D světě: co vznikne z tahu přes vodu, náhled ve výšce mostovky (u tunelu pod kopcem) a výběr typu velkými tlačítky.
// Pravidla a ceny jsou jen z hry (planBridge, buildBridge, commitLine, planLine v src/buildings.js). Stavba je vše, nebo nic: nejdřív se ověří celá trasa i peníze.
import { czk } from '../../src/currency.js';
import { currentYear } from '../../src/trucks.js';
import { bridgeById, isRailBridge, BRIDGES, bridgeType } from '../../src/config.js';
import { state } from '../../src/state.js';
import { bridgeAxis, rawCorners } from '../../src/world.js';
import { planLine, commitLine, lineTiles, planBridge, buildBridge, layCost, fields } from '../../src/buildings.js';
import { kindNote } from '../../src/lift.js';
import { lockUpkeep } from '../../src/airecon.js';
import { S3, project } from './main.js';
import { Tiles } from './tiles.js';
import { M, LEV, deckProfile, groundY, isWater } from './land.js';

export const GOOD = '#46e05a', BAD = '#f0412f', PALE = '#d98f86', DECK = '#ffa32b', TUBE = '#54d8ff';
const el = id => document.getElementById(id), kc = v => Math.round(v).toLocaleString('cs-CZ') + ' ' + czk();
const wet = t => isWater(t.x, t.y) && !state.bridge[t.y][t.x], straight = l => l.every(t => t.x === l[0].x) || l.every(t => t.y === l[0].y);

// ---------- co z tahu vznikne ----------
// { ok, msg, bad: pole, kde to vázne, runs: plány mostů, options: [{ id, total, fits }], best: nejlevnější typ, land: cena trati na souši } nebo null = obyčejný tah.
const fail = (msg, bad = []) => ({ ok: false, msg, bad });
function choose(o) {   // jeden typ platí pro všechny vodní úseky tahu
  o.options = BRIDGES.map(({ id, from }) => { const q = o.runs.map(r => r.options.find(p => p.id === id)), late = currentYear() < (from || 0); return { id, late, fits: !late && q.every(p => p.fits), total: o.land + q.reduce((s, p) => s + p.total, 0) }; });
  const fit = o.options.filter(p => p.fits).sort((a, b) => a.total - b.total); o.len = Math.max(...o.runs.map(r => r.len));
  if (!fit.length) return fail('Most přes <b>' + fields(o.len) + '</b> vody je moc dlouhý, žádný typ tak daleko nedosáhne.');
  if (fit[0].total > state.money) return fail('Nemáš dost peněz: nejlevnější most na téhle trase vyjde celkem na <b>' + kc(fit[0].total) + '</b>.');
  o.ok = true; o.best = fit[0].id; o.min = fit[0].total; return o;
}
export const spanOfBridge = bp => bp.ok ? choose({ mode: bp.rail ? 'railBridge' : 'bridge', rail: bp.rail, runs: [bp], land: 0 }) : fail(bp.msg);
const hits = (p, q) => { if (!p) return false; const s = new Set([p.a, p.b, ...p.water].map(t => t.x + ',' + t.y)); return [q.a, ...q.water].some(t => s.has(t.x + ',' + t.y)) && !(p.b.x === q.a.x && p.b.y === q.a.y); };
export function spanOf(mode, plan) {
  if (mode !== 'road' && mode !== 'rail') return null; const l = plan.tiles, rail = mode === 'rail'; if (l.length < 2 || !l.some(wet)) return null;
  if (plan.corner || !straight(l)) return fail('Přes vodu vede jen <b>rovný most</b>. Táhni rovně na druhý břeh, oblouk nebo šikmou trať přidej až na souši.', l.filter(wet));
  if (wet(l[0])) return fail('Začni na <b>břehu</b> a táhni přes vodu na druhou stranu.', [l[0]]);
  if (wet(l[l.length - 1])) return fail('Dotáhni až na <b>druhý břeh</b>: most musí končit na souši.', [l[l.length - 1]]);
  if (plan.poor) return fail('Na celou trasu nemáš dost peněz.');
  const ax = l[0].y === l[1].y ? 'x' : 'y', own = rail ? state.rail : state.road, has = t => own[t.y][t.x] === 1 || (state.bridge[t.y][t.x] && isRailBridge(state.bridge[t.y][t.x]) === rail && bridgeAxis(t.x, t.y) === ax);
  const stop = l.filter(t => !t.ok && !wet(t) && !has(t)); if (stop.length) return fail('Trasa přes vodu se staví jen <b>celá</b> a tady jí něco překáží (červené pole). Zkus ji posunout.', stop);
  // Most si konce posune až na rovinu za břehem (planBridge), klidně i kousek za tah. Trať se pak klade jen mimo mosty.
  const runs = []; for (let i = 1; i < l.length; i++) if (wet(l[i])) { let j = i; while (wet(l[j + 1])) j++; const cut = l.slice(i - 1, j + 2).map(({ x, y }) => ({ x, y })), bp = planBridge(cut, rail); if (!bp.ok) return fail(bp.msg, cut); if (hits(runs[runs.length - 1], bp)) return fail('Dva mosty jsou <b>moc blízko</b> u sebe. Táhni jinudy, nebo postav každý zvlášť nástrojem Most.', cut); runs.push(bp); i = j + 1; }
  const over = new Set(runs.flatMap(r => [r.a, r.b, ...r.water]).map(t => t.x + ',' + t.y)), dry = l.filter(t => !over.has(t.x + ',' + t.y) && !wet(t));
  return choose({ mode, rail, runs, land: dry.reduce((s, t) => s + (t.ok ? layCost(rail, t, ax) : 0), 0), fresh: dry.filter(t => t.ok && !own[t.y][t.x] && !state.bridge[t.y][t.x]).length + runs.reduce((s, r) => s + r.ends.length, 0), a: { x: l[0].x, y: l[0].y }, b: { x: l[l.length - 1].x, y: l[l.length - 1].y } });
}

// ---------- náhled ----------
let deck = null, tube = null;
export function initSpans(scene) { deck = new Tiles(scene, 0.8, 0.35, 6); tube = new Tiles(scene, 0.75, 0.6, 6); }
const deckAt = (r, i, id) => { const ax = r.a.y === r.b.y ? 'x' : 'y', back = r.a.x > r.b.x || r.a.y > r.b.y, n = back ? r.len - 1 - i : i; return (X, Z) => deckProfile(id, r.base, n, r.len, ax === 'x' ? X - Math.floor(X) : Z - Math.floor(Z), r.low) + 0.25; };
// Podlaha tunelu vede rovně od paty vjezdu k patě výjezdu.
function tubeTiles(l, ok) { const a = l[0], b = l[l.length - 1], low = t => Math.min(...rawCorners(t.x, t.y)) * LEV, h0 = low(a), h1 = low(b), L = Math.hypot(b.x - a.x, b.y - a.y) || 1, at = (X, Z) => h0 + (h1 - h0) * Math.max(0, Math.min(1, Math.hypot(X - a.x - 0.5, Z - a.y - 0.5) / L)) + 0.2; return l.map(t => ({ x: t.x, y: t.y, c: ok ? TUBE : BAD, at })); }
// Nakreslí most a tunel; vrací pole, která už kreslit po terénu netřeba (mostovka). plan = tah, o = spanOf nebo spanOfBridge.
export function drawSpan(plan, o) {
  const skip = new Set(), d = []; if (o && o.ok && o.runs) for (const r of o.runs) r.water.forEach((t, i) => { skip.add(t.x + ',' + t.y); d.push({ x: t.x, y: t.y, c: DECK, at: deckAt(r, i, o.best) }); });
  deck.show(d, 0.02); const tp = plan.tunnel; tube.show(!tp ? [] : tubeTiles(tp.ok ? tp.run : tp.tiles, tp.ok), 0.16); return skip;
}
export function clearSpan() { deck.show([]); tube.show([]); }

// ---------- výběr typu ----------
let open = null;   // { done } = otevřený výběr
export const asking = () => !!open;
export function closeAsk() { if (!open) return; const d = open.done; open = null; el('span').hidden = true; document.body.classList.remove('asking'); d(); }
function ask(title, rows, a, b, done) {
  open = { done }; const box = el('span'); box.innerHTML = '<div><span>' + title + '</span><button class="x" aria-label="Zrušit, nic se nestane">✕</button></div>'; box.querySelector('.x').onclick = closeAsk;
  for (const r of rows) { const b = document.createElement('button'); b.className = 'opt'; b.dataset.id = r.id; b.disabled = !!r.off; b.innerHTML = '<i>' + r.icon + '</i><span><b>' + r.name + '</b><small>' + (r.off || r.note) + '</small></span><strong>' + (r.cost < 0 ? '+' + kc(-r.cost) : kc(r.cost)) + '</strong>'; b.onclick = () => { b.blur(); const fn = r.go; closeAsk(); fn(); }; box.append(b); }
  box.classList.toggle('tight', rows.length > 3);   // čtyři a víc typů mostu se musí vejít i na nízký displej
  box.hidden = false; document.body.classList.add('asking');
  const r = S3.rig, px = t => project((t.x + 0.5) * M, groundY(t.x + 0.5, t.y + 0.5), (t.y + 0.5) * M, {}), q = box.getBoundingClientRect(); if (r.w > r.h) r.bring([px(a), px(b)], 215, 80, q.left - 25, r.h - 45); else r.bring([px(a), px(b)], 40, 120, r.w - 40, q.top - 30);   // celá trasa zůstane vedle výběru vidět
}
// o = ověřená trasa; build(id) postaví, done() uklidí náhled. Čísla a dostupnost typů jsou z planBridge.
export function askBridge(o, build, done) {
  const who = o.rail ? 'vlaky' : 'auta', n = o.runs.reduce((s, r) => s + r.len, 0), dry = o.runs.every(r => r.base <= r.low), many = o.runs.length > 1;
  ask('<b>' + (many ? o.runs.length + ' mosty' : 'Most') + '</b> · ' + fields(n) + (dry ? ' vody' : '') + (o.fresh ? '<small>cena i s ' + (o.rail ? 'kolejí' : 'silnicí') + ' na souši</small>' : '') + (o.runs.some(r => r.water.some(t => isWater(t.x, t.y))) ? '<small>' + kindNote((o.runs.find(r => r.kind === 'lift') || o.runs[0]).kind, o.rail) + '</small>' : ''), o.options.filter(q => !q.late).map(q => { const br = bridgeById(q.id); return { id: q.id, icon: br.icon, name: br.name, cost: q.total, note: br.speed < 1 ? who + ' na ' + Math.round(br.speed * 100) + ' % rychlosti' : 'plná rychlost', off: q.late ? 'až od roku ' + br.from : !q.fits ? 'nejvýš ' + fields(br.max) + ', tady je ' + o.len : q.total > state.money ? 'chybí ' + kc(q.total - state.money) : '', go: () => build(q.id) }; }), o.a || o.runs[0].a, o.b || o.runs[0].b, done);
}

// Potvrzení s cenou: bourání (vždy) a dlouhý tah silnice nebo kolejí. o = { title, note, icon, name, cost, info }.
export function askYes(o, plan, go, done) {
  const l = plan.tiles; ask('<b>' + o.title + '</b>' + (o.note ? '<small>' + o.note + '</small>' : ''), [{ id: 'yes', icon: o.icon, name: o.name, cost: o.cost, note: o.info, off: '', go }], l[0], l[l.length - 1], done);
}
// Kanál přes svah: hra nabídne zdymadla a hráč potvrdí cenu (jako u mostu).
export function askLock(plan, build, done) {
  const n = plan.locks, l = plan.tiles; ask('<b>' + (n > 1 ? n + ' zdymadla' : 'Zdymadlo') + '</b> · kanál ' + fields(l.filter(t => t.ok).length) + '<small>Loď v něm vystoupá nebo klesne o jednu výšku, vždy jen jedna naráz.</small>', [{ id: 'lock', icon: '🚪', name: 'Postavit kanál se zdymadl' + (n > 1 ? 'y' : 'em'), cost: plan.cost, note: 'údržba ' + kc(n * lockUpkeep()) + ' měsíčně', off: '', go: build }], l[0], l[l.length - 1], done);
}

// ---------- stavba ----------
// Znovu ověří celou trasu (mezitím se mapa i peníze mohly změnit) a teprve pak postaví všechno najednou. Vrací { ok, msg }.
export function buildSpan(o, id) {
  const br = bridgeById(id), last = o.a ? spanOf(o.mode, planLine(o.mode, lineTiles(o.a, o.b, o.rail))) : spanOfBridge(planBridge(lineTiles(o.runs[0].a, o.runs[0].b), o.rail));
  if (!last || !last.ok) return { ok: false, msg: 'Nic se nepostavilo. ' + (last ? last.msg : 'Trasa se mezitím změnila.') };
  const q = last.options.find(p => p.id === id); if (!q.fits || q.total > state.money) return { ok: false, msg: 'Nic se nepostavilo. ' + (q.fits ? 'Nemáš dost peněz (' + kc(q.total) + ').' : br.name + ' most je sem krátký.') };
  if (!o.a) return { ok: true, msg: buildBridge(last.runs[0], id) };
  const before = state.money, dx = Math.sign(o.b.x - o.a.x), dy = Math.sign(o.b.y - o.a.y), far = (p, q) => (q.x - p.x) * dx + (q.y - p.y) * dy;
  let from = o.a; for (const r of last.runs) { if (far(from, r.a) > 0) commitLine(o.mode, from, r.a); buildBridge(r, id); from = r.b; } if (far(from, o.b) > 0) commitLine(o.mode, from, o.b);   // úsek k mostu, most, úsek za ním
  return { ok: true, msg: 'Postaveno: ' + (last.fresh ? (o.rail ? 'koleje ' : 'silnice ') + fields(last.fresh) + ' a ' : '') + '<b>' + (last.runs.length > 1 ? last.runs.length + '× ' : '') + br.name.toLowerCase() + ' most</b> přes ' + last.runs.map(r => fields(r.len)).join(' a ') + ', celkem ' + (before - state.money) + ' ' + czk() + '.' };
}
