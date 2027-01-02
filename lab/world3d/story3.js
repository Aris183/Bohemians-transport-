// Příběh ve 3D světě: tlačítko 📖, okno s úkoly, úvod a závěr kapitoly a oznámení o splnění. Pravidla a texty jsou v src/story.js, stavby v src/sites.js.
import { czk } from '../../src/currency.js';
import { notify, state } from '../../src/state.js';
import { ACTIVE, CHAPTERS, allTasks, canGoOn, chapter, goOn, gift, GUIDE, MAX_SKIP, activeTasks, chapterEnd, dateText, endDay, endTold, givenDay, placeOf, wayOf, events, firstLook, hasGift, inGame, isDone, isMissed, isSkipped, looked, nextLater, progress, reward, skipTask, storyOn, tellEnd } from '../../src/story.js';
import { storyGame } from '../../src/sites.js';
import { OFFERS, subsOn, bonus, doneLines, fares, later, legs, offers, pairOffer, putOff, subEvents, title, waiting } from '../../src/subsidy.js';
import { currentYear } from '../../src/trucks.js';
import { vehicleById } from '../../src/eras.js';
import { markPlayed } from '../../src/gamelist.js';
import { el, open, close } from './ui.js';
import { view } from './main.js';
import { riding } from './ride.js';
import { hideRoute, showRoute } from './show3d.js';
import { closePanels } from './ops.js';

