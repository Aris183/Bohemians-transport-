// Základní nastavení hry. Tady se mění čísla: ceny, velikost mapy, rychlosti.
export const N = 56;            // mapa má N × N polí
export const TW = 32, TH = 16;  // šířka a výška jedné izometrické dlaždice (pixely)

export const T = { GRASS: 0, FOREST: 1, WATER: 2 };                                   // druhy terénu
export const B = { LUMBER: 1, DEPOT: 2, LOAD: 3, UNLOAD: 4, SAWMILL: 5 };            // druhy budov
// Velikost budov (strana čtverce v polích)
export const SIZE = { [B.LUMBER]: 3, [B.SAWMILL]: 4, [B.DEPOT]: 2, [B.LOAD]: 2, [B.UNLOAD]: 2 };

export const COST = { road: 10, bridge: 50, depot: 200, station: 100, truck: 150 };                    // ceny staveb
export const DEMOLISH_COST = { road: 5, bridge: 20, station: 30, depot: 60, forest: 15 };              // ceny bourání
export const START_MONEY = 5000, START_YEAR = 1900;
export const LOAN_STEP = 5000, LOAN_MAX = 50000, INTEREST = 0.01; // úrok za měsíc
export const WOOD_PRICE = 10;     // Kč za kus dřeva dodaného do pily
export const PLANK_RATE = 1;      // kolik dřeva pila denně promění na prkna
export const TRUCK_CAP = 20, TRUCK_SPEED = 0.07;
export const FOREST_STOCK = 20, REGROW_DAYS = 90, REGROW_STOCK = 12;
export const LUMBER_RADIUS = 5;   // jak daleko od lesní těžby se těží dřevo
export const NEAR = 3;            // jak daleko (v polích) od podniku smí stát jeho zastávka
export const SPEEDS = [1, 2, 4, 0]; // rychlosti času (0 = pauza)

// Náhodně vygenerované podniky (lesní těžba + pila tvoří dvojici)
export const IND_PAIRS = 1;       // kolik dvojic se vytvoří
export const IND_MIN_DIST = 12;   // nejmenší vzdálenost pily od její lesní těžby (v polích)
export const IND_MAX_DIST = 30;   // největší vzdálenost
export const IND_SPACING = 8;     // nejmenší odstup mezi různými podniky

export const TRUCK_SELL = 75;      // za prodané auto (z depa) se vrátí polovina ceny
