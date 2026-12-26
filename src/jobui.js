// Nabídka zakázek v kabině nákladního auta: tlačítko, okno s nabídkou a rozjetá zakázka. Jen čte stav a předává požadavky do jobs.js. Stejné ve 2D i ve 3D (vrstva #cab).
import { czk } from './currency.js';
import { state } from './state.js';
import { CARGO, TILE_M } from './config.js';
import { FIN_INCOME } from './finance.js';
import { esc } from './hq.js';
import { vehName } from './trucks.js';
import { canJob, jobOffers, jobTruck, takeJob, dropJob, jobPay, jobLeft, atSpot, placeOf } from './jobs.js';

const RIGHT = 'max(10px,env(safe-area-inset-right))', CSS = `#cab #jbbtn{position:absolute;z-index:2;display:none;flex:none;top:calc(max(10px,env(safe-area-inset-top)) + 50px);right:${RIGHT};height:42px;min-height:0;margin:0;padding:0 12px;border:0;border-radius:8px;box-shadow:none;color:#fff;background:rgba(40,84,140,.9);font:600 15px sans-serif}#cab #jbbtn.go{display:block}
#cab #jblist{position:absolute;inset:0;z-index:6;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.5)}#cab #jblist>div{width:min(600px,94vw);max-height:95vh;overflow:auto;box-sizing:border-box;padding:10px 14px 12px;border-radius:12px;background:#223226;color:#f2efe2;font:15px/1.35 sans-serif;touch-action:pan-y}
#jblist .hd{display:flex;align-items:center;gap:10px;margin-bottom:8px}#jblist .hd b{flex:1;font-size:17px}#cab #jblist .hd button{flex:none;min-height:0;height:42px;margin:0;padding:0 14px;font-size:15px}
#cab #jblist .job{display:grid;grid-template-columns:1fr auto;gap:1px 12px;width:100%;min-height:58px;margin:0 0 7px;padding:7px 12px;text-align:left;border:1px solid rgba(255,255,255,.18);border-radius:10px;background:rgba(255,255,255,.07);color:#f2efe2;font:14px/1.3 sans-serif;box-shadow:none}#jblist .job b{font-size:16px}#jblist .job .pay{grid-row:1/3;grid-column:2;align-self:center;text-align:right;color:#8df09a;font-weight:700;font-size:18px;white-space:nowrap}#jblist .job .pay small{display:block;color:#e8e4d2;font-weight:400;font-size:12.5px}#jblist p{margin:6px 0;font-size:14px}#jblist .bad{color:#ff9a8a}`;
let k = null, btn = null, win = null, drive = null, was = false, sig = '';
const kc = n => n.toLocaleString('cs-CZ') + '\u00a0' + czk(), icon = c => (FIN_INCOME.find(q => q[0] === c) || ['', '📦'])[1].split(' ')[0], days = n => Math.abs(n) + (Math.abs(n) === 1 ? ' den' : Math.abs(n) >= 2 && Math.abs(n) <= 4 ? ' dny' : ' dní'), km = d => { const m = d * TILE_M; return m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km'; };
const goods = o => icon(o.c) + ' ' + CARGO[o.c].name + ' ' + o.n + ' ks';

// start = funkce, která hráči předá úplnou kontrolu nad autem (driveui.js)
export function mountJobs(root, start) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); drive = start; btn = document.createElement('button'); btn.id = 'jbbtn'; btn.onclick = open; win = document.createElement('div'); win.id = 'jblist'; win.addEventListener('pointerdown', e => e.stopPropagation()); root.append(btn, win);
}
const shut = () => { if (win.style.display !== 'flex') return; win.style.display = 'none'; state.paused = was; };
export function openJobs(v) { k = v; sig = ''; }
export function closeJobs() { if (win) shut(); if (btn) btn.classList.remove('go'); k = null; }
function open() { if (!k) return; was = state.paused; state.paused = true; win.style.display = 'flex'; draw(); }
function draw(err) {
  const J = k.job, other = !J && jobTruck(), box = document.createElement('div'); win.replaceChildren(box); box.innerHTML = '<div class="hd"><b>📦 ' + (J ? 'Rozjetá zakázka' : 'Zakázky') + '</b></div>' + (err ? '<p class="bad">' + err + '</p>' : '');
  const add = (t, cls, fn, to = box.firstChild) => { const b = document.createElement('button'); b.innerHTML = t; b.className = cls; b.onclick = fn; to.append(b); return b; };
  if (J) {
    const q = jobPay(J), left = jobLeft(J); box.insertAdjacentHTML('beforeend', '<p><b>' + goods(J) + '</b>: ' + esc(placeOf(J.a)) + ' → ' + esc(placeOf(J.b)) + '</p><p>' + (J.got ? 'Zboží je na autě. Zastav u cíle a chvíli počkej.' : J.due ? 'Zboží je připravené. Zastav u podniku a chvíli počkej, až se naloží.' : 'Podnik zboží připravuje (' + J.have + ' z ' + J.n + ' ks). Můžeš tam už jet. Termín poběží, až bude hotové.') + '</p><p>' + (!J.due ? 'Na cestu budeš mít ' + days(left) + '.' : left >= 0 ? 'Zbývá ' + days(left) + '.' : '<span class="bad">Zpoždění ' + days(left) + '.</span>') + ' Teď bys dostal <b>' + kc(q.pay) + '</b> z ' + kc(J.pay) + '.' + (J.dmg > 2 ? ' Auto je od naložení poškozené o ' + Math.round(J.dmg) + ' %.' : '') + '</p><p>Zrušení nic nestojí, zboží se vrátí do podniku.</p>');
    add('Zrušit zakázku', '', () => { dropJob(k); draw(); });
  } else if (other) box.insertAdjacentHTML('beforeend', '<p>Jednu zakázku už má <b>' + vehName(other) + '</b>. Dokonči ji, nebo ji zruš v jeho panelu.</p>');
  else {
    const list = jobOffers(k); if (!list.length) box.insertAdjacentHTML('beforeend', '<p>Teď žádná zakázka není. Nabízejí je podniky, které něco vyrábějí: postav u nich nákladní zastávku. Podnik i odběratel musí být spojené silnicí.</p>');
    for (const o of list) add('<b>' + goods(o) + '</b><span>' + esc(placeOf(o.a)) + ' → ' + esc(placeOf(o.b)) + '</span><span class="pay">' + kc(o.pay) + '<small>' + km(o.d) + ' · ' + days(o.limit) + '</small></span>', 'job', () => { const e = takeJob(k, o); if (e) return draw(e); shut(); sig = ''; drive(); }, box);
    if (list.length) box.insertAdjacentHTML('beforeend', '<p>Vezeš ji sám. Za zpoždění a poškození auta je odměna nižší.</p>');
  }
  add('Zavřít', 'ok', shut);
}
// Každý snímek kabiny. Vrací řádek o zakázce do tabulky řízení.
export function jobsFrame() {
  if (!btn || !k) return null; const J = k.job, on = canJob(k) && k.out, s = on + '|' + !!J; if (s !== sig) { sig = s; btn.classList.toggle('go', on); btn.textContent = J ? '📦 Zakázka' : '📦 Zakázky'; } if (!J) return null; const left = jobLeft(J), wait = !J.due, load = !wait && k.drive && !(k.v > 0) && atSpot(k) && J.t >= 0;
  return wait ? 'Podnik chystá ' + icon(J.c) + ' ' + CARGO[J.c].name + ' ' + J.have + '/' + J.n + ' ks' : (load ? '<b class="ok">' + (J.got ? 'Vykládá se' : 'Nakládá se') + '…</b>' : (J.got ? '' : 'Nalož: ') + goods(J).replace(' ks', '')) + ' · ' + (left >= 0 ? days(left) : '<b class="bad">zpoždění ' + days(left) + '</b>') + ' · ' + kc(jobPay(J).pay);
}
// Řádek do panelu vozidla (interface.js).
export const jobLine = v => { const J = v.job, left = jobLeft(J); return '📦 <b>Zakázka:</b> ' + goods(J) + ', ' + esc(placeOf(J.a)) + ' → ' + esc(placeOf(J.b)) + '<br>' + (J.got ? 'Zboží je na autě' : J.due ? 'Zboží čeká v podniku' : 'Podnik zboží chystá') + ', ' + (!J.due ? 'na cestu bude ' + days(left) : left >= 0 ? 'zbývá ' + days(left) : 'zpoždění ' + days(left)) + '. Odveze ho jen hráč: 👁 Z kabiny.'; };

