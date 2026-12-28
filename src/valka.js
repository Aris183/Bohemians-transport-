// Příběh, kapitola 2 Válka a obnova: co je v jejích letech jinak (prodej vozidel, zprávy) a kolik čeho hráč kam dovezl. Jen data a čtení stavu, nezná obrazovku. Úkoly jsou ve story2.js, návrh a zdroje v NAVRH-kapitola2.md.
// Platí jen v příběhu a jen v kapitole 2 (state.firm.story.ch = 2). Pravidla: vážně a věcně, bez bojů, ztráty na životech se neukazují ani nepočítají.
import { state } from './state.js';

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
  [[1945, 5, 9], 'Válka v Evropě skončila', 'Dopravu je potřeba znovu rozjet. Auta a autobusy se zase prodávají.'],
];
// Jednou za den: zprávy, na které právě přišla řada. Kdo kapitolu začne později, starší zprávy nedostane.
export function warNews() {
  const s = story(), out = []; if (!inWar()) return out; if (s.said === undefined) s.said = NEWS.filter(n => dayAt(...n[0]) < state.day).length;
  while (s.said < NEWS.length && dayAt(...NEWS[s.said][0]) <= state.day) { const n = NEWS[s.said++]; out.push({ head: n[1], text: n[2] }); } return out;
}
// Do města se něco dovezlo (volá growth.js u každé dodávky hráče).
export function warGet(town, cargo, n) { if (!inWar()) return; const s = story(), g = s.got || (s.got = {}), k = town + ':' + cargo; g[k] = Math.round(((g[k] || 0) + n) * 100) / 100; }
export const warGot = (town, cargo) => { const s = story(); return Math.floor(((s && s.got) || {})[town + ':' + cargo] || 0); };
