// Náměstí měst, na kterých smí stát sídlo firmy hráče (2 × 2 pole). Neplatí pro Prahu, pro návsi a pro náměstí s památkou. Po přestěhování se místo vrátí městu.
import { B } from './config.js';
import { state } from './state.js';

const has = (q, code) => { for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) if (state.bld[y][x] === code) return true; return false; };
export const hqOnSquare = q => has(q, B.HQ);
// Kam na náměstí by sídlo sedlo, když hráč klepne na pole (x, y): levý horní roh 2 × 2, nebo null, když tam náměstí není nebo nesmí.
export function firmSquareAt(x, y) {
  for (const t of state.towns) if (t.name !== 'Praha') for (const q of t.sq || []) if (q.plan !== 1 && q.w > 1 && q.h > 1 && x >= q.x && y >= q.y && x < q.x + q.w && y < q.y + q.h) return has(q, B.SIGHT) ? null : { x: Math.min(x, q.x + q.w - 2), y: Math.min(y, q.y + q.h - 2) };
  return null;
}
export const squareFree = q => !!q && [0, 1].every(j => [0, 1].every(i => state.bld[q.y + j][q.x + i] === B.PLAZA));
