// Zbouraná a brzy poblíž znovu postavená zastávka: nová převezme její jméno i místo v trasách, jako v OpenTTD. Simulace, nezná obrazovku.
// Zbourané si pamatuje firma (state.firm.gone = [{ id, name, x, y, w, h, day, type }]), po HEIR.days dnech se na ně zapomene.
import { state } from './state.js';
import { stW, stH } from './world.js';

export const HEIR = { days: 180, tiles: 6 };   // do kolika dnů a kolik volných polí od zbourané
const typeOf = s => s.heli ? 'heli' : s.air ? 'air' : s.port ? 'port' : s.rail ? 'rail' : s.kind === 'pax' ? 'pax' : 'load';
const list = () => { const f = state.firm; if (!f) return []; return f.gone = (f.gone || []).filter(q => state.day - q.day <= HEIR.days); };
export function rememberStop(st) { if (st.co) return; const l = list(); if (!state.firm) return; const b = box(st); l.push({ id: st.id, name: st.name, ...b, day: state.day, type: typeOf(st) }); if (l.length > 30) l.shift(); }
const box = s => ({ x: s.x, y: s.y, w: stW(s), h: stH(s) });
const gap = (a, b) => Math.max(a.x - b.x - b.w, b.x - a.x - a.w, a.y - b.y - b.h, b.y - a.y - a.h, -1) + 0;   // volných polí mezi nimi, −1 = překrývají se
// Po které zbourané zastávce nová st dědí (nejbližší téhož druhu), nebo null. Jméno převezme rovnou.
export function inherit(st) {
  if (st.co || state.asCo) return null;
  const b = box(st), q = list().filter(o => o.type === typeOf(st) && gap(o, b) <= HEIR.tiles).sort((a, c) => gap(a, b) - gap(c, b) || c.day - a.day)[0]; if (!q) return null;
  state.firm.gone = state.firm.gone.filter(o => o !== q); if (!state.stations.some(s => s !== st && s.name === q.name)) st.name = q.name; return q;
}
