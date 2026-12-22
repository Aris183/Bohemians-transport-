// 3D vlaky, auta a autobusy v běžné hře: modely z lab/ se načtou až po spuštění hry a kreslí se přes háček view3d v renderer.js.
// Vlak, jehož lokomotiva ještě model nemá, se kreslí po staru celý, stejně tak auto bez modelu. Totéž platí, když telefon 3D neumí nebo je hráč vypne v Nastavení.
// Je to jen kresba: simulace (délky vlaků, nástupiště, výdělky) na tomto nastavení nezávisí.
import { view3d } from './renderer.js';
import { settings } from './settings.js';

let lib = null, loading = null, on = false;
function turnOff() { if (!on) return; on = false; view3d.train = view3d.car = view3d.road = view3d.heading = null; view3d.gauge(0.09); }
function turnOn() {
  if (on) return;
  lib.warm3d(); if (lib.stats.failed) return;
  on = true;
  view3d.train = lib.train3d;
  view3d.car = (...a) => { const ok = lib.drawCar3d(...a); if (lib.stats.failed) turnOff(); return ok; };
  view3d.heading = lib.roadHeading;
  view3d.road = (...a) => { const ok = lib.drawRoad3d(...a); if (lib.stats.failed) turnOff(); return ok; };
  view3d.gauge(0.0598);   // skutečný rozchod 1 435 mm
}
// Zavolá se po spuštění nebo načtení hry a po změně nastavení. Test 3D (lab/) si háček nastavuje sám.
export async function syncTrains3d() {
  if (window.BT_LAB) return;
  if (settings.trains3d === false) { turnOff(); return; }
  if (!lib) { loading ??= import('../lab/car3d.js').catch(() => null); lib = await loading; if (!lib) { loading = null; return; } }
  if (settings.trains3d !== false) turnOn();
}
export const trains3dState = () => (lib && lib.stats.failed ? 'telefon 3D neumí' : settings.trains3d === false ? 'kreslené' : '3D modely');
