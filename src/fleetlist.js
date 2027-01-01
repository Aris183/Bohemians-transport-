// Seznam vozidel jako v OpenTTD: úzké řádky (obrázek, název, jeden údaj), nahoře druh vozidla a jediná volba, podle čeho se řadí a co se ukazuje.
// Do stránky se dávají jen řádky, které jsou právě vidět, takže i několik set vozidel se posouvá plynule. Okno kolem kreslí interface.js.
import { state } from './state.js';
import { czk } from './currency.js';
import { isTrain, isBus, isMail, vehName, modelOf, locoOf, truckAge, isOld } from './trucks.js';
import { parkedOut } from './drive.js';
import { th, keyOf, fillThumbs } from './thumbs.js';
import { profitOf, yearProfit, lastProfit } from './vehyear.js';

export const ROW = 38;   // výška řádku v bodech stránky
export const KINDS = [['all', 'Vše', 'Všechna vozidla', () => true], ['truck', '🚚', 'Nákladní auta', k => !k.ship && !k.air && !k.heli && !isTrain(k) && !isBus(k) && !isMail(k)], ['bus', '🚌', 'Autobusy', k => isBus(k) && !k.air && !k.heli && !k.ship], ['train', '🚂', 'Vlaky', isTrain], ['ship', '🚢', 'Lodě', k => !!k.ship], ['air', '✈️', 'Letadla', k => !!k.air && !k.heli], ['heli', '🚁', 'Vrtulníky', k => !!k.heli], ['mail', '✉️', 'Pošta', isMail]];
const kc = v => (v === null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('cs-CZ') + ' ' + czk()), tone = v => (v > 0 ? 'pos' : v < 0 ? 'neg' : '');
const years = n => n + (n === 1 ? ' rok' : n >= 2 && n <= 4 ? ' roky' : ' let'), money = f => [f, kc, tone], cond = k => (k.ship ? 100 : k.cond ?? 100);
// Údaje: [klíč, název, hodnota vozidla, text, barva, 1 = od nejmenšího]
const METRICS = [['sum', 'Zisk celkem', ...money(profitOf)], ['year', 'Zisk letos', ...money(yearProfit)], ['last', 'Zisk loni', ...money(lastProfit)], ['month', 'Minulý měsíc', ...money(k => k.m1 ?? null)], ['age', 'Stáří', truckAge, years, (v, k) => (isOld(k) ? 'neg' : '')], ['cond', 'Stav', cond, v => Math.round(v) + ' %', v => (v >= 70 ? 'pos' : v >= 40 ? '' : 'neg'), 1]];
// Stojí: v depu, porouchané, vrak nebo odstavené bez řidiče.
export const stands = k => !k.out || k.broken > 0 || !!k.dead || !!k.sink || parkedOut(k);
let kind = 'all', metric = 'sum', rev = false, top = 0, ui = null;

