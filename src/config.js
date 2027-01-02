// Základní nastavení hry. Tady se mění čísla: ceny, velikost mapy, rychlosti.
// Velikost mapy (N × N polí) se volí při Nové hře; ostatní soubory čtou N a vidí vždy aktuální hodnotu.
import { VEHICLES, vehicleById, PACE } from './eras.js';
// ČAS: jeden herní den = DAY_TICKS ekonomických kroků (výroba, cestující, růst měst, opotřebení; jeden krok = 20 kroků vozidel = 1 s při ×1). JEDINÉ místo, kde se délka dne určuje.
// Normální tempo: den 3 s, měsíc 1,5 min, rok 18 min při ×1 (přání hráče: mezi 12 a 24 minutami). OpenTTD má den 2 s a rok 12 min, na telefonu ale stavba jedné trati zabere víc než půlku takového roku (měření: README, Čas).
// Rychlost jízdy a výroby za sekundu se tempem nemění, za delší rok tedy vozidla ujedou a podniky vyrobí víc. Aby peníze za ROK zůstaly stejné (návratnost vozidel 0,5–2 roky), je TEMPO = 2 ÷ DAY_TICKS a násobí se jím:
// platba za každou dodávku, provoz za ujeté pole, opotřebení, poruchy a výmoly. Měsíční platby (provoz, silnice, úrok) jsou pevné. Údaje „za den“ v panelech se násobí DAY_TICKS.
export const TEMPOS = { normal: { name: 'Normální', ticks: 3 }, slow: { name: 'Pomalé', ticks: 4 } };
export let DAY_TICKS = TEMPOS.normal.ticks, TEMPO = 2 / DAY_TICKS;
export function setTempo(id) { DAY_TICKS = (TEMPOS[id] || TEMPOS.normal).ticks; TEMPO = 2 / DAY_TICKS; }   // volba v Nastavení → Pravidla; jde změnit kdykoli, datum hry zůstane
export const yearMinutes = (t = DAY_TICKS) => 360 * t / 60;   // kolik minut trvá rok při ×1
export const MAP_SIZES = [64, 128, '256x128', 256, '512x256', 512, '1024x512', 1024];   // velikosti, které hra umí (i starší hry a testy)
export const MENU_SIZES = [256, 512, 1024];   // nabídka ve Volné hře: jen čtverce
export const DEFAULT_SIZE = 128;
// Mapa smí být obdélník: N = šířka (pole ve směru x), NY = výška (ve směru y). Pole se číslují y * N + x.
export let N = DEFAULT_SIZE, NY = DEFAULT_SIZE;
// Velikost je číslo (čtverec) nebo text 'šířka x výška', třeba '512x256'.
export function setMapSize(n, m) { const [a, b] = String(n).split('x').map(Number); N = a; NY = m || b || a; }
export const sizeName = (w, h = w) => w + ' × ' + h;
export const mapSide = () => Math.sqrt(N * NY);   // strana stejně velkého čtverce: pro počty měst a podniků a jiná měřítka
export const TW = 32, TH = 16;  // šířka a výška jedné izometrické dlaždice (pixely)
export const HSTEP = 8;         // o kolik pixelů je výš jedna hladina terénu
// Krajina nové hry: max = nejvyšší hladina terénu (0 = rovina)
export const TERRAINS = { flat: { name: 'Rovina', max: 2 }, hills: { name: 'Mírné kopce', max: 4 }, mountains: { name: 'Hory', max: 8 } };
export const UPHILL_SPEED = 0.7;  // rychlost auta do kopce (1 = stejně jako po rovině)
// Sníh na silnici zpomalí auta a autobusy (vlaky ne): packed = o kolik na uježděném sněhu (celá zima), fresh = o kolik navíc v čerstvém, clearDays = za kolik dní se čerstvý rozjezdí, pile = jak rychle při sněžení přibývá (weather.js)
export const SNOW = { packed: 0.05, fresh: 0.27, clearDays: 3, pile: 0.5 };
export const TERRA_MAX = 15;     // nejvyšší výška, kam jde terén nástrojem Krajina zvednout (cena za roh je COST.terra)

