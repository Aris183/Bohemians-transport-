// Stavění ve 3D světě: sloupec nástrojů, tah prstem nebo myší, náhled na terénu s cenou a položení. Pravidla, ceny i hlášky jsou z hry (src/buildings.js), tvar tahu z src/linetool.js jako na 2D mapě.
// Nový nástroj = řádek v TOOLS (tažený po polích: klíč je režim z planLine / commitLine; s potvrzením: place a režim v place.js; ikona podle klíče z src/icons.js).
// Mosty a tunely jsou ve spans.js, rohy terénu v corner.js.
import { czk } from '../../src/currency.js';
import { N, NY, SIZE, COST, DEMOLISH_COST, RATING, REGROW_DAYS, DAY_TICKS, bldH } from '../../src/config.js';
import { state } from '../../src/state.js';
import { stationAtTile, stW, stH, inTile } from '../../src/world.js';
import { commitLine, lineTiles, inspectDemolish, razeInfo, fields, GAP_NOTE } from '../../src/buildings.js';
import { setWay, clearWay, wayAt } from '../../src/oneway.js';
import { dragPlan } from '../../src/linetool.js';
import { commitLevel } from '../../src/terraform.js';
import { lockText, lockedTill, modeHelp } from '../../src/interface.js';
import { toolIcon } from '../../src/icons.js';
import { S3, project } from './main.js';
import { height, hint, refresh } from './ui.js';
import { Tiles } from './tiles.js';
import { focus } from './gridview.js';
import { tapped, vehicleAt, closePanels } from './ops.js';
import { placer, startPlace, endPlace, showReach, note } from './place.js';
import { GOOD, BAD, PALE, initSpans, spanOf, spanOfBridge, drawSpan, clearSpan, askBridge, askLock, askYes, asking, closeAsk, buildSpan } from './spans.js';
import { initCorner, cornerTool, cornerFrame, clearCorner } from './corner.js';
import { M, LEV, groundY, rideY } from './land.js';
import { signalPlan, signalTiles, signalTip, signalGhost, signalCommit, signalBar, signalHelp, closeSignalMenu } from './signals3d.js';
import { toolTip } from './tips3.js';
import { soundForMessage, warm } from '../../src/sound.js';

