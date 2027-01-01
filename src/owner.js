// Čí co je (jako v OpenTTD). Zastávka a depo mají u sebe číslo firmy v poli co (chybí = hráč), silnice a mosty soupeřů drží state.rivals.own = { číslo pole: firma }.
// Koleje soupeřů má state.rivals.rails: s kolejí jiného majitele se žádná kolej nespojí (railJoined ve world.js), takže si vlaky dvou firem nikdy nevjedou na trať.
// GONE = silnice po zaniklé firmě: nikomu nepatří, jezdí po ní kdokoli a hráč ji smí zbourat. Simulace, nezná obrazovku.
import { isRailBridge, N } from './config.js';
import { state } from './state.js';

export const GONE = -1;
export const playerOwn = o => !!o && !o.co;   // je zastávka nebo depo hráče?
export const myTrucks = () => state.trucks.filter(k => !k.co);   // vozidla hráče bez autobusů soupeřů (rivalbus.js)
const roads = () => state.rivals && state.rivals.own;
const laid = (x, y) => state.road[y][x] === 1 || (state.bridge[y][x] > 0 && !isRailBridge(state.bridge[y][x]));
// Firma, které patří silnice nebo most na poli (0 = hráč nebo město).
export const roadOwner = (x, y) => { const l = roads(), v = l ? l[y * N + x] : 0; return v && laid(x, y) ? v : 0; };
// Kolik polí silnic a mostů patří někomu jinému než hráči (hráč je neudržuje).
export function foreignRoads() { const l = roads(); let n = 0; for (const k in l || {}) if (laid(k % N, Math.floor(k / N))) n++; return n; }
export const firmRoads = id => { const l = roads(); let n = 0; for (const k in l || {}) if (l[k] === id && laid(k % N, Math.floor(k / N))) n++; return n; };
export function claimRoad(x, y) { if (state.asCo && state.rivals) (state.rivals.own || (state.rivals.own = {}))[y * N + x] = state.asCo; }
export function dropRoad(x, y) { const l = roads(); if (l) delete l[y * N + x]; }
// Silnice firmy id přejdou na to (0 = hráč).
export function passRoads(id, to) { const l = roads(); for (const k in l || {}) if (l[k] === id) { if (to) l[k] = to; else delete l[k]; } }

// ---- koleje ----
const rails = () => state.rivals && state.rivals.rails;
// Firma, které patří kolej, železniční most, nádraží nebo depo na poli (0 = hráč).
export const railOwner = (x, y) => { const l = rails(); return l && l[y * N + x] || 0; };
export const railForeign = (x, y) => railOwner(x, y) !== (state.asCo || 0);   // patří kolej někomu jinému, než kdo právě staví?
export function claimRail(x, y) { if (state.asCo && state.rivals) (state.rivals.rails || (state.rivals.rails = {}))[y * N + x] = state.asCo; }
export function dropRail(x, y) { const l = rails(); if (l) delete l[y * N + x]; }
export function foreignRails(what) { const l = rails(); let n = 0; for (const k in l || {}) { const x = k % N, y = Math.floor(k / N); if ((state.rail[y][x] && what !== 'bridge') || (isRailBridge(state.bridge[y][x]) && what !== 'rail')) n++; } return n; }
export const firmRails = id => { const l = rails(); let n = 0; for (const k in l || {}) if (l[k] === id) n++; return n; };
export function passRails(id) { const l = rails(); for (const k in l || {}) if (l[k] === id) delete l[k]; }   // koleje firmy přejdou na hráče

// Soupeř staví týmiž funkcemi jako hráč: po dobu fn se platí z jeho peněz, staví se pod jeho značkou a hráč neslyší ani nevidí hlášky. Účetnictví hráče (book) zůstane beze změny.
export function asFirm(f, fn) {
  const keep = { money: state.money, notice: state.notice, ghost: state.ghost, mode: state.mode }, pops = state.pops.length, sfx = (state.sfxQ || []).length;
  state.money = f.money; state.asCo = f.id;
  try { return fn(); } finally { f.money = state.money; state.asCo = 0; Object.assign(state, keep); state.pops.length = Math.min(pops, state.pops.length); if (state.sfxQ) state.sfxQ.length = Math.min(sfx, state.sfxQ.length); }
}