// Množství vody v nové hře: level = šum pod touto hodnotou je voda, size = velikost jezer a ostrovů v polích (víc = větší celky).
export const WATER_COUNTS = { none: { name: 'Skoro žádná', level: 0.08, size: 7 }, mid: { name: 'Středně', level: 0.22, size: 7 }, many: { name: 'Hodně', level: 0.36, size: 11 }, isles: { name: 'Ostrovy', level: 0.57, size: 11 } };
export const T = { GRASS: 0, FOREST: 1, WATER: 2 };                                   // druhy terénu
// Druhy budov (všechny dopravní budovy mají 1×1). LOAD a UNLOAD = nákladní zastávka vedle cesty (nakládka / vykládka), PAX = osobní zastávka vedle cesty,
// STOP = průjezdná zastávka na silnici (1 pole; nákladní nebo osobní, druh je u zastávky v state.stations).
// RDEPOT = železniční depo (1×1); SHED = prodloužení haly za ním (dvě pole, org ukazuje na depo; depo má long: true), RSTOP = nádraží (1 pole na rovné koleji; nákladní nebo osobní, druh je u zastávky v state.stations).
export const B = { LUMBER: 1, DEPOT: 2, LOAD: 3, UNLOAD: 4, SAWMILL: 5, PAX: 6, STOP: 7, HOUSE: 8, RDEPOT: 9, RSTOP: 10, COAL: 11, POWER: 12, QUARRY: 13, BRICK: 14, FARM: 15, MILL: 16, WELL: 17, TOWER: 18, IRON: 19, SMELTER: 20, FACTORY: 21, AIRPORT: 22, EXPORT: 25, SUBST: 23, BORDER: 26, NUCLEAR: 28, AIRPORT_L: 30, WIND: 31, SOLAR: 32, STORE: 33, HELIPORT: 40, HOPYARD: 50, BREWERY: 51, VINEYARD: 52, SANDPIT: 54, HQ: 53, PORT: 41, YARD: 42, PLAZA: 60, SIGHT: 61, SHED: 62 };   // PLAZA = pole náměstí nebo návsi (squares.js), SIGHT = pamětihodnost: hrad, radnice, pražské stavby (sights.js)
// Velikost budov (strana čtverce v polích)
export const SIZE = { [B.LUMBER]: 3, [B.SAWMILL]: 4, [B.COAL]: 3, [B.POWER]: 4, [B.QUARRY]: 3, [B.BRICK]: 4, [B.FARM]: 3, [B.MILL]: 4, [B.WELL]: 2, [B.TOWER]: 1, [B.IRON]: 3, [B.SMELTER]: 4, [B.FACTORY]: 4, [B.DEPOT]: 1, [B.SHED]: 1, [B.LOAD]: 1, [B.UNLOAD]: 1, [B.PAX]: 1, [B.STOP]: 1, [B.HOUSE]: 1, [B.RDEPOT]: 1, [B.RSTOP]: 1, [B.AIRPORT]: 4, [B.AIRPORT_L]: 8, [B.EXPORT]: 1, [B.SUBST]: 1, [B.BORDER]: 3, [B.NUCLEAR]: 6, [B.WIND]: 1, [B.SOLAR]: 3, [B.STORE]: 1, [B.HELIPORT]: 2, [B.HOPYARD]: 3, [B.BREWERY]: 4, [B.VINEYARD]: 3, [B.SANDPIT]: 3, [B.HQ]: 2, [B.PORT]: 2, [B.YARD]: 2, [B.PLAZA]: 1, [B.SIGHT]: 1 };
export const SIZE_H = { [B.AIRPORT_L]: 5 };   // jen budovy, které nejsou čtverec: výška (osa y)
export const bldH = code => SIZE_H[code] || SIZE[code];
export const isAirport = code => code === B.AIRPORT || code === B.AIRPORT_L;
// Podniky: klíč = druh v state.inds, code = druh budovy, name = jméno. Další podniky přibudou jako další řádek (viz též CARGO, INDUSTRY_LEVELS).
export const INDUSTRY_TYPES = {
  lumber:  { code: B.LUMBER,  name: 'Lesní těžba' },
  sawmill: { code: B.SAWMILL, name: 'Pila' },
  coal:    { code: B.COAL,    name: 'Uhelný důl' },
  power:   { code: B.POWER,   name: 'Elektrárna' },
  quarry:  { code: B.QUARRY,  name: 'Lom' },
  brick:   { code: B.BRICK,   name: 'Cihelna' },
  farm:    { code: B.FARM,    name: 'Farma' },
  mill:    { code: B.MILL,    name: 'Mlýn' },
  iron:    { code: B.IRON,    name: 'Železný důl' },
  smelter: { code: B.SMELTER, name: 'Huť' },
  factory: { code: B.FACTORY, name: 'Továrna' },
  well:    { code: B.WELL,    name: 'Studna' },
  tower:   { code: B.TOWER,   name: 'Vodojem' },
  hopyard: { code: B.HOPYARD, name: 'Chmelnice' },   // brewery.js
  brewery: { code: B.BREWERY, name: 'Pivovar' },
  vineyard: { code: B.VINEYARD, name: 'Vinohrad' },
  sandpit: { code: B.SANDPIT, name: 'Pískovna' },   // sandpit.js; dokoupené pozemky mají stejný kód a org na pískovnu
  border:    { code: B.BORDER,    name: 'Hraniční nádraží', fixed: true },   // staví je hra na okraji mapy (import.js); fixed = nedá se vylepšit
  nuclear:   { code: B.NUCLEAR,   name: 'Jaderná elektrárna', fixed: true },   // Dukovany a Temelín, v Československu i Bohunice a Mochovce (nuclear.js), staví je hra podle skutečných let
};
export const industryOfCode = code => Object.keys(INDUSTRY_TYPES).find(t => INDUSTRY_TYPES[t].code === code);   // B.COAL -> 'coal'
// Druhy nákladu: from / to = kde se nakládá a vykládá (druh podniku, nebo 'town' = domy města), name = jméno, color = barva nákladu na vozidle.
export const CARGO = {
  wood:   { name: 'dřevo',  from: 'lumber',  to: ['sawmill'], color: '#8b5a2b', top: '#a47443' },   // to je zvlášť pole: za války dřevo bere i depo (nearType v trucks.js)
  planks: { name: 'prkna',  from: 'sawmill', to: 'town',    color: '#d9b27a', top: '#ecd09a' },
  coal:   { name: 'uhlí',   from: 'coal',    to: ['power', 'smelter'],   color: '#2b2b2e', top: '#45454a' },
  stone:  { name: 'kámen',  from: 'quarry',  to: ['brick'],   color: '#8d8d8a', top: '#a9a9a4' },
  sand:   { name: 'písek',  from: 'sandpit', to: ['brick'],   color: '#d8bf86', top: '#ead9a8' },   // v cihelně nahradí kámen kus za kus
  bricks: { name: 'cihly',  from: 'brick',   to: 'town',    color: '#b5502f', top: '#c9663f' },
  grain:  { name: 'obilí',  from: 'farm',    to: ['mill', 'brewery'], color: '#d6b44a', top: '#ecd070' },
  water:  { name: 'voda',   from: 'well',    to: ['tower', 'hopyard'], color: '#3f8fd0', top: '#6fb4ea' },
  food:   { name: 'jídlo',  from: 'mill',    to: 'town',    color: '#e8dcc0', top: '#f5ecd6' },
  ore:    { name: 'ruda',   from: ['iron', 'border'], to: 'smelter', color: '#8a4a32', top: '#a8603f' },
  steel:  { name: 'ocel',   from: 'smelter', to: ['factory'], color: '#6f7f90', top: '#9aaabb' },
  goods:  { name: 'výrobky', from: 'factory', to: 'town',   color: '#c9a24a', top: '#e0be6a' },
  hops:   { name: 'chmel',  from: 'hopyard', to: 'brewery', color: '#7f9a3c', top: '#a3bd58' },
  beer:   { name: 'pivo',   from: 'brewery', to: 'town',    color: '#8a5a2c', top: '#c08a4a' },   // sudy
  wine:   { name: 'víno',   from: 'vineyard', to: 'town',   color: '#6e2f3a', top: '#94505a' },
  fuel:   { name: 'jaderné palivo', from: 'border', to: ['nuclear'], color: '#c8cdd2', top: '#e6eaed' },   // dovoz (from: 'border'); nabízí se, až když má na mapě odběratele (cargoOn v import.js)
};
export const isStationBld = b => b === B.LOAD || b === B.UNLOAD || b === B.PAX || b === B.STOP;   // je to zastávka?
export const isRoadBld = b => b === B.DEPOT || isStationBld(b);                                   // dá se tou budovou projet autem?
export const isRailBld = b => b === B.RDEPOT || b === B.RSTOP;                                    // dá se tou budovou projet vlakem?

// Čtyři druhy zastávek (klíč = nástroj): velikost (2 = velká 2×2, 1 = průjezdná na silnici) a jestli je osobní.
export const STATION_TYPES = {
  station:    { size: 1, pax: false, bay: true, name: 'Nákladní u cesty' },   // bay = 1×1 vedle cesty, auto do ní zajede a otočí se
  paxStation: { size: 1, pax: true,  bay: true, name: 'Osobní u cesty' },
  stop:       { size: 1, pax: false, name: 'Nákladní průjezdná' },
  paxStop:    { size: 1, pax: true,  name: 'Osobní průjezdná' },
  airport:    { size: 4, pax: true, air: true, name: 'Letiště' },   // 4×4 na rovné trávě; dráha vede po ose x; je to osobní zastávka i hangár (letadla)
  airportBig: { size: 8, sizeH: 5, pax: true, air: true, big: true, name: 'Velké letiště' },   // 8×5, zpevněná dráha, víc stání; smí na něj i velká letadla (eras.js: big)
  heliport:   { size: 2, pax: true, air: true, heli: true, name: 'Heliport' },   // 2×2, dvě plochy a hangár (heli.js); létají odtud jen vrtulníky
  port: { size: 2, pax: false, port: true, name: 'Přístav' },   // 2×2 na břehu; společný pro zboží i lidi a zároveň loděnice (ships.js)
  railStation: { size: 1, pax: false, rail: true, name: 'Nádraží' },   // jediný druh nádraží: nakládá i vykládá zboží, bere cestující i poštu podle okolí; délka se táhne po koleji
};