// Nástroje ve skupinách jako na 2D mapě; položka se jménem group se otevře vedle sloupce. place = staví se náhledem s potvrzením (place.js), ostatní tahem.
export const TOOLS = [
  { group: 'roads', name: 'Silnice', icon: 'road', tools: [
    { key: 'road', name: 'Silnice', help: () => 'Táhni jedním prstem: rovná silnice, ' + COST.road + ' ' + czk() + ' za pole. Tah <b>přes vodu</b> na druhý břeh nabídne most. Dva prsty hýbou mapou a tah zruší.' },
    { key: 'oneway', name: 'Jeden směr', help: () => 'Táhni <b>ve směru jízdy</b>, po trávě i po hotové silnici: oba pruhy povedou tudy, předjíždí se bez čekání. Druhou natáhni <b>vedle zpátky</b> a spojí se ve čtyřproudovou. Klepnutím úsek zase zobousměrníš.' },
    { key: 'bridge', name: 'Most', help: () => 'Táhni od <b>břehu</b> přes vodu nebo údolí na druhou stranu. Po puštění vybereš typ mostu.' },
    { key: 'tunnel', name: 'Tunel', help: () => 'Klepni na <b>rovný svah</b> u paty kopce a výjezd se najde sám, nebo táhni přes kopec. ' + COST.tunnel + ' ' + czk() + ' za pole, modře vidíš trasu. Podjede i silnici, kolej a dům.' },
    { key: 'stGoods', name: 'Nákladní zastávka', place: true, help: () => 'Klepni na <b>rovnou silnici</b> (průjezdná zastávka) nebo <b>vedle ní</b> (zastávka u cesty), nejdál 3 pole od podniku. Velkou zastávku <b>táhni obdélníkem</b>, tahem přes hotové je spojíš.' },
    { key: 'stPax', name: 'Osobní zastávka', place: true, help: () => 'Klepni ve městě na <b>rovnou silnici</b> (průjezdná zastávka) nebo <b>vedle ní</b> (zastávka u cesty). Cestující chodí z domů do 3 polí. Velkou zastávku <b>táhni obdélníkem</b>.' },
    { key: 'depot', name: 'Depo', place: true, help: () => 'Klepni na <b>volnou trávu vedle silnice</b>. Auta a autobusy pak koupíš klepnutím na hotové depo.' },
  ] },
  { group: 'rails', name: 'Železnice', icon: 'rail', tools: [
    { key: 'rail', name: 'Koleje', help: () => 'Táhni jedním prstem rovně, šikmo nebo za roh (vznikne oblouk), k hotové koleji i šikmo a rovně najednou, ' + COST.rail + ' ' + czk() + ' za pole. Tah <b>přes vodu</b> nabídne most, tah z jedné koleje na druhou je spojí. Dva prsty hýbou mapou a tah zruší.' },
    { key: 'railBridge', name: 'Most', help: () => 'Táhni od <b>břehu</b> přes vodu nebo údolí na druhou stranu. Po puštění vybereš typ mostu.' },
    { key: 'railTunnel', name: 'Tunel', help: () => 'Klepni na <b>rovný svah</b> u paty kopce a výjezd se najde sám, nebo táhni přes kopec. ' + COST.railTunnel + ' ' + czk() + ' za pole, modře vidíš trasu. Podjede i silnici, kolej a dům.' },
    { key: 'mag', name: 'Maglev', help: () => modeHelp().mag },
    { key: 'railStation', name: 'Nádraží', help: () => 'Táhni <b>po rovné koleji nebo po trávě</b> tolik polí, jak dlouhé má být nádraží. Obdélníkem vznikne víc kolejí vedle sebe, tahem <b>na dotek hotového nádraží</b> ho zvětšíš. ' + COST.railStation + ' ' + czk() + ' za pole.' },
    { key: 'railDepot', name: 'Žel. depo', place: true, help: () => 'Klepni na <b>volnou trávu vedle koleje</b>. Vlaky pak koupíš klepnutím na hotové depo.' },
    { key: 'signal', name: 'Semafor', help: signalHelp },
  ] },
  { group: 'airsea', name: 'Lety, lodě', icon: 'airport', tools: [['airport', 'Letiště'], ['airportBig', 'Velké letiště'], ['heliport', 'Heliport'], ['port', 'Přístav'], ['yard', 'Loděnice'], ['buoy', 'Bójka']].map(([key, name]) => ({ key, name, place: key !== 'buoy', help: () => modeHelp()[key] })) },
  { group: 'land', name: 'Krajina', icon: 'raise', tools: [
    { key: 'raise', name: 'Zvednout', corner: true, help: () => 'Klepni k <b>rohu pole</b>, který chceš zvednout: ukazatel ho vyznačí. ' + COST.terra + ' ' + czk() + ' za každý změněný roh, okolí se dorovná.' },
    { key: 'lower', name: 'Snížit', corner: true, help: () => 'Klepni k <b>rohu pole</b>, který chceš snížit: ukazatel ho vyznačí. ' + COST.terra + ' ' + czk() + ' za každý změněný roh, okolí se dorovná. U vody se pole snížené na hladinu <b>samo zalije</b> (v náhledu modře).' },
    { key: 'level', name: 'Srovnat', help: () => 'Táhni <b>obdélník</b>: srovná se na výšku pole, kde jsi začal. Tahem <b>z vody</b> ji rozšíříš do země. ' + COST.terra + ' ' + czk() + ' za roh.' },
    { key: 'canal', name: 'Kanál', help: () => 'Táhni <b>rovně</b> po rovině, klidně na kopci: ' + COST.canal + ' ' + czk() + ' za pole. U řeky se s ní spojí sám. <b>Přes svah</b> hra nabídne zdymadlo (' + COST.lock + ' ' + czk() + '). Přes hotový kanál táhni silnici a nabídne se most.' },
    { key: 'fill', name: 'Zasypat vodu', help: () => 'Táhni <b>obdélník</b> přes vodu: vznikne rovná tráva, ' + COST.fill + ' ' + czk() + ' za pole. Pod mostem to nejde.' },
    { key: 'dig', name: 'Rozšířit vodu', help: () => 'Táhni <b>obdélník</b> od břehu do země: pole se vykopou a zalijí, ' + COST.dig + ' ' + czk() + ' za pole. Vyšší břeh se stáhne k hladině, ' + COST.terra + ' ' + czk() + ' za roh.' },
    { key: 'plant', name: 'Vysadit les', help: () => 'Táhni <b>obdélník</b> přes volnou trávu, ' + COST.plant + ' ' + czk() + ' za pole. Les doroste za ' + Math.round(REGROW_DAYS / DAY_TICKS) + ' dní.' },
    { key: 'land', name: 'Koupit pozemek', help: () => 'Táhni <b>obdélník</b>, ' + COST.land + ' ' + czk() + ' za pole. Nepostaví tu město ani soupeř, ty ano. Prodáš ho přes <b>Bourat</b> za polovinu.' },
    { key: 'hq', name: 'Sídlo firmy', place: true, help: () => modeHelp().hq },
  ] },
  { group: 'power', name: 'Energie', icon: 'pline', tools: [
    ...[['wire', 'Trolej'], ['pline', 'Vedení']].map(([key, name]) => ({ key, name, help: () => modeHelp()[key] + (key === 'pline' ? ' <b>Stavby:</b> 🔵 zdroj, 🟢 připojeno, 🟠 ještě ne.' : '') })),
    ...[['subst', 'Měnírna'], ['wind', 'Větrná'], ['solar', 'Solární'], ['store', 'Úložiště'], ['exportSub', 'Hraniční rozvodna']].map(([key, name]) => ({ key, name, place: true, help: () => modeHelp()[key] })),
    { key: 'tower', name: 'Vodojem', help: () => modeHelp().tower },
  ] },
  { key: 'bulldoze', name: 'Bourat', help: () => 'Hra ukáže cenu a zeptá se. Klepni na stavbu, nebo táhni obdélník přes silnice, koleje a les (' + DEMOLISH_COST.forest + ' ' + czk() + '). Budovy tahem nezmizí. <b>Ulici města</b> zbouráš klepnutím nebo rovným tahem po ní (' + DEMOLISH_COST.street + ' ' + czk() + ', hodnocení −' + RATING.street + ' za pole). Dva prsty tah zruší.' },
];
const toolOf = key => TOOLS.flatMap(t => t.tools || t).find(t => t.key === key);
const el = id => document.getElementById(id), kc = v => Math.round(v).toLocaleString('cs-CZ') + ' ' + czk();
const EDGE = 46;   // okraj obrazovky, u kterého se kamera při tahu posouvá (px)
let drag = null, over = null, touch = true, camAt = 0;   // over = pole pod myší bez stisku

