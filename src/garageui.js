// Panel garáže: sbírka osobních aut, nákup a vyjetí. Ukazuje se v panelu sídla (hqui.js). Pravidla jsou v garage.js, auta v cars.js.
import { czk } from './currency.js';
import { ownCars, carsOnSale, nextCar, carPrice, buyCar } from './garage.js';

const kc = n => n.toLocaleString('cs-CZ') + ' ' + czk();
// ui = { h, btn, say, refresh, drive: id => vyjede s autem (jen 3D svět), back }
export function showGarage(p, { h, btn, say, refresh, drive, back }) {
  const own = ownCars(), next = nextCar(), t = h('div', '<b>🚗 Garáž</b> <small>(' + own.length + ' z ' + carsOnSale().length + ')</small><br><small>Auta jen pro zábavu: nic nevydělávají, provoz neplatíš a rozbité ti v garáži opraví. Když jdeš pěšky, přivoláš si je tlačítkem 🚗.</small>', 'full'); t.id = 'garage'; p.appendChild(t);
  for (const c of carsOnSale()) {
    const have = own.includes(c), i = c.info; p.appendChild(h('div', '<b>' + c.name + '</b> <small>' + i.made + ', ' + i.kmh + ' km/h</small><br><small>' + i.text + '</small>', 'full'));
    p.appendChild(have ? btn('🔑 Vyjet od sídla', () => { const e = drive(c.id); if (e) say(e); }, 'ok wide') : btn('🛒 Koupit (' + kc(carPrice(c)) + ')', () => { const e = buyCar(c.id); say(e || '🚗 <b>' + c.name + '</b> stojí v garáži.'); refresh(); }, 'wide'));
  }
  if (next) p.appendChild(h('div', '<small>Další auto do sbírky přijde v roce ' + next.from + '.</small>', 'full'));
  p.appendChild(btn('← Zpět na firmu', back));
}