// ---- Ceny a inflace ----
// Ceny v tomto souboru platí pro začátek hry (rok state.startYear). Skutečná cena = základ × econ.factor. Faktor nastavuje syncPrices() (economy.js)
// podle uplynulých let a volby Inflace v Nastavení. Objekty COST, DEMOLISH_COST, RATE, LOAN a mosty (BRIDGES) proto vrací vždy aktuální cenu.
export const econ = { factor: 1 };
export const priceOf = v => v ? Math.sign(v) * Math.max(1, Math.round(Math.abs(v) * econ.factor)) : 0;   // záporná cena (výkup) zůstane záporná
const scaled = base => { const o = {}; for (const k in base) Object.defineProperty(o, k, { get: () => priceOf(base[k]), enumerable: true }); return o; };
export const INFLATION = {   // rate = roční růst všech cen (vozidla, stavby, provoz, výdělky, půjčka)
  off:  { name: 'vypnutá', rate: 0 },
  low:  { name: 'nízká',   rate: 0.02 },
  mid:  { name: 'střední', rate: 0.03 },
  high: { name: 'vysoká',  rate: 0.05 },
};
export const priceFactor = (day, level) => Math.pow(1 + (INFLATION[level] || INFLATION.mid).rate, Math.floor(day / 30) / 12);   // roste po měsících
export const COST = scaled({ land: 200, lift: 1200, canal: 600, lock: 8000, port: 3500, yard: 2500, buoy: 60, airport: 6000, airportBig: 30000, heliport: 2500, road: 40, rail: 60, depot: 800, stop: 240, paxStop: 240, station: 200, paxStation: 200, truck: vehicleById('tatra_43').cost, bus: vehicleById('tatra_24b').cost, terra: 60, plant: 40, fill: 800, dig: 600,
  railDepot: 1200, railStation: 200, tower: 1500, signal: 150, wire: 90, mag: 450, subst: 3000, exportSub: 22000, wind: 15000, solar: 25000, store: 20000, hq: 0, pline: 50, crash: 3000, charge: 1500, caught: 4000,    // charge = nálož, caught = pokuta za ni (sabotaz.js); nádraží = cena za pole (lokomotivy a vagóny viz LOCOS a WAGONS)
  foundation: 30, service: 100, holeRepair: 100, gateRepair: 300, autoRepair: 150, tunnel: 300, railTunnel: 450 });   // ceny staveb a vozidel (terra = 1 roh terénu; fill = zasypání 1 pole vody, dražší než dřevěný i ocelový most, aby měly mosty smysl; service = servis auta; holeRepair = oprava výmolu; mosty viz BRIDGES)
// Ceny bourání (mosty viz BRIDGES): bourání je levnější než stavba; koleje mají zápornou cenu = výkup železa, hráč dostane peníze.
// Hodnocení firmy městem (rating.js): začátek, hranice pro bourání domů, zisk za měsíc a potřebu, zapomínání za měsíc, strom vysázený / pokácený, okolí města v polích, kolik domů musí zůstat
export const RATING = { start: 50, demolish: 200, need: 8, forget: 3, plant: 1, cut: 12, near: 3, minHouses: 3,
  street: 30, streetMin: -200, streetMax: 12, streetDays: 90, mend: 720,   // městské ulice: ztráta hodnocení za pole, nejhorší hodnocení, při kterém město bourání dovolí, nejvíc polí za streetDays dní, za kolik dní město důležitou ulici obnoví
  trees: 10, bribe: 200, bribeTop: 800, caught: 0.12, bribeWait: 180, seize: 1.5, seizeLoss: 2.5 };   // stromů na klepnutí; úplatek: zisk, strop, šance na prozrazení, za kolik dní znovu; vyvlastnění: kolikrát dražší než výkup a kolikrát víc zhorší hodnocení
export const TOWN_COST = scaled({ bribe: 4000, adSmall: 400, adMid: 1000, adBig: 2200, fund: 2500 });   // úplatek městu nejmenší velikosti, větší chtějí víc
// Reklamní kampaň (townwork.js): reach = zastávky do kolika polí od středu města, more = o kolik víc lidí a pošty na ně přijde, shield = kolik zákazníků na hráčových linkách vrátí od konkurence. Cena × (velikost města + 1).
export const ADS = [{ name: 'malá', cost: 'adSmall', reach: 5, more: 0.4, days: 90, shield: 0.3 }, { name: 'střední', cost: 'adMid', reach: 10, more: 0.7, days: 120, shield: 0.6 }, { name: 'velká', cost: 'adBig', reach: 20, more: 1, days: 180, shield: 1 }];
export const FUND = { steps: 6, gap: 15, rate: 60 };   // dotace na domy: kolik kroků růstu navíc, po kolika dnech, zisk hodnocení
export const DEMOLISH_COST = scaled({ street: 120, house: 800, port: 500, yard: 400, buoy: 10, airport: 800, airportBig: 3000, heliport: 300, road: 10, rail: -20, wire: -10, mag: -120, pline: -5, subst: 200, exportSub: 1500, wind: 1500, solar: 1800, store: 1400, station: 60, depot: 120, forest: 60, tunnel: 50, railTunnel: 75 });
// Dřevo a prkna se platí za kus × FREIGHT_DIST(vzdálenost): krátká trasa vydělá málo, dlouhá víc (aby se nevyplatilo vozit přes cestu).
export const FREIGHT_DIST = d => 0.2 + d / 30;
// Výdělky: dřevo a prkna za kus, jízdné = (paxBase + paxTile × vzdálenost v polích) × rychlost (viz autobus níže)
// FARE = náhrada za pomalejší jízdu (PACE v eras.js): vozidlo za rok ujede polovinu cest, proto se za kus platí víc. people (lidé a pošta) je nižší: plný autobus se dřív zaplatil za 0,25 roku, cíl je zhruba 0,5–1 rok jako u auta. Letadla mají vlastní násobky (AIR). Změřeno tools/measure-economy.js.
export const FARE = { freight: 1.9, people: 0.75 };
const fr = v => priceOf(v * FARE.freight * TEMPO), pf = () => FARE.people * TEMPO * econ.factor;   // platba za kus a jízdné v dnešních cenách a v dnešním tempu času
export const RATE = {
  get wood() { return fr(14); }, get plank() { return fr(20); }, get coal() { return fr(16); }, get power() { return 0.75 * TEMPO * econ.factor; }, /* Kč za 1 MWh prodanou sousedům */ get stone() { return fr(15); }, get sand() { return fr(14); }, get brick() { return fr(22); }, get grain() { return fr(15); }, get food() { return fr(22); }, get ore() { return fr(16); }, get steel() { return fr(20); }, get goods() { return fr(22); }, get water() { return fr(18); }, get hops() { return fr(16); }, get beer() { return fr(24); }, get wine() { return fr(20); },   // víno má jediný krok, proto je levnější než pivo
  get fuel() { return priceOf(300 * FARE.freight); },   // jaderné palivo: málo kusů, vysoká cena (odhad podle vyváženosti hry, ne skutečná cena)
  get paxBase() { return 4 * pf(); }, get paxTile() { return 0.55 * pf(); },
  get mailBase() { return 6 * pf(); }, get mailTile() { return 0.75 * pf(); },   // pošta: za kus víc než za cestujícího
  get cityBase() { return CITY.fare * pf(); }, get cityTile() { return CITY.fareTile * pf(); },   // jízda po městě (mhd.js): skoro pevná cena
};