export function sorted(list) {
  const m = METRICS.find(q => q[0] === metric), s = (m[5] ? 1 : -1) * (rev ? -1 : 1), v = new Map(list.map(k => [k, m[2](k)]));
  return list.slice().sort((a, b) => { const x = v.get(a), y = v.get(b); return x === y ? a.id - b.id : x === null ? 1 : y === null ? -1 : (x - y) * s; });
}
function build({ h, btn, open }) {
  const root = h('div', '', 'vlst'), head = h('div', '', 'vhd'), kinds = h('div', '', 'vkd'), sel = h('select'), slot = h('div', '', 'vsw'), box = h('div', '', 'vbx'), sheet = h('div', '', 'vsh'), pool = [];
  METRICS.forEach(([id, name]) => { const o = h('option', name); o.value = id; sel.appendChild(o); }); sel.setAttribute('aria-label', 'Řadit a ukázat'); sel.onchange = () => { metric = sel.value; rev = false; box.scrollTop = 0; ui.again(); };
  const turn = btn('⇅', () => { rev = !rev; box.scrollTop = 0; ui.again(); }); turn.setAttribute('aria-label', 'Obrátit pořadí'); turn.className = 'vic';
  const swap = btn('♻️', () => ui.act()); swap.setAttribute('aria-label', 'Vyměnit stará za nová'); swap.title = 'Vyměnit stará za nová'; swap.className = 'vic'; swap.hidden = true;
  head.append(kinds, sel, turn, swap); box.appendChild(sheet); root.append(head, slot, box); box.addEventListener('scroll', () => { top = box.scrollTop; rows(); }, { passive: true });
  const row = i => { while (pool.length <= i) { const e = h('button', '<i class="vdt"></i><span class="vim"></span><span class="vnm"></span><b class="vvl"></b>', 'vrw'); e.addEventListener('click', () => { if (e.k && state.trucks.includes(e.k)) open(e.k); }); e.q = [...e.children]; sheet.appendChild(e); pool.push(e); } return pool[i]; };
  return { root, kinds, sel, slot, box, sheet, pool, row, btnSwap: swap, list: [], again() {}, act() {}, sig: '' };
}
// Vyplní řádky, které jsou právě vidět.
function rows() {
  const { box, list, pool, row } = ui, m = METRICS.find(q => q[0] === metric), a = Math.max(0, Math.floor(box.scrollTop / ROW) - 2), n = Math.min(list.length - a, Math.ceil((box.clientHeight || 300) / ROW) + 5); let pics = false;
  for (let i = 0; i < Math.max(n, pool.length); i++) {
    const e = i < n ? row(i) : pool[i]; if (i >= n) { e.hidden = true; e.k = null; continue; } const k = list[a + i], [dot, im, nm, val] = e.q, pic = keyOf(k), v = m[2](k), mod = isTrain(k) ? locoOf(k) : modelOf(k), t = vehName(k) + '|' + (mod ? mod.name : '');
    e.hidden = false; e.k = k; e.style.transform = 'translateY(' + (a + i) * ROW + 'px)'; if (e.p !== pic) { e.p = pic; im.innerHTML = th(pic, ''); pics = true; } if (e.t !== t) { e.t = t; nm.innerHTML = vehName(k) + (mod ? ' <small>' + mod.name + '</small>' : ''); }
    const s = m[3](v, k); if (val.textContent !== s) val.textContent = s; val.className = 'vvl ' + m[4](v, k); dot.classList.toggle('on', stands(k)); e.setAttribute('aria-label', nm.textContent + ', ' + m[1] + ' ' + s + (stands(k) ? ', stojí' : ''));
  }
  if (pics) fillThumbs(ui.sheet);
}
// ui0 = { h, btn, open(vozidlo), again() = překreslit, swap() = rozpis výměny, swapBox = prvek rozpisu nebo null, old = kolik jich jde vyměnit nebo se vyměňuje }
export function drawFleetList(p, ui0) {
  if (!ui) ui = build(ui0); const { root } = ui, fresh = root.parentNode !== p; ui.again = ui0.again; ui.act = ui0.swap; if (fresh) p.appendChild(root);
  const all = state.trucks.filter(k => !k.fun && !k.co), have = KINDS.map(q => all.filter(q[3]).length); if (kind !== 'all' && !have[KINDS.findIndex(q => q[0] === kind)]) kind = 'all';
  const sig = have.join() + kind; if (ui.sig !== sig) { ui.sig = sig; const x = ui.kinds.scrollLeft; ui.kinds.replaceChildren(...KINDS.filter((q, i) => !i || have[i]).map(q => { const n = have[KINDS.indexOf(q)], b = ui0.btn(q[1] + ' <small>' + n + '</small>', () => { kind = q[0]; ui.box.scrollTop = 0; ui0.again(); }); b.className = q[0] === kind ? 'on' : ''; b.setAttribute('aria-label', q[2] + ': ' + n); b.dataset.k = q[0]; return b; })); ui.kinds.scrollLeft = x; }
  if (ui.sel.value !== metric) ui.sel.value = metric; ui.list = sorted(all.filter(KINDS.find(q => q[0] === kind)[3])); ui.sheet.style.height = ui.list.length * ROW + 'px'; ui.box.classList.toggle('none', !ui.list.length);
  if (!ui.list.length) ui.box.dataset.t = 'Zatím žádné vozidlo. Kup ho v depu.'; ui.btnSwap.hidden = !ui0.old; ui.slot.replaceChildren(...(ui0.swapBox ? [ui0.swapBox] : [])); p.style.display = 'flex'; if (fresh) ui.box.scrollTop = top; rows();
}
export const fleetOf = () => state.trucks.filter(k => !k.fun && !k.co && KINDS.find(q => q[0] === kind)[3](k)), shownFleet = () => (ui ? ui.list : []);   // vozidla vybraného druhu; seřazený seznam (pro testy)
