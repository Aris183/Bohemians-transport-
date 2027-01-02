// Jediné místo, kde je uložený celý stav hry. Ostatní soubory ho čtou a mění.
import { START_MONEY, START_YEAR, STEAM_END } from './config.js';

export const state = {
  // mapa (pole [y][x]); bld = kód budovy, org = levý horní roh budovy, bw = dřevo v lesní těžbě
  map: [], stock: [], bld: [], org: [], bw: [], road: [], rail: [], dg: [], cut: [], way: [], mag: [], wire: [], pline: [], bridge: [], tunnel: [],
  deep: null,   // tunel pod silnicí, kolejí nebo domem: { číslo pole: hodnota jako v mřížce tunnel } (deep.js); null = žádný
  // cut = přerušené spoje kolejí: bit 1 = není spojeno s východním sousedem, bit 2 = s jižním (raillinks.js)
  fnd: [],    // základ pod stavbou na svahu: 0 = žádný, jinak výška plochy + 1 (platí jen, dokud na poli něco stojí)
  keepClear: {},   // číslo pole → den, do kterého tam město nestaví (hráč tu boural); neukládá se
  hole: [],   // výmoly na silnici (1 = výmol)
  house: [],  // domy měst: číslo města * 8 + typ domu (0 = žádný dům)
  hyr: [],    // rok stavby domu − 1700 (0 = žádný dům nebo neznámý rok); podle něj se kreslí podoba domu, viz houseart.js
  hgt: [],    // výšky ROHŮ polí, mřížka (N+1) × (N+1): roh [y][x] je horní roh pole (x, y)
  // objekty ve hře
  reachOn: true, sfxQ: [], inds: { lumber: [], sawmill: [], coal: [], power: [], quarry: [], brick: [], farm: [], mill: [], well: [], tower: [], iron: [], smelter: [], factory: [], sandpit: [], border: [], nuclear: [] }, depots: [], stations: [], buoys: [], trucks: [], regrow: [], pops: [], signals: [], wrecks: [], subs: [], exports: [], renew: [], powerRule: true, powerFrom: STEAM_END,   // subs = [{x,y}] měnírny, powerRule = trolej potřebuje elektrárnu (power.js);  signals = [{x,y,type,dir}] semafory na kolejích (typy viz signals.js), wrecks = [{x,y,day}] vraky po srážkách
 
  sights: [], towns: [],   // města { id, name, x, y, r, kind, pop, houses }
  seed: 0, nextStationId: 1, nextTruckId: 1,
  // peníze a čas
  money: START_MONEY, loan: 0, day: 0, startYear: START_YEAR, tick: 0, speedIndex: 0, acc: 0,
  fin: { cur: {}, hist: [], total: {} },   // účetní kniha (finance.js)
  lastCosts: null,  // náklady za minulý měsíc { trucks, roads, interest } (pro banku)
  firm: { name: '', logo: 0, color: 0, hq: null, log: [] },   // firma hráče a její sídlo (hq.js)
  rivals: null,     // konkurenční firmy (rivals.js); null = vypnuto
  jump: null,       // parašutista (jump.js); neukládá se
  walk: null,       // hráč jde pěšky (walk.js); neukládá se
  bomb: null, booms: [],   // nastražená nálož a právě bouchnuté (sabotaz.js); neukládá se
  redMonths: 0,     // kolik měsíců po sobě je firma v mínusu (po BANKRUPT_MONTHS bankrot)
  diff: 'hard',     // obtížnost (difficulty.js); novou hru nastaví startLevel()
  stress: null,     // zátěžová zkouška (stress.js) { want, n }; taková hra se neukládá
  bankrupt: false,  // true = firma zkrachovala, hra skončila
  notice: null,     // důležitá zpráva ze simulace pro hráče (rozhraní ji ukáže a smaže)
  // ovládání: mode = zvolený nástroj, ghost = náhled stavby, truckSel = vybrané auto, infoSel = budova s otevřeným panelem
  mode: null, sel: null, ghost: null, line: null, truckSel: null, infoSel: null,
  sigType: 'block',   // typ semaforu, který se právě staví (signals.js)
  badGates: [],       // pole přejezdů se zničenými závorami { x, y } (crossing.js)
  holeSel: null,      // výmol s otevřeným panelem opravy
  bridgePlan: null,   // naplánovaný most, pro který je otevřený výběr typu
  paused: true,   // true, dokud je otevřené menu
  // příznaky: simulace jimi říká rozhraní a grafice, že se něco změnilo
  hudDirty: true, redraw: true,
};

// Vrátí peníze, čas a ovládání na začátek (před vytvořením nové mapy).
export function resetGame() {
  Object.assign(state, {
    money: START_MONEY, loan: 0, day: 0, startYear: START_YEAR, tick: 0, speedIndex: 0, acc: 0, redMonths: 0, lastCosts: null, fin: { cur: {}, hist: [], total: {} }, powerRule: true, powerFrom: STEAM_END, badGates: [], rivals: null, firm: { name: '', logo: 0, color: 0, hq: null, log: [] }, bankrupt: false, notice: null, jump: null, walk: null, bomb: null, booms: [],
    diff: 'hard', cam: null, deep: null, stress: null, real: null, dams: null, walls: null, land: null, keepClear: {}, mode: null, sel: null, ghost: null, line: null, truckSel: null, infoSel: null, holeSel: null, bridgePlan: null, pops: [], hudDirty: true, redraw: true,
  });
}

// Zpráva ze simulace pro hráče. Vznikne-li jich v jednom kroku víc (Nový rok), ukážou se pod sebou – jedna nesmí přepsat druhou.
export function notify(msg) {
  const all = state.notice ? state.notice.split('<br>') : [];
  if (!all.includes(msg)) state.notice = [...all, msg].join('<br>');
}
