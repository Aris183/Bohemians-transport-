// Příběh ve 3D světě: tlačítko 📖, okno s úkoly, úvod a závěr kapitoly a oznámení o splnění. Pravidla a texty jsou v src/story.js, stavby v src/sites.js.
import { czk } from '../../src/currency.js';
import { notify, state } from '../../src/state.js';
import { ACTIVE, CHAPTERS, allTasks, canGoOn, chapter, goOn, gift, GUIDE, MAX_SKIP, activeTasks, chapterEnd, daysLeft, endTold, events, firstLook, hasGift, inGame, isDone, isMissed, isSkipped, looked, nextLater, progress, reward, skipTask, storyOn, tellEnd } from '../../src/story.js';
import { storyGame } from '../../src/sites.js';
import { OFFERS, bonus, doneLines, fares, later, legs, offers, pairOffer, putOff, subEvents, title, waiting } from '../../src/subsidy.js';
import { currentYear } from '../../src/trucks.js';
import { vehicleById } from '../../src/eras.js';
import { markPlayed } from '../../src/gamelist.js';
import { el, open, close } from './ui.js';
import { view } from './main.js';
import { riding } from './ride.js';

let show = () => {}, noted = '', sig = '', held = false, toastT = 0, old = false, subs = false;   // held = hru zastavil úvod nebo závěr; old = v okně jsou vidět splněné úkoly
const TITLE = '📖 Úkoly', num = n => Math.round(n).toLocaleString('cs-CZ'), quote = t => GUIDE + ': „' + t + '“';
const time = d => { const y = Math.floor(d / 360), m = Math.floor(d % 360 / 30); return [y && y + (y === 1 ? ' rok' : ' roky'), m && m + (m === 1 ? ' měsíc' : m < 5 ? ' měsíce' : ' měsíců')].filter(Boolean).join(' a ') || d + ' dní'; };
const button = (text, fn, cls) => { const b = document.createElement('button'); b.textContent = text; if (cls) b.className = cls; b.onclick = () => { b.blur(); fn(); }; return b; };
function card(t) {
  const done = isDone(t), skip = isSkipped(t), miss = isMissed(t), c = document.createElement('div'), left = daysLeft(t), p = done || skip || miss ? null : progress(t); c.className = 'task' + (done ? ' done' : '');
  c.innerHTML = '<b>' + (done ? '✅' : skip ? '⏭️' : miss ? '⌛' : t.icon) + ' ' + t.name + '</b><p>' + (done ? t.after : skip ? 'Přeskočeno.' : miss ? 'Termín utekl, dostavěli to jiní. ' + t.after : t.ask()) + '</p>' + (p ? '<i class="bar"><u style="width:' + Math.round(p.part * 100) + '%"></u></i><small>' + num(p.n) + ' z ' + num(p.need) + ' ' + p.unit + ' · odměna ' + num(reward(t)) + ' ' + czk() + '</small>' + (left === null ? '' : '<small class="' + (left <= 180 ? 'hurry' : '') + '">⏳ zbývá ' + time(left) + '</small>') : '');
  if (p) {
    const at = t.place(), r = document.createElement('div'); r.className = 'two'; if (at) r.append(button('📍 Ukázat', () => { close(); show(at.x + 0.5, at.y + 0.5); }));
    const A = t.act && t.act(); if (A) c.append(button(A.text + ' ' + czk(), () => { notify(A.run()); openStory(); }));
    const s = button('Přeskočit', () => { if (s.dataset.sure) { skipTask(t); openStory(); } else { s.dataset.sure = 1; s.textContent = 'Opravdu?'; } }, 'dim'); r.append(s); c.append(r);
  }
  return c;
}
// Dotace na skutečné tratě a malá nabídka spojit dvě města (src/subsidy.js)
function subBody(w) {
  const box = document.createElement('div'), P = pairOffer(), L = offers(), N = later(); box.className = 'tasks';
  const add = (cls, html, ...bs) => { const c = document.createElement('div'); c.className = 'task ' + cls; c.innerHTML = html; if (bs.length) { const r = document.createElement('div'); r.className = 'two'; r.append(...bs); c.append(r); } box.append(c); }, go = t => button('📍 Ukázat', () => { close(); show(t.x + 0.5, t.y + 0.5); });
  for (const l of L) { const g = legs(l), n = g.filter(q => q.done).length, next = g.find(q => !q.done); add('sub', '<b>🚂 ' + title(l) + '</b><p>' + (g.length > 1 ? 'Skutečná trať, úsek po úseku. Teď spoj vlakem <b>' + next.a.name + '</b> a <b>' + next.b.name + '</b>.' : 'Spoj obě města vlakem s cestujícími.') + '</p><i class="bar"><u style="width:' + Math.round(n / g.length * 100) + '%"></u></i><small>' + n + ' z ' + g.length + (g.length > 4 ? ' úseků' : g.length > 1 ? ' úseky' : ' úsek') + ' · za úsek ' + num(next.pay) + ' ' + czk() + ' · za celou trať ' + num(bonus(l)) + ' ' + czk() + '</small>', go(next.a), ...(waiting() > OFFERS ? [button('Jiná', () => { putOff(l); openStory(true); }, 'dim')] : [])); }
  if (P) add('sub', '<b>🚌 ' + P.a.name + ' – ' + P.b.name + '</b><p>Spoj města autobusem nebo vlakem. Rok pak máš dvojnásobné jízdné.</p><small>odměna ' + num(P.pay) + ' ' + czk() + '</small><small class="' + (P.left <= 180 ? 'hurry' : '') + '">⏳ zbývá ' + time(P.left) + '</small>', go(P.b));
  if (N) add('wait', '<b>⏳ Rok ' + N.from + '</b><p>Tehdy se nabídne nová trať ' + title(N) + '.</p>');
  for (const q of fares()) add('done', '<b>💰 ' + q.name + '</b><p>Dvojnásobné jízdné ještě ' + time(q.left) + '.</p>');
  for (const l of doneLines()) add('done', '<b>✅ ' + title(l) + '</b><p>' + l.after + '</p>');
  if (!box.children.length) add('done', '<b>🏁 Všechno spojeno</b><p>Dotace ti nemám za co dát.</p>');
  w.append(box, foot());
}
const foot = () => {
  const all = inGame(), ready = all.filter(isDone).length, r = document.createElement('div'), mode = subs ? 'subs' : old ? 'old' : '', tab = (m, text) => { if (m !== mode) r.append(button(text, () => { subs = m === 'subs'; old = m === 'old'; openStory(true); })); };
  r.className = 'two end'; r.append(button('▶ Do hry', close, 'main')); tab('', '📖 Úkoly'); if (storyGame()) tab('subs', '🚂 Dotace'); tab('old', '✅ Splněné ' + ready + '/' + all.length); return r;
};
function body(w) {
  if (subs) return subBody(w);
  const all = inGame(), box = document.createElement('div'); box.className = 'tasks'; const list = old ? all.filter(t => isDone(t) || isSkipped(t) || isMissed(t)).reverse() : activeTasks(); list.forEach(t => box.append(card(t)));
  if (old && !list.length) box.innerHTML = '<p>Zatím nic. První úkol tě čeká.</p>'; const n = nextLater();
  if (!old && list.filter(t => !t.site).length < ACTIVE && n) { const c = document.createElement('div'); c.className = 'task wait'; c.innerHTML = '<b>⏳ Rok ' + n.from + '</b><p>Tehdy přijde další úkol: ' + n.name + '. Zatím rozšiřuj firmu, nebo zrychli čas.</p>'; box.append(c); }
  if (!old && !list.length && !n) { const c = document.createElement('div'); c.className = 'task done'; c.innerHTML = chapter() === 2 ? chapterEnd() ? '<b>🏁 Všechno splněno</b><p>Příběh je u konce. Firma je tvoje, hraj dál, jak chceš.</p>' : '<b>🏁 Zatím všechno splněno</b><p>Kapitolu uzavřeme v listopadu 1949. Hraj dál, nebo zrychli čas.</p>' : chapterEnd() ? '<b>🏁 Všechno splněno</b><p>Firma je tvoje, hraj dál, jak chceš. Druhou kapitolu můžeš začít i v menu: Nová hra → Příběh.</p>' : '<b>🏁 Všechno splněno</b><p>Dobrá práce! Kapitolu uzavřeme 28. října 1938, na dvacáté výročí republiky.</p>'; if (canGoOn()) { const r = document.createElement('div'); r.className = 'two'; r.append(button('▶ Začít 2. kapitolu', () => { goOn(); close(); })); c.append(r); } box.append(c); }
  w.append(box, foot());
}
const says = () => subs ? quote('Kde jezdil vlak doopravdy, tam ti stát přidá na koleje.') : activeTasks().length ? quote('Je rok ' + currentYear() + '. ' + (activeTasks().some(t => daysLeft(t) !== null) ? 'Stavba má termín, ostatní počká.' : chapter() === 2 ? 'Lidé se na nás spoléhají.' : 'Nic nespěchá, práce na tebe počká.') + '') : quote('Dobrá práce. Na chvíli si sedni.');
export function openStory(keep) { if (!storyOn()) return; if (!keep) old = subs = false; looked(); sig = ''; open(TITLE, says(), body); }

