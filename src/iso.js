// Přepočet pole mapy na bod na obrazovce (izometrie).
import { TW, TH } from './config.js';

// Horní vrchol pole (x, y).
export const tileTop = (x, y) => ({ sx: (x - y) * TW / 2, sy: (x + y) * TH / 2 });
// Střed budovy 2×2 s levým horním rohem (x, y).
export const blockCenter = (x, y) => ({ sx: (x - y) * TW / 2, sy: (x + y) * TH / 2 + TH });
