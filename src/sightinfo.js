// Texty panelu pro náměstí, památky a hrady (klepnutí na stavbu) a krátká jména pro hlášky.
import { state } from './state.js';
import { yearOf } from './eras.js';
import { castleRows } from './castles.js';
import { isCastle, sightAt, sightDef } from './sights.js';

const early = s => (sightDef(s).from || 0) > yearOf(state.day, state.startYear);
const townNamed = id => (state.towns.find(t => t.id === id) || {}).name || '';
export const squareTown = (x, y) => state.towns.find(t => (t.sq || []).some(s => x >= s.x && y >= s.y && x < s.x + s.w && y < s.y + s.h)) || null;
export function sightTitle(x, y) { const s = sightAt(x, y); if (!s) return ''; const n = early(s) ? sightDef(s).before || 'Park' : sightDef(s).name; return isCastle(s) || townNamed(s.town) === 'Praha' ? n : n + (s.town ? ' (' + townNamed(s.town) + ')' : ''); }
export function sightInfo(x, y) {
  const s = sightAt(x, y);
  if (!s) { const t = squareTown(x, y); return t ? { title: (t.sq[0].plan === 1 ? 'Náves' : t.name === 'Praha' ? 'Staroměstské náměstí' : 'Náměstí') + (t.name === 'Praha' ? '' : ' (' + t.name + ')'), lines: ['Střed města. <b>Nejde zbourat ani zastavět</b>, zastávku postav na ulici kolem něj.', '<b>Obyvatel města:</b> ' + t.pop.toLocaleString('cs-CZ')] } : null; }
  if (early(s)) return { title: sightTitle(x, y), lines: [(sightDef(s).wait || 'Městský park') + '. <b>Nejde zbourat ani zastavět.</b>'] };
  const q = sightDef(s), lines = [q.text[0].toUpperCase() + q.text.slice(1) + '.'];
  if (isCastle(s)) lines.push(...castleRows(s), '<b>Turistická linka:</b> postav osobní zastávku <b>do 3 polí od hradu</b> (nesmí mít v dosahu domy, nebo se musí hradu dotýkat), druhou ve městě a pusť mezi ně autobus. Jízdné je běžné, turisté jezdí hlavně od dubna do října.');
  else if (s.town) lines.push('<b>Město:</b> ' + townNamed(s.town));
  lines.push('<small>Památka nejde zbourat ani koupit.</small>'); return { title: q.name, lines };
}