// Druhy mostů (číslo id se ukládá do mapy): cena za pole vody, nejdelší most (polí vody), rychlost aut na mostě (1 = plná), cena zbourání za pole
export const BRIDGES = [
  { id: 1, name: 'Dřevěný', icon: '🪵', cost: 200, max: 4,  speed: 0.5, demolish: 50 },
  { id: 2, name: 'Ocelový', icon: '🔩', cost: 480, max: 99,  speed: 1,   demolish: 100 },
  { id: 3, name: 'Zavěšený', icon: '🌉', cost: 1000, max: 99, speed: 1,  demolish: 200, from: 1987 },
  { id: 4, name: 'Kamenný', icon: '🧱', cost: 650, max: 8,  speed: 1,   demolish: 150 },
  { id: 5, name: 'Betonový obloukový', icon: '🌁', cost: 700, max: 16, speed: 1, demolish: 150, from: 1930 },
].map(b => { const c = b.cost, d = b.demolish; return Object.defineProperties(b, { cost: { get: () => priceOf(c), enumerable: true }, demolish: { get: () => priceOf(d), enumerable: true } }); });
// Číslo mostu v mřížce state.bridge: 1–3 silniční (dřevěný, ocelový, zavěšený), 4–6 železniční (stejné typy, o 3 víc). Pozdější typy mají dvojice:
// 7 a 8 kamenný (silniční, železniční), 9 a 10 betonový obloukový. Staré uložené hry tak platí beze změny.
export const isRailBridge = v => v > 3 && (v < 7 || v % 2 === 0);
export const bridgeTypeId = v => v <= 3 ? v : v <= 6 ? v - 3 : 4 + ((v - 7) >> 1);   // číslo z mřížky → id typu v BRIDGES
export const bridgeCode = (id, rail) => id <= 3 ? id + (rail ? 3 : 0) : 7 + (id - 4) * 2 + (rail ? 1 : 0);
export const bridgeById = id => BRIDGES[id - 1] || BRIDGES[0];
export const bridgeType = v => bridgeById(bridgeTypeId(v));
export const START_MONEY = 25000, START_YEAR = 1918;   // počáteční peníze se s inflací neměnní; START_YEAR = rok nové hry (hra si rok začátku pamatuje v state.startYear)
export const LOAN = { get step() { return priceOf(10000); }, get max() { return priceOf(100000); } };   // půjčka po krocích a nejvýš (roste s cenami)
export const INTEREST = 0.02;   // úrok za měsíc (konkurence; hráč má úrok podle obtížnosti)
export const BANKRUPT_MONTHS = 2;   // po kolika měsících v mínusu po sobě firma zkrachuje (měsíc trvá 2 min při ×1)
export const TOWN_R_MAX = 16;     // nejvyšší poloměr, na který město vyroste (ulice se prodlužují, dokud je kde)
export const TRUCK_CAP = vehicleById('tatra_43').cap, TRUCK_SPEED = vehicleById('tatra_43').speed;   // dnešní auto je první záznam v eras.js
const firstOf = f => Math.min(...VEHICLES.filter(f).map(v => v.from));   // rok prvního modelu v nabídce (eras.js)
export const MAG_YEAR = firstOf(v => v.kind === 'loco' && v.drive === 'maglev');
export const WIRE_YEAR = firstOf(v => v.kind === 'loco' && v.drive === 'electric');   // trolej a měnírna: až je v prodeji první elektrická lokomotiva
export const POWER_YEAR = 1918;   // vedení, prodej sousedům a proud pro města: od začátku hry (elektrizační zákon platí od roku 1919)
export const STEAM_END = 1950;   // do té doby mají podniky vlastní parní stroje: bez proudu pracují naplno, s proudem o POWER.early rychleji. Potom bez proudu pomalu zpomalují (state.powerFrom, POWER.bareYears)
export const AIR_YEAR = firstOf(v => v.kind === 'plane');   // letiště nejde stavět, dokud není v prodeji první letadlo
// Napájení troleje (power.js), výkony v MW: base = výkon elektrárny bez uhlí, loco = odběr na 1 vagón tažné síly lokomotivy, min = pod tímto výkonem síť neutáhne ani jeden vlak naplno,
// weak / coast = násobek rychlosti při nedostatku proudu / při výpadku za jízdy, step = rozestup stožárů, span = nejvíc polí bez místa pro stožár,
// heatUp / heatDown = za kolik kroků se kotle roztopí / vychladnou, lineUpkeep / subUpkeep = měsíční údržba 1 pole vedení / 1 měnírny v „polích silnice“.
// early = o kolik rychleji pracuje podnik s proudem v době parních strojů (po jejím konci bonus během bareYears vyprchá), bare = jak rychle pracuje podnik bez proudu po dokončené elektrizaci, bareYears = za kolik let od jejího začátku (state.powerFrom) na to klesne, popPerMW = kolik obyvatel spotřebuje 1 MW.
export const POWER = { early: 0.1, bare: 0.7, bareYears: 10, popPerMW: 100, base: 2, loco: 0.3, min: 3.6, weak: 0.5, coast: 0.3, step: 3, span: 6, heatUp: 10, heatDown: 40, lineUpkeep: 0.5, subUpkeep: 40 };
// Odběr podniků v MW na úrovni 1 (vyšší úroveň bere úměrně víc). Kdo tu není, proud nepotřebuje (lesní těžba, vodojem, elektrárny). Odhad podle vyváženosti hry.
export const POWER_USE = { sawmill: 1, coal: 1.5, quarry: 1, sandpit: 1, brick: 1, farm: 0.5, mill: 1, iron: 1.5, smelter: 3, factory: 2, well: 0.5, hopyard: 0.5, brewery: 1.5, vineyard: 0.5 };
// Prodej proudu sousedům (hraniční rozvodna): cap = nejvíc MW přes jednu rozvodnu, snap = jak daleko od okraje mapy smí být klepnutí při stavbě. Cena za MWh je RATE.power.
// year = od kdy ji jde stavět, abroad = do té doby kupuje proud sousední kraj, potom zahraničí: v roce 1962 vznikla v Praze Centrální dispečerská organizace propojené energetické soustavy Mír (ČSSR, Polsko, NDR, Maďarsko; budovaná od 1959) – cs.wikipedia.org, Vysoké napětí.
// Dovoz (import.js), všechna čísla jsou odhad kvůli vyváženosti hry: ore = kolik rudy ročně přijede na jednu hranici (jako důl úrovně 1), oreMax = nejvíc rudy na hranici, start = palivo na hranici při vzniku nádraží, stock = nejvíc paliva na hranici, perYear = kolik kusů ročně přijede,
// useYear = roční spotřeba elektrárny se všemi bloky, storeMax = nejvíc paliva v elektrárně, twoFrom = od jaké velikosti mapy jsou hraniční nádraží dvě.
export const IMPORT = { ore: 1440, oreMax: 300, start: 8, stock: 24, perYear: 48, useYear: 24, storeMax: 24, twoFrom: 128 };
// Jaderné elektrárny (nuclear.js): mw = výkon se všemi bloky (odhad podle vyváženosti hry, skutečné bloky jsou mnohem silnější), ramp = za kolik kroků reaktor najede nebo dojede,
// fuelAhead = kolik dní před spuštěním bere palivo, minYears = nejkratší stavba, když se začne později než ve skutečnosti.
export const NUCLEAR = { mw: { dukovany: 80, temelin: 120, bohunice: 80, mochovce: 60 }, ramp: 20, fuelAhead: 360, minYears: 5 };
// Vítr, slunce a úložiště (renew.js): code = budova, year = od kterého roku jde stavět, mw = nejvyšší výkon (větrník podle kopce 80–130 %), upkeep = měsíční údržba v „polích silnice“, gap = volná pole mezi větrníky,
// Roky jsou zatím odhad podle prvních větších staveb v Česku, se zdrojem je potřeba je ještě ověřit.
// mwh = kolik se do úložiště vejde, eff = kolik z nabíjeného proudu zbude, near = do kolika polí se zdroje a úložiště propojí samy kabelem v zemi. Výkony a kapacita jsou odhad podle vyváženosti hry.
export const RENEW = {
  near: 3,
  wind:  { code: B.WIND,  name: 'Větrná elektrárna', year: 1993, mw: 3, upkeep: 25, gap: 2 },
  solar: { code: B.SOLAR, name: 'Solární elektrárna', year: 1998, mw: 5, upkeep: 15 },
  store: { code: B.STORE, name: 'Bateriové úložiště', year: 2017, mw: 6, mwh: 60, eff: 0.9, upkeep: 20 },
};
export const renewOf = code => ['wind', 'solar', 'store'].find(k => RENEW[k].code === code) || null;   // B.WIND -> 'wind'
export const EXPORT = { year: POWER_YEAR, abroad: 1962, cap: 20, snap: 8 };
export const FOREST_STOCK = 20, REGROW_DAYS = 90, REGROW_STOCK = 12;
export const NEAR = 3;            // jak daleko (v polích) od domů smí stát osobní zastávka (dosah cestujících)
// Úrovně lesní těžby a pily (podnik má m.lv = 1–3). out = kusů za den (těžba dřeva / zpracování na prkna), radius = dosah lesa (polí) pro těžbu,
// near = jak daleko od podniku smí stát jeho zastávka, cost = cena vylepšení NA tuto úroveň (rok 1930; úroveň je drahá „třešnička“).
export const INDUSTRY_LEVELS = [
  { out: 2, radius: 5,  near: 3, cost: 0 },
  { out: 3, radius: 8,  near: 4, cost: 60000 },
  { out: 5, radius: 11, near: 5, cost: 180000 },
];
export const levelOf = m => INDUSTRY_LEVELS[Math.min(INDUSTRY_LEVELS.length, m.lv || 1) - 1];   // údaje úrovně podniku
export const nearOf = m => levelOf(m).near;
export const upgradeCost = m => (m.lv || 1) >= INDUSTRY_LEVELS.length ? 0 : priceOf(INDUSTRY_LEVELS[(m.lv || 1)].cost);   // cena další úrovně, 0 = nejvyšší
export const PLANT_BATCH = 20;    // kolik polí lesa osadí jedno klepnutí na Vysadit les
export const SPEEDS = [1, 2, 4, 0]; // rychlosti času (0 = pauza)

