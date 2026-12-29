# Výroba skutečných map pro hru (src/ceskodata.js a src/csrdata.js) z volných výškových dat. Potřebuje numpy a Pillow. Popis: NAVRH-mapa-ceska.md.
# Výšky: Terrain Tiles na AWS (https://registry.opendata.aws/terrain-tiles/), v Evropě z EU-DEM (Copernicus). Dlaždice stáhne sám do zadané složky (terrarium, přiblížení 9, 168 souborů).
# Řeky se počítají z výšek (kudy by tekla voda), přehrady a rybníky jsou zakreslené ručně podle obecné znalosti: poloha je přibližná a roky neověřené.
# Spuštění: python3 tools/mapa.py složka-s-dlaždicemi [náhled.png] [csr2 | cesko2 | sk | csr]   (csr2 = Československo 2048 × 1024, cesko2 = Česko 1024 × 1024, sk = Slovensko 1024 × 512; jen pro starší hry: csr = Československo 1024 × 512, jinak Česko 512 × 512)
import heapq, math, os, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw
CSR2, CZ2, SK = ('csr2' in sys.argv[2:], 'cesko2' in sys.argv[2:], 'sk' in sys.argv[2:]); BIG = CSR2 or CZ2 or SK   # BIG = pole asi 400 m, víc úrovní výšky
DIR, CSR = sys.argv[1], CSR2 or 'csr' in sys.argv[2:]; Z, X0, X1, Y0, Y1 = (9, 271, 290, 168, 181) if CSR else (9, 271, 284, 168, 179)
N, NY, LAT, LON, KM = (1024, 512, 49.395, 17.33, 772) if CSR else (512, 512, 49.834, 15.334, 420)   # stejné výřezy jako CESKO a CSR v places.js: Česko má sever v rohu mapy, Československo podél delší strany
KX, KY, H = 111.32 * math.cos(math.radians(LAT)), 111.2, math.sqrt(.5); 
if SK: X0, X1, Y0, Y1 = 271, 290, 168, 182; LAT, LON, KM = 48.67, 19.69, 448; KX = 111.32 * math.cos(math.radians(LAT))   # stejný výřez jako SLOVENSKO v places.js, sever podél delší strany
if CZ2: N, NY = 1024, 1024
if SK: N, NY = 1024, 512
if CSR2: N, NY = 2048, 1024   # velké Československo: stejný výřez, pole má na délku 377 m místo 754 m
K = N / KM
RIVER = 1500   # od jakého povodí (km²) je řeka vodou na mapě
# řeky, které mají téct už od horního toku: [jméno, šířka, délka] začátku
SPRINGS = [('Lužnice', 48.77, 14.95), ('Vltava', 48.86, 13.90), ('Ohře', 50.08, 12.30), ('Otava', 49.23, 13.52), ('Nežárka', 49.14, 15.00), ('Svratka', 49.52, 16.33), ('Jihlava', 49.39, 15.60), ('Svitava', 49.60, 16.52), ('Dyje', 48.87, 15.60), ('Morava', 49.95, 16.95), ('Želivka', 49.50, 15.25), ('Moravice', 49.90, 17.45), ('Mže', 49.75, 12.95), ('Úhlava', 49.40, 13.28)]
# vodní díla: [jméno, rok, horní konec, hráz, šířka v km]; před tím rokem tam teče jen řeka
DAMS = [('Lipno', 1960, (48.80, 13.94), (48.633, 14.237), 4.4), ('Orlík', 1961, (49.36, 14.27), (49.607, 14.181), 2.4), ('Slapy', 1955, (49.65, 14.25), (49.823, 14.434), 2.2), ('Nechranice', 1968, (50.36, 13.25), (50.355, 13.43), 3.6), ('Švihov', 1975, (49.58, 15.22), (49.72, 15.09), 2.2), ('Vranov', 1934, (48.89, 15.70), (48.905, 15.81), 2.0), ('Dalešice', 1978, (49.16, 15.98), (49.125, 16.13), 2.0), ('Nové Mlýny', 1989, (48.90, 16.52), (48.86, 16.72), 3.8), ('Slezská Harta', 1997, (49.90, 17.43), (49.89, 17.58), 2.4)]
PONDS = [('Rožmberk', 1700, 49.045, 14.765, 2.6), ('Svět', 1700, 48.99, 14.75, 1.9), ('Horusický', 1700, 49.155, 14.67, 2.3), ('Bezdrev', 1700, 49.05, 14.40, 2.3), ('Dvořiště', 1700, 49.07, 14.66, 2.1), ('Máchovo jezero', 1700, 50.565, 14.655, 2.0), ('Velké Dářko', 1700, 49.64, 15.90, 1.8), ('Jesenice', 1961, 50.07, 12.46, 2.5), ('Bohdanečský', 1700, 50.09, 15.68, 1.8)]
if SK: DAMS, PONDS = [], []   # česká díla na mapu Slovenska nepatří
if CSR or SK:   # Slovensko navíc
    SPRINGS += [('Váh', 49.04, 19.72), ('Orava', 49.36, 19.60), ('Hron', 48.81, 19.75), ('Nitra', 48.77, 18.62), ('Hornád', 48.95, 20.50), ('Poprad', 49.10, 20.35), ('Ipeľ', 48.35, 19.70), ('Laborec', 49.05, 21.93), ('Topľa', 49.25, 21.35), ('Ondava', 49.18, 21.66), ('Slaná', 48.68, 20.50), ('Torysa', 49.10, 21.08), ('Turiec', 49.00, 18.88), ('Kysuca', 49.42, 18.80), ('Bodrog', 48.45, 21.75)]
    DAMS += [('Orava', 1953, (49.42, 19.50), (49.372, 19.553), 4.2), ('Liptovská Mara', 1975, (49.08, 19.62), (49.10, 19.49), 3.4), ('Domaša', 1967, (49.12, 21.68), (49.02, 21.70), 2.4), ('Nosice', 1957, (49.17, 18.44), (49.13, 18.36), 1.8), ('Sĺňava', 1959, (48.60, 17.83), (48.54, 17.81), 2.0), ('Kráľová', 1985, (48.26, 17.82), (48.19, 17.83), 2.4), ('Hrušov', 1992, (48.07, 17.16), (47.98, 17.36), 2.6)]
    PONDS += [('Zemplínska šírava', 1965, 48.79, 22.00, 5.0), ('Neziderské jezero', 1700, 47.80, 16.77, 9.0)]

