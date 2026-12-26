// Pískovna: těžba písku, jáma, která roste a zatápí se, a dokupování sousedních pozemků. Čísla jsou v config.js → SAND. Nezná obrazovku (3D podoba: lab/world3d/sandpit3d.js).
// Záznam m = { x, y, lv, sand: ve skladu, mined: celkem, sf: zbytek po zaokrouhlení, warn: která zpráva o zásobě už padla, cells: [{ x, y, res: zbývá v ložisku, dug: vytěženo tady }] }.
// První ložisko je sama pískovna (3 × 3), další jsou dokoupené pozemky 3 × 3 v téže mřížce. Všechna jejich pole mají B.SANDPIT a org ukazuje na pískovnu,
// takže na nich nic jiného nevznikne a klepnutí otevře panel pískovny. Jáma nikdy nepřesáhne koupená pole. Jezero není T.WATER: lodě, mosty ani přístavy se ho netýkají.
import { B, DAY_TICKS, IND_MIN_DIST, INDUSTRY_COUNTS, mapSide, N, NY, SAND, T, levelOf, nearOf, priceOf } from './config.js';
import { reserved } from './zones.js';
import { state, notify } from './state.js';
import { inMap, setBuilding } from './world.js';
import { yearOf } from './eras.js';
import { workOut, WORK } from './power.js';
import { bareTile, terrace } from './sights.js';
import { keptFree, SUCHDOL } from './suchdol.js';

const S = 3, num = n => Math.round(n).toLocaleString('cs-CZ');
export const freshPit = (x, y) => ({ x, y, lv: 1, sand: 0, mined: 0, sf: 0, warn: 0, cells: [{ x, y, res: SAND.first, dug: 0 }] });
export const pitOf = o => (state.inds.sandpit || []).find(m => m.x === o.x && m.y === o.y);
export const pitAt = (x, y) => { const o = state.bld[y] && state.bld[y][x] === B.SANDPIT && state.org[y][x]; return o ? pitOf(o) : null; };
export const reserveOf = m => m.cells.reduce((a, c) => a + c.res, 0);
const live = m => m.cells.filter(c => c.res > 0).length;
export const paceOf = m => { const n = live(m); return n ? 1 + SAND.more * (n - 1) : SAND.tail; };   // násobek těžby podle počtu nevyčerpaných ložisek

// ---------- podoba jámy ----------
export const stepOf = c => { let n = 0; while (n + 1 < SAND.steps.length && c.dug >= SAND.steps[n + 1]) n++; return n; };   // 0 až 6, po kolika se jáma zvětšuje
export const STAGES = ['písčitá plocha', 'tůň', 'jezírko', 'jezero s pláží'];
export const stageOf = c => Math.ceil(stepOf(c) / 2);
// Čím se těží: 0 = lopatami, 1 = parním rypadlem a korečkovým bagrem, 2 = plovoucím sacím bagrem. Roky jsou odhad kvůli hře, pro jednotlivé pískovny se lišily.
export const sandEra = (y = yearOf(state.day, state.startYear)) => y < SAND.digger ? 0 : y < SAND.suction ? 1 : 2;
// Ložisko, na kterém plave bagr (nejvýš jeden na pískovnu): nejnovější dost velká voda, kde ještě něco zbývá, jinak největší. −1 = zatím žádný.
export function boatCell(m) {
  let best = -1; m.cells.forEach((c, i) => { if (stepOf(c) < SAND.boat) return; const b = m.cells[best]; if (!b || (c.res > 0) >= (b.res > 0)) best = i; }); return best;
}

