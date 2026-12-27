// Bubliny s částkami nad místem platby: tytéž záznamy, texty a barvy jako na 2D mapě (state.pops), jen s vlastním časem, takže při zrychlené hře nezmizí dřív, než se dají přečíst.
// Platby na stejném místě krátce po sobě se sečtou do jedné bubliny (+820 Kč · 3×). Najednou je jich nejvýš MAX, nepřekrývají se a neleží pod ovládacími prvky. Na skryté stránce se nic nekreslí ani nehromadí.
// Při jízdě ve vozidle: platby vlastního vozidla uprostřed obrazovky (v kabině je jejich místo za kamerou, zezadu by vyjely přes horní okraj). Cizí platby v kabině ne, zezadu a z volné kamery na svém místě jako nad mapou.
import { czk } from '../../src/currency.js';
import { state } from '../../src/state.js';
import { settings } from '../../src/settings.js';
import { S3, project } from './main.js';
import { covered } from './screen.js';
import { M, groundY } from './land.js';
import { riding, rideMode } from './ride.js';

const MAX = 14, LIFE = 2400, JOIN = 700, NEAR = 1.6, RISE = 34, H = 22;   // počet; doba života a sčítání v ms; sčítání do kolika polí; stoupání a výška řádku v px
const box = document.createElement('div'), P = { x: 0, y: 0, z: 0 }; box.id = 'pops';
let list = [], seen = new WeakSet(), last = 0; const free = [];
export const popInfo = { made: 0, joined: 0, dropped: 0, list: () => list };   // pro testy
const drop = b => { b.e.style.display = 'none'; free.push(b.e); };
const clear = () => { list.forEach(drop); list = []; };
const MONEY = /^(\D*?)([+-])(\d+) K(?:čs?)?$/, kc = n => n.toLocaleString('cs-CZ');
function write(b) { b.e.textContent = b.sum === null ? b.text : b.pre + b.sign + kc(b.sum) + ' ' + czk() + (b.n > 1 ? ' · ' + b.n + '×' : ''); b.w = b.e.offsetWidth; }
const hits = (b, l, t, w) => l < b.l + b.w + 4 && l + w + 4 > b.l && t < b.t + H && t + H > b.t;

const close = () => !!riding() && !state.walk && rideMode() !== 'free', place = b => { if (b.pin) { P.x = S3.rig.w / 2; P.y = S3.rig.h * 0.52; P.z = 0; } else project(b.x, b.y, b.z, P); };
function add(p, t) {
  const k = riding(), pin = close() && Math.hypot(p.x - k.x, p.y - k.y) < 1.5; if (k && !pin && rideMode() === 'cab' && !state.walk) return;
  const m = MONEY.exec(p.text), col = p.color || '#8dff8d', X = (p.x + 0.5) * M, Z = (p.y + 0.5) * M;
  if (m) for (const b of list) if (b.sum !== null && b.sign === m[2] && b.col === col && b.pre === m[1] && b.pin === pin && t - b.at < JOIN && Math.hypot(b.x - X, b.z - Z) < NEAR * M) { b.sum += +m[3]; b.n++; popInfo.joined++; write(b); return; }
  const y = groundY(p.x + 0.5, p.y + 0.5) + (k ? 5 : 8), cam = S3.rig.cam.position; place({ pin, x: X, y, z: Z }); if (!pin && (P.z >= 1 || P.x < 0 || P.x > S3.rig.w || P.y < 0 || P.y > S3.rig.h || Math.hypot(X - cam.x, y - cam.y, Z - cam.z) > (k ? 500 : Math.max(1100, S3.rig.d * 2.6)))) return;
  if (list.length >= MAX) { popInfo.dropped++; return; }
  const e = free.pop() || box.appendChild(document.createElement('div')), b = { e, pin, x: X, y, z: Z, col, at: t, text: p.text, sum: m ? +m[3] : null, sign: m && m[2], pre: m && m[1], n: 1, up: 0, w: 0, l: 0, t: 0, on: true, o: 1 }; e.style.display = ''; e.style.opacity = 1; e.style.visibility = ''; e.style.color = col; write(b);
  const l = P.x - b.w / 2; for (; b.up < 5; b.up++) if (!list.some(q => hits(q, l, P.y - H - b.up * H, b.w))) break; if (b.up > 4) { popInfo.dropped++; drop(b); return; }   // obsazené místo: o řádek výš, nejvýš pět řádků
  b.l = Math.round(l); b.t = Math.round(P.y - H - b.up * H); popInfo.made++; list.push(b);
}
export function popsFrame() {
  const on = settings.pops !== false; if (!on) { if (list.length) clear(); return; }
  const t = performance.now(); if (t - last > 5000) clear(); last = t;   // návrat na skrytou stránku
  for (const p of state.pops) if (!seen.has(p)) { seen.add(p); add(p, t); }
  if (!list.length) return; let gone = false;
  list.forEach((b, i) => {
    const a = (t - b.at) / LIFE; if (a >= 1) { drop(b); b.dead = gone = true; return; }
    if (b.pin && !close()) { drop(b); b.dead = gone = true; return; } place(b); b.l = Math.round(P.x - b.w / 2); b.t = Math.round(P.y - H - b.up * H - a * RISE); let show = P.z < 1 && !covered(b.l, b.t, b.l + b.w, b.t + H); for (let j = 0; show && j < i; j++) if (list[j].on && !list[j].dead && hits(list[j], b.l, b.t, b.w)) show = false;   // po oddálení ustoupí novější
    if (show !== b.on) { b.on = show; b.e.style.visibility = show ? '' : 'hidden'; } const o = Math.round(Math.min(1, (1 - a) * 4) * 10) / 10; if (o !== b.o) b.e.style.opacity = b.o = o; if (show) b.e.style.transform = 'translate(' + b.l + 'px,' + b.t + 'px)';
  });
  if (gone) list = list.filter(b => !b.dead);
}
export function initPops() { document.getElementById('marks').before(box); }
