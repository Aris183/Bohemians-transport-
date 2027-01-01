// Lednicko-valtický areál na velké skutečné mapě: tři rybníky a drobné stavby mezi Lednicí a Valticemi (zámek Valtice je v hrady.js). Poslední krok nové mapy, staví jen na volné zemi, takže se nic jiného nepohne.
// Podklady: NAVRH-hory-a-nadrazi.md, oddíl E3. Velikosti rybníků jsou odhad.
import { N, NY, T } from './config.js';
import { state } from './state.js';
import { tileAt, onCzechia } from './cesko.js';
import { floorAt } from './hraze.js';
import { bareTile, midLevel, placeSight, spanOf, terrace } from './sights.js';
import { inMap } from './world.js';

export const PONDS = [{ name: 'Nesyt', geo: [48.775, 16.725], w: 6, h: 3 }, { name: 'Hlohovecký rybník', geo: [48.778, 16.76], w: 3, h: 2 }, { name: 'Mlýnský rybník', geo: [48.783, 16.815], w: 3, h: 2 }];
export const PLACES = [{ k: 'minaret', geo: [48.81, 16.81] }, { k: 'janohrad', geo: [48.81, 16.83] }, { k: 'rendezvous', geo: [48.75, 16.79] }, { k: 'reistna', geo: [48.73, 16.74] }];
// Volná místa kolem bodu od nejbližšího
function near([X, Y], R) { const l = []; for (let y = Y - R; y <= Y + R; y++) for (let x = X - R; x <= X + R; x++) if (inMap(x, y)) l.push([x, y, Math.hypot(x - X, y - Y)]); return l.sort((a, b) => a[2] - b[2]); }
// Rybník leží v nejnižší rovině o hladinu níž než břeh, s dvěma poli volné země kolem, ať se nespojí s řekou a zůstane místo na cestu.
function pond(p) {
  for (const [x, y] of near(tileAt(...p.geo), 13)) {
    let ok = true; for (let b = y - 2; ok && b < y + p.h + 2; b++) for (let a = x - 2; a < x + p.w + 2; a++) if (!bareTile(a, b) || (a >= x - 1 && b >= y - 1 && a <= x + p.w && b <= y + p.h && state.hgt[b][a] > floorAt(a, b) + 1)) { ok = false; break; }
    if (!ok) continue; for (let b = y; b < y + p.h; b++) for (let a = x; a < x + p.w; a++) { if (p.w > 4 && (a === x || a === x + p.w - 1) && b === y) continue; state.map[b][a] = T.WATER; state.stock[b][a] = 0; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) state.hgt[b + j][a + i] = floorAt(a + i, b + j); } return true;
  }
  return false;
}
export function layAreal() {
  if (!onCzechia() || N < 1024 || NY < 1024) return 0; const led = state.sights.find(s => s.k === 'lednice'); let n = 0; for (const p of PONDS) if (pond(p)) n++;
  for (const p of PLACES) {
    const [w, h] = spanOf(p.k, 1); for (const [x, y] of near(tileAt(...p.geo), 10)) {
      let ok = true; for (let b = y - 1; ok && b <= y + h; b++) for (let a = x - 1; a <= x + w; a++) if (!bareTile(a, b)) { ok = false; break; } if (!ok) continue;
      const run = terrace(x, y, w, h, midLevel(x, y, w, h)); if (!run) continue; run(); placeSight(p.k, x, y, 1); if (p.k === 'minaret' && led) led.solo = true; n++; break;   // zámek v Lednici pak minaret u sebe nekreslí
    }
  }
  return n;
}
