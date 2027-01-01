// Nabídka ☰ ve 3D světě: pauza, ukládání a načítání, nastavení, odchod do hlavního menu, první kroky a nabídka záložní 2D mapy na pomalém telefonu.
// Výběr nové hry a kopie z 2D mapy jsou v hlavním menu (src/menu.js), sem se hráč dostane adresou svet.html?…
import { openJobWindow } from '../../src/jobui.js';
import { czk } from '../../src/currency.js';
import { sizeName, N } from '../../src/config.js';
import { state } from '../../src/state.js';
import { saveGame, slotInfo, SLOTS, gameText } from '../../src/saves.js';
import { carry, placeName, PLACES, rawOf } from '../../src/gamelist.js';
import { downloadGame, shareGame, canShare, pickGame } from '../../src/savefile.js';
import { settings, saveSettings } from '../../src/settings.js';
import { initPhone, goFull, fullButton } from '../../src/phone.js';
import { initIntro, wantsIntro, showIntro } from '../../src/intro.js';
import { formatDate, extraTab } from '../../src/interface.js';
import { openSettings } from '../../src/settingsui.js';
import { TEST_SIZE } from '../../src/testworld.js';
import { start, view, keepView, applyQuality } from './main.js';
import { syncSeason } from './season.js';
import { el, open, close, list, hint } from './ui.js';
import { openGuide, openPaper } from './press.js';
import { news, closePanels } from './ops.js';
import { riding } from './ride.js';

const HOME = '../', play = () => { close(); state.paused = false; }, FULL = 'Úložiště prohlížeče je plné nebo zakázané. Co v pozici bylo, zůstalo beze změny. ';
const about = i => { const s = slotInfo(i); return s.empty ? 'prázdná' : s.old ? 'stará hra, nejde nahrát' : formatDate(s.day, s.startYear) + ' · ' + sizeName(s.size, s.sizeY); };

// ---------- odchod: hra se sama uloží do pozice „Naposledy hraná“, aby o ni hráč nepřišel tlačítkem Zpět ani zavřením karty ----------
let kept = '', base = null, mine = false, camAt = '';   // mine = pozice „odchod“ je tahle hra, camAt = pohled při posledním uložení
const camKey = () => (state.cam || []).map(v => Math.round(v * 50)).join();
const mark = () => state.day + '|' + state.acc + '|' + state.money + '|' + state.trucks.length;
const saved = () => { kept = mark(); camAt = camKey(); };
export const markKept = () => { saved(); base = { day: state.day, money: state.money, n: state.trucks.length }; };   // po nahrání nebo založení hry není co ukládat
const peek = () => state.day - base.day < 30 && state.money === base.money && state.trucks.length === base.n && !mine && rawOf('d3', 'odchod');   // jen nakouknutí do hry nepřepíše tu, kterou hráč hrál předtím
export function keepGame() { if (N === TEST_SIZE || state.stress || state.bankrupt || !base || mark() === kept && !(mine && camKey() !== camAt) || peek()) return true; const ok = saveGame('odchod'); if (ok) { mine = true; saved(); } return ok; }   // Testovací svět se neukládá
export function leave(to = HOME) {
  state.paused = true; if (keepGame()) { location.href = to; return; }
  open('Hra se neuložila', FULL + 'Když teď odejdeš, přijdeš o hru od posledního uložení.', w => list(w, [['Zpět do hry', play, false, true], ['💾 Uložit do souboru', () => { downloadGame(); }], ['Odejít bez uložení', () => { base = null; saved(); location.href = to; }]]));
}
// Stejná hra na záložní 2D mapě. Žádnou uloženou 2D hru to samo nepřepíše.
export function to2d() { state.paused = true; keepGame(); if (carry(gameText())) { location.href = HOME + '?prenos'; } else open('Hru se nepodařilo předat', FULL + 'Ulož ji do souboru a na 2D mapě dej Nahrát hru → Nahrát ze souboru.', w => list(w, [['💾 Uložit do souboru', () => { downloadGame(); }], ['Zpět do hry', play, false, true]])); }

