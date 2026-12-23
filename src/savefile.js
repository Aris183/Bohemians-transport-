// Uložená hra jako soubor: stažení, poslání přes sdílení v telefonu a výběr souboru k nahrání. Obsah je stejný jako v pozici prohlížeče (saves.js).
// Přípona .txt: e-mail i chat takový soubor pošlou beze změny a jde sdílet i z Androidu.
import { state } from './state.js';
import { gameText } from './saves.js';

const nameNow = () => { const d = state.day, p = n => String(n).padStart(2, '0'); return 'bohemian-transport-' + (state.startYear + Math.floor(d / 360)) + '-' + p(Math.floor(d % 360 / 30) + 1) + '-' + p(Math.floor(d % 30) + 1) + '.txt'; };
const fileNow = () => new File([gameText()], nameNow(), { type: 'text/plain' });

export function downloadGame() {
  const f = fileNow(), a = document.createElement('a'), url = URL.createObjectURL(f); a.href = url; a.download = f.name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); return f.name;
}
export function canShare() { try { return !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.txt', { type: 'text/plain' })] }); } catch (e) { return false; } }
// Vrátí text pro hráče, nebo null, když sdílení sám zavřel.
export const shareGame = () => navigator.share({ files: [fileNow()], title: 'Bohemian Transport' }).then(() => 'Hra odeslána.', e => e.name === 'AbortError' ? null : 'Sdílení se nepovedlo, použij Uložit do souboru.');
export function pickGame(done) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.txt,.json,text/plain,application/json'; i.style.display = 'none';
  i.addEventListener('change', () => { const f = i.files[0]; i.remove(); if (f) f.text().then(done, () => done('')); });
  i.addEventListener('cancel', () => i.remove()); document.body.appendChild(i); i.click();
}
