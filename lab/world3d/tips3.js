// Nápověda u vybraného nástroje: jedna krátká věta s cenou, celý popis až po klepnutí na ⓘ.
// Nový nástroj = řádek v SHORT; bez něj se ukáže rovnou celý popis (help z build.js).
import { COST } from '../../src/config.js';
import { czk } from '../../src/currency.js';
import { hqCost } from '../../src/hq.js';
import { hint } from './ui.js';
const SHORT = {
  road: ['Táhni prstem', 'road', 'pole'], oneway: ['Táhni <b>ve směru jízdy</b>', 'road', 'pole'], bridge: ['Táhni z <b>břehu na břeh</b>'], tunnel: ['Klepni na svah u paty kopce', 'tunnel', 'pole'],
  stGoods: ['Klepni na silnici <b>do 3 polí od podniku</b>'], stPax: ['Klepni na silnici <b>ve městě</b>'], depot: ['Klepni na trávu <b>vedle silnice</b>'],
  rail: ['Táhni prstem, i za roh', 'rail', 'pole'], railBridge: ['Táhni z <b>břehu na břeh</b>'], railTunnel: ['Klepni na svah u paty kopce', 'railTunnel', 'pole'], railStation: ['Táhni <b>po koleji</b>', 'railStation', 'pole'], railDepot: ['Klepni na trávu <b>vedle koleje</b>'], signal: ['Klepni na kolej. Znovu = opačný směr', 'signal'],
  airport: ['Klepni na rovinu 4×4'], airportBig: ['Klepni na rovinu 8×5'], heliport: ['Klepni na rovinu 2×2'], port: ['Klepni <b>na břeh</b>'], yard: ['Klepni <b>na břeh</b>'], buoy: ['Klepni <b>na vodu</b>', 'buoy'],
  raise: ['Klepni k <b>rohu pole</b>', 'terra', 'roh'], lower: ['Klepni k <b>rohu pole</b>', 'terra', 'roh'], level: ['Táhni obdélník', 'terra', 'roh'], canal: ['Táhni rovně', 'canal', 'pole'], fill: ['Táhni obdélník přes vodu', 'fill', 'pole'], dig: ['Táhni obdélník od břehu do země', 'dig', 'pole'], plant: ['Táhni obdélník přes trávu', 'plant', 'pole'], land: ['Táhni obdélník', 'land', 'pole'], hq: ['Klepni, kam chceš, i na vodu'],
  wire: ['Táhni <b>po trati</b>', 'wire', 'pole'], mag: ['Táhni <b>rovně</b>, i po koleji nebo nádraží', 'mag', 'pole'], pline: ['Táhni <b>od elektrárny k podniku</b>', 'pline', 'pole'], subst: ['Klepni <b>ke koleji s trolejí</b>', 'subst'], wind: ['Klepni na trávu, nejlépe <b>na kopec</b>', 'wind'], solar: ['Klepni na rovinu 3×3', 'solar'], store: ['Klepni <b>k elektrárně</b>', 'store'], exportSub: ['Klepni <b>u okraje mapy</b>', 'exportSub'], tower: ['Klepni na trávu <b>ve městě</b>', 'tower'],
  bulldoze: ['Klepni na stavbu, nebo táhni přes silnice, koleje a les'],
};
export const shortTip = key => { const t = SHORT[key]; return t ? t[0] + (key === 'hq' ? ' · ' + (hqCost() ? hqCost().toLocaleString('cs-CZ') + ' ' + czk() : 'zdarma') : t[1] ? ' · ' + COST[t[1]].toLocaleString('cs-CZ') + ' ' + czk() + (t[2] ? ' za ' + t[2] : '') : '') : ''; };
export function toolTip(t) {
  const s = shortTip(t.key); if (!s) { hint(t.help(), 7); return; } hint(s, 7);
  const b = document.createElement('button'); b.className = 'i'; b.textContent = 'ⓘ'; b.setAttribute('aria-label', 'Jak na to: ' + t.name); b.onclick = e => { e.stopPropagation(); hint(t.help(), 20); }; document.getElementById('hint').append(b);
}
