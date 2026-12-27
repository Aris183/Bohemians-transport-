// Panel garáže: sbírka osobních aut, nákup a vyjetí. Ukazuje se v panelu sídla (hqui.js). Pravidla jsou v garage.js, auta v cars.js.
import { czk } from './currency.js';
import { FIRM_COLORS } from './hq.js';
import { inkOn } from './hqart.js';
import { ownCars, carsOnSale, ownBoats, boatsOnSale, nextCar, carPrice, buyCar, carPaint, paintCar } from './garage.js';

let paintOf = '';   // u kterého auta je otevřený výběr barvy
const kc = n => n.toLocaleString('cs-CZ') + ' ' + czk();
// ui = { h, btn, say, refresh, drive: id => vyjede s autem (jen 3D svět), back }
export function showGarage(p, { h, btn, say, refresh, drive, back }) {
  const own = [...ownCars(), ...ownBoats()], next = nextCar(), t = h('div', '<b>🚗 Garáž</b> <small>(' + own.length + ')</small><br><small>Auta a loďky jen pro zábavu: nic nevydělávají, provoz neplatíš a rozbité ti v garáži opraví. Když jdeš pěšky, přivoláš si je tlačítkem 🚗, loďku na břehu nebo ve vodě.</small>', 'full'); t.id = 'garage'; p.appendChild(t);
  for (const c of [...own.filter(q => !carsOnSale().includes(q)), ...carsOnSale(), ...boatsOnSale()]) {   // i auto z odměny, které se neprodává
    const have = own.includes(c), i = c.info; p.appendChild(h('div', '<b>' + (c.boat ? '🚣 ' : '') + c.name + '</b> <small>' + i.made + ', ' + i.kmh + ' km/h</small><br><small>' + i.text + '</small>', 'full'));
    p.appendChild(have ? btn(c.boat ? '🚣 Na nejbližší vodu' : '🔑 Vyjet od sídla', () => { const e = drive(c.id); if (e) say(e); }, 'ok wide') : btn('🛒 Koupit (' + kc(carPrice(c)) + ')', () => { const e = buyCar(c.id); say(e || (c.boat ? '🚣 Máš novou loďku: <b>' + c.name + '</b>. Přivoláš si ji u vody.' : '🚗 <b>' + c.name + '</b> stojí v garáži.')); refresh(); }, 'wide'));
    if (have) {
      const now = carPaint(c.id), b = btn('🎨 Barva', () => { paintOf = paintOf === c.id ? '' : c.id; refresh(); }, 'wide'); p.appendChild(b); if (paintOf !== c.id) continue;
      const row = h('div', '', 'full firmg'); row.id = 'carpaint'; for (const [name, v] of [['původní', null], ...FIRM_COLORS]) { const q = btn((v || null) === now ? '✓' : v ? '' : '↺', () => { paintCar(c.id, v); refresh(); }); q.title = 'Barva: ' + name; q.setAttribute('aria-label', q.title); q.classList.add('fcol'); q.style.background = v || c.color; q.style.color = inkOn(v || c.color); row.appendChild(q); } p.appendChild(row);
    }
  }
  if (next) p.appendChild(h('div', '<small>Další auto do sbírky přijde v roce ' + next.from + '.</small>', 'full'));
  p.appendChild(btn('← Zpět na firmu', back));
}
