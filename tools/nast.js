// Pomocník testů pro okno Nastavení (src/settingsui.js). setting(p, skupina, klíč, volba) přepne řádek a vrátí jeho nový stav: vypínač true/false, volba její název. Bez čtvrtého údaje jen klepne na (první) tlačítko.
exports.setting = (p, g, k, t) => p.evaluate(([g, k, t]) => {
  const q = s => document.querySelector('#set ' + s); if (!q('[data-g=' + g + ']')) return null; q('[data-g=' + g + ']').click(); if (!q('[data-s=' + k + ']')) return null; const b = [...q('[data-s=' + k + ']').querySelectorAll('button')].find(e => !t || e.textContent === t); if (!b) return null; b.click();
  const r = q('[data-s=' + k + ']'), s = r && r.querySelector('.sw'), o = r && r.querySelector('.on'); return s ? s.getAttribute('aria-checked') === 'true' : o ? o.textContent : '';
}, [g, k, t]);
exports.openSet = p => p.evaluate(() => { const q = [...document.querySelectorAll('#ov button, #menu button')].find(e => /Nastavení$/.test(e.textContent)); if (q) q.click(); return !!document.getElementById('set'); });   // z otevřené nabídky ☰ nebo z hlavního menu
exports.closeSet = p => p.evaluate(() => document.querySelector('#set .x').click());