// ---------- náhled: pole ležící přesně na terénu ----------
let area = null;
function meshes(scene) {
  area = new Tiles(scene, 0.5, 0.22, 5);
}
export const drawGrid = focus;   // mřížku kreslí materiál krajiny (gridview.js), tady jen kde je prst

// ---------- náhled a cena ----------
// Bourání jednoho pole: zvýrazní se celá stavba, most nebo tunel, který by zmizel.
function target(t, plan) {
  const i = inspectDemolish(t, false), b = state.bld[t.y][t.x], o = state.org[t.y][t.x], s = b && stationAtTile(t.x, t.y); let list = i.run || [t];
  if (b && o && s && s.more) list = [o]; else if (b && o) { const x0 = s ? s.x : o.x, y0 = s ? s.y : o.y, w = s ? stW(s) : SIZE[b], h = s ? stH(s) : bldH(b); list = []; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) list.push({ x, y }); }
  return { ...plan, count: 1, why: i.msg, tiles: list.map(q => ({ x: q.x, y: q.y, ok: plan.ok > 0 })) };
}
// Náhled do světa: pole na terénu, most ve výšce mostovky, tunel pod kopcem, srovnaná plocha v nové výšce.
function drawPlan(plan, span) {
  const skip = drawSpan(plan, span), flat = plan.height * LEV, no = span && !span.ok && !plan.bridge ? new Set(span.bad.map(t => t.x + ',' + t.y)) : null, good = span && span.ok;
  const col = t => t.wet ? '#3f9cf0' : no ? no.has(t.x + ',' + t.y) ? BAD : PALE : t.ok || good ? GOOD : BAD;
  area.show(plan.tiles.filter(t => !skip.has(t.x + ',' + t.y)).map(t => ({ x: t.x, y: t.y, c: col(t), at: t.s ? (X, Z) => inTile(t.s, X - t.x, Z - t.y) * LEV : plan.mode === 'level' ? () => flat : plan.mode === 'wire' ? rideY : undefined })));
}
// Co je u prstu (krátce) a v popisu vlevo (důvod nebo podrobnosti z hry).
function words(plan, span) {
  const st = plan.station, q = st || plan.tunnel || plan.terra, why = span && !span.ok ? span.msg : q && !q.ok ? q.msg : plan.msg && !plan.ok ? plan.msg : '';
  if (span && span.ok) return { tip: '<b>od ' + kc(span.min) + '</b> · ' + fields(plan.tiles.length) + '<br>🌉 most přes ' + span.runs.map(r => fields(r.len)).join(' a ') };
  if (why) return { tip: '<em>tady to nejde</em>', bad: true, note: why };
  const bad = plan.count ? 1 - plan.ok : plan.tiles.length - plan.ok, no = plan.why || (plan.poor ? 'nemáš dost peněz' : plan.ok ? fields(bad) + ' nejde' : 'tady to nejde');
  const n = plan.need ? plan.need.length : plan.count ? plan.tiles.length : plan.ok, cost = plan.cost < 0 ? '+' + kc(-plan.cost) : kc(plan.cost), text = plan.ok ? '<b>' + cost + '</b> · ' + fields(n) + (plan.curve ? ' · oblouk' : '') + (plan.hill ? '<br>' + plan.hill : '') + (plan.terra ? '<br>' + (plan.terra.wet ? '🌊 zalije ' + fields(plan.terra.wet.length) + (plan.terra.lost ? '<br><em>zničí cestu nebo koleje: ' + fields(plan.terra.lost) + '</em>' : '') : 'srovnat na výšku ' + plan.height) : '') + (plan.sunk ? '<br><em>zničí cestu nebo koleje: ' + fields(plan.sunk) + '</em>' : '') + (plan.locks ? '<br>🚪 ' + (plan.locks > 1 ? plan.locks + '× ' : '') + 'zdymadlo' : '') + (plan.gap ? '<br><em>nespojí se</em>' : '') + (st && st.ext ? '<br>rozšíří ' + st.ext.name : st && st.apart ? '<br><em>nové nádraží</em>' : '') : '';
  return { tip: text + (bad || plan.steep ? (text ? '<br>' : '') + '<em>' + no + '</em>' : ''), bad: !plan.ok, note: st ? st.info : plan.gap ? GAP_NOTE[plan.mode] : plan.msg || '' };
}
// Délka strany pole na obrazovce pod prstem (jak daleko za roh musí prst ujet, aby vznikl oblouk).
const A = { x: 0, y: 0, z: 0 }, C = { x: 0, y: 0, z: 0 };
function tilePx(t) { const h = groundY(t.x + 0.5, t.y + 0.5); project(t.x * M, h, t.y * M, A); project((t.x + 1) * M, h, t.y * M, C); const a = Math.hypot(C.x - A.x, C.y - A.y); project(t.x * M, h, (t.y + 1) * M, C); return Math.max(1, (a + Math.hypot(C.x - A.x, C.y - A.y)) / 2); }
const laid = m => m === 'oneway' ? 'road' : m;   // jednosměrka se staví jako silnice, jen se jí navíc nastaví směr
function preview(d) {
  if (state.mode === 'signal') { const p = state.line = signalPlan(d), t = el('tip'); area.show(signalTiles(p)); signalGhost(p); drawGrid(d.end); t.innerHTML = signalTip(p); t.className = p.ok ? '' : 'bad'; t.hidden = false; return place(d.px, d.py); }
  let plan = dragPlan(laid(state.mode), d, tilePx(d.end)); if (state.mode === 'bulldoze' && plan.tiles.length === 1) plan = target(d.end, plan);
  state.line = plan; d.span = plan.bridge ? spanOfBridge(plan.bridge) : spanOf(laid(state.mode), plan); drawPlan(plan, d.span); drawGrid(d.end);
  const st = plan.station, w = words(plan, d.span); if (state.mode === 'oneway') w.tip = plan.tiles.length > 1 ? w.tip + '<br>jen ve směru tahu ➜' : wayAt(d.end.x, d.end.y) ? 'klepnutím zase oběma směry' : 'táhni ve směru jízdy'; showReach(st && st.ok ? { ...st.o, w: st.w, h: st.h } : null); note(w.note || '', w.bad); showTip(w.tip, w.bad, d.px, d.py);
}
export function showTip(html, bad, px, py) { const tip = el('tip'); tip.innerHTML = html; tip.className = bad ? 'bad' : ''; tip.hidden = false; place(px, py); }
export const hideTip = () => { el('tip').hidden = true; };
// Cena je nad prstem, u horního okraje vedle něj: nikdy ne pod ním.
function place(px, py) {
  const tip = el('tip'), w = tip.offsetWidth, h = tip.offsetHeight, up = touch ? 62 : 22, r = S3.rig; let x = px - w / 2, y = py - up - h; if (y < 54) { y = Math.max(54, py - h / 2); x = px + up + w > r.w - 4 ? px - up - w : px + up; }
  tip.style.transform = 'translate(' + Math.round(Math.max(4, Math.min(r.w - w - 4, x))) + 'px,' + Math.round(y) + 'px)';
}
function clear() { drag = over = null; showReach(null); note(''); state.line = null; area.show([]); clearSpan(); signalGhost(null); drawGrid(null); el('tip').hidden = true; }

