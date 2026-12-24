// Zprávy pro hráče: když jich v jednom kroku vznikne víc (Nový rok), nesmí jedna přepsat druhou.
// Spuštění: python3 -m http.server 8765 &  a  NODE_PATH=$(npm root -g) node tools/smoke-notice.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(), err = [];
  p.on('pageerror', e => err.push(e.message));
  await p.goto('http://localhost:' + (process.env.PORT || 8765) + '/?2d'); await p.waitForTimeout(300);
  const r = await p.evaluate(async () => {
    const { startNew } = await import('/src/main.js'), { state } = await import('/src/state.js'), { TRUCK_LIFE } = await import('/src/config.js'), G = await import('/src/gameLoop.js'), { settings } = await import('/src/settings.js');
    startNew({ size: 64, terrain: 'flat', towns: 'none' });
    const wait = ms => new Promise(ok => setTimeout(ok, ms));
    const run = async news => {   // poslední den roku → 1. ledna; vozidlu končí životnost, firma je v mínusu a vychází nový model
      settings.news = news; await wait(200); state.paused = true; await wait(120);
      const { introducedIn } = await import('/src/eras.js'); let y = 1; while (!introducedIn(state.startYear + y).length) y++;
      state.day = y * 360 - 1; state.tick = 0; state.notice = null; state.money = -50000; state.redMonths = 0; state.bankrupt = false; state.newsYear = null;
      state.trucks = [{ id: 1, type: 'truck', model: 0, cargo: 'wood', load: 0, x: 0, y: 0, home: { x: 0, y: 0 }, path: [], orders: [], out: false, cond: 100, broken: 0, built: (y - TRUCK_LIFE) * 360 }];
      let n = 0; while (state.day % 360 && n++ < 2000) G.update();
      const raw = state.notice || ''; await wait(150);
      return { raw, shown: document.body.innerText };
    };
    return { off: await run('off'), full: await run('full') };
  });
  await b.close();
  const bad = [], need = (ok, t) => { if (!ok) bad.push(t); };
  need(/v mínusu/.test(r.off.raw), 'chybí varování o mínusu'); need(/Dosloužilá/.test(r.off.raw), 'chybí dosloužilá vozidla'); need(/Nové modely/.test(r.off.raw), 'chybí nové modely');
  need(/Pozor, firma je v mínusu/.test(r.off.shown) && /Dosloužilá/.test(r.off.shown) && /📰 Rok/.test(r.off.shown), 'hráč nevidí všechny zprávy');
  need(/Dosloužilá/.test(r.full.shown) && !/📰 Rok/.test(r.full.shown), 's novinami: má zůstat jen to, co v novinách není');
  need(!err.length, 'chyby: ' + err.join(' | '));
  console.log(bad.length ? 'CHYBA: ' + bad.join('; ') + '\n' + JSON.stringify([r.off.raw, r.full.raw]) : 'OK: zprávy');
})();
