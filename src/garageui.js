// Garáž: vodorovný pás karet s obrázky aut a lodiček. Obrázek se kreslí ze stejného 3D modelu, který pak jezdí (thumbs.js, klíč C). Ukazuje se v panelu sídla (hqui.js). Pravidla jsou v garage.js, auta v cars.js.
import { czk } from './currency.js';
import { FIRM_COLORS } from './hq.js';
import { inkOn } from './hqart.js';
import { th } from './thumbs.js';
import { ownCars, carsOnSale, ownBoats, boatsOnSale, nextCar, carPrice, buyCar, carPaint, paintCar } from './garage.js';

let paintOf = '', infoOf = '';   // u kterého auta je otevřený výběr barvy a popis
const kc = n => n.toLocaleString('cs-CZ') + ' ' + czk();
export const carKey = c => 'C' + c.id + '.' + (carPaint(c.id) || c.color).slice(1);
// ui = { h, btn, say, refresh, drive: id => vyjede s autem (jen 3D svět), back }
export function showGarage(p, { h, btn, say, refresh, drive, back }) {
  const own = [...ownCars(), ...ownBoats()], next = nextCar(), sale = [...carsOnSale(), ...boatsOnSale()], all = [...own, ...sale.filter(c => !own.includes(c))], top = h('div', '<b>🚗 Garáž</b> <small>' + own.length + '</small>', 'full gtop'), strip = h('div', '', 'gcards'); top.id = 'garage';
  const zp = btn('←', back); zp.setAttribute('aria-label', 'Zpět na firmu'); top.prepend(zp); p.append(top, strip); strip.dataset.s = 'garaz';
  for (const c of all) {   // napřed vlastní, i auto z odměny, které se neprodává
    const have = own.includes(c), i = c.info, card = h('div', th(carKey(c), c.boat ? '🚣' : '🚗') + '<b>' + c.name + '</b><small>' + String(i.made).slice(0, 4).replace(/\D+/, '') + (/^\d/.test(i.made) ? ' · ' : '') + i.kmh + ' km/h</small>', 'gcard' + (have ? ' have' : '')), row = h('div', '', 'grow2'); card.dataset.car = c.id;
    const info = btn('ⓘ', () => { infoOf = infoOf === c.id ? '' : c.id; paintOf = ''; refresh(); }, infoOf === c.id ? 'on' : ''); info.setAttribute('aria-label', 'O voze ' + c.name);
    if (have) {
      const paint = btn('🎨', () => { paintOf = paintOf === c.id ? '' : c.id; infoOf = ''; refresh(); }, paintOf === c.id ? 'on' : ''); paint.setAttribute('aria-label', 'Barva: ' + c.name);
      row.append(btn(c.boat ? '🚣 Vyplout' : '🔑 Vyjet', () => { const e = drive(c.id); if (e) say(e); }, 'ok go'), paint);
    } else { const b = btn('🛒 ' + kc(carPrice(c)), () => { const e = buyCar(c.id); say(e || (c.boat ? '🚣' : '🚗') + ' <b>' + c.name + '</b> je v garáži.'); refresh(); }, 'go'); b.setAttribute('aria-label', 'Koupit ' + c.name); row.append(b); }
    row.append(info); card.appendChild(row); strip.appendChild(card);
  }
  if (next) strip.appendChild(h('div', '<i class="th gq">?</i><b>Další auto</b><small>od roku ' + next.from + '</small>', 'gcard wait'));
  const at = all.find(c => c.id === (paintOf || infoOf)); if (!at) return;
  if (infoOf) { p.appendChild(h('div', '<b>' + at.name + '</b> <small>' + at.info.made + '</small><br><small>' + at.info.text + '</small>', 'full ginf')); return; }
  const now = carPaint(at.id), row = h('div', '', 'full firmg'); row.id = 'carpaint';
  for (const [name, v] of [['původní', null], ...FIRM_COLORS]) { const q = btn((v || null) === now ? '✓' : v ? '' : '↺', () => { paintCar(at.id, v); refresh(); }); q.title = 'Barva: ' + name; q.setAttribute('aria-label', q.title); q.classList.add('fcol'); q.style.background = v || at.color; q.style.color = inkOn(v || at.color); row.appendChild(q); } p.appendChild(row);
}
