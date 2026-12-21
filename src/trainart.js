// Vzhled lokomotiv a vagónů ve skutečných poměrech (1 pole = TILE_M metrů). Jen kreslení: nezná stav hry kromě údajů v `spec`.
// Díly se zadávají v metrech podél vozidla (a = od zadního konce, 0 až délka), výška z v metrech nad hlavou kolejnice.
// Díly se řadí podle polohy po ose (dál od diváka dřív), kola na vzdálené straně se kreslí před tělem, kola na blízké straně po něm.
import { TILE_M } from './config.js';

const VZ = 1.67;    // pixelů na metr výšky (stejný poměr jako 1 pole = TILE_M metrů)
const WIDTH = 3;    // šířka vozidla v metrech

// env = pomocníci z renderer.js: ctx, P, box, wallL, wallR, shade, HW, HH
// it = { k, i, x, y, face }, spec = { kind, id, lenM, look, full, running, broken, now }
export function drawCar(env, it, spec) {
  const { ctx, P, box, wallL, wallR, shade, HW, HH } = env;
  const f = it.face || 0, alongX = f % 2 === 0, sg = (f === 0 || f === 1) ? 1 : -1;
  const Lm = spec.lenM, Lt = Lm / TILE_M, Wt = WIDTH / TILE_M, cx = it.x + 0.5, cy = it.y + 0.5;
  const x0 = alongX ? cx - Lt / 2 : cx - Wt / 2, y0 = alongX ? cy - Wt / 2 : cy - Lt / 2;
  const layers = [[], [], []];
  const atOf = (a, len = 0) => (sg > 0 ? a : Lm - a - len) / TILE_M;   // poloha po ose ve světě (v polích od začátku vozidla)
  const add = (layer, key, fn) => layers[layer].push({ key, fn });

  // kvádr: a, len = podél, z, h = výška, inset = odsazení od boků (m), o.lat = [od, do] příčně (m), o.layer, o.k
  function bp(a, len, z, h, col, top, inset = 0, o = {}) {
    const l0 = (o.lat ? o.lat[0] : inset) / TILE_M, l1 = (o.lat ? o.lat[1] : WIDTH - inset) / TILE_M, at = atOf(a, len), ln = len / TILE_M;
    const hx = alongX ? x0 + at : x0 + l0, hy = alongX ? y0 + l0 : y0 + at, hw = alongX ? ln : l1 - l0, hd = alongX ? l1 - l0 : ln;
    const host = { x: hx, y: hy, w: hw, d: hd, a, len, key: o.k ?? at + ln / 2 };
    add(o.layer ?? 1, host.key, () => box(hx, hy, hw, hd, z * VZ, h * VZ, col, top));
    return host;
  }
  // obdélník (okno, dveře) na blízké stěně kvádru host: od a0 do a1 podél, výška z0 až z1
  function dec(host, a0, a1, z0, z1, col, layer = 1) {
    let u0 = (a0 - host.a) / host.len, u1 = (a1 - host.a) / host.len;
    if (sg < 0) { const t = u0; u0 = 1 - u1; u1 = 1 - t; }
    add(layer, host.key + 0.0001, () => alongX ? wallL(host.x, host.y, host.w, host.d, u0, u1, z0 * VZ, z1 * VZ, col) : wallR(host.x, host.y, host.w, host.d, u0, u1, z0 * VZ, z1 * VZ, col));
  }
  const worldAt = (a, lat) => { const at = atOf(a); return alongX ? [x0 + at, y0 + lat / TILE_M] : [x0 + lat / TILE_M, y0 + at]; };
  // kolo (kotouč v rovině podél vozidla): a, poloměr r (m); near = blízká strana
  function wheel(a, r, near) {
    const [wx, wy] = worldAt(a, near ? WIDTH + 0.02 : -0.02), rt = r / TILE_M, rp = r * VZ, p = P(wx, wy);
    add(near ? 2 : 0, atOf(a) + (near ? 1 : 0), () => {
      ctx.save(); ctx.translate(p[0], p[1] - rp);
      ctx.transform(alongX ? HW * rt : HW * rt, HH * rt, 0, -rp, 0, 0);
      ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.2832); ctx.fillStyle = '#101012'; ctx.fill();
      if (near) { ctx.beginPath(); ctx.arc(0, 0, 0.62, 0, 6.2832); ctx.fillStyle = '#34343a'; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 0.2, 0, 6.2832); ctx.fillStyle = '#a8a8b0'; ctx.fill(); }
      ctx.restore();
    });
  }
  // vodorovný válec (kotel, kulatina): od a0 do a1, střed ve výšce zc, poloměr r; bands = [[od, do, barva]] jako zlomky délky
  function tube(a0, a1, zc, r, col, bands = [], lat = WIDTH / 2) {
    const len = a1 - a0, n = Math.max(4, Math.round(len / TILE_M * 14)), rt = r / TILE_M, rp = r * VZ;
    add(1, atOf(a0, len) + len / 2 / TILE_M, () => {
      for (let j = 0; j < n; j++) {
        const t = sg > 0 ? j / (n - 1) : 1 - j / (n - 1), b = bands.find(q => t >= q[0] && t <= q[1]), c = b ? b[2] : col, [wx, wy] = worldAt(a0 + len * t, lat), p = P(wx, wy);
        ctx.save(); ctx.translate(p[0], p[1] - zc * VZ);
        ctx.transform(alongX ? -HW * rt : HW * rt, HH * rt, 0, -rp, 0, 0);
        ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.2832); ctx.fillStyle = shade(c, 0.62); ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0.3, 0.72, 0, 6.2832); ctx.fillStyle = shade(c, 0.9); ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0.55, 0.34, 0, 6.2832); ctx.fillStyle = shade(c, 1.15); ctx.fill();
        if (j === (sg > 0 ? n - 1 : 0)) { ctx.beginPath(); ctx.arc(0, 0, 0.82, 0, 6.2832); ctx.fillStyle = shade(c, 0.45); ctx.fill(); }   // čelo válce
        ctx.restore();
      }
    });
  }
  // svislý válec (komín, dóm): a, příčná poloha lat, spodek z, poloměr r, výška h
  function vcyl(a, lat, z, r, h, col) {
    const [wx, wy] = worldAt(a, lat), p = P(wx, wy), rx = 1.4142 * HW * r / TILE_M, ry = 1.4142 * HH * r / TILE_M, yb = p[1] - z * VZ, yt = yb - h * VZ;
    add(1, atOf(a) + 0.0002, () => {
      ctx.beginPath(); ctx.moveTo(p[0] - rx, yt); ctx.lineTo(p[0] - rx, yb); ctx.ellipse(p[0], yb, rx, ry, 0, Math.PI, 0, true); ctx.lineTo(p[0] + rx, yt); ctx.closePath(); ctx.fillStyle = shade(col, 0.62); ctx.fill();
      ctx.beginPath(); ctx.moveTo(p[0] - rx, yt); ctx.lineTo(p[0] - rx, yb); ctx.ellipse(p[0], yb, rx, ry, 0, Math.PI, Math.PI * 1.5); ctx.lineTo(p[0] - rx * 0.2, yt); ctx.closePath(); ctx.fillStyle = shade(col, 0.88); ctx.fill();
      ctx.beginPath(); ctx.ellipse(p[0], yt, rx, ry, 0, 0, 6.2832); ctx.fillStyle = shade(col, 1.12); ctx.fill();
    });
  }
  const lamp = (a, z) => bp(a, 0.3, z, 0.5, '#ffeaa0', '#fff6cc', 1.2);
  const kind = spec.kind;
  const frame = (a, len, z = 0.9) => bp(a, len, z, 0.7, '#2a2a2e', null, 0.3, { k: -1 });

  if (kind === 'steam') {   // parní lokomotiva s tendrem: tendr s uhlím, kabina, kotel s pásy, dóm, komín, válce, tři páry kol
    const paint = spec.id === 1 ? '#7a3326' : spec.id === 2 ? '#2f5f45' : '#2a4a78', boiler = spec.id === 3 ? '#1f2b45' : '#202838';
    frame(0.2, 20.8);
    bp(0, 7.2, 1.5, 2.3, '#1e1e22', null, 0.1); bp(0, 7.2, 3.5, 0.25, '#55555e', null, 0.1); bp(0.5, 6.2, 3.75, 0.8, '#0e0c09', '#1a1712', 0.6);
    const cab = bp(7.6, 2.8, 1.5, 3.3, paint, null, 0.1); dec(cab, 8.1, 9.2, 3.2, 4.3, '#f0e3a8'); dec(cab, 9.4, 10.2, 3.2, 4.3, '#f0e3a8'); bp(7.4, 3.2, 4.8, 0.3, '#3a2a22', null, 0);
    tube(10.4, 19.4, 3.3, 1.3, boiler, [[0.19, 0.22, '#9a8838'], [0.55, 0.58, '#9a8838'], [0.93, 1, '#141416']]);
    vcyl(18.8, 1.5, 4.5, 0.32, 1.1, '#1c1c1e'); vcyl(18.8, 1.5, 5.6, 0.5, 0.25, '#3a3a3e'); vcyl(14.6, 1.5, 4.5, 0.5, 0.7, '#9a8838'); vcyl(12.6, 1.5, 4.5, 0.35, 0.5, '#9a8838');
    bp(10.4, 9, 1.9, 0.15, '#333338', null, 0.1); bp(15.8, 3.2, 1.2, 0.9, '#35353a', null, 0); bp(19.5, 0.5, 0.9, 1.0, '#8a2a2a', null, 0.2); lamp(19.2, 4.2);
    [12.3, 14.1, 15.9].forEach(a => { wheel(a, 0.8, false); wheel(a, 0.8, true); });
    [18, 19.1].forEach(a => { wheel(a, 0.45, false); wheel(a, 0.45, true); }); [9.9].forEach(a => { wheel(a, 0.55, false); wheel(a, 0.55, true); });
    [1.2, 2.6, 4.8, 6.2].forEach(a => { wheel(a, 0.5, false); wheel(a, 0.5, true); });
    bp(12.3, 3.7, 0.7, 0.18, '#8a2a2a', null, 0, { lat: [WIDTH + 0.05, WIDTH + 0.12], layer: 2, k: 12 / TILE_M });   // spojovací tyč
  } else if (kind === 'diesel') {   // motorová: kabiny na obou koncích, kapoty, mříže, bogie
    const green = spec.id === 4, body = green ? '#3f7a4a' : '#b8502a', band = green ? '#e0b83a' : '#e0d8b8';
    frame(0.3, 15.9);
    const bd = bp(0, 16.5, 1.3, 2.0, body, null, 0); bp(0, 16.5, 3.3, 0.7, band, null, 0);
    bp(0, 1.4, 3.6, 0.9, body, null, 0.05); bp(15.1, 1.4, 3.6, 0.9, body, null, 0.05);
    dec(bd, 0.5, 1.6, 1.6, 2.0, '#223344'); dec(bd, 14.9, 16.0, 1.6, 2.0, '#223344');
    for (let i = 0; i < 9; i++) dec(bd, 3.4 + i * 1.2, 3.9 + i * 1.2, 0.5, 1.9, shade(body, 0.35));
    bp(5, 6, 4.35, 0.3, '#444', null, 0.6); bp(2.5, 1.4, 4.35, 0.25, '#2b2b30', null, 1); lamp(16.2, 2.7); lamp(0, 2.7);
    [1.8, 3.3, 13.2, 14.7].forEach(a => { wheel(a, 0.55, false); wheel(a, 0.55, true); }); bp(5.5, 5.5, 0.4, 0.35, '#3a3a3e', null, 0.4, { k: -0.5 });
  } else if (kind === 'electric') {   // elektrická: modrá skříň, bílý pruh, střecha s pantografem
    frame(0.3, 16.4);
    const bd = bp(0, 17, 1.3, 2.8, '#2f5f9a', null, 0); dec(bd, 0, 17, 1.5, 1.8, '#e8e8e8'); dec(bd, 0.5, 1.8, 1.9, 2.7, '#bcd8e8'); dec(bd, 15.2, 16.5, 1.9, 2.7, '#bcd8e8');
    for (let i = 0; i < 6; i++) dec(bd, 3.5 + i * 1.5, 4.2 + i * 1.5, 0.4, 1.3, '#1c3a5a');
    bp(0.5, 16, 4.1, 0.3, '#44444c', null, 0.2); bp(5.4, 1.8, 6.3, 0.15, '#1a1a1a', null, 0.6);
    bp(6.2, 0.2, 4.4, 1.9, '#2b2b30', null, 1.4); lamp(16.7, 2.0); lamp(0, 2.0);
    [1.8, 3.3, 13.7, 15.2].forEach(a => { wheel(a, 0.55, false); wheel(a, 0.55, true); });
  } else if (kind === 'coach' || kind === 'mail') {   // osobní vůz (zelený, okna) a poštovní vůz (žlutý, dveře)
    const mail = kind === 'mail', col = mail ? '#d9ae30' : '#3f7a5a';
    frame(0.5, 18);
    const bd = bp(0, Lm, 1.2, 2.7, col, null, 0);
    if (mail) { dec(bd, 0.5, 18.5, 3.0, 3.4, '#c0392b'); dec(bd, 6, 8.5, 1.4, 3.4, '#5a4a20'); dec(bd, 10.5, 13, 1.4, 3.4, '#5a4a20'); dec(bd, 2, 3.2, 2.0, 2.8, '#9a8a50'); dec(bd, 15.5, 16.7, 2.0, 2.8, '#9a8a50'); }
    else { for (let i = 0; i < 8; i++) dec(bd, 1.6 + i * 2.1, 2.9 + i * 2.1, 1.9, 3.3, '#a8cce4'); dec(bd, 0.1, 0.8, 1.3, 3.4, '#2a4a38'); dec(bd, Lm - 0.8, Lm - 0.1, 1.3, 3.4, '#2a4a38'); }
    bp(0, Lm, 3.9, 0.45, mail ? '#8a8a8a' : '#d8d2b4', null, 0.1);
    [2.5, 4.0, Lm - 4, Lm - 2.5].forEach(a => { wheel(a, 0.5, false); wheel(a, 0.5, true); });
  } else {   // nákladní vůz: bočnice z prken, kůly a hromada nákladu
    const look = spec.look || { color: '#6d5846', top: '#5a4636' };
    frame(0.5, 18);
    const bd = bp(0, Lm, 1.2, 1.7, '#6a4a34', '#2a1e16', 0); dec(bd, 0, Lm, 2.5, 2.8, '#7a6250');
    for (let i = 0; i < 5; i++) bp(0.4 + i * 4.5, 0.4, 1.2, 1.75, '#3a2a1c', null, -0.05);   // kůl v rovině horního okraje bočnice
    if (spec.full > 0) {
      if (look.log) { [0.35, 1.5, 2.65].forEach((lat, i) => tube(0.5, Lm - 0.5, 3.0 + (i === 1 ? 0.9 : 0), 0.55, i === 1 ? '#8a6a42' : '#7a5a36', [], lat)); }
      else bp(0.5, Lm - 1, 2.9, 0.3 + 1.4 * spec.full, look.color, look.top, 0.4);
    } else bp(0.5, Lm - 1, 2.8, 0.05, '#241a12', '#241a12', 0.4);
    [2.5, 4.0, Lm - 4, Lm - 2.5].forEach(a => { wheel(a, 0.5, false); wheel(a, 0.5, true); });
  }
  // sloučení vrstev: vzdálené, tělo, blízké; v každé podle polohy po ose
  layers.forEach(L => { L.sort((p, q) => p.key - q.key).forEach(o => o.fn()); });
  if (kind === 'steam' && spec.running) {   // dým z komína
    const [wx, wy] = worldAt(18.8, 1.5), c = P(wx, wy);
    for (let j = 0; j < 4; j++) { const ph = (spec.now * 0.7 + j / 4) % 1; ctx.globalAlpha = 0.55 * (1 - ph); ctx.beginPath(); ctx.arc(c[0] + ph * 4, c[1] - 11 - ph * 18, 2 + ph * 4, 0, 6.2832); ctx.fillStyle = '#c8c8c8'; ctx.fill(); }
    ctx.globalAlpha = 1;
  }
}