// Úvod a závěr zastaví hru, dokud je hráč nezavře.
function hold(title, paint) { if (!state.paused) { state.paused = true; held = true; } open(title, '', paint); }
function page(w, year, head, sub, text, btn, fn, alt) {   // alt = [text, funkce] druhého tlačítka
  const d = document.createElement('div'); d.className = 'front'; d.innerHTML = '<canvas></canvas><div><small>Bohemský Návěstník · ' + sub + '</small><h3>' + head + '</h3>' + text + '</div>'; w.append(d); const m = button(btn, fn, 'main'); if (!alt) w.append(m); else { const r = document.createElement('div'); r.className = 'two'; r.append(m, button(...alt)); w.append(r); }
  Promise.all([import('../../src/newsdata.js'), import('../../src/newsart.js')]).then(([n, a]) => { const cv = d.firstChild, ev = n.NEWS[year][0]; if (cv.clientWidth) a.drawNewsArt(cv, ev, year, 'engrave', [44, 30, 16], cv.clientWidth, Math.min(3, devicePixelRatio || 1)); }).catch(() => { d.firstChild.hidden = true; });
}
function intro() {
  looked(); if (chapter() === 2) return hold('📖 ' + CHAPTERS[2], w => page(w, 1938, 'Těžká léta začínají', 'říjen 1938', '<p>' + quote('Po Mnichovu ztratila republika pohraničí. Lidé přicházejí s kufry a nikdo neví, co bude. Vlaky ale jezdit musí a my taky.') + '</p><p>Neválčíš a pro armádu nevozíš. <b>Držíš města zásobená</b>, i když bude ubývat vozidel. Nová auta a autobusy koupíš jen do září 1939, pak až po válce. Za kapitolu čeká v garáži auto.</p>', '▶ Ukaž mi první úkoly', () => openStory())); hold('📖 ' + CHAPTERS[1], w => page(w, 1918, 'Vznikla republika!', '28. října 1918', '<p>' + quote('Čtyřicet let jsem vypravoval vlaky. Teď je nová doba a ty máš novou firmu. Budeme u toho, až se bude tahle země stavět.') + '</p><p>Vozíš uhlí, lidi i poštu a <b>z materiálu, který přivezeš, porostou velké stavby</b>. Stavby mají termín, na ostatní úkoly je času dost. Za celou kapitolu čeká v garáži vzácné auto.</p>', '▶ Ukaž mi první úkoly', () => openStory()));
}
function finale() {
  tellEnd(); const all = inGame(), n = all.filter(isDone).length, car = vehicleById(gift()), two = chapter() === 2;
  hold('🏁 Konec kapitoly', w => page(w, two ? 1945 : 1938, CHAPTERS[chapter()] + ' je za námi', 'rok ' + currentYear(), '<p>Splněno <b>' + n + ' z ' + all.length + '</b> úkolů, vozidel ' + state.trucks.filter(k => !k.fun && !k.co).length + ', v pokladně ' + num(state.money) + ' ' + czk() + '.</p><p>' + (hasGift() ? '🚗 V garáži stojí odměna: <b>' + car.name + '</b>. ' + (state.firm.hq ? 'Klepni na sídlo a projeď se.' : 'Postav si sídlo a projeď se.') : 'Vzácné auto je za kapitolu s nejvýš ' + MAX_SKIP + ' nesplněnými úkoly.') + '</p><p>' + quote(two ? 'Přečkali jsme tmu i nedostatek a pomohli zemi zase na nohy. Teď si sednu na lavičku a budu se dívat, jak ti to jede.' : 'V září 1938 přišel Mnichov a republika ztratila pohraničí. Přicházejí těžká léta.' + (canGoOn() ? ' Pojedeš dál se mnou?' : '')) + '</p>', canGoOn() ? '▶ Pokračovat 2. kapitolou' : '▶ Hrát dál', () => { goOn(); close(); }, canGoOn() && ['Hrát dál bez ní', close]));
}
// Oznámení nahoře: splněný úkol, odměna, kousek historie. Klepnutí otevře úkoly.
function toast(e) {
  const b = el('storyN'), [head, side, text] = e.head ? [(e.pay ? '🚂 ' : '📨 ') + e.head, e.pay ? '+' + num(e.pay) + ' ' + czk() : '', e.text] : e.start ? ['🏗️ Začíná stavba: ' + e.t.name, '', e.t.ask() + ' Termín: ' + time(daysLeft(e.t) || 0) + '.'] : e.soon ? ['⏳ ' + e.t.name, '', 'Do termínu zbývá půl roku. ' + e.t.ask()] : e.miss ? ['⌛ ' + e.t.name, '', 'Termín utekl a dostavěli to jiní. Stavba stojí, ale odměna je pryč.'] : ['✅ ' + e.t.name, '+' + num(e.pay) + ' ' + czk(), e.t.after];
  b.innerHTML = '<b>' + head + (side ? ' <i>' + side + '</i>' : '') + '</b><small>' + text + '</small>'; b.className = e.miss ? 'miss' : e.start || e.soon || e.head && !e.pay ? 'site' : ''; b.hidden = false; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); clearTimeout(toastT); toastT = setTimeout(() => { b.hidden = true; toastT = 0; }, 11000);
}
// Volá se po kroku hry: tlačítko je jen ve hře s příběhem, tečka hlásí novinku. Otevřené okno se samo obnoví.
export function storyTick() {
  const on = storyOn() && view.ready, b = el('storyB'); if (b.hidden === on) b.hidden = !on; if (!on) { events.length = subEvents.length = 0; el('storyN').hidden = true; return; }
  events.push(...subEvents.splice(0)); const busy = !el('ov').hidden; if (held && !busy) { held = false; state.paused = false; } if (events.length) b.classList.add('new'); else if (firstLook()) b.classList.add('new');
  if (events.length && !toastT) toast(events.shift());
  if (storyGame()) { const k = chapter() + (chapterEnd() ? '!' : ''); if (k !== noted) { noted = k; if (chapter() === 2) markPlayed(1); if (chapterEnd()) markPlayed(chapter()); } }   // dohrané období jde příště v menu přeskočit
  if (!busy && !riding()) { if (storyGame() && firstLook()) return intro(); if (chapterEnd() && !endTold() && !toastT) return finale(); }
  const w = el('ov').firstChild; if (!busy || !w || w.dataset.t !== TITLE) return; b.classList.remove('new'); const s = subs + JSON.stringify(state.firm.subs || 0) + allTasks().map(t => isDone(t) + ':' + isSkipped(t) + isMissed(t)).join() + activeTasks().map(t => progress(t).n + '/' + Math.floor((daysLeft(t) || 0) / 30)).join(); if (s === sig) return; const first = !sig; sig = s; if (!first && !w.querySelector('[data-sure]')) { openStory(true); sig = s; }
}
export function initStory(see) {
  show = see; const b = document.createElement('button'), n = document.createElement('button'); b.id = 'storyB'; b.hidden = true; b.textContent = '📖'; b.setAttribute('aria-label', 'Úkoly'); b.onclick = () => { b.blur(); b.classList.remove('new'); openStory(); };
  n.id = 'storyN'; n.hidden = true; n.onclick = () => { n.hidden = true; if (!riding()) openStory(); }; document.body.append(b, n);
}