// ---------- pauza ----------
export function showMenu(note) {
  state.paused = true;
  open('Pauza', note || '', w => { w.classList.add('side'); list(w, [['▶ Pokračovat', play, false, true], ['Uložit hru' + (state.stress ? ' (zkouška se neukládá)' : ''), () => showSave(), !!state.stress], ['Nahrát hru', () => showLoad()], ['Nastavení', showSet], ['Nápověda', openGuide], ['Hlavní menu', () => leave()]]); });
}
function showSave(note) {
  const put = i => showSave(saveGame(i) ? 'Uloženo do pozice ' + i + '.' : 'Uložení se nepodařilo. ' + FULL + 'Použij Uložit do souboru, nebo v hlavním menu → Uložené hry smaž 3D pozici, kterou nepotřebuješ.');
  const ask = i => open('Přepsat pozici ' + i + '?', 'Je v ní hra: <b>' + about(i) + '</b>. Přepsáním se nahradí tou, kterou teď hraješ.', w => list(w, [['Ano, přepsat pozici ' + i, () => put(i)], ['Ne, zpět', () => showSave(), false, true]]));
  const items = Array.from({ length: SLOTS }, (_, q) => q + 1).map(i => ['Uložit do pozice ' + i + ' – ' + about(i) + (slotInfo(i).empty ? '' : ' (přepsat)'), () => (rawOf('d3', i) === null ? put(i) : ask(i))]);
  items.push(['📄 Uložit do souboru', () => showSave('Uloženo jako <b>' + downloadGame() + '</b> mezi stažené soubory.')]); if (canShare()) items.push(['📤 Poslat jinam (e-mail, Disk…)', () => shareGame().then(m => { if (m) showSave(m); })]);
  open('Uložit hru', note || 'Hra se ukládá i sama: každý Nový rok a když odejdeš.', w => list(w, [...items, ['Zpět', () => showMenu(), false, true]]));
}
function showLoad(note) {
  open('Nahrát hru', note || 'Rozehraná hra se předtím sama uloží jako Naposledy hraná.', w => list(w, [...PLACES.d3.filter(i => i !== 'odchod' || rawOf('d3', i)).map(i => [placeName(i) + ' – ' + about(i), () => { if (i !== 'odchod') keepGame(); run({ slot: i }, showLoad); }, slotInfo(i).empty || slotInfo(i).old]),
    ['📄 Nahrát ze souboru', () => pickGame(text => { keepGame(); run({ text }, showLoad); })], ['📂 Hry z 2D mapy', () => leave(HOME + '?hry')], ['Zpět', () => showMenu(), false, true]]));
}
let afterIntro = null;   // telefon na výšku: hra počká na klepnutí na Hrát, které zapne celou obrazovku na šířku
const introDone = () => { const f = afterIntro; afterIntro = null; if (f && el('ov').hidden) f(); };
// Spustí hru; fail(zpráva) = co ukázat, když to nejde (původní hra pak běží dál).
export function run(o, fail) {
  el('busyT').textContent = o.slot || o.text ? 'Nahrávám hru…' : 'Vytvářím krajinu…'; el('busy').className = '';
  setTimeout(() => { let m; try { m = start(o); } catch (e) { console.error(e); m = 'Hru se nepodařilo otevřít, soubor nebo pozice je poškozená.'; } if (m) { el('busy').className = 'off'; fail(m); return; } mine = o.slot === 'odchod'; close(); if (wantsIntro()) { state.paused = true; showIntro(); afterIntro = play; } else state.paused = false; if (o.nova && !settings.first3d) firstSteps(); else hint('Prst posouvá, dva prsty přibližují a otáčejí, oba prsty nahoru nebo dolů naklánějí. Klepni na vozidlo nebo stavbu. Stavíš ikonami vlevo.', 8); }, 30);
}
// Bez hry, která by šla otevřít: vysvětlení a cesta zpět.
export const cannot = m => open('Hru nejde otevřít', m + ' Uložené hry zůstaly beze změny.', w => list(w, [['🏠 Hlavní menu', () => { location.href = HOME; }, false, true], ['📂 Uložené hry', () => { location.href = HOME + '?hry'; }]]));
// První nová hra ve 3D: čtyři kroky k prvnímu výdělku. Ukáže se jednou.
function firstSteps() {
  settings.first3d = true; saveSettings(); state.paused = true;
  open('Vítej ve své firmě', 'Máš ' + state.money.toLocaleString('cs-CZ') + ' ' + czk() + ' a prázdnou mapu. První výdělek:<br><b>1.</b> 🗺 nahoře otevře mapu: najdi uhelný důl a elektrárnu blízko sebe.<br><b>2.</b> Vlevo <b>Silnice</b>: táhni prstem od dolu k elektrárně a u obou postav nákladní zastávku.<br><b>3.</b> Vedle silnice postav <b>Depo</b>, klepni na něj a kup auto na uhlí.<br><b>4.</b> V panelu auta vyber obě zastávky a pošli ho na cestu.<br>Pohled: jeden prst posouvá, dva přibližují, otáčejí a naklánějí.', w => list(w, [['▶ Začít hrát', play, false, true], ['❓ Celá nápověda', () => { play(); openGuide(); }]]));
}