// ---------- těžba ----------
export function sandStep(hasLoadStop) {
  (state.inds.sandpit || []).forEach(m => {
    if (!hasLoadStop(m, B.SANDPIT)) return;
    const room = SAND.stock - m.sand; if (room <= 0) return;
    m.sf += workOut(m) * paceOf(m); const k = Math.min(Math.floor(m.sf + 1e-6), room); m.sf = Math.min(1, m.sf - k); if (k <= 0) return;
    const was = Math.max(...m.cells.map(stageOf));
    for (let i = 0; i < k; i++) {   // nejdřív z ložiska, kterého zbývá největší díl: nově koupený pozemek se tak začne otevírat hned
      let c = null; for (const q of m.cells) if (q.res > 0 && (!c || q.res / capOf(m, q) > c.res / capOf(m, c))) c = q; if (!c) break; c.res--; c.dug++;
    }
    m.work = WORK; m.sand += k; m.mined += k; state.hudDirty = true;
    const now = Math.max(...m.cells.map(stageOf)); if (now > was && now > 1) notify('🏖️ Pískovna: ' + (now === 2 ? 'z tůně je <b>jezírko</b>' + (boatCell(m) >= 0 ? ' a z vody teď těží plovoucí bagr' : '') : 'jáma už je <b>jezero s pláží</b>') + '.' + go(m));
    tell(m);
  });
}
const capOf = (m, c) => c === m.cells[0] ? SAND.first : SAND.plot;
const go = m => ' <button data-go="' + (m.x + 1) + ',' + (m.y + 1) + '">📍 Ukázat</button>';
const perYear = m => levelOf(m).out * DAY_TICKS * 360 * paceOf(m);
function tell(m) {   // včas před koncem a potom ještě jednou, až ložisko dojde
  const left = reserveOf(m); if (left > 0 && (m.warn || left > perYear(m) * SAND.warn)) return; if (!left && m.warn > 1) return; m.warn = left ? 1 : 2;
  const more = m.cells.length <= SAND.plots ? 'V panelu pískovny můžeš koupit sousední pozemek.' : 'Další pozemky už koupit nejdou.';
  notify(left ? '⚠️ <b>Pískovně dochází písek</b>, plnou těžbou vydrží asi ' + Math.max(1, Math.round(left / perYear(m) * 12)) + ' měsíců. ' + more + go(m)
    : '⚠️ <b>Ložisko pískovny je vytěžené.</b> Dál se jen dočišťuje dno, těžba klesla na ' + Math.round(SAND.tail * 100) + ' %. ' + more + go(m));
}
// Cihelna: písek nahradí kámen kus za kus, nic povinného. Když má kámen i písek zároveň, pracuje o SAND.mix rychleji.
export function brickStep(p, k, max) {
  const sand = p.sand || 0, stone = p.stone, room = max - p.bricks; if (sand > 0 && stone > 0 && k > 0 && room > 0) { p.mf = (p.mf || 0) + k * SAND.mix; const e = Math.floor(p.mf + 1e-6); p.mf -= e; k += e; }
  k = Math.min(k, stone + sand, room); if (k <= 0) return 0; const s = Math.min(sand, Math.max(k - stone, Math.floor(k / 2))); p.sand = sand - s; p.stone = stone - (k - s); p.bricks += k; return k;
}

// ---------- pozemky v okolí ----------
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]], BAND = 0.001;
const WORLD = [[0, -1, 'severovýchod'], [1, 0, 'jihovýchod'], [0, 1, 'jihozápad'], [-1, 0, 'severozápad'], [1, -1, 'východ'], [1, 1, 'jih'], [-1, 1, 'západ'], [-1, -1, 'sever']];   // sever mapy je roh (0, 0)
export const plotCost = m => priceOf(Math.round(SAND.price * Math.pow(SAND.grow, m.cells.length - 1) / 500) * 500);
// Proč pozemek 3 × 3 koupit nejde; '' = jde. Hlídá i svah: dá se srovnat jen to, co nepohne cizí stavbou, cestou ani vodou.
export function plotWhy(m, x, y) {
  let slope = false; const L = state.hgt[m.y][m.x];
  for (let b = y; b < y + S; b++) for (let a = x; a < x + S; a++) {
    if (!inMap(a, b)) return 'je za okrajem mapy'; if (reserved(a, b)) return 'má tam být přehrada'; const c = state.bld[b][a];
    if (state.map[b][a] === T.WATER) return state.bridge[b][a] ? 'je tam voda a most' : 'je tam voda'; if (state.rail[b][a]) return 'vedou tudy koleje'; if (state.road[b][a]) return state.road[b][a] === 2 ? 'vede tudy ulice města' : 'vede tudy silnice';
    if (state.bridge[b][a] || state.tunnel[b][a]) return 'je tam most nebo tunel'; if (state.pline[b][a]) return 'vede tudy elektrické vedení';
    if (c) return c === B.HOUSE ? 'stojí tam dům' : c === B.SIGHT || c === B.PLAZA ? 'je tam památka nebo náves' : c === B.LOAD || c === B.UNLOAD || c === B.PAX ? 'stojí tam zastávka' : 'stojí tam jiná stavba'; if (keptFree(a, b)) return 'to místo si nechává volné město ' + SUCHDOL;
  }
  for (let b = y; b <= y + S; b++) for (let a = x; a <= x + S; a++) if (state.hgt[b][a] !== L) slope = true;
  return slope && !terrace(x, y, S, S, L, SAND.dig) ? 'svah tu nejde srovnat' : '';
}
// Pozemky, které sousedí stranou s některým koupeným: [{ n: číslo, x, y, dir, why, wood: polí lesa }] po směru hodin od severu.
export function plotsAround(m) {
  const own = new Set(m.cells.map(c => c.x + ',' + c.y)), out = new Map();
  m.cells.forEach(c => SIDES.forEach(([i, j]) => { const x = c.x + i * S, y = c.y + j * S, k = x + ',' + y; if (!own.has(k) && !out.has(k)) out.set(k, { x, y }); }));
  const ang = q => { const a = Math.atan2(q.y - m.y, q.x - m.x) + 0.75 * Math.PI; return (a + BAND + 2 * Math.PI) % (2 * Math.PI); };
  return [...out.values()].sort((a, b) => ang(a) - ang(b)).map((q, i) => { const sx = Math.sign(q.x - m.x), sy = Math.sign(q.y - m.y), far = Math.max(Math.abs(q.x - m.x), Math.abs(q.y - m.y)) > S; let wood = 0; for (let b = q.y; b < q.y + S; b++) for (let a = q.x; a < q.x + S; a++) if (inMap(a, b) && state.map[b][a] === T.FOREST) wood++; return { ...q, n: i + 1, dir: WORLD.find(d => d[0] === sx && d[1] === sy)[2] + (far ? ' (dál)' : ''), why: plotWhy(m, q.x, q.y), wood }; });
}
export const canGrow = m => m.cells.length <= SAND.plots;
// Připojí pozemek k pískovně (peníze a hodnocení řeší buildings.js): srovná ho, vykácí a přidá ložisko.
export function addPlot(m, x, y) {
  const L = state.hgt[m.y][m.x]; for (let b = y; b <= y + S; b++) for (let a = x; a <= x + S; a++) if (state.hgt[b][a] !== L) { const run = terrace(x, y, S, S, L, SAND.dig); if (run) run(); }
  for (let b = y; b < y + S; b++) for (let a = x; a < x + S; a++) { state.map[b][a] = T.GRASS; state.stock[b][a] = 0; state.bld[b][a] = B.SANDPIT; state.org[b][a] = { x: m.x, y: m.y }; }
  state.regrow = state.regrow.filter(r => r.x < x || r.y < y || r.x >= x + S || r.y >= y + S); m.cells.push({ x, y, res: SAND.plot, dug: 0 }); m.warn = 0; state.redraw = state.hudDirty = true;
}

