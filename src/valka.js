// Příběh, kapitola 2 Válka a obnova: co je v jejích letech jinak (prodej vozidel, zprávy) a kolik čeho hráč kam dovezl. Jen data a čtení stavu, nezná obrazovku. Úkoly jsou ve story2.js, návrh a zdroje v NAVRH-kapitola2.md.
// Platí jen v příběhu a jen v kapitole 2 (state.firm.story.ch = 2). Pravidla: vážně a věcně, bez bojů, ztráty na životech se neukazují ani nepočítají.
import { state, notify } from './state.js';

const story = () => (state.real && state.firm && state.firm.story) || null;
export const dayAt = (y, m = 1, d = 1) => (y - state.startYear) * 360 + (m - 1) * 30 + Math.min(d, 30) - 1;   // herní den skutečného data
export const inWar = () => { const s = story(); return !!s && s.ch === 2; };
const between = (a, b) => inWar() && state.day >= dayAt(...a) && state.day < dayAt(...b);
// Nová auta a autobusy se neprodávají; pravidlo hry, ne doložený předpis. Vlaky, letadla a lodě ano. Po tu dobu se dosloužilá vozidla nekazí víc než ostatní, protože je není za co vyměnit.
export const saleStop = () => between([1939, 10, 1], [1945, 5, 9]);
export const NO_SALE = 'Za války se nová auta a autobusy neprodávají. Vlak koupit můžeš.';
// Pohraniční města, která po Mnichovu připadla Německu a jsou na mapě hry.
export const BORDER = ['Cheb', 'Karlovy Vary', 'Chomutov', 'Most', 'Ústí nad Labem', 'Liberec', 'Šumperk', 'Opava', 'Znojmo', 'Český Krumlov'];
// Zprávy kapitoly: [datum, nadpis, text]. Každý údaj má zdroj v NAVRH-kapitola2.md.
const NEWS = [
  [[1939, 7, 1], 'Kup auta včas', 'Od října neseženeš nové auto ani autobus. Co koupíš teď, s tím budeš jezdit celou válku.'],
  [[1939, 10, 1], 'Jídlo na lístky', 'Domácnosti v Čechách a na Moravě ode dneška dostávají potraviny na lístky. Nová auta a autobusy se neprodávají, vlaky ano.'],
  [[1939, 11, 1], 'Města se zatemňují', 'V noci nesvítí okna ani lampy a vozidla mají jen slabá světla. Rozsvítí se zase až po válce. Noc zapneš tlačítkem 🌙.'],
  [[1940, 3, 1], 'Palivo je na příděl', 'Auta a autobusy jezdí o pětinu pomaleji. Dovez dřevo na nákladní zastávku vedle svého depa a přestavíš je na dřevoplyn.'],
  [[1944, 6, 17], 'Nálet na Bratislavu', 'Bomby zničily většinu rafinerie Apollo a poškodily i domy ve městě.', 'Bratislava'],
  [[1944, 8, 25], 'Pardubice po náletu', 'Včerejší nálet zasáhl rafinerii, letiště i části města. Lidé potřebují jídlo, Pardubice na něj čekají.'],
  [[1944, 11, 21], 'Nálety na Moravě', 'Včera bomby zasáhly Brno, Hodonín i Zlín. V Brně je poškozených asi 1 700 domů.', 'Brno'],
  [[1945, 2, 15], 'Bomby na Prahu', 'Včerejší nálet poškodil domy v několika pražských čtvrtích.', 'Praha'],
  [[1945, 3, 23], 'Zasažené Kralupy', 'Nálet 22. března zničil velkou část Kralup i s nádražím. Do okolí je potřeba dovézt jídlo.'],
  [[1945, 3, 24], 'České Velenice v troskách', 'Včerejší nálet zničil nádraží a železniční dílny a zasáhl skoro 200 domů. Bomby padaly i na České Budějovice.', 'České Velenice'],
  [[1945, 4, 18], 'Nálet na Ústí nad Labem', 'Bomby mířily na nádraží a zasáhly i okolní čtvrť. Opravy domů zrychlíš cihlami.', 'Ústí nad Labem'],
  [[1945, 4, 26], 'Nálet na Plzeň', 'Včera byla zasažena plzeňská Škodovka. Na obnovu města se budou shánět cihly.'],
  [[1945, 5, 9], 'Válka v Evropě skončila', 'Dopravu je potřeba znovu rozjet. Města zase svítí, palivo je a auta i autobusy se zase prodávají.'],
  [[1945, 5, 10], 'Bomby po konci války', 'Včera ještě padaly sovětské bomby na Mladou Boleslav a Mělník. V Boleslavi je poškozených přes 500 domů.', 'Mladá Boleslav'],
  [[1948, 4, 1], 'Trať mládeže', 'Trať z Hronské Dúbravy do Banské Štiavnice, kterou stavějí mladí brigádníci, dostala jméno Trať mládeže.'],
];
// Jednou za den: zprávy, na které právě přišla řada. Kdo kapitolu začne později, starší zprávy nedostane.
export function warNews() {
  const s = story(), out = []; if (!inWar()) return out; if (s.said === undefined) s.said = NEWS.filter(n => dayAt(...n[0]) < state.day).length;
  while (s.said < NEWS.length && dayAt(...NEWS[s.said][0]) <= state.day) { const n = NEWS[s.said++]; if (!n[3] || state.towns.some(t => t.name === n[3])) out.push({ head: n[1], text: n[2] }); } return out;   // n[3] = město, bez kterého zpráva nedává smysl
}
// Do města se něco dovezlo (volá growth.js u každé dodávky hráče).
export function warGet(town, cargo, n) { const s = story(); if (!s || !(s.ch > 1)) return; const g = s.got || (s.got = {}), k = town + ':' + cargo; g[k] = Math.round(((g[k] || 0) + n) * 100) / 100; }
export const warGot = (town, cargo) => { const s = story(); return Math.floor(((s && s.got) || {})[town + ':' + cargo] || 0); };

