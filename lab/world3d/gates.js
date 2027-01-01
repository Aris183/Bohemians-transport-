// Výjezd z depa a návrat do něj: vozidlo vyjíždí vraty pozvolna. Co je za rovinou vrat, se nekreslí (vrcholy se zploští dovnitř budovy, hlídá to grafický čip), takže nic nečouhá zdmi ani zadní stěnou.
import { InstancedBufferAttribute, DynamicDrawUsage } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { TILE_M, B, isStationBld } from '../../src/config.js';
import { depotDoor, inMap } from '../../src/world.js';
import { roadArms } from './land.js';

const FRONT = 4.6, CUT = 4.3, RUN = 18, NEAR = 2.5;   // m od středu pole: čelo budovy, kde se model ořízne, na jaké dráze se srovná posun; NEAR = pole od depa, kde se to počítá
// Atribut gate = [směr, místo řezu v modelu]: 1 = vidět je přední část (vyjíždí přídí), −1 = zadní (zajíždí přídí), 0 = celé vozidlo.
export const GATE = { head: '\nattribute vec2 gate;', vert: '\nif ( gate.x > 0.5 ) transformed.x = max( transformed.x, gate.y ); else if ( gate.x < - 0.5 ) transformed.x = min( transformed.x, gate.y );' };
export function gateAttribute(geo, cap) { const a = new InstancedBufferAttribute(new Float32Array(cap * 2), 2); a.setUsage(DynamicDrawUsage); geo.setAttribute('gate', a); return a; }
// Vrata domovského depa, když je vozidlo k blízko: { x, z: střed pole v metrech, nx, nz: směr ven }, jinak null.
export function gateOf(k) {
  const h = k.home; if (!h || k.air || k.heli || k.ship || k.boat || Math.abs(k.x - h.x) > NEAR + 6 || Math.abs(k.y - h.y) > NEAR + 6) return null; const d = depotDoor(h.x, h.y);
  return d && { x: (h.x + 0.5) * TILE_M, z: (h.y + 0.5) * TILE_M, nx: d[0], nz: d[1] };
}
// Vůz dlouhý len (m) je delší než hala: o kus, který by čouhal, se u vrat posune dovnitř a po cestě ven se to srovná. V bráně jede středem, ne v pruhu. b = poloha vozu (x, y, z, natočení) od místa o. Kdo jede kolem vrat napříč, toho se posun netýká (al = 0).
export function seatInGate(g, b, o, len, lane) {
  const dx = b[o] - g.x, dz = b[o + 2] - g.z, out = dx * g.nx + dz * g.nz, side = -dx * g.nz + dz * g.nx; if (out < -8 || out > RUN || Math.abs(side) > 5) return;
  const back = Math.max(0, len / 2 - FRONT) * (1 - Math.max(0, out) / RUN) * (1 - Math.abs(side) / 5), t = Math.max(0, Math.min(1, (out - 5) / 8)), mid = lane ? side * (1 - t * t * (3 - 2 * t)) : 0;
  const al = Math.abs(Math.cos(b[o + 3]) * g.nx + Math.sin(b[o + 3]) * g.nz);
  b[o] += (-g.nx * back + g.nz * mid) * al; b[o + 2] += (-g.nz * back - g.nx * mid) * al;
}
// Kde se vůz v poloze (x, z) s natočením yaw ořízne: do o = [směr, místo]. false = je celý uvnitř, nekreslí se.
export function gateCut(g, x, z, yaw, len, o) {
  o[0] = o[1] = 0; const dx = x - g.x, dz = z - g.z, out = dx * g.nx + dz * g.nz, side = -dx * g.nz + dz * g.nx; if (out < -len || out > CUT + len / 2 + 1 || Math.abs(side) > 4.5) return true;
  const a = Math.cos(yaw) * g.nx + Math.sin(yaw) * g.nz; if (Math.abs(a) < 0.3) return true; const c = (CUT - out) / a, s = a > 0 ? 1 : -1; if (s * c >= len / 2) return false; if (s * c > -len / 2 - 0.5) { o[0] = s; o[1] = c; } return true;
}
// Zastávka u cesty: auto zastaví dřív, než by přídí najelo do přístřešku nebo beden na jejím konci, a na místě se i otočí. Posun u hrany pole začíná na nule, takže je příjezd plynulý.
const BAY = 2.7, ROOM = 3.4;   // m od středu pole k místu, kam smí příď; největší posun k silnici
export function bayStop(k, b, len) {
  const x = Math.round(k.x), y = Math.round(k.y), s = Math.min(ROOM, len / 2 - BAY); if (s <= 0 || !inMap(x, y)) return; const w = state.bld[y][x]; if (!isStationBld(w) || w === B.STOP) return;
  const a = roadArms(x, y); if (a.length !== 1) return; const [dx, dy] = a[0], out = Math.max(0, (k.x - x) * dx + (k.y - y) * dy), v = s * Math.max(0, 1 - out * 2); b[0] += dx * v; b[2] += dy * v;
}