def tiles():
    W = np.zeros(((Y1 - Y0 + 1) * 256, (X1 - X0 + 1) * 256)); os.makedirs(DIR, exist_ok=True)
    for x in range(X0, X1 + 1):
        for y in range(Y0, Y1 + 1):
            f = f'{DIR}/{x}_{y}.png'
            if not os.path.exists(f): urllib.request.urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png', f)
            a = np.asarray(Image.open(f).convert('RGB')).astype(float); W[(y - Y0) * 256:(y - Y0 + 1) * 256, (x - X0) * 256:(x - X0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return W
def to_map(lat, lon):
    e, s = (lon - LON) * KX, (LAT - lat) * KY
    return (N / 2 + e * K, NY / 2 + s * K) if CSR or SK else (N / 2 + (s + e) * H * K, N / 2 + (s - e) * H * K)
def geo(x, y):
    u, v = (x - N / 2) / K, (y - NY / 2) / K
    return (LAT - v / KY, LON + u / KX) if CSR or SK else (LAT - (u + v) * H / KY, LON + (u - v) * H / KX)
def pix(lat, lon): return ((lon + 180) / 360 * 2 ** Z - X0) * 256, ((1 - np.log(np.tan(np.radians(lat)) + 1 / np.cos(np.radians(lat))) / math.pi) / 2 * 2 ** Z - Y0) * 256

W = tiles(); A = np.minimum.reduce([W[0::2, 0::2], W[1::2, 0::2], W[0::2, 1::2], W[1::2, 1::2]]); h, w = A.shape; E = A.ravel().tolist()
# 1. kudy teče voda: od okraje mapy do kopce, vždy od nejnižšího místa; každý bod si pamatuje, kam odtéká
par, seen, q, order = [-1] * (h * w), bytearray(h * w), [], []
for k in {j * w + i for i in range(w) for j in (0, h - 1)} | {j * w + i for j in range(h) for i in (0, w - 1)}: seen[k] = 1; q.append((E[k], k))
heapq.heapify(q)
while q:
    z, k = heapq.heappop(q); order.append(k); i, j = k % w, k // w
    for a, b in ((-1, -1), (0, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (0, 1), (1, 1)):
        x, y = i + a, j + b
        if 0 <= x < w and 0 <= y < h and not seen[y * w + x]: m = y * w + x; seen[m] = 1; par[m] = k; heapq.heappush(q, (max(z, E[m]), m))
acc = [1.0] * (h * w)
for k in reversed(order):
    if par[k] >= 0: acc[par[k]] += acc[k]
AREA = (40075 / 2 ** Z / 256 * 2 * math.cos(math.radians(LAT))) ** 2   # km² na bod
def spot(k): i, j = k % w, k // w; lon = ((i + .5) * 2 / 256 + X0) / 2 ** Z * 360 - 180; return to_map(math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * ((j + .5) * 2 / 256 + Y0) / 2 ** Z)))), lon)
def near(lat, lon, r=14):   # bod s největším povodím poblíž = koryto
    x, y = pix(lat, lon); i, j = int(x / 2), int(y / 2); return max((b * w + a for b in range(j - r, j + r + 1) for a in range(i - r, i + r + 1)), key=lambda k: acc[k] - 1e-3 * math.hypot(k % w - i, k // w - j))
def path(k, stop=None):
    l = [k]
    while par[k] >= 0 and k != stop: k = par[k]; l.append(k)
    return l
im = Image.new('L', (N, NY)); d = ImageDraw.Draw(im)
def line(ks, wide, draw=d):
    p = [spot(k) for k in ks]
    for a, b in zip(p, p[1:]):
        if -9 < a[0] < N + 9 and -9 < a[1] < NY + 9: draw.line([a, b], fill=1, width=wide)
for k in range(h * w):
    if acc[k] * AREA > RIVER and par[k] >= 0: line([k, par[k]], (5 if acc[k] * AREA > 40000 else 4 if acc[k] * AREA > 12000 else 3 if acc[k] * AREA > 5000 else 2) if BIG else 3 if acc[k] * AREA > 12000 else 2)
for name, lat, lon in SPRINGS:
    l = []
    for k in path(near(lat, lon, 7)):
        l.append(k)
        if acc[k] * AREA > RIVER: break
    line(l, 2)
river = np.asarray(im) > 0
def disc(mask, x, y, r):
    for b in range(max(0, int(y - r - 1)), min(NY, int(y + r + 2))):
        for a in range(max(0, int(x - r - 1)), min(N, int(x + r + 2))):
            if math.hypot(a + .5 - x, b + .5 - y) <= r: mask[b, a] = True
lakes = []
for name, year, up, dam, km in DAMS:
    m = np.zeros((NY, N), bool); end = near(*dam, 5); l = path(near(*up, 9)); dx, dy = spot(end); cut = min(range(len(l)), key=lambda i: math.hypot(spot(l[i])[0] - dx, spot(l[i])[1] - dy)); l = l[:cut + 1]
    for i, k in enumerate(l): disc(m, *spot(k), max(1.1, km * K / 2 * (.45 + .55 * min(1, i / max(1, len(l) * .5)))))
    lakes.append((name, year, m))
for name, year, lat, lon, km in PONDS: m = np.zeros((NY, N), bool); disc(m, *to_map(lat, lon), km * K / 2 + .35); lakes.append((name, year, m))
wet = river | np.logical_or.reduce([m for *_, m in lakes])
# 2. výšky rohů polí: průměr okolí, od něj hladina nejbližších řek (voda je ve hře vždy na hladině 0)
g = np.arange(N + 1); X, Y = np.meshgrid(g, np.arange(NY + 1)); la, lo = geo(X, Y); px, py = pix(la, lo); r = 2; S = np.cumsum(np.cumsum(np.pad(W, ((1, 0), (1, 0))), 0), 1)
i0, j0 = np.clip(px.astype(int) - r, 0, W.shape[1] - 2 * r - 2), np.clip(py.astype(int) - r, 0, W.shape[0] - 2 * r - 2); i1, j1 = i0 + 2 * r + 1, j0 + 2 * r + 1; G = (S[j1, i1] - S[j0, i1] - S[j1, i0] + S[j0, i0]) / (2 * r + 1) ** 2
ys, xs = np.nonzero(river); lv = np.array([G[max(0, y - 1):y + 2, max(0, x - 1):x + 2].min() for y, x in zip(ys, xs)]); pick = np.random.RandomState(1).permutation(len(xs))[:2500]; xs, ys, lv = xs[pick], ys[pick], lv[pick]; base = np.zeros_like(G)
for j in range(NY + 1): t = 1 / ((xs[None, :] - g[:, None]) ** 2 + (ys - j) ** 2 + 2.0) ** 1.5; base[j] = (t * lv).sum(1) / t.sum(1)
TOP = 14 if BIG else 10; rel = np.maximum(0, G - base); top = np.percentile(rel, 99 if CSR or SK else 99.7); L = np.clip(np.round((rel / top) ** .75 * TOP), 0, TOP).astype(int)
for y, x in zip(*np.nonzero(wet)): L[y:y + 2, x:x + 2] = 0
for y, x in zip(*np.nonzero(river)): L[max(0, y - 1):y + 3, max(0, x - 1):x + 3] = 0   # úzká niva, ať se k vodě vejde přístav a cesta
for _ in range(14):
    P = np.pad(L, 1, constant_values=99); L = np.minimum(L, np.minimum.reduce([P[1 + b:NY + 2 + b, 1 + a:N + 2 + a] for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b]) + 1)
def rle(a):
    out, last, n = [], None, 0
    for v in a.ravel().astype(int).tolist() + [None]:
        if v == last: n += 1
        else:
            if n: out.append(f'{last}*{n}' if n > 1 else str(last))
            last, n = v, 1
    return ','.join(out)
def runs(m): f = np.flatnonzero(m.ravel()); s = [] ; [s.append([int(k), 1]) if not s or k != s[-1][0] + s[-1][1] else s[-1].__setitem__(1, s[-1][1] + 1) for k in f]; return ','.join(f'{a}+{n}' for a, n in s)
out = os.path.join(os.path.dirname(__file__), '../src/csr2data.js' if CSR2 else '../src/cesko2data.js' if CZ2 else '../src/skdata.js' if SK else '../src/csrdata.js' if CSR else '../src/ceskodata.js')
with open(out, 'w') as f:
    f.write('// Skutečn' + ('á mapa Československa' if CSR else 'é Slovensko' if SK else 'é Česko') + ' pro hru: výšky a řeky. Vyrobil tools/mapa.py, ručně neupravovat. Terén: Terrain Tiles (AWS), EU-DEM; Produced using Copernicus data and information funded by the European Union.\n')
    f.write(f"export const SIZE = {N}, VIEW = {{ lat: {LAT}, lon: {LON}, km: {KM} }};\nexport const HGT = '{rle(L)}';\nexport const RIVERS = '{runs(river)}';\n// vodní díla: [jméno, od kterého roku stojí (neověřeno), pole jako začátek+délka]\nexport const LAKES = [\n" + ''.join(f"  ['{n}', {y}, '{runs(m & ~river)}'],\n" for n, y, m in lakes if (m & ~river).any()) + '];\n')
flat = (L[:-1, :-1] == L[1:, :-1]) & (L[:-1, :-1] == L[:-1, 1:]) & (L[:-1, :-1] == L[1:, 1:]); print('soubor', os.path.getsize(out) // 1024, 'kB, voda', round(wet.mean() * 100, 1), '%, rovných polí', round(flat.mean() * 100), '%, hladiny', np.bincount(L.ravel()).tolist(), [(n, int(m.sum())) for n, _, m in lakes])
if len(sys.argv) > 2 and sys.argv[2] not in ('csr', 'csr2', 'cesko2', 'sk'):
    pal = np.array([[122, 168, 92], [134, 176, 98], [150, 184, 104], [168, 190, 110], [184, 190, 112], [194, 182, 108], [190, 166, 100], [178, 148, 92], [164, 134, 92], [172, 152, 124], [214, 210, 204]], float); c = np.clip(pal[np.minimum(10, L[:-1, :-1])] + ((L[:-1, :-1] - L[1:, 1:]) * 16)[..., None], 0, 255); c[river] = [66, 122, 184]; c[wet & ~river] = [40, 90, 200]; img = Image.fromarray(c.astype('uint8')); (img if CSR or SK else img.resize((1024, 1024), 0).rotate(-45, expand=True).crop((60, 280, 1390, 1180))).save(sys.argv[2])
