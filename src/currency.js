// Značka měny podle data ve hře. Mění se jen značka, částky zůstávají (rozhodnutí autora: ani reforma 1953 peníze nepřepočítá). Nezná obrazovku.
// Prameny: zákon 187/1919 (koruna československá od 10. 4. 1919), dekret 91/1945 Sb. (Kčs od 1. 11. 1945, předtím Kč, K a Ks v poměru 1 : 1), měnová odluka 8. 2. 1993.
// Zjednodušení: firma má jednu pokladnu, takže za války je i na Slovensku značka K (ve skutečnosti Ks).
import { state, notify } from './state.js';

const SAME = ' Tvoje peníze i ceny zůstávají stejné.';
// at = [rok, měsíc, den], sign = značka od toho dne (bez ní se jen vydá zpráva), text = zpráva hráči
export const CURRENCY = [
  { at: [1919, 4, 10], sign: 'Kč', text: '<b>Máme vlastní měnu.</b> Místo rakousko-uherské koruny platí koruna československá, značka Kč.' + SAME },
  { at: [1939, 3, 15], sign: 'K', text: '<b>Přichází okupace a s ní jiná měna.</b> V protektorátu platí protektorátní koruna, značka K.' + SAME },
  { at: [1945, 11, 1], sign: 'Kčs', text: '<b>Koruna československá je zpátky.</b> Od 1. listopadu má značku Kčs.' + SAME },
  { at: [1953, 6, 1], text: '<b>Měnová reforma.</b> Hotovost do 300 korun se mění v poměru 5 : 1, ostatní 50 : 1. Lidé přišli o úspory. Tvé firmě hra peníze nebere.' },
  { at: [1993, 2, 8], sign: 'Kč', text: '<b>Měna se rozdělila.</b> Česko má korunu českou, značka Kč.' + SAME },
].map(c => ({ ...c, day: c.at[0] * 360 + (c.at[1] - 1) * 30 + c.at[2] - 1 }));
export const signOn = (year, month = 1, day = 1) => { const n = year * 360 + (month - 1) * 30 + day - 1; let s = 'K'; for (const c of CURRENCY) if (c.sign && n >= c.day) s = c.sign; return s; };
export const czk = () => signOn(state.startYear, 1, 1 + state.day);   // dnešní značka do textů: 120 + ' ' + czk()
export function currencyDaily() { const n = state.startYear * 360 + state.day, c = CURRENCY.find(q => q.day === n); if (c) notify('💰 ' + c.text); }
