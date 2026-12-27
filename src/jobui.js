// Nabídka zakázek: tlačítko v kabině nákladního auta, okno s nabídkou a rozjetá zakázka. Jen čte stav a předává požadavky do jobs.js.
// Totéž okno se ve 3D otevírá i z mapy (panel auta, menu, tlačítko 📦): bez vybraného auta nejdřív nabídne, kterým autem pojedeš. Co umí mapa, dodá jobHooks (lab/world3d/jobs3d.js).
import { czk } from './currency.js';
import { state } from './state.js';
import { CARGO, TILE_M } from './config.js';
import { FIN_INCOME } from './finance.js';
import { esc } from './hq.js';
import { vehName, modelOf } from './trucks.js';
import { canJob, jobKind, jobRoad, jobSpot, jobOffers, jobTruck, takeJob, dropJob, jobPay, jobLeft, atSpot, placeOf } from './jobs.js';

const RIGHT = 'max(10px,env(safe-area-inset-right))', CSS = `#cab #jbbtn{position:absolute;z-index:2;display:none;flex:none;top:calc(max(10px,env(safe-area-inset-top)) + 50px);right:${RIGHT};height:42px;min-height:0;margin:0;padding:0 12px;border:0;border-radius:8px;box-shadow:none;color:#fff;background:rgba(40,84,140,.9);font:600 15px sans-serif}#cab #jbbtn.go{display:block}
#jblist{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.5)}#jblist>div{width:min(600px,94vw);max-height:95vh;overflow:auto;box-sizing:border-box;padding:10px 14px 12px;border-radius:12px;background:#223226;color:#f2efe2;font:15px/1.35 sans-serif;touch-action:pan-y}
#jblist .hd{display:flex;align-items:center;gap:10px;margin-bottom:8px}#jblist .hd b{flex:1;font-size:17px}#jblist .hd button{flex:none;min-height:0;height:42px;margin:0;padding:0 14px;font-size:15px}
#jblist .job{display:grid;grid-template-columns:1fr auto;gap:1px 12px;width:100%;min-height:58px;margin:0 0 7px;padding:7px 12px;text-align:left;border:1px solid rgba(255,255,255,.18);border-radius:10px;background:rgba(255,255,255,.07);color:#f2efe2;font:14px/1.3 sans-serif;box-shadow:none}#jblist .job b{font-size:16px}#jblist .job .pay{grid-row:1/3;grid-column:2;align-self:center;text-align:right;color:#8df09a;font-weight:700;font-size:18px;white-space:nowrap}#jblist .job .pay small{display:block;color:#e8e4d2;font-weight:400;font-size:12.5px}#jblist .job em{grid-column:1/3;font-style:normal;color:#ffc98a;font-size:13px}#jblist .row{display:flex;gap:8px;flex-wrap:wrap}#jblist .row:empty{display:none}#jblist .row button{flex:1 1 40%;min-height:46px;margin:0;font-size:15px}#jblist p{margin:6px 0;font-size:14px}#jblist .bad{color:#ff9a8a}`;
let k = null, who = null, hooks = null, btn = null, win = null, drive = null, was = false, sig = '';
const kc = n => n.toLocaleString('cs-CZ') + '\u00a0' + czk(), icon = c => (FIN_INCOME.find(q => q[0] === c) || ['', '📦'])[1].split(' ')[0], days = n => Math.abs(n) + (Math.abs(n) === 1 ? ' den' : Math.abs(n) >= 2 && Math.abs(n) <= 4 ? ' dny' : ' dní'), km = d => { const m = d * TILE_M; return m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km'; };
const goods = o => icon(o.c) + ' ' + CARGO[o.c].name + ' ' + o.n + ' ks';

// start = funkce, která hráči předá úplnou kontrolu nad autem (driveui.js)
export function mountJobs(root, start) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); drive = start; btn = document.createElement('button'); btn.id = 'jbbtn'; btn.onclick = () => open(k); win = document.createElement('div'); win.id = 'jblist'; win.addEventListener('pointerdown', e => e.stopPropagation()); root.append(btn); document.body.append(win);
}
const shut = () => { if (win.style.display !== 'flex') return; win.style.display = 'none'; state.paused = was; };
export function openJobs(v) { k = v; sig = ''; }
export function closeJobs() { if (win) shut(); if (btn) btn.classList.remove('go'); k = null; }
// Mapa: { ride(k): sedne do auta (vrací '' nebo důvod, proč ne), show(x, y): ukáže místo }.
export const jobHooks = h => { hooks = h; };
export const openJobWindow = v => open(v || jobTruck());
// Rovnou do auta se zakázkou, v úplné kontrole.
export function enterJob(v) { const e = hooks.ride(v); if (!e) drive(); return e; }
function open(v) { who = v; if (win.style.display !== 'flex') was = state.paused; state.paused = true; win.style.display = 'flex'; draw(); }
const townBy = v => { const p = v.out ? v : v.home; let b = null, bd = 1e9; for (const t of state.towns) { const d = Math.abs(t.x - p.x) + Math.abs(t.y - p.y); if (d < bd) { bd = d; b = t; } } return b ? ' · nejblíž ' + esc(b.name) : ''; };
function draw(err) {
  if (!who) return pickCar(); const k = who, map = !riding(), J = k.job, other = !J && jobTruck(), box = document.createElement('div'); win.replaceChildren(box); box.innerHTML = '<div class="hd"><b>📦 ' + (J ? 'Rozjetá zakázka' : 'Zakázky') + '</b></div>' + (err ? '<p class="bad">' + err + '</p>' : '');
  const add = (t, cls, fn, to = box.firstChild) => { const b = document.createElement('button'); b.innerHTML = t; b.className = cls; b.onclick = fn; to.append(b); return b; };
  if (J) {
    const q = jobPay(J), left = jobLeft(J); box.insertAdjacentHTML('beforeend', '<p><b>' + goods(J) + '</b>: ' + esc(placeOf(J.a)) + ' → ' + esc(placeOf(J.b)) + '</p><p>' + (!jobRoad(k) ? '<span class="bad">Od auta tam nevede silnice.</span> Zavři okno, postav ji a pak se do auta vrať tlačítkem 📦 na mapě. ' : '') + (J.got ? 'Zboží je na autě. Zastav u cíle a chvíli počkej.' : J.due ? 'Zboží je připravené. Zastav u podniku a chvíli počkej, až se naloží.' : 'Podnik zboží připravuje (' + J.have + ' z ' + J.n + ' ks).' + (jobRoad(k) ? ' Můžeš tam už jet.' : '') + ' Termín poběží, až bude hotové.') + '</p><p>' + (!J.due ? 'Na cestu budeš mít ' + days(left) + '.' : left >= 0 ? 'Zbývá ' + days(left) + '.' : '<span class="bad">Zpoždění ' + days(left) + '.</span>') + ' Teď bys dostal <b>' + kc(q.pay) + '</b> z ' + kc(J.pay) + '.' + (J.dmg > 2 ? ' Auto je od naložení poškozené o ' + Math.round(J.dmg) + ' %.' : '') + '</p><p>Zrušení nic nestojí, zboží se vrátí do podniku.</p>');
    const row = document.createElement('div'); row.className = 'row'; box.append(row); if (map) { add('👁 Do auta', 'ok', () => { shut(); const e = enterJob(k); if (e) { open(k); draw(e); } }, row); const p = jobSpot(k); add(J.got ? '📍 Ukázat odběratele' : '📍 Ukázat podnik', '', () => { shut(); hooks.show(p.x, p.y); }, row); } add('Zrušit zakázku', '', () => { dropJob(k); draw(); }, row);
  } else if (other) box.insertAdjacentHTML('beforeend', '<p>Jednu zakázku už má <b>' + vehName(other) + '</b>. Dokonči ji, nebo ji zruš v jeho panelu.</p>');
  else {
    const list = jobOffers(k); if (!list.length) box.insertAdjacentHTML('beforeend', '<p>Teď žádná zakázka není. Nabízejí je podniky, které něco vyrábějí: postav u nich nákladní zastávku. Podnik i odběratel musí být spojené silnicí.</p>'); else if (map) box.insertAdjacentHTML('beforeend', '<p>Pro: <b>' + vehName(k) + '</b>' + (k.out ? '' : ', vyjede z depa') + '</p>');
    for (const o of list) add('<b>' + goods(o) + '</b><span>' + esc(placeOf(o.a)) + ' → ' + esc(placeOf(o.b)) + '</span><span class="pay">' + kc(o.pay) + '<small>' + km(o.d) + ' · ' + days(o.limit) + '</small></span>' + (o.road ? '' : '<em>🚧 Chybí silnice od auta k podniku</em>'), 'job', () => take(k, o, map), box);
    if (list.length) box.insertAdjacentHTML('beforeend', '<p>Vezeš ji sám. Za zpoždění a poškození auta je odměna nižší.</p>'); if (map) add('Jiné auto', '', () => { who = null; draw(); });
  }
  add('Zavřít', 'ok', shut);
}
const riding = () => !!k;
// Převzetí. Z mapy se do auta sedne rovnou; když k podniku nevede silnice, zůstane mapa a ukáže se podnik, aby ji hráč mohl postavit.
function take(v, o, map) {
  if (!v.out) { const e = hooks.out(v); if (e) return draw(e); } const e = takeJob(v, o); if (e) return draw(e); shut(); sig = ''; if (!map) return drive();
  if (!o.road) { hooks.show(o.a.x, o.a.y); return hooks.say('📦 Zakázka převzatá. K podniku chybí silnice: postav ji a pak klepni na tlačítko 📦 vpravo nahoře.'); } const q = enterJob(v); if (q) { open(v); draw(q); }
}
// Kterým autem? Venku i v depu, nejdřív prázdná.
function pickCar() {
  const box = document.createElement('div'), l = state.trucks.filter(jobKind).sort((a, b) => (a.load > 0) - (b.load > 0) || b.out - a.out || a.id - b.id); win.replaceChildren(box); box.innerHTML = '<div class="hd"><b>📦 Zakázky: kterým autem?</b></div>' + (l.length ? '' : '<p>Zakázky vozí nákladní auta a zatím žádné nemáš. Kup ho v depu.</p>');
  const x = document.createElement('button'); x.textContent = 'Zavřít'; x.className = 'ok'; x.onclick = shut; box.firstChild.append(x);
  for (const v of l) { const b = document.createElement('button'); b.className = 'job'; b.innerHTML = '<b>' + vehName(v) + '</b><span>' + (v.out ? v.load > 0 ? 'veze ' + icon(v.cargo) + ' ' + v.load + ' ks' : 'prázdné' : 'v depu') + townBy(v) + '</span><span class="pay"><small>' + esc(modelOf(v).name) + '</small><small>uveze ' + modelOf(v).cap + ' ks</small></span>'; b.onclick = () => { who = v; draw(); }; box.append(b); }
}
// Každý snímek kabiny. Vrací řádek o zakázce do tabulky řízení.
export function jobsFrame() {
  if (!btn || !k) return null; const J = k.job, on = canJob(k) && k.out, s = on + '|' + !!J; if (s !== sig) { sig = s; btn.classList.toggle('go', on); btn.textContent = J ? '📦 Zakázka' : '📦 Zakázky'; } if (!J) return null; const left = jobLeft(J), wait = !J.due, load = !wait && k.drive && !(k.v > 0) && atSpot(k) && J.t >= 0;
  return wait ? 'Podnik chystá ' + icon(J.c) + ' ' + CARGO[J.c].name + ' ' + J.have + '/' + J.n + ' ks' : (load ? '<b class="ok">' + (J.got ? 'Vykládá se' : 'Nakládá se') + '…</b>' : (J.got ? '' : 'Nalož: ') + goods(J).replace(' ks', '')) + ' · ' + (left >= 0 ? days(left) : '<b class="bad">zpoždění ' + days(left) + '</b>') + ' · ' + kc(jobPay(J).pay);
}
// Řádek do panelu vozidla (interface.js).
export const jobLine = v => { const J = v.job, left = jobLeft(J); return '📦 <b>Zakázka:</b> ' + goods(J) + ', ' + esc(placeOf(J.a)) + ' → ' + esc(placeOf(J.b)) + '<br>' + (J.got ? 'Zboží je na autě' : J.due ? 'Zboží čeká v podniku' : 'Podnik zboží chystá') + ', ' + (!J.due ? 'na cestu bude ' + days(left) : left >= 0 ? 'zbývá ' + days(left) : 'zpoždění ' + days(left)) + '. Odveze ho jen hráč: 👁 Z kabiny.'; };

