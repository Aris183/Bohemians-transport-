// Letecká doprava: geometrie letiště a plán letu. Čisté výpočty (nezná obrazovku ani vozidla).
// Letiště je čtverec 4×4 polí s levým horním rohem (x, y). Dráha vede po ose x řádkem y + 1, odbavovací plocha je u řádku y + 3.
// Souřadnice jsou jako u vozidel (střed pole = celé číslo), proto okraje letiště jsou x − 0,5 a x + 3,5.
import { AIR } from './config.js';

export const AIRPORT_SIZE = 4;
// Důležité body letiště: stojánka (park), začátek a konec dráhy.
export function airGeom(a) {
  return { park: { x: a.x + 1.5, y: a.y + 2.4 }, rw0: { x: a.x - 0.4, y: a.y + 1 }, rw1: { x: a.x + 3.4, y: a.y + 1 }, cx: a.x + 1.5, cy: a.y + 1.5 };
}
// Plán letu z letiště a do letiště b: rolování na dráhu, rozjezd a stoupání po ose x, přímý let k bodu před dráhou cíle,
// klesání, dosednutí, dojezd a rolování na stojánku. Každý bod { x, y, z, sp } (sp = rychlost, jinak rychlost modelu).
export function flightPlan(a, b, model) {
  const A = airGeom(a), B = airGeom(b), z = AIR.cruiseZ, v = model.speed, roll = Math.min(v, 0.14);
  return [
    { x: A.rw0.x, y: A.rw0.y, z: 0, sp: AIR.taxi },
    { x: A.rw1.x, y: A.rw1.y, z: 0.15, sp: roll },
    { x: A.rw1.x + AIR.climbLen, y: A.rw1.y, z, sp: v * 0.8 },
    { x: B.rw0.x - AIR.approach - AIR.descLen, y: B.rw0.y, z, sp: v },
    { x: B.rw0.x - 0.4, y: B.rw0.y, z: 0.15, sp: v * 0.7 },
    { x: B.rw1.x, y: B.rw1.y, z: 0, sp: roll },
    { x: B.park.x, y: B.park.y, z: 0, sp: AIR.taxi },
  ];
}