// ---------- tah ----------
const solid = (x, y) => height(x, y) || (state.bridge[y][x] ? Math.max(0, rideY(x + 0.5, y + 0.5) - groundY(x + 0.5, y + 0.5)) : 0);
const tileAt = (px, py, tall) => { const h = S3.rig.pick(px, py, tall ? solid : null); return h && { x: h.x, y: h.y }; };   // při bourání se míří i na zeď a střechu, jinak vždy na zem
const TAP = { bulldoze: 1, tunnel: 1, railTunnel: 1 };   // klepnutí má u nich vlastní význam, tak nesmí vzniknout tah chvěním prstu
function follow() {   // tah dojel na nové pole (posunul se prst, nebo pod ním kamera)
  if (TAP[state.mode] && !drag.far) return; const t = tileAt(drag.px, drag.py); if (t && (t.x !== drag.end.x || t.y !== drag.end.y)) { drag.end = t; preview(drag); }
}
const tool = {
  down(px, py, finger) { clear(); touch = finger; el('hint').className = 'off';   // stará hláška nezakrývá náhled
     if (state.mode === 'signal') closeSignalMenu(); const t = tileAt(px, py, state.mode === 'bulldoze'); if (!t) return; drag = { start: t, end: t, trace: [t], px, py, x0: px, y0: py, far: false }; S3.rig.follow = null; preview(drag); },
  move(px, py) { if (!drag) return; drag.px = px; drag.py = py; if (Math.hypot(px - drag.x0, py - drag.y0) > 10) drag.far = true; follow(); if (drag) place(px, py); },
  up(px, py) {
    if (!drag) return; this.move(px, py); const d = drag, plan = state.line; clear();
    if (state.mode !== 'signal' && d.start.x === d.end.x && d.start.y === d.end.y && vehicleAt(px, py, true)) return tapped(px, py);   // klepnutí na vozidlo otevře jeho panel i s nástrojem
    if (d.span && d.span.ok) return choose(d, plan);   // most: nejdřív výběr
    if (state.mode === 'canal' && plan.locks && !plan.poor) return offerLock(d, plan);
    if (state.mode === 'bulldoze' ? plan.ok : (laid(state.mode) === 'road' || state.mode === 'rail') && !d.span && plan.cost > 0 && plan.ok >= LONG) return confirm(d, plan);
    commit(state.mode, d, plan);
  },
  cancel: clear,
  hover(px, py) { over = { px, py, t: over && over.t, seen: false }; touch = false; },
};
function commit(mode, d, plan) {
  if (d.span) return hint(d.span.msg, 8);   // přes vodu se staví celá trasa, nebo nic
  if (state.sfxQ) state.sfxQ.length = 0; const msg = mode === 'level' ? commitLevel(d.start, d.end) : mode === 'signal' ? signalCommit(plan) : mode === 'oneway' ? commitOneway(d) : commitLine(mode, d.start, d.end, d.corner), t = plan.terra; state.line = null;
  built(plan.tiles.concat(plan.station ? [...plan.station.ladder || [], ...plan.station.old || []] : [], t && t.ok ? t.changes.concat(t.wet || []) : []), t && t.ok || mode === 'fill' || mode === 'dig' || mode === 'canal'); hint(msg, 7); soundOf(msg);
}
// Jednosměrka: klepnutí zruší směr celého úseku, tah položí chybějící silnici a nastaví směr od začátku ke konci.
function commitOneway(d) {
  if (d.start.x === d.end.x && d.start.y === d.end.y) { const n = clearWay(d.end); if (n) S3.world.check(8); return n ? 'Zase obousměrná: ' + fields(n) + '.' : 'Táhni <b>ve směru jízdy</b>, nestačí klepnout.'; }
  const tiles = lineTiles(d.start, d.end, false), msg = commitLine('road', d.start, d.end), n = setWay(tiles); return n > 1 ? (/ za /.test(msg) ? msg + ' ' : '') + '➡️ Jednosměrka: ' + fields(n) + '.' : msg;
}
// Kanál přes svah: zdymadla se postaví až po potvrzení ceny.
function offerLock(d, plan) { const done = () => { clear(); if (S3.rig.tool === waiting) S3.rig.tool = tool; }; drawPlan(plan, null); S3.rig.tool = waiting; hint(''); askLock(plan, () => commit('canal', d, plan), done); }
// Bourání se potvrzuje vždy, silnice a koleje od LONG polí. Náhled zůstane, nic zatím nestojí; po potvrzení se tah ověří znovu.
export const LONG = 10;
function confirm(d, plan) {
  const mode = state.mode, raze = mode === 'bulldoze', done = () => { clear(); if (S3.rig.tool === waiting) S3.rig.tool = tool; }, one = d.start.x === d.end.x && d.start.y === d.end.y ? d.end : null, i = raze ? razeInfo(plan.tiles, one) : null, no = plan.tiles.length - plan.ok, part = plan.poor ? 'Peníze stačí jen na část.' : no > 0 && !one && !raze ? 'Na ' + fields(no) + ' to nejde.' : '';
  drawPlan(plan, null); S3.rig.tool = waiting; hint('');
  askYes(raze ? { title: 'Opravdu zbourat?', note: [i.text, i.warn, part].filter(Boolean).join('<br>'), icon: '💥', name: 'Zbourat', cost: plan.cost, info: plan.cost < 0 ? i.kind === 'land' ? 'dostaneš za pozemek' : 'dostaneš za železo' : 'zaplatíš za bourání' } : { title: (mode === 'oneway' ? 'Jednosměrka' : mode === 'road' ? 'Silnice' : 'Koleje') + ' · ' + fields(plan.ok), note: part, icon: mode === 'rail' ? '🛤️' : '🛣️', name: 'Postavit', cost: plan.cost, info: 'zbude ' + kc(state.money - plan.cost) }, plan, () => commit(mode, d, plan), done);
}
// Výběr typu mostu: náhled zůstane, nic zatím nestojí. Během výběru jeden prst posouvá mapu.
let hold = null;
const waiting = { down(px, py) { hold = [px, py]; }, move(px, py) { if (hold) { S3.rig.pan(...hold, px, py); hold = [px, py]; } }, up() { hold = null; }, cancel() { hold = null; }, hover() { /* vybírá se v panelu */ } };
function choose(d, plan) {
  const o = d.span, done = () => { clear(); if (S3.rig.tool === waiting) S3.rig.tool = tool; }, oneway = state.mode === 'oneway', finish = r => { if (r.ok && oneway) setWay(lineTiles(d.start, d.end, false)); built(plan.tiles); hint(r.msg, r.ok ? 7 : 9); if (r.ok) soundOf(r.msg); }; if (state.sfxQ) state.sfxQ.length = 0;
  drawPlan(plan, o); S3.rig.tool = waiting; hint('');
  askBridge(o, id => finish(buildSpan(o, id)), done);
}
// Po každé stavbě: změněné bloky se postaví hned a rozhraní se srovná. tiles = pole, kterých se stavba týkala.
export function built(tiles, land) {   // land = změnil se terén nebo voda
  const X = tiles.map(t => t.x), Y = tiles.map(t => t.y), low = a => a.reduce((p, q) => Math.min(p, q)), top = a => a.reduce((p, q) => Math.max(p, q));
  if (land) S3.world.land = true; if (land && (low(X) <= 1 || low(Y) <= 1 || top(X) >= N - 2 || top(Y) >= NY - 2)) S3.world.edge();
  S3.world.rebuildNow(low(X), low(Y), top(X), top(Y), 30); S3.moving.scan(); refresh(true);
}
export const soundOf = msg => soundForMessage(msg);   // chyba zabzučí; samotnou stavbu a bourání přehraje soundTick z fronty state.sfxQ

