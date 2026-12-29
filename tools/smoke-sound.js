// Zvuk a hudba: nic se nestahuje před prvním klepnutím, nahrávky se načtou a smyčky hrají podle okolí, chybějící soubor nahradí jednoduchý zvuk,
// vypnutý zvuk a pauza = ticho, omezení počtu, soubory odpovídají seznamu zdrojů, přehrávač hudby (na vygenerovaném tónu), stránka lab/zvuky.html.
// Spuštění: python3 -m http.server 8765 &   NODE_PATH=$(npm root -g) node tools/smoke-sound.js [složka na snímky]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'); const OUT = process.argv[2], ROOT = path.join(__dirname, '..');
const URL0 = 'http://localhost:8765';
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] }), bad = [], ok = (c, t) => { if (!c) bad.push(t); };
  const open = async (block) => {
    const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage(), got = []; await p.addInitScript(() => localStorage.setItem('bohemian-transport-dilna', '1'));
    p.on('pageerror', e => bad.push(e.message)); p.on('request', r => { if (/audio\//.test(r.url())) got.push(r.url().split('/').pop()); });
    if (block) await p.route('**/audio/sfx/*', r => r.fulfill({ status: 404, body: '' }));
    await p.addInitScript(() => { window.AN = null; const C = window.AudioContext; window.AudioContext = class extends C { constructor(...a) { super(...a); window.AC = this; } createDynamicsCompressor() { const g = super.createDynamicsCompressor(); window.AN = this.createAnalyser(); AN.fftSize = 16384; g.connect(AN); return g; } }; });   // měří hlasitost celé hry (za omezovačem špiček)
    await p.goto(URL0 + '/?2d'); await p.waitForTimeout(400);
    await p.evaluate(() => { window.M = n => import('/src/' + n + '.js'); window.wait = ms => new Promise(r => setTimeout(r, ms)); window.level = async ms => { let m = 0; const d = new Float32Array(16384), t = performance.now(); while (performance.now() - t < ms) { AN.getFloatTimeDomainData(d); for (const v of d) m = Math.max(m, Math.abs(v)); await wait(100); } return m; }; window.go = t => { const q = [...document.querySelectorAll('#menu button')].find(x => x.textContent.includes(t)); if (q) q.click(); return !!q; }; });
    return { p, got };
  };
  // 1. běžná hra
  const { p, got } = await open();
  ok(!got.length, 'nahrávky se stahují před klepnutím: ' + got);
  const wiki = []; p.on('request', q => { if (/wikimedia/.test(q.url())) wiki.push(q.url()); });
  await p.mouse.click(5, 5); await p.waitForTimeout(100); ok(await p.evaluate(() => !!window.AC), 'po klepnutí chybí AudioContext');
  await p.evaluate(async () => { go('Nová hra'); await wait(100); go('Testovací'); await wait(100); go('Testovací'); await wait(900); });
  const files = await p.evaluate(async () => {
    const S = await M('samples'), o = {}; for (const n of Object.keys(S.SAMPLES)) { const t = performance.now(); while (!S.sample(n) && S.sampleState(n) !== 'bad' && performance.now() - t < 8000) await wait(30); const b = S.sample(n); o[n] = b ? { file: S.SAMPLES[n].file, loop: S.SAMPLES[n].loop, len: b.duration, ch: b.numberOfChannels, vol: S.SAMPLES[n].vol } : null; } return o;
  });
  const names = Object.keys(files), src = fs.readFileSync(ROOT + '/audio/ZDROJE.md', 'utf8'), disk = fs.readdirSync(ROOT + '/audio/sfx').filter(f => f !== '.gitkeep');
  ok(names.length >= 6, 'málo nahrávek: ' + names.length);
  for (const n of names) { const f = files[n]; if (!f) { bad.push('nenačetl se ' + n); continue; } const row = src.split('\n').find(l => l.startsWith('| ' + f.file + ' ')) || ''; ok((/CC0|volné dílo/.test(row) && /https:\/\/(commons\.wikimedia\.org\/wiki\/File:|opengameart\.org\/content\/)/.test(row) || /vlastní dílo/.test(row)), 'zdroj nebo licence chybí: ' + f.file); ok(!f.loop || f.loop[0] + f.loop[1] <= f.len, n + ': smyčka je delší než soubor'); ok(disk.includes(f.file), 'chybí soubor ' + f.file); ok(f.ch === 1, n + ' není mono'); }
  disk.forEach(d => ok(names.some(n => files[n] && files[n].file === d), 'nepoužitý soubor ' + d));
  const size = disk.reduce((a, f) => a + fs.statSync(ROOT + '/audio/sfx/' + f).size, 0); ok(size < 1.2e6, 'zvuky mají ' + size + ' B');
  // smyčky v Testovacím světě: najede na každý vlak, auto a letadlo
  const heard = await p.evaluate(async () => {
    const S = await M('samples'), { state: st } = await M('state'), T = await M('trucks'), C = await M('camera'), { settings } = await M('settings'), o = { all: {}, max: 0 };
    settings.sound = true; settings.volume = 100; (await M('sound')).applyVolume(); st.paused = false; st.money = 1e8; C.cam.z = 2; o.out = st.trucks.filter(k => { T.dispatchTruck(k); return k.out; }).length;
    const seen = new Set(); for (let i = 0; i < 60; i++) { const v = st.trucks.filter(k => k.out && k.v > 0), k = v.find(q => !seen.has(q.id ?? q)) || v[0]; if (k) { seen.add(k.id ?? k); C.lookAt(k.x, k.y); } await wait(180); const q = S.playing(); q.loops.forEach(n => { o.all[n] = (o.all[n] || 0) + 1; }); o.max = Math.max(o.max, q.loops.length); }
    o.level = await level(600); st.paused = true; await wait(1800); o.paused = S.playing().loops.length; o.quiet = await level(400); return o;
  });
  console.log('smyčky slyšené v Testovacím světě:', JSON.stringify(heard));
  ok(Object.keys(heard.all).length >= Math.min(4, names.filter(n => files[n] && files[n].loop).length), 'smyčky nehrají'); for (const n of ['car', 'rails', 'prop']) ok(heard.all[n], 'není slyšet ' + n); ok(heard.max <= 5, 'hraje moc smyček: ' + heard.max); ok(heard.level > 0.003, 'hra je tichá: ' + heard.level); ok(heard.level < 1, 'hra přebuzuje: ' + heard.level); ok(!heard.paused && heard.quiet < 0.01, 'při pauze není ticho: ' + heard.quiet);
  // motorová lokomotiva a loď: smyčka patří správnému vozidlu a z dálky mlčí
  const kinds = await p.evaluate(async () => { const { state: st } = await M('state'), T = await M('trucks'), A = await M('ambience'), S = await M('samples'), dl = (await M('config')).LOCOS.find(l => l.kind === 'diesel'), one = st.trucks.find(k => T.isTrain(k)), tr = one && dl && { ...one, loco: dl.id }, sh = st.trucks.find(k => k.ship), o = {}; if (tr) o.diesel = !!A.trainLoops({ ...tr, v: 0.05 }, 1).diesel; if (sh) { const old = st.trucks; st.trucks = [{ ...sh, out: true, v: 0.05 }]; o.ship = !!A.shipLoops(sh.x, sh.y, 1).ship && !A.shipLoops(sh.x + 40, sh.y, 1).ship; st.trucks = old; } o.have = !!S.SAMPLES.diesel && !!S.SAMPLES.ship; return o; });
  console.log('druhy:', JSON.stringify(kinds)); ok(kinds.diesel === true && kinds.ship === true && kinds.have, 'motorová lokomotiva nebo loď nemá zvuk: ' + JSON.stringify(kinds));
  // jednorázové zvuky, omezení počtu, bourání, vypnutí, jednoduché zvuky
  const one = await p.evaluate(async () => {
    const S = await M('samples'), Z = await M('sound'), { settings } = await M('settings'), { state: st } = await M('state'), o = {};
    for (let i = 0; i < 40; i++) for (const n of ['build', 'coin', 'splash', 'crash', 'whistle', 'hornDiesel', 'raze']) S.shot(n); o.shots = S.playing().shots; o.loud = await level(400); await wait(6000); o.after = S.playing().shots;
    st.sfxQ = ['build', 'raze', 'build']; Z.soundTick(0.05); o.queue = st.sfxQ.length;
    settings.recorded = false; await wait(1500); const n0 = S.playing().shots; Z.sfx('coin'); o.simple = S.playing().shots - n0; o.simpleLevel = await level(200); settings.recorded = true;
    settings.sound = false; Z.applyVolume(); await wait(1500); Z.sfx('crash'); o.off = await level(300); settings.sound = true; Z.applyVolume(); return o;
  });
  console.log('jednorázové:', JSON.stringify(one));
  ok(one.shots > 0 && one.shots <= 6 && one.after === 0, 'počet krátkých zvuků: ' + one.shots + '/' + one.after); ok(one.queue === 0, 'fronta událostí se nevyprázdnila'); ok(one.simple === 0 && one.simpleLevel > 0.005, 'jednoduché zvuky: ' + JSON.stringify(one)); ok(one.loud < 1, 'víc zvuků naráz přebuzuje: ' + one.loud); ok(one.off < 1e-4, 'vypnutý zvuk je slyšet: ' + one.off);
  // menu: přepínač, hudba skrytá
  const menu = await p.evaluate(async () => { document.getElementById('mn').click(); await wait(100); go('Nastavení'); const q = s => document.querySelector('#set ' + s); q('[data-g=zvuk]').click(); const on = k => q('[data-s=' + k + '] .sw').getAttribute('aria-checked') === 'true', o = { rec: on('recorded'), music: !on('musicOn'), next: !!q('[data-s=next]'), def: (await M('settings')).settings.musicOn }; q('[data-s=recorded] .sw').click(); o.simple = !on('recorded'); q('[data-s=recorded] .sw').click(); return o; });
  ok(menu.rec && menu.simple, 'přepínač zvuků: ' + JSON.stringify(menu)); ok(menu.music && menu.next === false && menu.def !== true, 'hudba v Nastavení: ' + JSON.stringify(menu)); ok(!wiki.length, 'vypnutá hudba stahuje: ' + wiki);
  const tr = await p.evaluate(async () => (await M('music')).TRACKS); ok(tr.length && new Set(tr.map(q => q.file)).size === tr.length && tr.every(q => q.name && q.author && (/^https:\/\/upload\.wikimedia\.org\//.test(q.file) || /^[\w-]+\.mp3$/.test(q.file))), 'seznam skladeb'); if (OUT) await p.screenshot({ path: OUT + '/nastaveni.png' });
  // 2. přehrávač na vygenerovaném tónu
  const music = await p.evaluate(async () => {
    const X = await M('music'), { settings } = await M('settings'), o = {}, wav = (f, s) => { const n = 8000 * s, d = new DataView(new ArrayBuffer(44 + n)), w = (i, t) => [...t].forEach((c, j) => d.setUint8(i + j, c.charCodeAt(0))); w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); for (let i = 0; i < n; i++) d.setUint8(44 + i, 128 + 60 * Math.sin(i / 8000 * f * 6.283)); return URL.createObjectURL(new Blob([d.buffer], { type: 'audio/wav' })); };
    const l = [300, 400, 500].map(f => ({ file: wav(f, 1), name: 'Tón ' + f })); let max = 0; for (let i = 0; i < 200; i++) { const s = X.shuffled(l, l[0]); if (s[0] === l[0] || new Set(s).size !== 3) max++; } o.shuffle = max;
    const A = window.Audio, made = []; window.Audio = function (...a) { const e = new A(...a); made.push(e); return e; };
    settings.musicOn = true; X.setTracks(l); await wait(300); o.first = X.nowPlaying() && X.nowPlaying().name; const seen = new Set([o.first]); for (let i = 0; i < 28; i++) { await wait(100); if (X.nowPlaying()) seen.add(X.nowPlaying().name); } o.seen = seen.size; o.players = made.length; o.vol = made[0] && made[0].volume;
    X.nextTrack(); await wait(200); o.next = !!X.nowPlaying(); settings.musicOn = false; X.syncMusic(); o.off = X.nowPlaying(); settings.musicOn = true; X.syncMusic(); await wait(200); o.on = !!X.nowPlaying();
    Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); await wait(100); o.hidden = X.nowPlaying(); o.ctx = AC.state; delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); await wait(200); o.back = !!X.nowPlaying(); o.ctx2 = AC.state;
    document.querySelector('#set .x').click(); await wait(50); go('Nastavení'); document.querySelector('#set [data-g=zvuk]').click(); const t = document.getElementById('set').textContent; o.rows = document.querySelector('#set [data-s=musicOn] .sw').getAttribute('aria-checked') === 'true' && ['Hlasitost hudby40 %', 'Právě hrajeTón', 'Další skladba'].every(q => t.includes(q));
    X.setTracks([{ file: 'neni-1.mp3', name: 'a' }, { file: 'neni-2.mp3', name: 'b' }]); await wait(800); o.broken = X.nowPlaying(); X.setTracks([]); o.empty = X.hasMusic(); return o;
  });
  console.log('hudba:', JSON.stringify(music));
  ok(music.shuffle === 0 && music.first && music.seen === 3 && music.players === 1 && Math.abs(music.vol - 0.16) < 0.001 && music.next && !music.off && music.on && !music.hidden && music.back && music.rows && !music.broken && !music.empty, 'přehrávač hudby: ' + JSON.stringify(music)); ok(music.ctx === 'suspended' && music.ctx2 === 'running', 'zvuk na pozadí: ' + music.ctx + '/' + music.ctx2);
  // 3. chybějící soubory: hra běží a ozve se náhrada
  const q = await open(true); await q.p.mouse.click(5, 5);
  const miss = await q.p.evaluate(async () => { go('Nová hra'); await wait(100); go('Testovací'); await wait(100); go('Testovací'); await wait(1500); const Z = await M('sound'), S = await M('samples'), { state: st } = await M('state'); st.paused = true; await wait(500); Z.sfx('coin'); await wait(300); const s = S.sampleState('coin'); await wait(300); Z.sfx('coin'); return { s, l: await level(200), shots: S.playing().shots }; });
  ok(miss.s === 'bad' && miss.l > 0.003 && miss.shots === 0, 'chybějící soubor: ' + JSON.stringify(miss));
  // 4. stránka na poslech
  const z = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })).newPage(); z.on('pageerror', e => bad.push('zvuky.html: ' + e.message)); await z.goto(URL0 + '/lab/zvuky.html'); await z.waitForTimeout(500);
  const rows = await z.evaluate(() => [...document.querySelectorAll('.z')].map(r => r.textContent)); ok(rows.length === names.length && rows.every(r => !r.includes('?') && /stránka zdroje|Vlastní zvuk/.test(r)), 'zvuky.html: ' + rows.filter(r => r.includes('?'))); ok(await z.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'zvuky.html přetéká');
  for (let i = 0; i < rows.length; i++) { await z.locator('.z button').nth(i).tap(); await z.waitForTimeout(250); } ok(await z.evaluate(() => document.querySelectorAll('.on').length <= 1 && !document.getElementById('chyba').textContent), 'zvuky.html: přehrávání'); if (OUT) await z.screenshot({ path: OUT + '/zvuky.png' });
  console.log('nahrávek ' + names.length + ', celkem ' + Math.round(size / 1024) + ' kB'); console.log(bad.length ? 'CHYBA: ' + bad.join('; ') : 'OK: zvuk a hudba'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
