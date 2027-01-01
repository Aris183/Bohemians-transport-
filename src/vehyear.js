// Zisk vozidla po letech do seznamu vozidel (letos a loni, jako v OpenTTD). Simulace, nezná obrazovku.
// Nepovinná pole vozidla: y0 = celkový zisk na začátku běžného roku, yl = zisk za minulý rok. Vozidlo z hry uložené dřív je dostane na Nový rok.
import { state } from './state.js';

export const profitOf = k => (k.earned || 0) - (k.costs || 0);
const yearStart = () => Math.floor(state.day / 360) * 360;
// Volá closeVehicle (outlook.js) po vyúčtování měsíce; day % 360 === 0 = právě skončil rok.
export function closeYear(k, net) { if (state.day % 360) return; const n = k.y0 !== undefined ? net - k.y0 : (k.built || 0) >= state.day - 360 ? net : null; if (n !== null) k.yl = n; k.y0 = net; }
// Zisk letos; null = neví se (starší uložená hra).
export function yearProfit(k) {
  const net = profitOf(k); if (k.y0 !== undefined) return net - k.y0; if ((k.built || 0) >= yearStart()) return net;
  const m = Math.floor(state.day % 360 / 30), l = k.mh || []; return k.m0 !== undefined && l.length >= m ? l.slice(0, m).reduce((a, b) => a + b, 0) + net - k.m0 : null;
}
export const lastProfit = k => (k.yl === undefined ? null : k.yl);
