// Test 3D: samostatná kopie hry (vlastní uložené hry), kde mají vozidla skutečné 3D modely. Hra v kořeni o téhle složce neví.
import { drawCar3d, drawRoad3d, roadHeading, drawHouse3d, drawForest3d, train3d, LOCO_MODELS, LOCO_LEN, stats } from './car3d.js';
import { drawPlant3d } from './plant3d.js';
import { drawBuilding3d } from './build3d.js';
import { drawPortal3d } from './portal3d.js';
import { view3d } from '../src/renderer.js';
import { LOCOS, SIZE, B, TW, TH } from '../src/config.js';
import { state } from '../src/state.js';
import { cam } from '../src/camera.js';
import { startNew } from '../src/main.js';

// V depu jsou jen lokomotivy, které už mají 3D model, a prodávají se pořád (bez ohledu na rok).
for (let i = LOCOS.length - 1; i >= 0; i--) if (!LOCO_MODELS[LOCOS[i].id]) LOCOS.splice(i, 1);
LOCOS.forEach(l => { l.year = 1918; l.to = null; if (LOCO_LEN[l.id]) l.lenM = LOCO_LEN[l.id]; });
view3d.train = train3d; view3d.car = drawCar3d; view3d.road = drawRoad3d; view3d.heading = roadHeading; view3d.house = drawHouse3d; view3d.plant = drawPlant3d; view3d.building = drawBuilding3d; view3d.forest = drawForest3d; view3d.portal = drawPortal3d; view3d.gauge(0.0598); cam.max = 12;   // rozchod 1 435 mm = 0,1196 pole

// Hotová mapa hned po otevření; pohled na železniční depo mezi dolem a elektrárnou.
startNew({ test: true }); state.pops = [];
const at = (x, y, z) => { cam.z = z; cam.x = innerWidth / 2 - (x - y) * TW / 2 * z; cam.y = innerHeight * 0.45 - (x + y + 1) * TH / 2 * z; state.redraw = true; };
at(30, 41, 2.4);
document.getElementById('labgo').addEventListener('click', () => at(30, 41, 2.4));
document.getElementById('i').innerHTML = '<b>Test 3D.</b> Klepni na železniční depo uprostřed → <b>Nové vozidlo</b> → lokomotiva a vagóny → <b>▶ Vyslat</b>.';
window.LAB3D = stats;