// Města: počet na každých 64 × 64 polí podle volby v Nové hře
export const INDUSTRY_COUNTS = { few: { name: 'Málo', k: 0.25 }, mid: { name: 'Středně', k: 0.5 }, many: { name: 'Hodně', k: 1 } };   // k = díl plného počtu podniků (do 0.121 byl vždy plný)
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
export const PAX_PER_POP = 16;   // od 0.121 dvojnásobek: spojení dvou vesnic se samo nezaplatí (staví se kvůli růstu města), velké město uživí víc autobusů
export const PAX_WAIT_MAX = 300;   // na jedno pole zastávky (roomFactor ve world.js)
// Městská doprava (mhd.js): minDist = nejmenší vzdálenost zastávek v polích a overlap = největší společný díl dosahu, aby mezi nimi někdo jel (jinak dojde pěšky), walk = o kolik polí dál už jedou všichni,
// perPop = obyvatel v dosahu na 1 cestu měsíčně (jako PAX_PER_POP), half = kolik obyvatel u cílových zastávek vzbudí polovinu zájmu, max = nejvíc lidí čeká (zvlášť od cest do jiných měst), fare a fareTile = jízdné (násobí se FARE.people),
// patience = o kolik déle než u jiné linky smí jízda trvat za plnou cenu, grow = jakým dílem se cestující po městě počítá do růstu města a hodnocení.
export const CITY = { minDist: 4, overlap: 0.5, walk: 6, perPop: 5, half: 150, max: 150, fare: 1.6, fareTile: 0.55, patience: 1.5, grow: 0.25 };
export const MAIL_PER_POP = 20, MAIL_WAIT_MAX = 200, MAIL_CAP = 20;   // obyvatel na 1 kus pošty měsíčně; nejvíc čeká na zastávce; kapacita poštovního auta
// Růst měst. Co se do města vozí, patří do tří skupin (GROWTH_GROUPS) a v každé stačí jedna věc. Nic není povinné, každá skupina růst zrychlí.
// Počet herních dní mezi dvěma kroky růstu: bez obsluhy GROWTH_IDLE_DAYS, jinak GROWTH_BASE_DAYS / (1 + součet přínosů skupin), nejméně GROWTH_MIN_DAYS.
// Přínos skupiny = w × (1 + GROWTH_AMOUNT_W × min(součet množství / step, GROWTH_AMOUNT_CAP)), když se v ní v poslední době něco dodalo (množství = tento měsíc + GROWTH_DECAY × dřívější).
// Za každých GROWTH_SIZE domů se čas ještě zkrátí (1×, 1/2, 1/3…). Tempo je pevné, hráč ho ovlivní jen obsluhou a dodávkami.
// Čísla jsou podle OpenTTD (rychlost „Normal“): nový dům bez obsluhy asi za 5 let, s 1 zastávkou za 200 dní, se 3 za 104, s 5 a více za 47. U nás je novým domem jen 60 % kroků (GROWTH_NEW_HOUSE), proto jsou kroky o to častější.
export const GROWTH_DECAY = 0.5;   // z dřívějších dodávek se do dalšího měsíce počítá tento díl (autobus přijede třeba jen jednou za 40 dní)
export const GROWTH_IDLE_DAYS = 1200, GROWTH_BASE_DAYS = 360, GROWTH_MIN_DAYS = 28, GROWTH_AMOUNT_CAP = 5, GROWTH_AMOUNT_W = 0.3, GROWTH_SIZE = 50, GROWTH_NEW_HOUSE = 0.6;   // poslední: šance, že krok růstu postaví nový dům (jinak přestavba)
export const BRICK_HOUSE = 4;   // od tohoto typu domu (činžák) musí město v poslední době dostávat něco ze skupiny Stavby, jinak se větší domy nestaví ani nepřestavují (stávající zůstanou)
export const GROWTH_GROUPS = [
  { id: 'move',   name: 'Doprava',    icon: '🚌', w: 2 },
  { id: 'supply', name: 'Zásobování', icon: '🍞', w: 1.5 },
  { id: 'build',  name: 'Stavby',     icon: '🧱', w: 1.5 },
  { id: 'power',  name: 'Elektřina',  icon: '⚡', w: 0.3, bonus: true },   // malý bonus navíc
];
// Co se ve městech počítá: group = skupina, what = jak se to píše v panelu města, step = kolik za měsíc zrychlí růst o další díl.
export const NEEDS = ([
  { id: 'pax',    group: 'move',   name: 'Cestující', what: 'cestující', step: 10 },
  { id: 'mail',   group: 'move',   name: 'Pošta',     what: 'poštu',     step: 15 },
  { id: 'food',   group: 'supply', name: 'Jídlo',     what: 'jídlo',     step: 20 },
  { id: 'water',  group: 'supply', name: 'Voda',      what: 'vodu',      step: 15 },
  { id: 'beer',   group: 'supply', name: 'Pivo',      what: 'pivo',      step: 20 },
  { id: 'wine',   group: 'supply', name: 'Víno',      what: 'víno',      step: 20 },
  { id: 'goods',  group: 'supply', name: 'Výrobky',   what: 'výrobky',   step: 20 },
  { id: 'planks', group: 'build',  name: 'Prkna',     what: 'prkna',     step: 20 },
  { id: 'bricks', group: 'build',  name: 'Cihly',     what: 'cihly',     step: 20 },
  { id: 'power',  group: 'power',  name: 'Elektřina', what: 'proud',     step: 100, from: true },   // v procentech (100 = plný proud celý měsíc); from = krok nezávisí na tempu vozidel
]).map(n => { const s = n.step * (n.from ? 2 : PACE); return Object.defineProperty({ ...n, on: true }, 'step', { get: () => n.from ? s : s * DAY_TICKS, enumerable: true }); });   // PACE: pomalejší vozidla dovezou za měsíc méně, město kvůli tomu růst nezpomalí
// Autobus: veze cestující mezi dvěma osobními zastávkami (jezdí stejně rychle jako nákladní auto).
export const LOAD_WAIT_DAYS = 12;   // nákladní vozidlo na nakládce čeká na plný náklad nejvýš tolik ekonomických kroků (ne kalendářních dní), pak odjede aspoň s tím, co má
export const BUS_CAP = vehicleById('tatra_24b').cap;   // míst k sezení
// Vlak: lokomotiva (LOCOS) a za ní vagóny jednoho druhu nákladu (WAGONS). Počet vagónů omezí tažná síla lokomotivy (power).
// Do kopce zpomalí tím víc, čím větší část tažné síly využívá (plný vlak o TRAIN_UPHILL_FULL). Vlaky se v první verzi nesrážejí (projedou sebou).
export const TRAIN_UPHILL_FULL = 0.36, WAGON_CAP = { freight: 20, pax: 30 };
// Skutečné rozměry vozidel: 1 pole = TILE_M metrů. Parní lokomotiva s tendrem má 21 m, motorová 16,5 m, elektrická 17 m, vagón 19 m, mezera 1 m.
export const TILE_M = 12, WAGON_M = 14, COUPLE_M = 1, LOCO_M = { steam: 21.2, diesel: 16.5, electric: 17, maglev: 18 };
export const wagonLen = WAGON_M / TILE_M, vehGap = COUPLE_M / TILE_M;   // v polích
export const locoLen = loco => ((loco && loco.lenM) || LOCO_M[loco && loco.kind] || LOCO_M.steam) / TILE_M;   // lenM = skutečná délka modelu (zatím jen v grafické laboratoři)
// Kolik vagónů se vejde za lokomotivu délky locoLen na nástupiště o n polích (lokomotiva stojí středem na posledním poli, vagóny za ní).
export const wagonsFit = (n, loco) => Math.max(0, Math.floor((n - 0.5 - locoLen(loco) / 2) / (wagonLen + vehGap)));
// Lokomotivy (year = od kdy se dají koupit, speed = pole za krok, power = kolik vagónů utáhne, run = násobek provozních nákladů). Další přibývají s dobou.
export const LOCOS = VEHICLES.filter(v => v.kind === 'loco').map(v => ({ id: v.legacyId, kind: v.drive, name: v.name, year: v.from, to: v.to, speed: v.speed, power: v.power, cost: v.cost, run: v.run, unit: !!v.unit }))   // data jsou v eras.js (id 1–6 zůstala kvůli uloženým hrám)
  .map(l => { const c = l.cost; return Object.defineProperty(l, 'cost', { get: () => priceOf(c), enumerable: true }); });
