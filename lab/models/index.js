// Seznam 3D modelů pro laboratoř (pořadí podle roku, od kdy se vozidlo ve hře prodává). Každý model má vlastní soubor, ten se stáhne až při výběru – telefon tak nenačítá vše najednou.
// Funkce build() vrací { group, update(úhel kol), radius, length, chimney (bod kouře nebo null), road (true = silniční vozidlo) }; osa X = dopředu, Y = nahoru od hlavy kolejnice nebo od vozovky, metry.
export const MODELS = [
  { id: 'loco_8', name: 'ČSD 310.0', note: 'parní, ve hře od 1918', load: () => import('./csd310.js').then(m => m.buildCsd310()) },
];