// ---- zatemnění a dřevoplyn (data jsou pravidlo hry, ne doložené předpisy) ----
export const blackout = () => between([1939, 11, 1], [1945, 5, 9]);
export const fuelShort = () => between([1940, 3, 1], [1945, 5, 9]);
export const FUEL_SLOW = 0.8, GAS_WOOD = 10, GAS_REACH = 4;   // rychlost na přídělu, dřevo na přestavbu jednoho vozidla, kolik polí smí být zastávka od depa
const motor = k => k.type !== 'train' && !k.co && !k.fun && !k.ship && !k.air && !k.heli && k.bat === undefined;   // hráčovo auto nebo autobus na palivo
export const fuelForce = k => !k.gas && fuelShort() && motor(k) ? FUEL_SLOW : 1;
export const onGas = k => !!k.gas && fuelShort();   // má na sobě vyvíječ
export const gasLeft = () => state.trucks.filter(k => motor(k) && !k.gas).length;
export const gasDone = () => (story() || {}).gasN || 0;
export const fuelNote = k => !fuelShort() || !motor(k) ? '' : k.gas ? '🪵 Jezdí na dřevoplyn plnou rychlostí' : '⛽ Palivo na příděl: o 20 % pomaleji. Přestaví ho dřevo dovezené k depu';
// Silniční depo hráče u nákladní zastávky s obdélníkem q. Dřevo bere, dokud trvá kapitola, ať se trasa po přestavbě nerozbije: co zbude, je do zásoby.
export const gasDepot = q => !inWar() || state.day < dayAt(1939, 10, 1) ? null : state.depots.find(d => !d.rail && !d.air && !d.heli && !d.port && !d.co && d.x >= q.x - GAS_REACH && d.x < q.x + q.w + GAS_REACH && d.y >= q.y - GAS_REACH && d.y < q.y + q.h + GAS_REACH) || null;
export function gasGet(n) {   // k depu se dovezlo n kusů dřeva: přestaví vozidla od nejstaršího
  const s = story(); s.gasW = (s.gasW || 0) + n; let c = 0;
  if (fuelShort()) for (const k of state.trucks) { if (s.gasW < GAS_WOOD) break; if (motor(k) && !k.gas) { k.gas = true; s.gasW -= GAS_WOOD; c++; } }
  if (c) { s.gasN = (s.gasN || 0) + c; notify('🪵 Na dřevoplyn přestavěno vozidel: <b>' + c + '</b>. ' + (gasLeft() ? 'Zbývá jich ' + gasLeft() + '.' : 'Všechna už jezdí naplno.')); state.hudDirty = true; }
}
export const gasNote = () => !fuelShort() ? '' : '🪵 <b>Dřevoplyn:</b> ' + (gasLeft() ? 'zbývá přestavět ' + gasLeft() + ' vozidel, na každé ' + GAS_WOOD + ' dřeva (v zásobě ' + Math.floor(story().gasW || 0) + '). Dřevo vozíš na nákladní zastávku do ' + GAS_REACH + ' polí od depa.' : 'všechna vozidla jsou přestavěná.');

// ---- zavřený most (zavrel.js) ---- tady jen čtení, aby se pathfinding.js nemusel ptát celé hry
export const shutNow = () => { const s = inWar() && state.firm.story.shut; return s && s.on ? s : null; };
let shutFrom = null, shutSet = null; export function shutCells() { const s = shutNow(); if (!s) return null; if (shutFrom !== s.cells) { shutFrom = s.cells; shutSet = new Set(s.cells); } return shutSet; }   // čísla polí y * N + x, nebo null
