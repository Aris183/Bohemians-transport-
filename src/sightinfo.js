// Texty panelu pro náměstí, památky a hrady (klepnutí na stavbu) a krátká jména pro hlášky.
import { state } from './state.js';
import { yearOf } from './eras.js';
import { castleRows } from './castles.js';
import { LIFT, liftKind, liftLine } from './hory.js';
import { firmSquareAt } from './firmplace.js';
import { siteList, sitePhase, SITES } from './sites.js';
import { isCastle, sightAt, sightDef } from './sights.js';

const VIEWS = ['klet', 'sneznik', 'libin', 'stepanka', 'diana', 'praded', 'kravihora', 'petrin', 'snezka', 'minaret', 'reistna', 'jested', 'cernavez', 'vysilac', 'zelena',
  'radnice', 'radnicka', 'gotika', 'hasici', 'tyn', 'orloj', 'hradcany', 'prasna', 'mikulas', 'barbora', 'petrov', 'prazdroj', 'cbradnice', 'bilavez', 'novaradnice', 'valdicka', 'hlaska', 'truba', 'lednice', 'zelenahora', 'mikulov', 'decin', 'kromeriz', 'bazilika', 'karvina', 'mostkostel', 'klatovy', 'kotnov', 'podebrady', 'rendezvous', 'domazlice'];   // odkud je ve 3D výhled (rozhledny3d.js)
const late = s => sightDef(s).to <= yearOf(state.day, state.startYear);   // stavba už ustoupila jiné (hotel → samoobsluha)
const early = s => { const p = sitePhase(s.k); return p === null ? soon(s) : p < 0 && s.k !== 'hradcany'; }, soon = s => (sightDef(s).from || 0) > yearOf(state.day, state.startYear);
const townNamed = id => (state.towns.find(t => t.id === id) || {}).name || '';
export const squareTown = (x, y) => state.towns.find(t => (t.sq || []).some(s => x >= s.x && y >= s.y && x < s.x + s.w && y < s.y + s.h)) || null;
export function sightTitle(x, y) { const s = sightAt(x, y); if (!s) return ''; const n = early(s) ? sightDef(s).before || 'Park' : late(s) ? sightDef(s).after : sightDef(s).name; return isCastle(s) || townNamed(s.town) === 'Praha' ? n : n + (s.town ? ' (' + townNamed(s.town) + ')' : ''); }
export function sightInfo(x, y) {
  const s = sightAt(x, y);
  if (!s) { const t = squareTown(x, y); return t ? { title: (t.sq[0].plan === 1 ? 'Náves' : t.name === 'Praha' ? 'Staroměstské náměstí' : 'Náměstí') + (t.name === 'Praha' ? '' : ' (' + t.name + ')'), lines: [firmSquareAt(x, y) ? 'Střed města. Zbourat nejde, ale smí tu stát <b>🏢 sídlo tvé firmy</b>. Zastávku postav na ulici kolem něj.' : 'Střed města. <b>Nejde zbourat ani zastavět</b>, zastávku postav na ulici kolem něj.', '<b>Obyvatel města:</b> ' + t.pop.toLocaleString('cs-CZ'), ...(t.free && yearOf(state.day, state.startYear) < t.free.to ? ['Za domky je volný rovný pruh pro <b>trať a nádraží</b>. Město je do roku ' + t.free.to + ' nezastaví.'] : [])] } : null; }
  const ph = sitePhase(s.k); if (ph !== null && ph >= 0 && ph < 1) return { title: '🏗️ ' + sightDef(s).name + ' (staveniště)', lines: ['Staví se z materiálu, který sem přivezeš.', '<b>Dovezeno:</b> ' + siteList(s.k) + '.', 'Vykládej na obyčejné zastávce ve městě <b>' + SITES[s.k].town + '</b>. <small>Úkol najdeš pod 📖.</small>'] };
  if (early(s)) return { title: sightTitle(x, y), lines: [(sightDef(s).wait || 'Městský park') + '. <b>Nejde zbourat ani zastavět.</b>'] };
  if (late(s)) return { title: sightTitle(x, y), lines: [sightDef(s).then + '. <b>Nejde zbourat.</b>'] };
  const q = sightDef(s), lines = [q.text[0].toUpperCase() + q.text.slice(1) + '.'];
  if (isCastle(s)) lines.push(...castleRows(s), '<b>Turistická linka:</b> postav osobní zastávku <b>do 3 polí od ' + (q.resort ? 'střediska' : 'hradu') + '</b> (nesmí mít v dosahu domy, nebo se musí ' + (q.resort ? 'střediska' : 'hradu') + ' dotýkat), druhou ve městě a pusť mezi ně autobus. Jízdné je běžné, turisté jezdí hlavně od dubna do října.');
  else if (s.town) lines.push('<b>Město:</b> ' + townNamed(s.town));
  if (s.k === 'pec' || s.k === 'snezka') { const k = liftLine() && liftKind(yearOf(state.day, state.startYear)); lines.push(k === 'chair' || k === 'cabin' ? '<button class="ok" data-lift="' + (s.k === 'pec' ? 'nahoru' : 'dolu') + '">🚡 Svézt se ' + (s.k === 'pec' ? 'na vrchol' : 'dolů do Pece') + '</button>' : k === 'none' ? '🚡 Stará lanovka dojezdila, nová se staví do roku ' + LIFT.cabins + '.' : '🚡 Lanovku tu postaví v roce ' + LIFT.from + '.'); }
  const now = yearOf(state.day, state.startYear), hole = q.gap && now >= q.gap[0] && now < q.gap[1]; if (hole) lines.push(q.break + '.'); else if (VIEWS.includes(s.k) && !(s.k === 'praded' && now < 1912) && !(s.k === 'vysilac' && now < 1992)) lines.push('<button class="ok" data-view="' + s.id + '">👁 Rozhlédnout se</button>');
  lines.push('<small>Památka nejde zbourat ani koupit.</small>'); return { title: q.name, lines };
}
