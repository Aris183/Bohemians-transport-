// Uvítací obrazovka na šířku: název hry a obrázek (intro.webp). Telefon držený na výšku ji má pootočenou, takže hra vypadá na šířku hned od otevření odkazu.
// Celou obrazovku a skutečné otočení dovolí prohlížeč až po klepnutí, proto je zapíná tlačítko Hrát. Kde to neumí (iPhone), zůstane prosba o otočení a volba hrát na výšku.
import { goFull } from './phone.js';

const root = document.documentElement, tall = matchMedia('(orientation: portrait)'), KEY = 'bt-uvod', TALL = 'bt-na-vysku';
const store = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch (e) { return null; } };
export const showIntro = () => root.classList.add('intro');
export const wantsIntro = () => tall.matches && navigator.maxTouchPoints > 0 && !store(TALL);   // na výšku na dotykovém zařízení
// first = ukázat i na šířku (první otevření hry v téhle kartě); done() se zavolá, až hráč klepne a obrazovka zmizí.
export function initIntro(first, done = () => {}) {
  const box = document.getElementById('rotate'), go = document.getElementById('rp'), pic = box.querySelector('.pic'); if (store(TALL)) root.classList.add('portrait-ok');
  const end = () => { root.classList.remove('intro', 'by-hand'); done(); }, ok = () => { root.classList.add('portrait-ok'); store(TALL, 1); end(); };
  if (!pic) { go.addEventListener('click', ok); return; }   // Test 3D má jen prostou výzvu
  if (first && !store(KEY)) root.classList.add('intro');
  let timer = 0; const landed = () => { clearTimeout(timer); go.textContent = '▶ HRÁT'; end(); };
  go.addEventListener('click', () => {
    store(KEY, 1); if (root.classList.contains('by-hand')) return ok(); clearTimeout(timer);
    goFull(true).then(() => { if (!tall.matches) return landed(); timer = setTimeout(() => { if (!tall.matches) return landed(); root.classList.add('by-hand'); go.textContent = 'Hrát i na výšku'; }, 1500); });
  });
  tall.addEventListener('change', () => { if (!tall.matches && store(KEY)) landed(); });   // displej se otočil (sám po Hrát, nebo rukou)
}