// ---------- nastavení ----------
// Okno Nastavení je společné s hlavním menu (src/settingsui.js).
export function showSet() {
  openSettings({ view, inGame: true, changed: k => { keepView(); if (k === 'quality') applyQuality(); syncSeason(); state.hudDirty = true; }, closed: () => showMenu(), to2d });
}
// Zakázky, noviny a zprávy: záložka pod 📊.
function newsTab(p) {
  const row = document.createElement('div'), box = document.createElement('div'), b = (t, f) => { const q = document.createElement('button'); q.textContent = t; q.onclick = () => { closePanels(); f(); }; row.append(q); }; row.className = 'tabs'; box.className = 'full msgs';
  b('📦 Zakázky', () => openJobWindow(null)); b('📰 Archiv novin', openPaper); box.innerHTML = news.length ? news.map(([t, m]) => '<p><b>' + t + '</b><br>' + m + '</p>').join('') : '<small>Zatím žádné zprávy. Objeví se tu, co ti hra během hraní napsala.</small>'; p.append(row, box);
}

// ---------- pomalý telefon: jednou za život prohlížeče malá nabídka dole, hra běží dál ----------
export function offer2d() {
  if (state.stress || view.asked || document.hidden || riding() || !el('ov').hidden || el('slow')) return; view.asked = true; keepView();
  hint(''); const d = document.createElement('div'); d.id = 'slow'; d.innerHTML = '<span><b>Jede to trhaně?</b> Tenhle telefon 3D svět těžko stíhá. Stejnou hru můžeš hrát na jednodušší 2D mapě.</span>'; const b = (t, f) => { const q = document.createElement('button'); q.textContent = t; q.onclick = () => { d.remove(); f(); }; d.append(q); };
  b('Zkusit 2D', to2d); b('Zůstat ve 3D', () => hint('Dobře. Na 2D mapu můžeš přejít kdykoli: ☰ → Nastavení → O hře.')); document.body.append(d);
}

export function initMenu3(byMenu) {
  el('menuB').onclick = () => showMenu(); extraTab.key = 'news'; extraTab.name = '📰 Zprávy'; extraTab.draw = newsTab;   // záložka pod 📊
  document.addEventListener('visibilitychange', () => { if (document.hidden && view.ready) keepGame(); }); addEventListener('pagehide', () => { if (view.ready) keepGame(); });
  initPhone({ game: () => view.ready, full: byMenu }); if (byMenu) addEventListener('pointerup', () => goFull(), { once: true }); initIntro(false, introDone); fullButton(b => el('top').append(b));   // první kliknutí myší; dotyky hlídá phone.js pořád
}
