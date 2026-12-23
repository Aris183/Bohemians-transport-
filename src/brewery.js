// Chmelnice → pivovar → město a vinohrad → město: výroba, texty panelů a umístění na mapě. Čísla (sklady, zalévání) jsou v config.js → BEER.
// Chmelnice pracuje i bez vody; když se do ní vozí voda ze studny, sklidí víc. Pivovar potřebuje chmel a obilí (1 + 1 → 1). Vinohrad má vlastní sklep, víno jde rovnou do města.
import { B, BEER, DAY_TICKS, levelOf, nearOf } from './config.js';
import { state } from './state.js';
import { workOut, WORK } from './power.js';

export const CROP_INDS = ['hopyard', 'brewery', 'vineyard'];
export const fresh = { hopyard: { hops: 0, water: 0, wf: 0, n: 0, mined: 0 }, brewery: { n: 0, hops: 0, grain: 0, beer: 0 }, vineyard: { wine: 0, mined: 0 } };   // údaje nového podniku

export function breweryStep(hasLoadStop) {
  state.inds.hopyard.forEach(m => {
    if (!hasLoadStop(m, B.HOPYARD)) return;
    const k = Math.min(workOut(m), BEER.stock - m.hops); if (k <= 0) return;
    let more = 0; if (m.water > 0) { m.wf += k * BEER.water; more = Math.min(Math.floor(m.wf), m.water, BEER.stock - m.hops - k); m.wf -= more; m.water -= more; if (m.wf > 1) m.wf = 1; }
    m.work = WORK; m.hops += k + more; m.mined += k + more; state.hudDirty = true;
  });
  state.inds.brewery.forEach(p => {
    const k = Math.min(workOut(p), p.hops, p.grain, BEER.stock - p.beer);
    if (k > 0) { p.work = WORK; p.hops -= k; p.grain -= k; p.beer += k; state.hudDirty = true; }
  });
  state.inds.vineyard.forEach(m => {
    if (!hasLoadStop(m, B.VINEYARD)) return;
    const k = Math.min(workOut(m), BEER.stock - m.wine);
    if (k > 0) { m.work = WORK; m.wine += k; m.mined += k; state.hudDirty = true; }
  });
}

// ---- texty panelů ----
const stop = m => ', <b>zastávka</b> smí stát do ' + nearOf(m) + ' polí', day = m => levelOf(m).out * DAY_TICKS, lvl = (n, m) => n + ' (úroveň ' + (m.lv || 1) + ')';
const have = (name, n, from) => '<b>' + name + ':</b> ' + (n > 0 ? '🟢 ' + n + ' ks ve skladu' : '⚪ zatím žádný, vozí se ' + from).replace('Obilí:</b> ⚪ zatím žádný', 'Obilí:</b> ⚪ zatím žádné');
export function breweryInfo(code, o, hasLoadStop) {
  const at = k => state.inds[k].find(l => l.x === o.x && l.y === o.y), full = (n, t) => n + ' ks' + (n >= BEER.stock ? ' (' + t + ')' : '');
  if (code === B.HOPYARD) { const m = at('hopyard'); return { title: lvl('Chmelnice', m), lines: [
    '<b>Pěstuje:</b> chmel, ' + day(m) + ' ks za den' + (m.water > 0 ? ', se zaléváním ' + day(m) * (1 + BEER.water) + ' ks' : '') + stop(m) + (hasLoadStop(m, code) ? '' : '<br><b>Nic neroste:</b> postav nákladní zastávku nebo nádraží u chmelnice.'),
    '<b>Sklad chmele:</b> ' + full(m.hops, 'plný, nepěstuje'),
    '<b>Zalévání (nepovinné):</b> ' + (m.water > 0 ? '🟢 v nádrži ' + m.water + ' / ' + BEER.waterMax + ' ks vody' : '⚪ přivez vodu ze studny a sklidí se o ' + Math.round(BEER.water * 100) + ' % víc'),
    '<b>Kam s chmelem:</b> do pivovaru', '<b>Sklizeno celkem:</b> ' + m.mined + ' ks'] }; }
  if (code === B.BREWERY) { const p = at('brewery'), wait = [p.hops > 0 ? '' : 'chmel', p.grain > 0 ? '' : 'obilí'].filter(Boolean); return { title: lvl('Pivovar', p), lines: [
    '<b>Vaří:</b> z chmele a obilí pivo (1 + 1 → 1), až ' + day(p) + ' ks za den' + stop(p),
    '<b>Právě teď:</b> ' + (wait.length ? 'čeká na ' + wait.join(' a ') : p.beer >= BEER.stock ? 'sklep je plný, odvez pivo' : 'vaří'),
    have('Chmel', p.hops, 'z chmelnice'), have('Obilí', p.grain, 'z farmy'),
    '<b>Pivo k odvozu:</b> ' + full(p.beer, 'plný sklep') + ', vozí se do města'] }; }
  const m = at('vineyard'); return { title: lvl('Vinohrad', m), lines: [
    '<b>Dává:</b> víno, ' + day(m) + ' ks za den' + stop(m) + (hasLoadStop(m, code) ? '' : '<br><b>Nic se nesklízí:</b> postav nákladní zastávku nebo nádraží u vinohradu.'),
    '<b>Ve sklepě:</b> ' + full(m.wine, 'plný'), '<b>Kam s vínem:</b> rovnou do města', '<b>Vyrobeno celkem:</b> ' + m.mined + ' ks'] };
}
// Nákladní zastávka nebo nádraží: co tu je k nabrání a co se sem vozí. near(druh, kód) = podniky v dosahu.
export function breweryStation(near) {
  const h = near('hopyard', B.HOPYARD), b = near('brewery', B.BREWERY), v = near('vineyard', B.VINEYARD);
  return { roles: [h.length && 'nakládka chmele, vykládka vody', b.length && 'vykládka chmele a obilí, nakládka piva', v.length && 'nakládka vína'].filter(Boolean),
    lines: [h.length && '<b>Chmel k nabrání:</b> ' + h.reduce((a, m) => a + m.hops, 0) + ' ks, vody v nádrži ' + h[0].water + ' / ' + BEER.waterMax + ' ks',
      b.length && '<b>Pivovar poblíž:</b> má ' + b[0].hops + ' ks chmele a ' + b[0].grain + ' ks obilí, <b>piva k nabrání ' + b[0].beer + ' ks</b>', v.length && '<b>Víno k nabrání:</b> ' + v.reduce((a, m) => a + m.wine, 0) + ' ks'].filter(Boolean) };
}
