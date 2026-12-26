// Klepnutí na vozidlo ve 3D: které vozidlo je pod prstem. Počítá se celý obrys vozu na obrazovce (u vlaku každý vagón), ne jen jeho střed, takže jde zblízka klepnout i na kabinu nebo konec korby.
// U jedoucího vozidla se zkouší i místo, kde bylo před chvilkou: prst míří tam, kde ho oko vidělo.
const STRIDE = 6, LAG = 3, o = { x: 0, y: 0, z: 0 }, PX = new Float64Array(8), PY = new Float64Array(8);   // LAG = o kolik kroků simulace zpátky (3 × 50 ms)
const boxOf = q => { const g = q.geo; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox; };
// Konvexní obal osmi rohů kvádru na obrazovce, proti směru hodin.
function hull() {
  const id = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => PX[a] - PX[b] || PY[a] - PY[b]), turn = (a, b, c) => (PX[b] - PX[a]) * (PY[c] - PY[a]) - (PY[b] - PY[a]) * (PX[c] - PX[a]), half = l => { const h = []; for (const i of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], i) <= 0) h.pop(); h.push(i); } h.pop(); return h; };
  return half(id).concat(half(id.slice().reverse()));
}
// Vzdálenost bodu od obrysu (0 = uvnitř) a jeho plocha.
function measure(px, py) {
  const h = hull(); let inside = h.length > 2, best = 1e9, area = 0;
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length], dx = PX[b] - PX[a], dy = PY[b] - PY[a], ax = px - PX[a], ay = py - PY[a], t = Math.max(0, Math.min(1, (ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    area += PX[a] * PY[b] - PX[b] * PY[a]; if (dx * ay - dy * ax < 0) inside = false; best = Math.min(best, Math.hypot(ax - dx * t, ay - dy * t));
  }
  return { d: inside ? 0 : best, area: Math.abs(area) / 2 };
}
export function hitVehicle(fleet, px, py, r, edge, project) {
  const t = fleet.part(performance.now()); let best = null, score = 1e9;
  for (const e of fleet.list) for (let i = 0; i < e.n; i++) {
    const kind = e.kinds[i]; if (!kind || !kind.geo) continue; const q = i * STRIDE, a = e.a, b = e.b, v = j => a[q + j] + (b[q + j] - a[q + j]) * t, x0 = v(0), y0 = v(1), z0 = v(2), sx = b[q] - a[q], sz = b[q + 2] - a[q + 2], moves = Math.abs(sx) + Math.abs(sz) > 0.02;
    project(x0, y0 + 2, z0, o); if (o.z > 1 || o.z < -1 || Math.abs(o.x - px) > 900 || Math.abs(o.y - py) > 900) continue;
    for (let back = 0; back <= (moves ? LAG : 0); back += LAG) {
      const g = boxOf(kind), c = Math.cos(b[q + 3]), s = Math.sin(b[q + 3]), x = x0 - sx * back, z = z0 - sz * back; let ok = true;
      for (let n = 0; n < 8; n++) { const f = n & 1 ? g.max.x : g.min.x, w = n & 2 ? g.max.z : g.min.z, u = n & 4 ? g.max.y : Math.max(0, g.min.y); project(x + c * f - s * w, y0 + u + b[q + 4] * f, z + s * f + c * w, o); if (o.z > 1) ok = false; PX[n] = o.x; PY[n] = o.y; } if (!ok) continue;
      const m = measure(px, py); project(x, y0 + 2, z, o); const mid = Math.hypot(o.x - px, o.y - py); if (m.d > edge && mid > r) continue;
      const w = (m.d ? 10 + Math.min(m.d, mid) : m.area / 1e7) + back * 0.5; if (w < score) { score = w; best = e; }   // uvnitř víc obrysů vyhraje menší vozidlo (auto před letadlem), jinak to bližší
    }
  }
  return best;
}