let noted = '', sig = '', held = false, toastT = 0, tab = '', infos = new Set();   // held = hru zastavil úvod nebo závěr; tab = '' příběh, 'subs' dotace, 'old' splněné; infos = úkoly s rozbalenou nápovědou ⓘ
const TITLE = '📖 Úkoly', num = n => Math.round(n).toLocaleString('cs-CZ'), quote = t => GUIDE + ': „' + t + '“', money = n => num(n) + ' ' + czk();
const button = (text, fn, cls) => { const b = document.createElement('button'); b.textContent = text; if (cls) b.className = cls; b.onclick = () => { b.blur(); fn(); }; return b; };
const go = (title, legs) => { close(); closePanels(); showRoute(title, legs); };
// Termín: od kdy, do kdy a kolik dní zbývá.
const term = (from, to) => { const left = to === null ? null : Math.max(0, Math.ceil(to - state.day)); return '<small class="when' + (left === null ? ' free' : left <= 180 ? ' hurry' : '') + '">📅 ' + (left === null ? 'od ' : '') + dateText(from ?? state.day) + (left === null ? ' · bez termínu' : ' – ' + dateText(to) + ' · zbývá <b>' + num(left) + ' dní</b>') + '</small>'; };
const legText = l => '<div class="leg">' + l.icon + ' <b>' + l.what + '</b>' + (l.need ? ' <i>' + num(l.n) + '/' + num(l.need) + (l.n >= l.need ? ' ✓' : '') + '</i>' : '') + '<span>' + l.a.name + ' → ' + (l.any ? 'třeba ' : '') + l.b.name + ' · ' + l.d + ' polí</span></div>';
const barOf = part => '<i class="bar"><u style="width:' + Math.round(part * 100) + '%"></u></i>';
// Jeden úkol nebo dotace = nízký řádek: vlevo texty, vpravo odměna a tlačítka.
function line(cls, head, html, pay, bs) { const c = document.createElement('div'), t = document.createElement('div'), r = document.createElement('div'); c.className = 'task ' + cls; t.className = 'txt'; t.innerHTML = '<b>' + head + '</b>' + html; r.className = 'act'; if (pay) r.innerHTML = '<em>+' + pay + '</em>'; r.append(...bs); c.append(t, r); return c; }
export const showTask = t => { const l = wayOf(t), p = placeOf(t); return l.length ? go(t.icon + ' ' + t.name, l) : p ? go(t.icon + ' ' + t.name, [{ icon: t.icon, what: '', a: { ...p, name: p.name || t.name } }]) : openStory(); };
function card(t) {
  const done = isDone(t), skip = isSkipped(t), miss = isMissed(t); if (done || skip || miss) return line('done', (done ? '✅ ' : skip ? '⏭️ ' : '⌛ ') + t.name, '<p>' + (skip ? 'Přeskočeno.' : miss ? 'Termín utekl, dostavěli to jiní.' : t.after) + '</p>', '', []);
  const p = progress(t), l = wayOf(t), bs = [], A = t.act && t.act(), open = infos.has(t.id); if (l.length || placeOf(t)) bs.push(button('📍 Ukázat', () => showTask(t)));
  if (A) bs.push(button(A.text + ' ' + czk(), () => { notify(A.run()); openStory(); })); if (t.tip) bs.push(button('ⓘ', () => { open ? infos.delete(t.id) : infos.add(t.id); openStory(true); }, 'dim'));
  const s = button('⏭', () => { if (s.dataset.sure) { skipTask(t); openStory(); } else { s.dataset.sure = 1; s.textContent = 'Přeskočit?'; } }, 'dim'); s.setAttribute('aria-label', 'Přeskočit'); bs.push(s);
  return line('', t.icon + ' ' + t.name + (l.some(q => q.need) ? '' : ' <i>' + num(p.n) + ' z ' + num(p.need) + ' ' + p.unit + '</i>'), '<p>' + (t.why || t.ask()) + (open ? ' ' + t.tip : '') + '</p>' + l.map(q => legText(t.any ? { ...q, what: q.what + ', třeba' } : q)).join('') + barOf(p.part) + term(givenDay(t), endDay(t)), money(reward(t)), bs);
}
// Dotace na skutečné tratě a malá nabídka spojit dvě města (src/subsidy.js)
const two = (a, b, icon, what) => [{ icon, what, a: { x: a.x, y: a.y, name: a.name }, b: { x: b.x, y: b.y, name: b.name }, d: Math.abs(a.x - b.x) + Math.abs(a.y - b.y) }];
function subRows(box) {
  const P = pairOffer(), L = offers(), N = later();
  if (P) box.append(line('sub', '🚌 ' + P.a.name + ' → ' + P.b.name, '<p>Spoj města autobusem nebo vlakem. Pak rok dvojnásobné jízdné.</p>' + term(P.from, P.till), money(P.pay), [button('📍 Ukázat', () => go('Dotace', two(P.a, P.b, '🚌', 'autobus nebo vlak')))]));
  for (const l of L) { const g = legs(l), n = g.filter(q => q.done).length, next = g.find(q => !q.done); box.append(line('sub', '🚂 ' + title(l) + ' <i>' + n + '/' + g.length + '</i>', '<p>Teď osobním vlakem <b>' + next.a.name + ' → ' + next.b.name + '</b>. Za celou trať ' + money(bonus(l)) + '.</p>' + barOf(n / g.length) + '<small class="when">📅 bez termínu</small>', money(next.pay), [button('📍 Ukázat', () => go('Dotace: ' + title(l), two(next.a, next.b, '🚂', 'osobní vlak'))), ...(waiting() > OFFERS ? [button('⟳ Jiná', () => { putOff(l); openStory(true); }, 'dim')] : [])])); }
  for (const q of fares()) box.append(line('done', '💰 ' + q.name, '<p>Dvojnásobné jízdné.</p>' + term(q.from, q.till), '', [button('📍 Ukázat', () => go('Dvojnásobné jízdné', two(q.a, q.b, '💰', '')))]));
  if (N) box.append(line('wait', '⏳ Rok ' + N.from, '<p>Nová trať ' + title(N) + '.</p>', '', []));
  for (const l of doneLines()) box.append(line('done', '✅ ' + title(l), '<p>' + l.after + '</p>', '', []));
  if (!box.children.length) box.append(line('wait', '📭 Teď žádná dotace', '<p>' + (state.stations.some(s => !s.co) ? 'Další nabídka přijde do dvou měsíců.' : 'První nabídka přijde, až postavíš zastávku ve městě.') + '</p>', '', []));
}
function storyRows(box) {
  const all = inGame(), list = tab === 'old' ? all.filter(t => isDone(t) || isSkipped(t) || isMissed(t)).reverse() : activeTasks(); list.forEach(t => box.append(card(t))); const n = nextLater();
  if (tab === 'old') { if (!list.length) box.append(line('wait', '📭 Zatím nic', '', '', [])); return; }
  if (list.filter(t => !t.site).length < ACTIVE && n) box.append(line('wait', '⏳ Rok ' + n.from, '<p>Další úkol: ' + n.name + '.</p>', '', []));
  if (!list.length && !n) box.append(line('done', '🏁 ' + (chapter() > 1 && !chapterEnd() ? 'Zatím všechno splněno' : 'Všechno splněno'), '<p>' + (chapter() > 4 ? chapterEnd() ? 'Hraj dál, jak chceš.' : 'Kapitola se uzavře na konci roku ' + [2003, 2026][chapter() - 5] + '.' : chapter() === 4 ? chapterEnd() ? 'Hraj dál, jak chceš.' : 'Kapitola se uzavře na konci roku 1988.' : chapter() === 3 ? chapterEnd() ? 'Hraj dál, jak chceš.' : 'Kapitola se uzavře na konci roku 1968.' : chapter() === 2 ? chapterEnd() ? 'Hraj dál, jak chceš.' : 'Kapitola se uzavře v listopadu 1949.' : chapterEnd() ? 'Hraj dál, jak chceš.' : 'Kapitola se uzavře 28. října 1938.') + '</p>', '', canGoOn() ? [button('▶ ' + (chapter() + 1) + '. kapitola', () => { goOn(); close(); })] : []));
}
function body(w) {
  const h = document.createElement('div'), all = storyOn() ? inGame() : [], box = document.createElement('div'); w.classList.add('jobs'); w.querySelector('h2').remove(); h.className = 'tabs'; box.className = 'tasks';
  const t = (k, text) => h.append(button(text, () => { tab = k; openStory(true); }, k === tab ? 'on' : '')); if (storyOn()) t('', '📖 Příběh'); if (subsOn()) t('subs', '🚂 Dotace'); if (storyOn()) t('old', '✅ ' + all.filter(isDone).length + '/' + all.length);
  const x = button('✕', close, 'x'); x.setAttribute('aria-label', 'Zavřít'); h.append(x); w.append(h, box); if (tab === 'subs') subRows(box); else storyRows(box);
}
// Okno Úkoly. keep = zůstat na otevřené záložce, jinak se otevře zadaná (where) nebo příběh; bez příběhu jsou jen dotace.
export function openStory(keep, where = '') { if (!storyOn() && !subsOn()) return; if (!keep) tab = where; if (!storyOn()) tab = 'subs'; else looked(); sig = ''; hideRoute(); open(TITLE, '', body); }