// Vagóny: druh nákladu (cargo), kapacita a cena. Jeden vlak veze jen jeden druh nákladu.
export const WAGONS = [
  { id: 'wood',   name: 'Vagón na dřevo',  cargo: 'wood',   cap: 20, cost: 1600, icon: '🪵' },
  { id: 'planks', name: 'Vagón na prkna',  cargo: 'planks', cap: 20, cost: 1600, icon: '📦' },
  { id: 'coal',   name: 'Vagón na uhlí',   cargo: 'coal',   cap: 20, cost: 1700, icon: '⚫' },
  { id: 'stone',  name: 'Vagón na kámen',  cargo: 'stone',  cap: 20, cost: 1700, icon: '🪨' },
  { id: 'sand',   name: 'Vagón na písek',  cargo: 'sand',   cap: 20, cost: 1700, icon: '🏖️' },
  { id: 'bricks', name: 'Vagón na cihly',  cargo: 'bricks', cap: 20, cost: 1700, icon: '🧱' },
  { id: 'grain',  name: 'Vagón na obilí',  cargo: 'grain',  cap: 20, cost: 1700, icon: '🌾' },
  { id: 'food',   name: 'Vagón na jídlo',  cargo: 'food',   cap: 20, cost: 1700, icon: '🍞' },
  { id: 'ore',    name: 'Vagón na rudu',   cargo: 'ore',    cap: 20, cost: 1700, icon: '🟤' },
  { id: 'steel',  name: 'Vagón na ocel',   cargo: 'steel',  cap: 20, cost: 1700, icon: '🔩' },
  { id: 'goods',  name: 'Vagón na výrobky', cargo: 'goods', cap: 20, cost: 1700, icon: '📦' },
  { id: 'water',  name: 'Cisternový vagón', cargo: 'water', cap: 20, cost: 1700, icon: '💧' },
  { id: 'hops',   name: 'Vagón na chmel',  cargo: 'hops',   cap: 20, cost: 1700, icon: '🌿' },
  { id: 'beer',   name: 'Vagón na pivo',   cargo: 'beer',   cap: 20, cost: 1700, icon: '🍺' },
  { id: 'wine',   name: 'Vagón na víno',   cargo: 'wine',   cap: 20, cost: 1700, icon: '🍷' },
  { id: 'mail',   name: 'Poštovní vagón',  cargo: 'mail',   cap: 25, cost: 1800, icon: '✉️' },
  { id: 'pax',    name: 'Osobní vagón',    cargo: 'pax',    cap: 30, cost: 1900, icon: '🧍' },
  { id: 'fuel',   name: 'Vagón na jaderné palivo', cargo: 'fuel', cap: 4, cost: 3400, icon: '☢️' },
].map(w => { const c = w.cost; return Object.defineProperty(w, 'cost', { get: () => priceOf(c), enumerable: true }); });
// Rozjezd a brzdění (motion.js), v sekundách při ×1: up = na plnou rychlost naprázdno, load = o kolik déle s plným nákladem, down/brake = totéž pro zastavení.
// drive = násobek podle pohonu, empty = kolik váží prázdný vagón proti plnému, creep = nejpomalejší popojíždění (část plné rychlosti).
export const MOTION = { truck: { up: 1.6, load: 1.8, down: 1, brake: 0.4 }, bus: { up: 1.7, load: 0.8, down: 1.1, brake: 0.2 }, ship: { up: 5, load: 4, down: 3, brake: 1.5 }, train: { up: 2.5, load: 6, down: 1.8, brake: 2 }, drive: { steam: 1.15, diesel: 1, electric: 0.75 }, empty: 0.4, creep: 0.15 };
// Lodě (ships.js): upkeep = měsíční údržba přístavu v „polích silnice“ (heliport 200, malé letiště 800), minWater = nejmenší souvislá voda pro přístav (polí), berths = lodí u jednoho mola, patience = kolik kroků nejdéle čeká za jinou lodí nebo na molo, wait = kolik kroků nakládky čeká na plný náklad (auto LOAD_WAIT_DAYS),
// lane = o kolik polí se cestou drží vpravo, turn = nejrychlejší otáčení (rad za krok), len = délka lodi v polích pro rozestupy.
export const SHIP = { upkeep: 100, lock: 60, minWater: 12, berths: 2, patience: 600, wait: 40, lane: 0.2, turn: 0.05, len: 1.7, hull: 1.95, wear: 0.6, worn: 40, foul: 0.15 };
// Elektrická auta a autobusy (ebus.js): load = o kolik víc bere plné vozidlo, hill = kolikrát víc do kopce, low = pod tímto nabitím jede do depa vždy, top a margin = dřív, když by zbytek nestačil na další zastávku a pak do depa (s rezervou), empty = rychlost s prázdnou baterií,
// start = doba rozjezdu proti naftovému, fix a tile = provozní náklady proti naftovému (měsíční a za ujeté pole), patience = kolik dní čeká na nabíječce bez proudu, repairAt = při nabíjení se opraví jen vozidlo s horším stavem (%).
export const EV = { load: 0.4, hill: 2, low: 0.2, top: 0.8, margin: 1.15, empty: 0.3, start: 0.6, fix: 0.8, tile: 0.4, patience: 10, repairAt: 75 };
export const TRAIN_RUN = { base: 2, perWagon: 0.5, tileWagon: 0.15 };   // pevný provoz vlaku = provoz auta × (base + perWagon × vagóny); za ujeté pole × (1 + tileWagon × vagóny)
// Jízdné za 1 cestujícího = (RATE.paxBase + RATE.paxTile × vzdálenost v polích) × rychlost.
// Rychlost: dojede-li autobus včas (do PAX_ONTIME_DAYS + vzdálenost / PAX_ONTIME_SPEED dní od nástupu), dostane plnou cenu;
// když jede déle, platí se poměrně méně, ale nejméně PAX_MIN_FACTOR (30 %).
// „Den“ je tu ekonomický krok (1 s při ×1), ne den v kalendáři: na tempu času tak jízdné nezávisí.
export const PAX_MIN_FACTOR = 0.3, PAX_ONTIME_SPEED = PACE, PAX_ONTIME_DAYS = 2 / PACE;
export const BUS_DWELL = 40;   // jak dlouho (kroků auta, 20 = 1 s při ×1) nejvýš čeká nedoplněný autobus na zastávce

