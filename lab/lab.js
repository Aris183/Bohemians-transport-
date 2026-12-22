// Test 3D: samostatná kopie hry (vlastní uložené hry), kde mají vozidla skutečné 3D modely. Hra v kořeni o téhle složce neví.
import { onRail } from './models/common.js';
import { drawCar3d, drawHouse3d, drawForest3d, LOCO_MODELS, LOCO_PARTS, stats } from './car3d.js';
import { view3d } from '../src/renderer.js';
import { LOCOS, SIZE, B, TW, TH } from '../src/config.js';
import { state } from '../src/state.js';
import { cam } from '../src/camera.js';
import { startNew } from '../src/main.js';

// V depu jsou jen lokomotivy, které už mají 3D model, a prodávají se pořád (bez ohledu na rok).
const LEN = { 8: 7.93, 1: 11.92, 2: 18.9, 4: 12.56 };   // skutečná délka přes nárazníky v metrech, aby vagóny navazovaly
for (let i = LOCOS.length - 1; i >= 0; i--) if (!LOCO_MODELS[LOCOS[i].id]) LOCOS.splice(i, 1);
LOCOS.forEach(l => { l.year = 1918; l.to = null; if (LEN[l.id]) l.lenM = LEN[l.id]; if (LOCO_PARTS[l.id]) l.parts = onRail(LOCO_PARTS[l.id]); });
view3d.car = drawCar3d; view3d.house = drawHouse3d; view3d.forest = drawForest3d; view3d.gauge(0.0598); cam.max = 12;   // rozchod 1 435 mm = 0,1196 pole

// Hotová mapa hned po otevření; pohled na železniční depo mezi dolem a elektrárnou.
startNew({ test: true }); state.pops = [];
const at = (x, y, z) => { cam.z = z; cam.x = innerWidth / 2 - (x - y) * TW / 2 * z; cam.y = innerHeight * 0.45 - (x + y + 1) * TH / 2 * z; state.redraw = true; };
at(30, 41, 2.4);
document.getElementById('labgo').addEventListener('click', () => at(30, 41, 2.4));
document.getElementById('i').innerHTML = '<b>Test 3D.</b> Klepni na železniční depo uprostřed → <b>Nové vozidlo</b> → lokomotiva a vagóny → <b>▶ Vyslat</b>.';
window.LAB3D = stats;
