// Základní nastavení hry. Tady se mění čísla: ceny, velikost mapy, rychlosti.
// Velikost mapy (N × N polí) se volí při Nové hře; ostatní soubory čtou N a vidí vždy aktuální hodnotu.
export const MAP_SIZES = [64, 128, 256];   // nabídka v Nové hře
export const DEFAULT_SIZE = 128;
export let N = DEFAULT_SIZE;
export function setMapSize(n) { N = n; }
export const TW = 32, TH = 16;  // šířka a výška jedné izometrické dlaždice (pixely)
export const HSTEP = 8;         // o kolik pixelů je výš jedna hladina terénu
// Krajina nové hry: max = nejvyšší hladina terénu (0 = rovina)
export const TERRAINS = { flat: { name: 'Rovina', max: 0 }, hills: { name: 'Mírné kopce', max: 4 }, mountains: { name: 'Hory', max: 8 } };
export const UPHILL_SPEED = 0.7;  // rychlost auta do kopce (1 = stejně jako po rovině)
export const TERRA_MAX = 10;     // nejvyšší výška, kam jde terén nástrojem Krajina zvednout (cena za roh je COST.terra)

export const T = { GRASS: 0, FOREST: 1, WATER: 2 };                                   // druhy terénu
// Druhy budov. LOAD a UNLOAD = velká nákladní zastávka (nakládka / vykládka), PAX = velká osobní zastávka,
// STOP = průjezdná zastávka na silnici (1 pole; nákladní nebo osobní, druh je u zastávky v state.stations).
export const B = { LUMBER: 1, DEPOT: 2, LOAD: 3, UNLOAD: 4, SAWMILL: 5, PAX: 6, STOP: 7, HOUSE: 8 };
// Velikost budov (strana čtverce v polích)
export const SIZE = { [B.LUMBER]: 3, [B.SAWMILL]: 4, [B.DEPOT]: 2, [B.LOAD]: 2, [B.UNLOAD]: 2, [B.PAX]: 2, [B.STOP]: 1, [B.HOUSE]: 1 };
export const isStationBld = b => b === B.LOAD || b === B.UNLOAD || b === B.PAX || b === B.STOP;   // je to zastávka?
export const isRoadBld = b => b === B.DEPOT || isStationBld(b);                                   // dá se tou budovou projet?

// Čtyři druhy zastávek (klíč = nástroj): velikost (2 = velká 2×2, 1 = průjezdná na silnici) a jestli je osobní.
export const STATION_TYPES = {
  stop:       { size: 1, pax: false, name: 'Nákladní průjezdná' },
  station:    { size: 2, pax: false, name: 'Nákladní velká' },
  paxStop:    { size: 1, pax: true,  name: 'Osobní průjezdná' },
  paxStation: { size: 2, pax: true,  name: 'Osobní velká' },
};

export const COST = { road: 10, depot: 200, station: 100, stop: 60, paxStation: 100, paxStop: 60, truck: 150, bus: 250, terra: 15 };  // ceny staveb (terra = 1 roh terénu; mosty viz BRIDGES)
export const DEMOLISH_COST = { road: 5, station: 30, depot: 60, forest: 15 };              // ceny bourání (mosty viz BRIDGES)

