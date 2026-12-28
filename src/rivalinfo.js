// Co hráč uvidí po klepnutí na stavbu soupeře: čí je, kudy firma jezdí a kolik vydělává. Texty do panelu budovy (buildings.js), nic nekreslí.
import { state } from './state.js';
import { CARGO } from './config.js';
import { czk } from './currency.js';
import { yearOf } from './eras.js';
import { inMap } from './world.js';
import { roadOwner, firmRoads, railOwner, firmRails } from './owner.js';
import { firmById, lineName, rivalValue } from './rivals.js';
import { lineOfBus } from './rivalbus.js';
import { capOf, curStop, modelOf, isTrain, locoOf, wagCount } from './trucks.js';
import { HQ } from './hq.js';
import { stopKey } from './rivalcargo.js';
import { rivalHqAt } from './rivalbuild.js';

const kc = n => Math.round(n).toLocaleString('cs-CZ') + ' ' + czk(), plural = (n, a, b, c) => n + ' ' + (n === 1 ? a : n > 1 && n < 5 ? b : c);
// Stavba soupeře s levým horním rohem o, nebo null.
const alien = o => { const s = state.stations.find(q => q.co && q.x === o.x && q.y === o.y), d = !s && state.depots.find(q => q.co && q.x === o.x && q.y === o.y), h = !s && !d && rivalHqAt(o.x, o.y), f = h || firmById((s || d || {}).co); return f ? { f, s, d, h } : null; };
// Firma, které patří budova nebo silnice na poli; null = hráč, město nebo nikdo.
export function rivalAt(x, y) { if (!state.rivals || !inMap(x, y)) return null; const o = state.bld[y][x] && state.org[y][x], a = o && alien(o); return a ? a.f : state.bld[y][x] ? null : firmById(railOwner(x, y) || roadOwner(x, y)); }
export const firmCars = f => f.lines.reduce((n, l) => n + l.cars.length, 0);
const tag = f => '<b>Firma:</b> <i style="display:inline-block;width:.8em;height:.8em;border-radius:50%;vertical-align:-.08em;background:' + f.color + '"></i> ' + f.name;
export const mark = l => (l.kind === 'train' ? '🚂 ' : l.kind === 'truck' ? '🚚 ' : '🚌 ');
const lineRow = l => mark(l) + lineName(l) + ' <small>(' + (l.ready === false ? 'staví se' : (l.kind === 'train' ? plural(l.cars[0].n, 'vagón', 'vagóny', 'vagónů') : l.kind === 'truck' ? plural(l.cars.length, 'auto', 'auta', 'aut') : plural(l.cars.length, 'autobus', 'autobusy', 'autobusů')) + ', minulý měsíc ' + kc(l.profit)) + ')</small>';
// Klepnutí na autobus nebo auto soupeře.
export function busInfo(k) {
  const f = firmById(k.co), l = lineOfBus(k), c = f && l && curStop(k); if (isTrain(k)) return { title: '🚂 ' + locoOf(k).name, lines: f ? [tag(f), l ? '<b>Linka:</b> ' + lineName(l) : 'Linka je zrušená.', '<b>Veze:</b> ' + (k.wagons || []).reduce((n, w) => n + w.load, 0) + ' z ' + capOf(k) + ' kusů, ' + CARGO[k.wagons[0].cargo].name + ' <small>(' + plural(wagCount(k), 'vagón', 'vagóny', 'vagónů') + ')</small>', ...(c ? ['<b>Jede do:</b> ' + c.name] : []), ...(l ? ['<b>Linka minulý měsíc:</b> ' + kc(l.profit || 0)] : [])] : [] };
  return { title: (k.type === 'truck' ? '🚚 ' : '🚌 ') + modelOf(k).name, lines: f ? [tag(f), l ? '<b>Linka:</b> ' + lineName(l) : 'Vrací se do depa.', '<b>Veze:</b> ' + (k.load || 0) + ' z ' + capOf(k) + (k.type === 'truck' ? ' kusů, ' + CARGO[k.cargo].name : ' cestujících'), ...(c && !k.returning ? ['<b>Jede do:</b> ' + c.name] : []), ...(l ? ['<b>Linka minulý měsíc:</b> ' + kc(l.profit || 0)] : [])] : [] };
}
export function rivalInfo(o) {
  const a = state.rivals && alien(o); if (!a) return null; const { f, s, d } = a, all = f.lines.filter(l => !s || (f.stops || {})[stopKey(l, l.a)] === s.id || (f.stops || {})[stopKey(l, l.b)] === s.id), rows = all.length ? all.map(lineRow) : ['Zatím tu nic nejezdí.'];
  if (s) return { title: '🏢 ' + s.name, co: f.id, lines: [tag(f), '<b>Druh:</b> ' + (s.rail ? 'nádraží soupeře, tvoje vlaky' : (s.kind === 'pax' ? 'autobusová' : 'nákladní') + ' zastávka soupeře, tvoje vozidla') + ' sem nesmějí', ...rows] };
  if (d) return { title: d.rail ? '🏢 Železniční depo: ' + f.name : '🏢 Depo: ' + f.name, co: f.id, lines: [tag(f), '<b>Vozidel firmy:</b> ' + firmCars(f), ...rows] };
  const yr = f.hist.reduce((n, v) => n + v, 0);
  return { title: '🏢 ' + f.name, co: f.id, lines: [tag(f) + ' <small>(od roku ' + yearOf(f.founded, state.startYear) + ')</small>', '<b>Sídlo:</b> ' + HQ.names[f.hq.lv - 1].toLowerCase() + ' (' + f.hq.lv + ' z ' + HQ.value.length + ')', '<b>Hodnota firmy:</b> ' + kc(rivalValue(f)), '<b>V pokladně:</b> ' + kc(f.money) + (f.loan ? ' <small>(dluh ' + kc(f.loan) + ')</small>' : ''), '<b>Zisk za poslední rok:</b> <span' + (yr < 0 ? ' class="neg"' : '') + '>' + kc(yr) + '</span>', '<b>Postavila:</b> ' + plural(firmRoads(f.id), 'pole silnice', 'pole silnic', 'polí silnic') + (firmRails(f.id) ? ' a ' + plural(firmRails(f.id), 'pole kolejí', 'pole kolejí', 'polí kolejí') : ''), ...rows, '<small>Podíly ve firmě koupíš v 📊 Přehled → Konkurence.</small>'] };
}
