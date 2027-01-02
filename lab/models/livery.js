// Která barva modelu je lak karoserie: tu nahradí barva firmy (src/hq.js, firmPaint). Klíč = id modelu, čísla jsou barvy předané funkci paint() v souborech s modely.
// Poštovní auta zůstávají žlutá, kola, rám, skla a světla se nemění.
import { THREE } from './common.js';

export const BODY = {
  praga_l: [0x5f6b48], tatra_43: [0x3f5a4a], tatra_27: [0x4c5b3e], tatra_111: [0x4f6b3a], tatra_138: [0x2a9096], tatra_148: [0xd08a2a], tatra_815: [0xd9601f], tesla_semi: [0xe9ecee], tatra_phoenix: [0xc22a1e],
  bus_k1: [0x7a2a24], crossway: [0x1e5aa8], tatra_24b: [0x2f5a3c], praga_ndo: [0x8f2a22], skoda_706ro: [0xa8281f], skoda_706rto: [0xb32a20], karosa_sm11: [0xb52a1f], karosa_b731: [0xb0261c], karosa_b931: [0xc0281e], citaro: [0xb7261d],
  lada_niva: [0x5b6f3a], praga_alfa: [0x23507a], tatra_87: [0x8d979c], skoda_120: [0xb3271f], wikov_kapka: [0x7a2230], skoda_popular: [0x2f5d4a], skoda_tudor: [0x6f7f6a], kabriolet_59: [0xa8332c], tatra_613: [0x2b2f38], skoda_octavia: [0x1f6f5c], bohemia_elektro: [0xdfe6ea], skoda_fabia: [0xb3271f], skoda_enyaq: [0x2f7d6a], tatra_603: [0x1d2f4f], skoda_1000mb: [0xd9d0a8],
  lk_omnibus: [0x27513b], praga_ao: [0x2b4f7c], praga_rn_bus: [0x9a2b22], robur_lo: [0x3f7fa6], sor_c75: [0xc6342a], sor_bn85: [0xf0f2f1, 0xb52a24], sor_ebn: [0xf0f2f1, 0x3f9a4a], skoda_perun: [0x2f9e58], skoda_ecity: [0xc22a24],
};
// Vrací funkci (materiál) → true, když je to lak karoserie typu id.
export function bodyTest(id) {
  const list = (BODY[id] || []).map(h => { const c = new THREE.Color(h).multiplyScalar(0.74); return [c.r, c.g, c.b]; }), same = (c, q) => Math.abs(c.r - q[0]) + Math.abs(c.g - q[1]) + Math.abs(c.b - q[2]) < 0.004;
  return m => list.some(q => same(m.color, q));
}
export const liveryColor = hex => new THREE.Color(hex).multiplyScalar(0.74);