// Druhy mostů (číslo id se ukládá do mapy): cena za pole vody, nejdelší most (polí vody), rychlost aut na mostě (1 = plná), cena zbourání za pole
export const BRIDGES = [
  { id: 1, name: 'Dřevěný', icon: '🪵', cost: 50,  max: 4,  speed: 0.5, demolish: 20 },
  { id: 2, name: 'Ocelový', icon: '🔩', cost: 120, max: 8,  speed: 1,   demolish: 40 },
  { id: 3, name: 'Lanový',  icon: '🌉', cost: 250, max: 99, speed: 1,   demolish: 80 },
];
export const bridgeType = id => BRIDGES[id - 1] || BRIDGES[0];
export const START_MONEY = 5000, START_YEAR = 1900;
export const LOAN_STEP = 5000, LOAN_MAX = 50000, INTEREST = 0.01; // úrok za měsíc
export const BANKRUPT_MONTHS = 3;   // po kolika měsících v mínusu po sobě firma zkrachuje
export const WOOD_PRICE = 10;     // Kč za kus dřeva dodaného do pily
export const PLANK_PRICE = 15;    // Kč za prkno dovezené do města
export const TOWN_R_MAX = 16;     // nejvyšší poloměr, na který město vyroste (ulice se prodlužují, dokud je kde)
export const PLANK_RATE = 1;      // kolik dřeva pila denně promění na prkna
export const TRUCK_CAP = 20, TRUCK_SPEED = 0.07;
export const FOREST_STOCK = 20, REGROW_DAYS = 90, REGROW_STOCK = 12;
export const LUMBER_RADIUS = 5;   // jak daleko od lesní těžby se těží dřevo
export const NEAR = 3;            // jak daleko (v polích) od podniku smí stát jeho zastávka
export const SPEEDS = [1, 2, 4, 0]; // rychlosti času (0 = pauza)

// Města: počet na každých 64 × 64 polí podle volby v Nové hře
export const TOWN_COUNTS = { none: { name: 'Žádná', n: 0 }, few: { name: 'Málo', n: 1 }, mid: { name: 'Středně', n: 2 }, many: { name: 'Hodně', n: 4 } };
// Velikosti měst: r = poloměr (pole), dens = jak hustě stojí domy, w = jak často se tato velikost vylosuje
export const TOWN_SIZES = [
  { name: 'vesnice', r: 3, dens: 0.55, w: 0.4 },
  { name: 'městys', r: 5, dens: 0.6, w: 0.3 },
  { name: 'město', r: 7, dens: 0.7, w: 0.2 },
  { name: 'velké město', r: 10, dens: 0.8, w: 0.1 },
];
// Domy: typ 1 chalupa, 2 domek, 3 patrový dům, 4 činžák, 5 kostel. Kolik v nich bydlí lidí (± 20 %).
export const HOUSE_NAMES = ['', 'Chalupa', 'Domek', 'Patrový dům', 'Činžovní dům', 'Kostel'];
export const HOUSE_POP = [0, 4, 10, 24, 60, 0];
// Cestující: kolik obyvatel v dosahu osobní zastávky (NEAR polí) dá 1 cestujícího měsíčně; kolik jich nejvýš čeká na zastávce
export const PAX_PER_POP = 8;
export const PAX_WAIT_MAX = 100;
// Růst měst. Město má „potřeby“ (NEEDS). Potřeba je splněná, když se v ní v poslední době něco dodalo (množství = tento měsíc + GROWTH_DECAY × dřívější).
// Rychlost růstu: počet dní mezi dvěma kroky růstu = GROWTH_BASE_DAYS / (1 + součet přínosů splněných potřeb).
// Přínos potřeby = w × (1 + min(množství za měsíc / step, GROWTH_AMOUNT_CAP)); nejméně GROWTH_MIN_DAYS dní.
// on: false = potřeba je jen připravená pro budoucí zboží (zatím se nepočítá ani neukazuje).
export const GROWTH_DECAY = 0.5;   // z dřívějších dodávek se do dalšího měsíce počítá tento díl (autobus přijede třeba jen jednou za 40 dní)
export const GROWTH_BASE_DAYS = 180, GROWTH_MIN_DAYS = 10, GROWTH_AMOUNT_CAP = 5, GROWTH_NEW_HOUSE = 0.6;   // poslední: šance, že krok růstu postaví nový dům (jinak přestavba)
export const NEEDS = [
  { id: 'pax',    name: 'Cestující',  icon: '🚌', w: 2, step: 20, on: true },    // step: kolik za měsíc zrychlí růst o další „w“
  { id: 'planks', name: 'Prkna',      icon: '🪵', w: 1, step: 20, on: true },
  { id: 'food',   name: 'Jídlo',      icon: '🌾', w: 1, step: 20, on: false },
  { id: 'water',  name: 'Voda',       icon: '💧', w: 1, step: 20, on: false },
  { id: 'power',  name: 'Elektřina',  icon: '⚡', w: 2, step: 1,  on: false },
];
// Autobus: veze cestující mezi dvěma osobními zastávkami (jezdí stejně rychle jako nákladní auto).
export const BUS_CAP = 30, BUS_SELL = 125;   // míst k sezení; za prodaný autobus se vrátí polovina ceny
// Jízdné za 1 cestujícího = (PAX_BASE + PAX_PER_TILE × vzdálenost v polích) × rychlost.
// Rychlost: dojede-li autobus včas (do PAX_ONTIME_DAYS + vzdálenost / PAX_ONTIME_SPEED dní od nástupu), dostane plnou cenu;
// když jede déle, platí se poměrně méně, ale nejméně PAX_MIN_FACTOR (30 %).
export const PAX_BASE = 3, PAX_PER_TILE = 0.4, PAX_MIN_FACTOR = 0.3, PAX_ONTIME_SPEED = 1, PAX_ONTIME_DAYS = 2;
export const BUS_DWELL = 40;   // jak dlouho (kroků auta, 20 = 1 den) nejvýš čeká nedoplněný autobus na zastávce