// Náhodně vygenerované podniky (lesní těžba + pila tvoří dvojici)
export const COAL_PAIRS = 1;       // kolik dvojic důl + elektrárna se vytvoří na každých 64 × 64 polí
export const COAL_RESERVE = 60000, SHAFT_RESERVE = 60000, SHAFT_COST = 400000;   // zásoba uhlí v novém dole; nová šachta přidá SHAFT_RESERVE za SHAFT_COST (cena roku 1930)
export const COAL_STOCK_MAX = 300;   // nejvíc uhlí ve skladu dolu
export const QUARRY_PAIRS = 1, QUARRY_STOCK_MAX = 300, BRICK_STOCK_MAX = 300;   // dvojice lom + cihelna na 64 × 64 polí; nejvíc kamene ve skladu lomu a nejvíc cihel ve skladu cihelny (lom je nevyčerpatelný, jen se plní sklad)
export const FARM_PAIRS = 1, FARM_STOCK_MAX = 300, MILL_STOCK_MAX = 300;   // dvojice farma + mlýn na 64 × 64 polí; nejvíc obilí ve skladu farmy a nejvíc jídla ve skladu mlýna (farma je nevyčerpatelná)
export const IRON_PAIRS = 1, IRON_STOCK_MAX = 300, STEEL_STOCK_MAX = 300, GOODS_STOCK_MAX = 300, SMELTER_STOCK_MAX = 300;   // trojice železný důl + huť + továrna na 64 × 64 polí; sklady (důl je nevyčerpatelný, jen se plní sklad)
export const WELL_PER_MAP = 3, WELL_STOCK_MAX = 300;   // studny po mapě (na každých 64 × 64 polí); nejvíc vody ve studni (studna je nevyčerpatelná)
export const TOWER_STOCK_MAX = 200, WATER_PER_POP = 1 / 120;   // nejvíc vody ve vodojemu; spotřeba města za den = obyvatelé × WATER_PER_POP (ks)
export const MWH_PER_COAL = 8;   // kolik MWh vyrobí 1 ks uhlí (a kolik MW dá elektrárna, když spálí 1 ks za krok)
// Chmelnice, pivovar a vinohrad (brewery.js): sklady, voda = o kolik víc dá zalévaná chmelnice (za každý kus navíc spotřebuje 1 ks vody), waterMax = nejvíc vody v nádrži chmelnice
// Pískovna (sandpit.js): stock = sklad, first a plot = písku v původním a v dokoupeném ložisku, plots = kolik pozemků jde dokoupit, price × grow^počet = cena (rok 1930), more = o kolik zrychlí těžbu každé další nevyčerpané ložisko, tail = tempo po vytěžení,
// steps = po kolika vytěžených kusech se jáma zvětší, boat = od které podoby na ní plave bagr, warn = kolik let předem přijde zpráva, mix = o kolik rychleji pracuje cihelna s kamenem i pískem, dig = nejvíc posunutých rohů terénu pozemku, perMap = pískoven na 64 × 64 polí, digger a suction = roky nástupu bagrů (odhad)
export const SAND = { stock: 300, first: 24000, plot: 40000, plots: 4, price: 15000, grow: 1.5, more: 0.5, tail: 0.25, steps: [0, 300, 900, 1800, 3200, 5000, 8000], boat: 3, warn: 1.5, mix: 0.5, dig: 90, perMap: 1, digger: 1925, suction: 1960 };
export const BEER = { stock: 300, input: 300, water: 0.5, waterMax: 100 };
// Od tohoto roku nemá nová mapa železný důl a rudu nabízí hraniční nádraží (import.js), i v rozehrané hře; stojící doly těží dál. Důl Měděnec v Krušných horách těžil magnetit v letech 1968–1992 (cs.wikipedia.org, Měděnec).
export const IRON_END = 1992;
export const IND_PAIRS = 1;       // kolik dvojic se vytvoří na každých 64 × 64 polí (větší mapa jich má víc)
export const IND_MIN_DIST = 12;   // nejmenší vzdálenost pily od její lesní těžby (v polích)
export const IND_MAX_DIST = 30;   // největší vzdálenost
export const IND_SPACING = 8;     // nejmenší odstup mezi různými podniky