// Každý snímek před krokem kamery: posun u okraje obrazovky a pole pod prstem, když se pohnula kamera; pole pod myší nejvýš jednou za snímek.
export function buildFrame(dt) {
  const r = S3.rig; cornerFrame(); if (r.tool !== tool) return;
  if (drag) {
    const push = (v, max) => v < EDGE ? v / EDGE - 1 : v > max - EDGE ? 1 - (max - v) / EDGE : 0, ex = drag.far ? push(drag.px, r.w) : 0, ey = drag.far ? push(drag.py, r.h) : 0;
    if (ex || ey) { const v = r.gd * 0.8 * dt, c = Math.cos(r.az), s = Math.sin(r.az); r.gx += (c * ey + s * ex) * v; r.gz += (s * ey - c * ex) * v; r.limit(); r.moved++; }
    if (!r.still || camAt !== r.moved) { camAt = r.moved; follow(); }
  } else if (over && !over.seen) { over.seen = true; const t = tileAt(over.px, over.py, state.mode === 'bulldoze'); if (!t) { const o = over; clear(); over = { ...o, t: null }; } else { if (!over.t || over.t.x !== t.x || over.t.y !== t.y) preview({ start: t, end: t, trace: [t], px: over.px, py: over.py }); over.t = t; place(over.px, over.py); if (state.mode !== 'bulldoze') { hideTip(); note(''); } } }
}