// ---------- texty panelů ----------
const HOW = ['Písek se nakládá lopatami a vozí vozíky, z větší vody ho bere korečkový bagr s parním strojem', 'Písek bere parní rypadlo, z vody korečkový bagr', 'Písek saje ze dna plovoucí bagr a potrubím ho tlačí na břeh'];
export function sandInfo(o, hasLoadStop) {
  const m = pitOf(o); if (!m) return null; const left = reserveOf(m), n = m.cells.length - 1, l = live(m), day = levelOf(m).out * DAY_TICKS * paceOf(m), big = Math.max(...m.cells.map(stageOf));
  return { title: 'Pískovna (úroveň ' + (m.lv || 1) + ')', lines: [
    '<b>Těží:</b> písek, ' + num(day) + ' ks za den, <b>zastávka</b> smí stát do ' + nearOf(m) + ' polí od třídičky' + (hasLoadStop(m, B.SANDPIT) ? '' : '<br><b>Netěží se:</b> postav nákladní zastávku nebo nádraží u pískovny.'),
    '<b>Sklad písku:</b> ' + m.sand + ' ks' + (m.sand >= SAND.stock ? ' (plný, netěží se)' : '') + ' · <b>kam s ním:</b> do cihelny',
    '<b>Zbývá v zemi:</b> ' + (left ? num(left) + ' ks, plnou těžbou asi na ' + (left / perYear(m) < 1.5 ? Math.max(1, Math.round(left / perYear(m) * 12)) + ' měsíců' : num(left / perYear(m)) + ' let') : '<b class="neg">nic</b>, dočišťuje se dno a těží se jen ' + Math.round(SAND.tail * 100) + ' %. Kup sousední pozemek.'),
    '<b>Pozemky:</b> ' + (n ? 'pískovna a ' + n + ' dokoupen' + (n > 1 ? 'é' : 'ý') : 'jen původní') + (l > 1 ? ', těží se na ' + l + ' místech najednou (o ' + Math.round((paceOf(m) - 1) * 100) + ' % rychleji)' : ''),
    '<b>Jáma:</b> ' + STAGES[big] + ' · vytěženo celkem ' + num(m.mined) + ' ks', '<small>' + HOW[sandEra()] + '.</small>'] };
}