export const SELL_FLOOR = 0.2;     // prodejní cena vozidla po celé životnosti: tento díl ceny nákupu. Nevyjetá vozidla (koupená a nepoužitá) se vrací za plnou cenu, pak cena klesá plynule
export const TRUCK_KMH = 40;       // nejvyšší rychlost nákladního auta (km/h), jen pro panel auta
export const TRUCK_LIFE = 15;      // životnost auta v letech; dosloužilé auto se rychleji opotřebuje a častěji porouchá
// Stav auta (0–100 %), poruchy a servis
// Četnost poruch (volí se v Nové hře a v Nastavení, upkeep.js): wear = o kolik % klesne stav za ekonomický krok (při TEMPO 1, 720 za rok), chance = šance na poruchu za krok při stavu 0 % (při 50 % čtvrtina, při 100 % nula).
// low (výchozí): z nového na SERVICE_AT za 2,3 roku a zhruba jedna porucha za 4 až 5 let. normal: dvakrát rychleji a asi jedna porucha za rok. off: vozidla se neopotřebují a neporouchají.
const paced = (name, rates) => { const o = { name }; for (const k in rates) Object.defineProperty(o, k, { get: () => rates[k] * TEMPO, enumerable: true }); return o; };   // za krok se kazí tolik, aby za rok bylo opotřebení při každém tempu stejné
export const BREAKDOWNS = { off: { name: 'žádné', wear: 0, chance: 0 }, low: paced('méně', { wear: 0.03, chance: 0.004 }), normal: paced('normální', { wear: 0.06, chance: 0.015 }) };
export const OLD_FACTOR = 2;       // kolikrát rychleji se opotřebuje a častěji porouchá dosloužilé auto
export const BREAKDOWN_DAYS = 3;   // kolik ekonomických kroků (s při ×1) porouchané auto stojí
export const ORDER_SERVICE = 80;   // příkaz „do depa, jen když je potřeba“: pod tímto stavem (%) se vozidlo cestou zastaví v depu
export const SERVICE_AT = 50;      // pod tímto stavem (%) zajede auto samo do svého depa do servisu
export const KEEP_CLEAR_DAYS = 360;   // kolik dní město nepostaví dům na místě, které hráč zboural
// Výmoly na silnicích
// pass = šance, že po jednom přejetí pole vznikne výmol. Závisí tedy jen na provozu: prázdná silnice se nerozbije nikdy.
export const HOLES = { off: { name: 'žádné', pass: 0 }, low: paced('málo', { pass: 0.0001 }), normal: paced('normálně', { pass: 0.0004 }) };
export const HOLE_DAMAGE = 3;      // o kolik % zhorší stav auta přejetí výmolu

// Provozní náklady (strhávají se jednou za měsíc). Výši volí hráč v Nastavení.
// truck = Kč měsíčně za každé auto, perTile = Kč za každé ujeté pole (při TEMPO 1), road = Kč měsíčně za 10 polí silnice
const RUNNING_BASE = {
  low:    { name: 'nízké',   truck: 30, perTile: 0, road: 0 },
  medium: { name: 'střední', truck: 60, perTile: 2, road: 4 },
  high:   { name: 'vysoké',  truck: 150, perTile: 6, road: 10 },
};
export const RUNNING = Object.fromEntries(Object.entries(RUNNING_BASE).map(([k, v]) => [k, Object.defineProperty({ ...v }, 'perTile', { get: () => Math.round(v.perTile * TEMPO * 100) / 100, enumerable: true })]));   // měsíční částky jsou pevné, za pole se platí podle tempa

export const shaftCost = () => priceOf(SHAFT_COST);   // cena nové šachty dnes

// ---- Letecká doprava (air.js) ----
// Letadlo je „autobus s křídly“ (type 'bus', air: true): stejné příkazy, cestující a výdělek, ale létá po přímce mezi letišti.
// Rychlost modelu (eras.js) je v polích za krok; výška z je v polích (1 = 12 m). Cestovní výška a délky stoupání / klesání:
// Od kdy se staví velké letiště: Praha-Ruzyně byla otevřena 5. 4. 1937 a do konce téhož roku dostala zpevněné dráhy a pojezdovou dráhu (NAVRH-letadla-historie.md, cs.wikipedia.org).
export const ONEWAY_YEAR = 1929;   // jednosměrky: v Českých Budějovicích je poprvé nařídili roku 1929
export const BIG_AIRPORT_YEAR = 1937;
export const AIR = { cruiseZ: 3, gateZ: 1.9, approach: 6, fareBase: 8, fareTile: 2.5, upkeep: { small: 800, big: 4200, heli: 200 }, reach: { small: 4, big: 8, heli: NEAR } };   // cruiseZ = základní cestovní výška, gateZ = výška, ze které se začíná klesat na dráhu, approach = o kolik polí dřív; upkeep = měsíční údržba v „polích silnice“; reach = z jak daleka chodí cestující (OpenTTD: malé 4, velké 8, zastávka 3); fareBase a fareTile = násobek nástupní částky a sazby za pole proti autobusu (airecon.js)

// ---- Vrtulníky (heli.js) ----
// year = od kdy se staví heliport (první vrtulník v prodeji, eras.js). Výšky a vzdálenosti jsou v polích: hoverZ = výška nad plochou, cruiseZ = cestovní výška, ring = poloměr čekacího kroužku, claim = odkud si zamlouvá plochu.
// accel = za kolik kroků (20 = 1 s při ×1) se rozletí naplno, climb a tow = stoupání a tažení na plochu za krok při PACE 1, fare = násobek jízdného proti autobusu, mailFare = násobek platby za poštu proti poštovnímu autu.
export const HELI = { year: 1958, hoverZ: 0.9, cruiseZ: 1.8, ring: 2, claim: 5, accel: 60, climb: 0.035, tow: 0.016, fare: 4, mailFare: 2.8 };

// Hodnocení zastávek (stoprating.js). often = [kroků od poslední nakládky, body]: 1 krok = 1 s při ×1. Dohromady nejvýš 100 bodů.
export const STOP_RATING = {
  start: 60, often: [[15, 50], [30, 37], [60, 20], [105, 10], [180, 0]], wait: 20, crowd: 10, speed: 15, state: 15,
  stock: 300,     // tolik kusů u podniku = plno
  pace: 0.4,      // o kolik bodů se hodnocení nejvýš posune za krok
  loss: 0.02,     // při 0 % ubude za krok tenhle díl čekajících, při 50 % nic
  gone: 360, forget: 1440,   // po tolika krocích bez nakládky se přestane počítat vozidlo / zmizí celé hodnocení
};
// Skutečné hory (hory.js): nad FIELDS_TO nejsou pole, nad TREES_TO neroste les ani stromy, od ROCK_FROM je vidět kámen. Jinde hra tak vysoko nestoupá.
export const FIELDS_TO = 14, TREES_TO = 17, ROCK_FROM = 19;
