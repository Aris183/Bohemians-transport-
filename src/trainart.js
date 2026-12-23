// Vzhled lokomotiv a vagónů ve skutečných poměrech (1 pole = TILE_M metrů). Jen kreslení: nezná stav hry kromě údajů v `spec`.
// Díly se zadávají v metrech podél vozidla (a = od zadního konce, 0 až délka), výška z v metrech nad hlavou kolejnice.
// Díly se řadí podle polohy po ose (dál od diváka dřív), kola na vzdálené straně se kreslí před tělem, kola na blízké straně po něm.
import { snowOn, snowHold } from './seasons.js';
import { TILE_M } from './config.js';

const VZ = 1.67;    // pixelů na metr výšky (stejný poměr jako 1 pole = TILE_M metrů)
const WIDTH = 3;    // šířka vozidla v metrech

// env = pomocníci z renderer.js: ctx, P, box, wallL, wallR, shade, HW, HH
// it = { k, i, x, y, face }, spec = { kind, id, lenM, look, full, running, broken, now }
export function drawCar(env, it, spec) {
  const { ctx, P, box, wallL, wallR, shade, HW, HH } = env;
  const f = it.face || 0, alongX = f % 2 === 0, sg = (f === 0 || f === 1) ? 1 : -1;
  const Wm = spec.widthM || WIDTH, Lm = spec.lenM, Lt = Lm / TILE_M, Wt = Wm / TILE_M, cx = it.x + 0.5, cy = it.y + 0.5;
  const x0 = alongX ? cx - Lt / 2 : cx - Wt / 2, y0 = alongX ? cy - Wt / 2 : cy - Lt / 2;
  const pv = (dx, dy) => { const a = P(0, 0), b = P(dx, dy); return [b[0] - a[0], b[1] - a[1]]; };   // obraz jednotkového vektoru na obrazovce (platí i pro otočené kreslení)
  const vAlong = alongX ? pv(1, 0) : pv(0, 1), vLat = alongX ? pv(0, 1) : pv(1, 0);
  const layers = [[], [], []];
  const atOf = (a, len = 0) => (sg > 0 ? a : Lm - a - len) / TILE_M;   // poloha po ose ve světě (v polích od začátku vozidla)
  const add = (layer, key, fn) => layers[layer].push({ key, fn });

  // kvádr: a, len = podél, z, h = výška, inset = odsazení od boků (m), o.lat = [od, do] příčně (m), o.layer, o.k
  function bp(a, len, z, h, col, top, inset = 0, o = {}) {
    const l0 = (o.lat ? o.lat[0] : inset) / TILE_M, l1 = (o.lat ? o.lat[1] : Wm - inset) / TILE_M, at = atOf(a, len), ln = len / TILE_M;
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
  // kolo (kotouč v rovině podél vozidla): a, poloměr r (m); near = blízká strana. Má tloušťku: tmavé plátky od vnitřku k líci, na líci ráfek, paprsky a náboj.
  const ph = spec.running ? (spec.now || 0) * 5 : 0;   // natočení paprsků při jízdě
  const steel = spec.kind !== 'truck' && spec.kind !== 'bus';   // vlaky mají ocelová kola, auta pneumatiky
  function wheel(a, r, near, thick) {
    const tk = thick || (steel ? 0.14 : Math.min(0.32, r * 0.45)), lat0 = near ? Wm + 0.02 : -0.02, sgn = near ? -1 : 1;   // plátky jdou dovnitř vozidla
    const [wx, wy] = worldAt(a, lat0), rt = r / TILE_M, rp = r * VZ, p = P(wx, wy), q = P(...worldAt(a, lat0 + sgn * tk));
    add(near ? 2 : 0, atOf(a) + (near ? 1 : 0), () => {
      const draw = (pt, fn) => { ctx.save(); ctx.translate(pt[0], pt[1] - rp); ctx.transform(vAlong[0] * rt, vAlong[1] * rt, 0, -rp, 0, 0); fn(); ctx.restore(); };
      const N = 4;
      for (let j = N; j >= 0; j--) {   // od vnitřní strany k líci
        const f = j / N, pt = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
        draw(pt, () => { ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.2832); ctx.fillStyle = j === 0 ? '#141416' : (j % 2 ? '#0c0c0e' : '#101012'); ctx.fill(); });
      }
      if (near && steel) draw(p, () => {   // železniční kolo: ocelový věnec s nákolkem, tmavý disk, paprsky, protizávaží a náboj
        ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.2832); ctx.fillStyle = '#8c8e96'; ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, 0.86, 0, 6.2832); ctx.fillStyle = '#2c2c32'; ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, 0.8, 0, 6.2832); ctx.fillStyle = '#44444c'; ctx.fill();
        ctx.strokeStyle = '#a4a6ae'; ctx.lineWidth = 0.14; ctx.beginPath(); for (let k = 0; k < 8; k++) { const an = ph + k * 0.7854; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an) * 0.8, Math.sin(an) * 0.8); } ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 0.8, ph + 3.5, ph + 5.4); ctx.arc(0, 0, 0.45, ph + 5.4, ph + 3.5, true); ctx.closePath(); ctx.fillStyle = '#6a6c74'; ctx.fill();   // protizávaží
        ctx.beginPath(); ctx.arc(0, 0, 0.22, 0, 6.2832); ctx.fillStyle = '#c0c2ca'; ctx.fill();
      });
      else if (near) draw(p, () => {
        ctx.beginPath(); ctx.arc(0, 0, 0.7, 0, 6.2832); ctx.fillStyle = '#5a5a62'; ctx.fill();   // ráfek (zapuštěný)
        ctx.beginPath(); ctx.arc(0, 0, 0.56, 0, 6.2832); ctx.fillStyle = '#34343a'; ctx.fill();
        ctx.strokeStyle = '#8a8a92'; ctx.lineWidth = 0.1; ctx.beginPath(); for (let k = 0; k < 6; k++) { const an = ph + k * 1.0472; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an) * 0.56, Math.sin(an) * 0.56); } ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 0.2, 0, 6.2832); ctx.fillStyle = '#b0b0b8'; ctx.fill();
      });
    });
  }
  // táhlo: úsečka mezi dvěma body na blízké straně (a v metrech, z výška v metrech); používá parní lokomotiva
  const line = (a, b, col, w) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
  function rod(a0, z0, a1, z1, w, col) {
    const lat = Wm + 0.12;
    add(2, 1e3, () => {
      const p0 = P(...worldAt(a0, lat)), p1 = P(...worldAt(a1, lat));
      ctx.lineCap = 'round'; line([p0[0], p0[1] - z0 * VZ], [p1[0], p1[1] - z1 * VZ], '#202024', w + 0.25); line([p0[0], p0[1] - z0 * VZ], [p1[0], p1[1] - z1 * VZ], col, w); ctx.lineCap = 'butt';
    });
  }
  function pin(a, z) { rod(a, z, a, z, 0.7, '#c8c8d0'); }
  // vodorovný válec (kotel, kulatina): od a0 do a1, střed ve výšce zc, poloměr r; bands = [[od, do, barva]] jako zlomky délky
  function tube(a0, a1, zc, r, col, bands = [], lat = Wm / 2) {
    const len = a1 - a0, n = Math.max(4, Math.round(len / TILE_M * 14)), rt = r / TILE_M, rp = r * VZ;
    add(1, atOf(a0, len) + len / 2 / TILE_M, () => {
      for (let j = 0; j < n; j++) {
        const t = sg > 0 ? j / (n - 1) : 1 - j / (n - 1), b = bands.find(q => t >= q[0] && t <= q[1]), c = b ? b[2] : col, [wx, wy] = worldAt(a0 + len * t, lat), p = P(wx, wy);
        ctx.save(); ctx.translate(p[0], p[1] - zc * VZ);
        ctx.transform(vLat[0] * rt, vLat[1] * rt, 0, -rp, 0, 0);
        ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.2832); ctx.fillStyle = shade(c, 0.62); ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0.3, 0.72, 0, 6.2832); ctx.fillStyle = shade(c, 0.9); ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0.55, 0.34, 0, 6.2832); ctx.fillStyle = shade(c, 1.15); ctx.fill();
        if (j === (sg > 0 ? n - 1 : 0)) { ctx.beginPath(); ctx.arc(0, 0, 0.82, 0, 6.2832); ctx.fillStyle = shade(c, 0.45); ctx.fill(); }   // čelo válce
        ctx.restore();
      }
    });
  }
  // hladký vodorovný válec (kotel): povrch z pruhů podél osy, každý pruh má svůj odstín podle úhlu k světlu; bands = [[od, do, barva]] jako zlomky délky.
  // Vidět je horní a blízká strana (úhel th od vrcholu, kladný k divákovi); čelo se kreslí na konci s větší polohou po ose, tedy jen u vozidla jedoucího k divákovi.
  function cyl(a0, a1, zc, r, col, bands = []) {
    const len = a1 - a0, NB = 9, TH0 = -1.0, TH1 = 2.15, lat0 = Wm / 2;
    add(1, atOf(a0, len) + len / 2 / TILE_M, () => {
      const pt = (a, th) => { const [wx, wy] = worldAt(a, lat0 + r * Math.sin(th)), p = P(wx, wy); return [p[0], p[1] - (zc + r * Math.cos(th)) * VZ]; };
      const cuts = [0, 1]; bands.forEach(q => cuts.push(q[0], q[1])); const xs = [...new Set(cuts)].sort((u, v) => u - v);
      for (let s = 0; s + 1 < xs.length; s++) {
        const m = (xs[s] + xs[s + 1]) / 2, bd = bands.find(q => m >= q[0] && m <= q[1]), c = bd ? bd[2] : col, as = a0 + len * xs[s], ae = a0 + len * xs[s + 1];
        for (let k = 0; k < NB; k++) {
          const th0 = TH0 + (TH1 - TH0) * k / NB, th1 = TH0 + (TH1 - TH0) * (k + 1) / NB, f = 0.55 + 0.6 * Math.max(0, Math.cos((th0 + th1) / 2 - 0.15));
          const poly = [pt(as, th0), pt(ae, th0), pt(ae, th1), pt(as, th1)];
          ctx.beginPath(); poly.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
          ctx.fillStyle = ctx.strokeStyle = snowOn(shade(c, f), snowHold(Math.cos((th0 + th1) / 2)) * 0.7); ctx.fill(); ctx.lineWidth = 0.6; ctx.lineJoin = 'round'; ctx.stroke();
        }
      }
      if (sg > 0) {   // čelo kotle (kouřová komora) na konci a1
        ctx.beginPath(); for (let i = 0; i <= 24; i++) { const q = pt(a1, i / 24 * 6.2832); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
        ctx.closePath(); ctx.fillStyle = shade(col, 0.5); ctx.fill();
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
    cyl(10.4, 19.4, 3.3, 1.3, boiler, [[0.19, 0.22, '#9a8838'], [0.55, 0.58, '#9a8838'], [0.93, 1, '#141416']]);
    vcyl(18.8, 1.5, 4.5, 0.32, 1.1, '#1c1c1e'); vcyl(18.8, 1.5, 5.6, 0.5, 0.25, '#3a3a3e'); vcyl(14.6, 1.5, 4.5, 0.5, 0.7, '#9a8838'); vcyl(12.6, 1.5, 4.5, 0.35, 0.5, '#9a8838');
    [[0.1, 0.55], [Wm - 0.55, Wm - 0.1]].forEach(lat => bp(10.4, 9, 1.85, 0.15, '#333338', null, 0, { lat, k: -0.5 }));   // pojezdové lávky po stranách kotle (pod kotlem nic není)
    bp(15.8, 3.2, 1.5, 0.8, '#35353a', null, 0, { lat: [0.05, 0.6], layer: 0, k: 0 }); bp(15.8, 3.2, 1.5, 0.8, '#35353a', null, 0, { lat: [Wm - 0.6, Wm - 0.05], layer: 2, k: 0 });   // parní válce po stranách kotle (ne přes celou šířku)
    bp(19.5, 0.5, 0.9, 1.0, '#8a2a2a', null, 0.2); lamp(19.2, 4.2);
    [12.3, 14.1, 15.9].forEach(a => { wheel(a, 0.8, false); wheel(a, 0.8, true); });
    {   // spojovací tyč mezi hnacími koly a ojnice z válce ke klice (kliky se otáčejí s koly)
      const cr = 0.35, dz = Math.sin(ph) * cr, da = Math.cos(ph) * cr, zc = 0.8;
      rod(12.3 + da, zc + dz, 15.9 + da, zc + dz, 0.45, '#b4b4bc');
      [12.3, 14.1, 15.9].forEach(a => pin(a + da, zc + dz));
      rod(15.9 + da, zc + dz, 17.9 + 0.35 * Math.cos(ph) * 0.9, 1.9, 0.5, '#c4c4cc');   // ojnice
    }
    [18, 19.1].forEach(a => { wheel(a, 0.45, false); wheel(a, 0.45, true); }); [9.9].forEach(a => { wheel(a, 0.55, false); wheel(a, 0.55, true); });
    [1.2, 2.6, 4.8, 6.2].forEach(a => { wheel(a, 0.5, false); wheel(a, 0.5, true); });
    bp(12.3, 3.7, 0.7, 0.18, '#8a2a2a', null, 0, { lat: [Wm + 0.05, Wm + 0.12], layer: 2, k: 12 / TILE_M });   // spojovací tyč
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
  } else if (kind === 'truck') {   // nákladní auto (7 m): podvozek, kapota, kabina, korba s nízkými bočnicemi a nákladem
    const cab = spec.cab || '#c0392b', T = 0.12, bedLen = Lm - 3.7, WH = 0.75;
    bp(0.2, Lm - 0.4, 0.5, 0.4, '#1c1c1f', '#2a2a2e', 0.3, { k: -1 });                                           // rám
    bp(0, bedLen, 0.9, 0.2, '#4a3626', '#2a1e16', 0, { k: -0.9 });                                            // podlaha korby
    bp(0, bedLen, 1.1, WH, '#6a4a34', '#8a6a4c', 0, { lat: [0, T], layer: 0, k: 0 });                         // vzdálená bočnice
    bp(0, T, 1.1, WH, '#6a4a34', '#8a6a4c', 0, { k: -0.8 }); bp(bedLen - T, T, 1.1, WH, '#6a4a34', '#8a6a4c', 0, { k: 1 });   // čela korby
    if (spec.full > 0) {
      if (spec.look && spec.look.log) {
        [0.5, 1.15, 1.8].forEach(lat => tube(0.2, bedLen - 0.2, 1.1 + 0.3, 0.3, '#7a5a36', [], lat));
        [0.82, 1.47].forEach(lat => tube(0.2, bedLen - 0.2, 1.1 + 0.3 + 0.5, 0.3, '#8a6a42', [], lat));
      } else bp(0.2, bedLen - 0.4, 1.1, 0.15 + 0.7 * spec.full, spec.look.color, spec.look.top, 0.2, { k: 0.3 });
    }
    bp(0, bedLen, 1.1, WH, '#6a4a34', '#8a6a4c', 0, { lat: [Wm - T, Wm], layer: 2, k: 0 });                   // blízká bočnice
    if (spec.ev) {   // elektrický tahač: hladká zaoblená kabina bez kapoty, výfuku a mřížky, pod korbou baterie
      const c = spec.cab || '#e9edf0'; bp(1.9, Lm - 4.4, 0.35, 0.5, '#3b4650', null, 0.05, { k: 0.2 });
      const lo = bp(Lm - 3.5, 3.4, 0.5, 1.5, c, shade(c, 1.05), 0), md = bp(Lm - 3.5, 2.7, 2.0, 1.0, '#26313b', '#26313b', 0.12, { k: 90 });
      dec(md, Lm - 2.9, Lm - 1.0, 2.1, 2.9, '#6fa3c0', 1); dec(lo, Lm - 3.4, Lm - 0.2, 0.55, 0.85, '#35c46a');
      bp(Lm - 3.5, 2.2, 3.0, 0.45, c, shade(c, 1.08), 0.15, { k: 91 }); bp(Lm - 0.1, 0.1, 1.35, 0.15, '#f6fbff', null, 0.15, { k: 92 });
    } else {
    const cb = bp(Lm - 3.6, 2.1, 0.9, 2.2, cab, shade(cab, 1.1), 0.05);                                                  // kabina
    dec(cb, Lm - 3.3, Lm - 2.4, 2.0, 2.9, '#9cc4de'); dec(cb, Lm - 2.2, Lm - 1.7, 2.0, 2.9, '#9cc4de');
    bp(Lm - 3.7, 2.3, 3.1, 0.2, shade(cab, 0.8), shade(cab, 0.9), 0);                                                    // střecha
    bp(Lm - 1.5, 1.5, 0.9, 1.2, cab, shade(cab, 1.15), 0.35);    // kapota
    bp(Lm - 0.08, 0.08, 1.0, 0.9, '#cfcfcf', '#e0e0e0', 0.5); lamp(Lm - 0.2, 1.5);                                  // mřížka chladiče a světla
    bp(Lm - 0.3, 0.3, 0.55, 0.3, '#8a8a8a', '#a0a0a0', 0.1);                                                        // nárazník
    }
    [1.3, 2.5, Lm - 1.1].forEach(a => { wheel(a, 0.5, false); wheel(a, 0.5, true); });
  } else if (kind === 'bus') {   // autobus (10 m): světlá karoserie se zeleným pruhem, řada oken, střecha
    frame(0.4, Lm - 0.8, 0.5); const ev = spec.ev;   // elektrobus: bílý s modrým pruhem, velká okna, na střeše dlouhá skříň s bateriemi místo větráku
    const bd = bp(0, Lm, 0.7, 2.5, ev ? '#eef3f6' : '#e9e3c9', ev ? '#f7fafc' : '#f2edd6', 0), mail = spec.mail;
    if (ev) dec(bd, 0.1, Lm - 0.1, 0.75, 1.0, '#35c46a');
    dec(bd, 0.1, Lm - 0.1, 1.3, 1.75, mail ? '#c0392b' : ev ? '#1f7fc0' : '#2e7d5b');
    for (let i = 0; i < 6; i++) dec(bd, 1.0 + i * 1.35, 2.1 + i * 1.35, 2.0, 3.0, '#86b3d1');
    dec(bd, Lm - 1.1, Lm - 0.1, 1.9, 3.0, '#86b3d1'); dec(bd, 0.1, 0.9, 1.9, 3.0, '#86b3d1');
    if (ev) { bp(0, Lm, 3.2, 0.2, '#dfe6ea', '#f2f6f8', 0.05); bp(1, Lm - 3.2, 3.4, 0.55, '#56646f', '#73838f', 0.3); bp(Lm - 1.9, 1.1, 3.4, 0.35, '#c4ccd2', '#d8dfe4', 0.5); }
    else { bp(0, Lm, 3.2, 0.3, '#d9d2b4', '#efe9d0', 0.05); bp(2.5, 4, 3.5, 0.25, '#c9c1a0', '#ddd6b8', 0.5); }                  // střecha a větrák
    if (!ev) bp(Lm - 0.08, 0.08, 0.9, 0.7, '#cfcfcf', '#e0e0e0', 0.6); lamp(Lm - 0.2, 1.4);
    [1.8, Lm - 2.0].forEach(a => { wheel(a, 0.55, false); wheel(a, 0.55, true); });
  } else if (kind === 'cask') {   // plošinový vůz na jaderné palivo: až čtyři světlé kontejnery se žlutým pruhem
    frame(0.5, 18);
    bp(0, Lm, 1.2, 0.35, '#4d565e', '#5f6972', 0, { k: -0.9 });
    const n = Math.ceil((spec.full || 0) * 4 - 0.01), w = (Lm - 0.8) / 4;
    for (let i = 0; i < 4; i++) {
      const a = 0.4 + i * w; if (i >= n) { bp(a + 0.4, 0.3, 1.55, 0.25, '#30363c', '#3c434a', 0.3); bp(a + w - 0.7, 0.3, 1.55, 0.25, '#30363c', '#3c434a', 0.3); continue; }   // prázdné kolébky
      const c = bp(a + 0.15, w - 0.3, 1.55, 1.75, '#cdd2d6', '#eceff1', 0.35); dec(c, a + 0.15, a + w - 0.15, 2.1, 2.6, '#e8b820'); dec(c, a + w / 2 - 0.12, a + w / 2 + 0.12, 1.55, 3.3, '#8d959c');
    }
    [2.5, 4.0, Lm - 4, Lm - 2.5].forEach(a => { wheel(a, 0.5, false); wheel(a, 0.5, true); });
  } else {   // nákladní vůz: plošina s nízkými bočnicemi a čely (jedna celistvá stěna na každé straně), náklad uvnitř
    const look = spec.look || { color: '#6d5846', top: '#5a4636' }, wall = '#6a4a34', rim = '#8a6a4c', T = 0.18, WH = 1.0;
    frame(0.5, 18);
    bp(0, Lm, 1.2, 0.3, '#4a3626', '#2a1e16', 0, { k: -0.9 });                                               // podlaha
    bp(0, Lm, 1.5, WH, wall, rim, 0, { lat: [0, T], layer: 0, k: 0 });                                       // vzdálená bočnice (kreslí se před nákladem)
    bp(0, T, 1.5, WH, wall, rim, 0, { k: -0.8 }); bp(Lm - T, T, 1.5, WH, wall, rim, 0, { k: 1 });             // čela
    if (spec.full > 0) {
      if (look.log) {
        [0.65, 1.5, 2.35].forEach(lat => tube(0.5, Lm - 0.5, 1.5 + 0.45, 0.42, '#7a5a36', [], lat));
        [1.08, 1.93].forEach(lat => tube(0.5, Lm - 0.5, 1.5 + 0.45 + 0.7, 0.42, '#8a6a42', [], lat));
      } else bp(0.5, Lm - 1, 1.5, 0.2 + 1.2 * spec.full, look.color, look.top, 0.3, { k: 0.3 });
    }
    bp(0, Lm, 1.5, WH, wall, rim, 0, { lat: [Wm - T, Wm], layer: 2, k: 0 });                           // blízká bočnice (po nákladu)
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