// ---------- rozmístění na nové mapě ----------
// Až po městech a hradech a s vlastní náhodou, takže zbytek mapy vyjde pro stejné semínko jako dřív. Hledá rovinu u hladiny, borový les a vodu poblíž, cihelnu v dojezdu a volno pro pozemky.
// První pískovna se zkusí vejít do okolí Suchdola nad Lužnicí, jako ve skutečnosti (mimo město, jeho louky, pruh pro trať i místo pro sídlo).
export function generateSandpits(rng, level) {
  state.inds.sandpit = []; const want = Math.max(1, Math.round(SAND.perMap * (INDUSTRY_COUNTS[level] || INDUSTRY_COUNTS.many).k * (mapSide() > 256 ? (256 / mapSide()) ** 0.9 : 1) * N * NY / 4096)), bricks = state.inds.brick, home = state.towns.find(t => t.name === SUCHDOL), pit = state.inds.sandpit;
  const others = [].concat(...Object.values(state.inds)), gapTo = (x, y, l) => l.reduce((d, o) => Math.min(d, Math.max(Math.abs(o.x - x), Math.abs(o.y - y))), 1e9), count = (x, y, r, t) => { let n = 0; for (let b = y - r; b < y + S + r; b++) for (let a = x - r; a < x + S + r; a++) if (inMap(a, b) && state.map[b][a] === t && !state.bld[b][a]) n++; return n; };
  // stupeň přísnosti: 0 = rovina u hladiny a volno kolem, 1 = i o hladinu výš, 2 = srovná se terén, 3 = kamkoli, hlavně ať na mapě je
  const spot = (hard, near) => { let best = null; const tries = near || hard < 3 ? 900 : 4000;
    for (let k = 0; k < tries; k++) {
      const a = rng() * 6.283, r = near ? near.r + 4 + rng() * 15 : 0, x = near ? Math.round(near.x + Math.cos(a) * r) : 2 + Math.floor(rng() * (N - S - 4)), y = near ? Math.round(near.y + Math.sin(a) * r) : 2 + Math.floor(rng() * (NY - S - 4)); if (x < 2 || y < 2 || x > N - S - 2 || y > NY - S - 2) continue;
      let ok = true; const L = state.hgt[y][x], ring = hard > 2 ? 0 : 1; for (let b = y - ring; ok && b < y + S + ring; b++) for (let q = x - ring; q < x + S + ring; q++) if (!bareTile(q, b) || keptFree(q, b)) { ok = false; break; } if (!ok) continue;
      if (hard < 2) { if (L > hard) continue; for (let b = y - 1; ok && b <= y + S + 1; b++) for (let q = x - 1; q <= x + S + 1; q++) if (state.hgt[b][q] !== L) { ok = false; break; } if (!ok) continue; }
      const gap = gapTo(x, y, others.concat(pit)), town = state.towns.reduce((d, t) => Math.min(d, Math.hypot(t.x - x - 1, t.y - y - 1) - t.r), 1e9), sight = state.sights.reduce((d, q) => Math.min(d, Math.max(x - q.x - q.w, q.x - x - S, y - q.y - q.h, q.y - y - S)), 1e9); if (gap < (hard > 2 ? 4 : 6) || town < (hard > 2 ? 2 : 4) || sight < 5) continue;   // u hradů a památek zůstane místo na zastávku
      let run = null, lvl = L; if (hard > 1) { for (const q of [0, 1, 2, L, L - 1, L - 2]) if (q >= 0 && !run && (run = terrace(x - ring, y - ring, S + 2 * ring, S + 2 * ring, q, hard > 2 ? 900 : 200))) lvl = q; if (!run) continue; }
      const m = { x, y, cells: [{ x, y }] }, free = hard > 1 ? 2 : plotsAround(m).filter(q => !q.why).length; if (!hard && free < 2) continue;
      const d = gapTo(x, y, bricks), s = Math.min(10, count(x, y, 4, T.FOREST) * 0.25) + Math.min(5, count(x, y, 5, T.WATER) * 0.5) + free * 1.5 - (d < IND_MIN_DIST ? 6 : 0) - Math.max(0, d - 30) * 0.12 - lvl * 5 - Math.max(0, gapTo(x, y, pit) < 24 ? 5 : 0) + rng() * 2; if (!best || s > best.s) best = { x, y, s, run };
      if (hard > 1 && best && k > 1200) break;
    } return best; };
  for (let i = 0; i < want; i++) {
    const p = i === 0 && home && (spot(0, home) || spot(1, home) || spot(2, home)) || spot(0) || spot(1) || spot(2) || (i ? null : spot(3)); if (!p) break; if (p.run) p.run();
    for (let b = p.y - 1; b <= p.y + S; b++) for (let a = p.x - 1; a <= p.x + S; a++) if (state.map[b][a] === T.FOREST) { state.map[b][a] = T.GRASS; state.stock[b][a] = 0; }   // proužek na zastávky
    setBuilding(p.x, p.y, B.SANDPIT); pit.push(freshPit(p.x, p.y));
  }
}
