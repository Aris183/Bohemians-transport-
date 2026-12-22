// Období (éry), vozidla a budovy podle roku – jen DATA a čisté funkce. Nezná obrazovku, stav hry ani DOM (nic neimportuje).
// Ceny (cost) jsou v cenách roku 1930; skutečnou cenu z nich dělá priceOf() v config.js (inflace).
// Všechna jména jsou vymyšlená (žádné skutečné značky ani loga). Obrázky se připojují zvlášť přes `art` (viz artFor); dokud
// žádný není, hra kreslí dnešní tvary z kódu (renderer.js, trainart.js).

// Období: platí od svého roku, dokud nezačne další (mezera 1939–1947 patří do První republiky).
export const ERAS = [
  { id: 'republika', name: 'První republika', from: 1918 },
  { id: 'socialismus', name: 'Socialistická éra', from: 1948 },
  { id: 'dnes', name: 'Současnost', from: 1990 },
];

// Vozidla. from = rok příchodu do prodeje, to = poslední rok prodeje (null = bez konce; koupená vozidla jezdí dál).
// speed = polí za krok, cap = nosnost (kusů nebo míst), cost = cena. Pro každý druh (kind) má být v každém roce k dispozici aspoň jeden model.
// Lokomotivy: legacyId = číslo ve starých uloženích (k.loco), drive = pohon (vzhled), power = kolik vagónů utáhne, run = násobek provozních nákladů.
export const VEHICLES = [
  { id: 'poda_n1', name: 'Soda N1', kind: 'truck', from: 1918, to: 1955, speed: 0.07, cap: 20, cost: 4000, art: null },   // dnešní dřevařské auto
  { id: 'poda_n2', name: 'Soda N2', kind: 'truck', from: 1948, to: 1995, speed: 0.09, cap: 25, cost: 6000, art: null },
  { id: 'poda_n3', name: 'Soda N3', kind: 'truck', from: 1990, to: null, speed: 0.11, cap: 30, cost: 8000, art: null },
  { id: 'brada_b1', name: 'Karoza K1', kind: 'bus', from: 1918, to: 1960, speed: 0.07, cap: 30, cost: 4500, art: null },       // dnešní autobus
  { id: 'brada_b2', name: 'Karoza K2', kind: 'bus', from: 1955, to: 1998, speed: 0.09, cap: 40, cost: 6500, art: null },
  { id: 'brada_b3', name: 'Karoza K3', kind: 'bus', from: 1992, to: null, speed: 0.11, cap: 45, cost: 8800, art: null },
  { id: 'loco_1', name: 'Parní „Malá“', kind: 'loco', legacyId: 1, drive: 'steam', from: 1930, to: null, speed: 0.10, cap: 0, power: 3, cost: 6500, run: 1, art: null },
  { id: 'loco_2', name: 'Parní „Střední“', kind: 'loco', legacyId: 2, drive: 'steam', from: 1930, to: null, speed: 0.125, cap: 0, power: 5, cost: 11500, run: 1.4, art: null },
  { id: 'loco_3', name: 'Parní „Silná“', kind: 'loco', legacyId: 3, drive: 'steam', from: 1930, to: null, speed: 0.15, cap: 0, power: 8, cost: 19000, run: 2, art: null },
  { id: 'loco_4', name: 'Motorová „Malá“', kind: 'loco', legacyId: 4, drive: 'diesel', from: 1950, to: null, speed: 0.18, cap: 0, power: 6, cost: 24000, run: 1.7, art: null },
  { id: 'loco_5', name: 'Motorová „Silná“', kind: 'loco', legacyId: 5, drive: 'diesel', from: 1962, to: null, speed: 0.21, cap: 0, power: 10, cost: 38000, run: 2.4, art: null },
  { id: 'loco_6', name: 'Elektrická', kind: 'loco', legacyId: 6, drive: 'electric', from: 1975, to: null, speed: 0.26, cap: 0, power: 12, cost: 55000, run: 2.2, art: null },
];

// Budovy (zatím jen data, města se jimi neřídí). from = od kdy existuje, buildFrom = od kdy se staví, legacyType = číslo typu domu v dnešní hře (HOUSE_NAMES), pop = obyvatel.
export const BUILDINGS = [
  { id: 'chalupa', name: 'Chalupa', from: 1918, buildFrom: 1918, legacyType: 1, pop: 4, art: null },
  { id: 'domek', name: 'Domek', from: 1918, buildFrom: 1918, legacyType: 2, pop: 10, art: null },
  { id: 'patrovy', name: 'Patrový dům', from: 1918, buildFrom: 1918, legacyType: 3, pop: 24, art: null },
  { id: 'cinzak', name: 'Činžovní dům', from: 1918, buildFrom: 1918, legacyType: 4, pop: 60, art: null },
  { id: 'kostel', name: 'Kostel', from: 1918, buildFrom: 1918, legacyType: 5, pop: 0, art: null },
  { id: 'vila', name: 'Vila', from: 1925, buildFrom: 1925, legacyType: null, pop: 8, art: null },
  { id: 'panelak_p1', name: 'Panelák P1', from: 1958, buildFrom: 1960, legacyType: null, pop: 90, art: null },
  { id: 'vezak', name: 'Sídlištní věžák', from: 1970, buildFrom: 1972, legacyType: null, pop: 140, art: null },
  { id: 'bytovy_nova', name: 'Bytový dům „Nová“', from: 1995, buildFrom: 1996, legacyType: null, pop: 70, art: null },
  { id: 'rezidence', name: 'Rezidence', from: 2005, buildFrom: 2006, legacyType: null, pop: 110, art: null },
];

// ---- dotazy: „co je dostupné v roce X“ ----
export const yearOf = (day, startYear) => startYear + Math.floor(day / 360);
export const eraOf = year => { let e = ERAS[0]; for (const q of ERAS) if (year >= q.from) e = q; return e; };
export const availableIn = (item, year) => year >= item.from && (item.to == null || year <= item.to);
export const vehiclesIn = (year, kind) => VEHICLES.filter(v => (!kind || v.kind === kind) && availableIn(v, year));
export const newestIn = (year, kind) => vehiclesIn(year, kind).sort((a, b) => b.from - a.from)[0] || null;   // nejnovější model druhu v daném roce
export const vehicleById = id => VEHICLES.find(v => v.id === id) || null;
export const introducedIn = year => VEHICLES.filter(v => v.from === year);   // co v daném roce přišlo do prodeje (1. ledna novinky)
export const buildingsIn = year => BUILDINGS.filter(b => year >= b.from);
export const canBuild = (id, year) => { const b = BUILDINGS.find(q => q.id === id); return !!b && year >= b.buildFrom; };
export const artFor = id => (VEHICLES.find(v => v.id === id) || BUILDINGS.find(b => b.id === id) || {}).art || null;   // obrázek, nebo null = kreslí se dnešní tvar z kódu