// Náhodně vygenerované podniky (lesní těžba + pila tvoří dvojici)
export const IND_PAIRS = 1;       // kolik dvojic se vytvoří na každých 64 × 64 polí (větší mapa jich má víc)
export const IND_MIN_DIST = 12;   // nejmenší vzdálenost pily od její lesní těžby (v polích)
export const IND_MAX_DIST = 30;   // největší vzdálenost
export const IND_SPACING = 8;     // nejmenší odstup mezi různými podniky

export const TRUCK_SELL = 75;      // za prodané auto (z depa) se vrátí pevná částka (dnes polovina ceny)
export const TRUCK_KMH = 40;       // nejvyšší rychlost nákladního auta (km/h), jen pro panel auta
export const TRUCK_LIFE = 15;      // životnost auta v letech; dosloužilé auto se rychleji opotřebuje a častěji porouchá
// Stav auta (0–100 %), poruchy a servis
export const WEAR_PER_DAY = 0.12;  // o kolik % se auto denně opotřebuje (dosloužilé OLD_FACTOR× víc)
export const OLD_FACTOR = 2;       // kolikrát rychleji se opotřebuje a častěji porouchá dosloužilé auto
export const BREAKDOWN_CHANCE = 0.04;   // denní šance na poruchu při stavu 0 % (při 50 % čtvrtina, při 100 % nula)
export const BREAKDOWN_DAYS = 3;   // kolik dní porouchané auto stojí
export const SERVICE_AT = 50;      // pod tímto stavem (%) zajede auto samo do svého depa do servisu
export const SERVICE_COST = 20;    // cena servisu (oprava na 100 %)
// Výmoly na silnicích
export const HOLE_CHANCE = 0.004;  // měsíční šance, že se na poli silnice udělá výmol
export const HOLE_DAMAGE = 8;      // o kolik % zhorší stav auta přejetí výmolu
export const HOLE_REPAIR = 25;     // cena opravy výmolu

// Provozní náklady (strhávají se jednou za měsíc). Výši volí hráč v Nastavení.
// truck = Kč měsíčně za každé auto, perTile = Kč za každé ujeté pole, road = Kč měsíčně za 10 polí silnice
export const RUNNING = {
  low:    { name: 'nízké',   truck: 5,  perTile: 0, road: 0 },
  medium: { name: 'střední', truck: 10, perTile: 1, road: 1 },
  high:   { name: 'vysoké',  truck: 25, perTile: 2, road: 2 },
};