// ---------- výběr nástroje ----------
let open = null; export const groupOpen = () => open;   // otevřená skupina nástrojů
export function openGroup(g) {
  open = g; const sub = el('subtools'), G = TOOLS.find(t => t.group === g), two = !!G && G.tools.length > 5; sub.textContent = ''; sub.classList.toggle('two', two); document.body.classList.toggle('wide', two); document.body.classList.toggle('nine', !!G && G.tools.length > 8); document.body.classList.toggle('five', !!G && G.tools.length === 5); sub.hidden = !G; if (G) G.tools.forEach(t => { const b = button(t.key, t.name, toolIcon(t.key)); if (lockText(t.key)) { b.classList.add('lock'); b.dataset.till = lockedTill(t.key); } sub.append(b); }); marks();
}
function marks() { for (const b of document.querySelectorAll('#tools button, #subtools button')) { const on = b.dataset.g ? b.dataset.g === open : b.dataset.k !== undefined && b.dataset.k === state.mode; b.classList.toggle('on', on); b.classList.toggle('has', on && !!b.dataset.g && !!state.mode); b.setAttribute('aria-pressed', on); } }
export function pickTool(key) {
  if (!area) return; closeAsk(); clear(); clearCorner(); endPlace(); if (key) closePanels(); if (key && lockText(key)) { hint(lockText(key), 7); key = null; } const t = toolOf(key); state.mode = key; S3.rig.tool = !key ? null : t && t.corner ? cornerTool : t && !t.place ? tool : placer; marks(); signalBar(key);
  if (!key) return; if (S3.rig.tool === placer) startPlace(key); if (t) { if (document.body.classList.contains('vyuka')) hint(''); else toolTip(t); } refresh(false); if (key === 'bulldoze') warm('raze');
}
function button(key, name, icon) { const b = document.createElement('button'); b.dataset.k = key; b.append(icon || '', name); b.setAttribute('aria-label', name); b.onclick = () => { b.blur(); pickTool(state.mode !== key ? key : null); }; return b; }   // druhé klepnutí nástroj vypne
export function initBuild(scene, fleetPanel) {
  meshes(scene); initSpans(scene); initCorner(scene); const box = el('tools'), pic = t => { const e = document.createElement('i'); e.textContent = t; return e; };
  for (const t of TOOLS) { if (!t.group) { const b = button(t.key, t.name, toolIcon(t.key)); b.addEventListener('click', () => openGroup(null)); box.append(b); continue; }
    const b = document.createElement('button'); b.dataset.g = t.group; b.append(toolIcon(t.icon), t.name); b.onclick = () => { b.blur(); const g = open === t.group ? null : t.group; pickTool(null); closePanels(); openGroup(g); }; box.append(b); }
  const all = document.createElement('button'); all.id = 'all'; all.textContent = '📊'; all.title = 'Konkurence a zprávy'; all.setAttribute('aria-label', 'Konkurence a zprávy'); all.onclick = () => { all.blur(); fleetPanel(); }; el('firmB').after(all); pickTool(null);
  addEventListener('keydown', e => { if (e.key !== 'Escape' || !el('ov').hidden) return; if (asking()) closeAsk(); else if (drag) clear(); else if (state.mode) pickTool(null); else { openGroup(null); closePanels(); } });   // Esc: nejdřív zruší tah, potom nástroj, potom zavře panel
  el('v').addEventListener('pointerleave', () => { if (!drag && over) clear(); });
}