// Úvod a závěr zastaví hru, dokud je hráč nezavře.
function hold(title, paint) { if (!state.paused) { state.paused = true; held = true; } open(title, '', paint); }
function page(w, year, head, sub, text, btn, fn, alt) {   // alt = [text, funkce] druhého tlačítka
  const d = document.createElement('div'); d.className = 'front'; d.innerHTML = '<canvas></canvas><div><small>Bohemský Návěstník · ' + sub + '</small><h3>' + head + '</h3>' + text + '</div>'; w.append(d); const m = button(btn, fn, 'main'); if (!alt) w.append(m); else { const r = document.createElement('div'); r.className = 'two'; r.append(m, button(...alt)); w.append(r); }
  Promise.all([import('../../src/newsdata.js'), import('../../src/newsart.js')]).then(([n, a]) => { const cv = d.firstChild, ev = n.NEWS[year][0]; if (cv.clientWidth) a.drawNewsArt(cv, ev, year, 'engrave', [44, 30, 16], cv.clientWidth, Math.min(3, devicePixelRatio || 1)); }).catch(() => { d.firstChild.hidden = true; });
}
function intro() {
  looked(); if (chapter() === 5) return hold('📖 ' + CHAPTERS[5], w => page(w, 1990, 'Hranice jsou otevřené', 'listopad 1989', '<p>' + quote('Na náměstích cinkají klíče. Firma už není národní podnik, je zase naše, a konkurence taky.') + '</p><p><b>Vozíš turisty, materiál do automobilky</b> a po povodni pomáháš Praze. Za kapitolu čeká v garáži auto.</p>', '▶ Ukaž mi první úkoly', () => openStory())); if (chapter() === 6) return hold('📖 ' + CHAPTERS[6], w => page(w, 1999, 'Dnešek a zítřek', 'květen 2004', '<p>' + quote('Jsme v Unii, na kolejích jezdí rychlé vlaky a dálnice se pomalu dodělávají. Teď se ukáže, jak velká firma umíme být.') + '</p><p><b>Spojuješ celou zemi</b> po silnici, kolejích, vodě i vzduchem. Za kapitolu čeká v garáži auto.</p>', '▶ Ukaž mi první úkoly', () => openStory())); if (chapter() === 4) return hold('📖 ' + CHAPTERS[4], w => page(w, 1971, 'Republika na kolech', 'leden 1969', '<p>' + quote('Lidé se stěhují do nových sídlišť, z Prahy povede první dálnice a pod zemí se kope metro. Z naší firmy se stal velký dopravce.') + '</p><p><b>Vozíš materiál na sídliště a elektrárny</b> a držíš republiku v pohybu. Za kapitolu čeká v garáži auto.</p>', '▶ Ukaž mi první úkoly', () => openStory())); if (chapter() === 3) return hold('📖 ' + CHAPTERS[3], w => page(w, 1950, 'Všude se staví', 'listopad 1949', '<p>' + quote('U Ostravy roste nová huť, kolem ní nová města a na řekách přehrady. Všude chybí materiál a všichni ho chtějí hned.') + '</p><p><b>Vozíš materiál na velké stavby</b> a vidíš, jak rostou. Kdo ho doveze včas, dostane odměnu. Za kapitolu čeká v garáži auto.</p>', '▶ Ukaž mi první úkoly', () => openStory())); if (chapter() === 2) return hold('📖 ' + CHAPTERS[2], w => page(w, 1938, 'Těžká léta začínají', 'říjen 1938', '<p>' + quote('Po Mnichovu ztratila republika pohraničí. Lidé přicházejí s kufry a nikdo neví, co bude. Vlaky ale jezdit musí a my taky.') + '</p><p>Neválčíš a pro armádu nevozíš. <b>Držíš města zásobená</b>, i když bude ubývat vozidel. Nová auta a autobusy koupíš jen do září 1939, pak až po válce. Za kapitolu čeká v garáži auto.</p>', '▶ Ukaž mi první úkoly', () => openStory())); hold('📖 ' + CHAPTERS[1], w => page(w, 1918, 'Vznikla republika!', '28. října 1918', '<p>' + quote('Čtyřicet let jsem vypravoval vlaky. Teď je nová doba a ty máš novou firmu. Budeme u toho, až se bude tahle země stavět.') + '</p><p>Vozíš uhlí, lidi i poštu a <b>z materiálu, který přivezeš, porostou velké stavby</b>. Stavby mají termín, na ostatní úkoly je času dost. Za celou kapitolu čeká v garáži vzácné auto.</p>', '▶ Ukaž mi první úkoly', () => openStory()));
}
function finale() {
  tellEnd(); const all = inGame(), n = all.filter(isDone).length, car = vehicleById(gift()), ch = chapter(), two = ch === 2;
  hold('🏁 Konec kapitoly', w => page(w, [1938, 1945, 1950, 1988, 1999, 1999][ch - 1], CHAPTERS[ch] + (ch >= 3 ? ' jsou' : ' je') + ' za námi', 'rok ' + currentYear(), '<p>Splněno <b>' + n + ' z ' + all.length + '</b> úkolů, vozidel ' + state.trucks.filter(k => !k.fun && !k.co).length + ', v pokladně ' + num(state.money) + ' ' + czk() + '.</p><p>' + (hasGift() ? '🚗 V garáži stojí odměna: <b>' + car.name + '</b>. ' + (state.firm.hq ? 'Klepni na sídlo a projeď se.' : 'Postav si sídlo a projeď se.') : 'Vzácné auto je za kapitolu s nejvýš ' + MAX_SKIP + ' nesplněnými úkoly.') + '</p><p>' + quote(ch === 6 ? 'Od koňského povozu po elektromobil. Firma přežila monarchii, válku, znárodnění i povodeň. Dál už píšeš příběh ty.' : ch === 5 ? 'Patnáct let svobody. Nikdo nám neříkal, kam jezdit, a stejně jsme byli všude.' : ch === 4 ? 'Paneláky, dálnice, metro i dvě jaderné elektrárny. Za dvacet let jsme toho odvezli víc než dřív za celý život.' : ch === 3 ? 'Postavili jsme hutě, přehrady i celá města. Na tenhle rok ale budeme vzpomínat kvůli srpnu. Do konce roku zemřelo kvůli okupaci 137 lidí. Vlaky jezdí dál a my taky.' : two ? 'Přečkali jsme tmu i nedostatek a pomohli zemi zase na nohy.' + (canGoOn() ? ' Teď se bude stavět. Pojedeš dál se mnou?' : ' Teď si sednu na lavičku a budu se dívat, jak ti to jede.') : 'V září 1938 přišel Mnichov a republika ztratila pohraničí. Přicházejí těžká léta.' + (canGoOn() ? ' Pojedeš dál se mnou?' : '')) + '</p>', canGoOn() ? '▶ Pokračovat ' + (chapter() + 1) + '. kapitolou' : '▶ Hrát dál', () => { goOn(); close(); }, canGoOn() && ['Hrát dál bez ní', close]));
}
// Oznámení nahoře: splněný úkol, nabídka, zpráva. Klepnutí ukáže místa na mapě (a když žádná nemá, otevře okno), křížek ho zavře.
let told = null; const hush = () => { el('storyN').hidden = true; clearTimeout(toastT); toastT = 0; };
function toast(e) {
  const b = el('storyN'), t = e.t, [head, side, text] = e.head ? [(e.pay ? '🚂 ' : '📨 ') + e.head, e.pay ? '+' + money(e.pay) : '', e.text] : e.start ? ['🏗️ ' + t.name, '', t.ask() + ' Do ' + dateText(endDay(t)) + '.'] : e.soon ? ['⏳ ' + t.name, '', 'Zbývá 180 dní.'] : e.miss ? ['⌛ ' + t.name, '', 'Termín utekl, dostavěli to jiní.'] : ['✅ ' + t.name, '+' + money(e.pay), t.after];
  told = e; b.firstChild.innerHTML = '<b>' + head + (side ? ' <i>' + side + '</i>' : '') + '</b><small>' + text + '</small>'; b.className = e.miss ? 'miss' : e.start || e.soon || e.head && !e.pay ? 'site' : ''; b.hidden = false; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); clearTimeout(toastT); toastT = setTimeout(hush, 9000);
}
function tellMore() { const e = told; hush(); if (!e || riding()) return; if (e.a && e.b) go(e.head, two(e.a, e.b, '🚌', 'autobus nebo vlak')); else if (e.t && (e.start || e.soon)) showTask(e.t); else openStory(false, e.head && !e.t && !storyOn() || e.head && e.pay ? 'subs' : ''); }
// Volá se po kroku hry: tlačítko je ve hře s příběhem nebo s dotacemi, tečka hlásí novinku. Otevřené okno se samo obnoví, oznámení počká, až se okno zavře.
export function storyTick() {
  const on = (storyOn() || subsOn()) && view.ready, b = el('storyB'), icon = storyOn() ? '📖' : '🚂'; if (b.hidden === on) b.hidden = !on; if (!on) { events.length = subEvents.length = 0; hush(); return; } if (b.textContent !== icon) b.textContent = icon;
  events.push(...subEvents.splice(0)); const busy = !el('ov').hidden; if (held && !busy) { held = false; state.paused = false; } if (events.length || storyOn() && firstLook()) b.classList.add('new');
  if (events.length && !toastT && !busy) toast(events.shift());
  if (storyGame()) { const k = chapter() + (chapterEnd() ? '!' : ''); if (k !== noted) { noted = k; if (chapter() > 1) markPlayed(chapter() - 1); if (chapterEnd()) markPlayed(chapter()); } }   // dohrané období jde příště v menu přeskočit
  if (!busy && !riding() && storyOn()) { if (storyGame() && firstLook()) return intro(); if (chapterEnd() && !endTold() && !toastT) return finale(); }
  const w = el('ov').firstChild; if (!busy || !w || w.dataset.t !== TITLE) return; b.classList.remove('new'); const s = tab + JSON.stringify(state.firm.subs || 0) + (storyOn() ? allTasks().map(t => isDone(t) + ':' + isSkipped(t) + isMissed(t)).join() + activeTasks().map(t => progress(t).n).join() : '') + Math.floor(state.day / 5); if (s === sig) return; const first = !sig; sig = s; if (!first && !w.querySelector('[data-sure]')) { openStory(true); sig = s; }
}
export function initStory() {
  const b = document.createElement('button'), n = document.createElement('div'); b.id = 'storyB'; b.hidden = true; b.textContent = '📖'; b.setAttribute('aria-label', 'Úkoly'); b.onclick = () => { b.blur(); b.classList.remove('new'); openStory(); };
  n.id = 'storyN'; n.hidden = true; const x = button('✕', hush, 'x'); x.setAttribute('aria-label', 'Zavřít'); n.append(button('', tellMore, 'say'), x); document.body.append(b, n);
}
