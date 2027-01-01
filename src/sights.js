// Pamětihodnosti: stavby, které patří k městu nebo krajině a nejdou zbourat ani koupit (radnice, kostely, kaplička, pražské stavby, hrady).
// Záznam state.sights = [{ id, k, x, y, w, h, d, town, … }]: k = druh ze SIGHTS nebo CASTLES, d = směr průčelí (index do DOORS), town = číslo města nebo 0.
// Na mapě mají všechna pole B.SIGHT a org ukazuje na levý horní roh. Staré uložené hry mají seznam prázdný.
import { B, N, NY, T } from './config.js';
import { state } from './state.js';
import { reserved } from './zones.js';
import { DOORS, inMap } from './world.js';
import { REAL_CASTLES } from './hrady.js';

// name, dl × dp = šířka průčelí × hloubka v polích, text = věta do panelu. Roky a jména v textech jsou ověřené (cs.wikipedia.org), zbytek jen popisuje, co je vidět.
export const SIGHTS = {
  radnice: { name: 'Radnice', dl: 1, dp: 1, text: 'radnice s věží a hodinami' }, radnicka: { name: 'Radnice', dl: 1, dp: 1, text: 'malá radnice s věžičkou' },
  gotika: { name: 'Kostel', dl: 1, dp: 2, text: 'gotický kostel s vysokou věží', church: true }, kaplicka: { name: 'Kaplička', dl: 1, dp: 1, text: 'kaplička se zvoničkou' },
  hospoda: { name: 'Hospoda', dl: 1, dp: 1, text: 'vesnická hospoda' }, hasici: { name: 'Hasičárna', dl: 1, dp: 1, text: 'hasičská zbrojnice s věží na sušení hadic' }, sokolovna: { name: 'Sokolovna', dl: 1, dp: 1, text: 'tělocvična místního Sokola, chodí se sem cvičit i tancovat' },
  tyn: { name: 'Týnský chrám', dl: 1, dp: 2, text: 'kostel Panny Marie před Týnem, stavěný od poloviny 14. století', church: true }, orloj: { name: 'Staroměstská radnice', dl: 1, dp: 1, text: 'založena roku 1338, na věži je orloj' },
  hradcany: { name: 'Pražský hrad', dl: 5, dp: 2, text: 'sídlo prezidenta a katedrála sv. Víta, dokončená roku 1929', church: true }, prasna: { name: 'Prašná brána', dl: 1, dp: 1, text: 'pozdně gotická brána z roku 1475' },
  vysilac: { name: 'Žižkovský vysílač', dl: 1, dp: 1, text: 'televizní věž, stavěná v letech 1985 až 1992', from: 1985 }, petrin: { name: 'Petřínská rozhledna', dl: 1, dp: 1, text: 'ocelová rozhledna na kopci nad městem' },
  divadlo: { name: 'Národní divadlo', dl: 2, dp: 1, text: 'otevřeno roku 1881, po požáru znovu roku 1883' },
  karluv: { name: 'Karlův most', dl: 1, dp: 1, text: 'kamenný most, stavěný od roku 1357 do roku 1402', bridge: true },
  // Suchdol nad Lužnicí (suchdol.js, tvary suchdol3d.js). to = rok, od kterého je na místě stavba after
  mikulas: { name: 'Kostel sv. Mikuláše', dl: 2, dp: 3, text: 'gotický kostel z let 1361 až 1363, roku 1820 na západní straně prodloužený o hladkou část s mohutnou věží', church: true, yard: null },
  nepomuk: { name: 'Kaple sv. Jana Nepomuckého', dl: 1, dp: 1, text: 'barokní kaple z roku 1728 u silnice k mostu', yard: null },
  uradsuchdol: { name: 'Radnice', dl: 2, dp: 1, text: 'patrová radnice s trojúhelníkovým štítem a kamenným vchodem, před ní dlážděný plácek' },
  kino: { name: 'Kino', dl: 2, dp: 1, text: 'městské kino s krytým vchodem na dvou pilířích', from: 1960, before: 'Zahrada', wait: 'Zahrada u náměstí' },   // rok otevření je odhad
  skola: { name: 'Škola', dl: 2, dp: 1, text: 'měšťanská škola na konci hlavní ulice, otevřená roku 1923', from: 1923, before: 'Zahrada', wait: 'Zahrada s ovocnými stromy' },
  hotel: { name: 'Hotel Bronec', dl: 2, dp: 1, text: 'hotel z roku 1933 s vedlejším domem', from: 1933, before: 'Zahrada', wait: 'Zahrada u hlavní ulice', to: 2018, after: 'Samoobsluha', then: 'Prodejna potravin na místě hotelu, který byl zbořen roku 2018' },
  sklarna: { name: 'Sklárna', dl: 2, dp: 2, text: 'sklárna ve staré osadě Šmelcovna, kde se dřív tavilo stříbro. Dnes už jen připomíná místní řemeslo, nic se z ní neodváží', yard: ['gravel', '#8f8674'] },
  dvorec: { name: 'Dvorec', dl: 1, dp: 1, text: 'uzavřený selský dvůr: obytný dům, sýpka a stodola kolem dvorku, do ulice vrata', yard: ['gravel', '#a08f70'] },
  mostsuchdol: { name: 'Most na Tušť', dl: 1, dp: 1, text: 'silniční most přes řeku', bridge: true },
  // Stavby, podle kterých se pozná konkrétní město (které město má kterou: cities.js, tvary cities3d.js). square = stojí přímo na náměstí, from = rok, od kterého stojí (odhad, viz NAVRH-mista.md), yard = povrch pod stavbou (null = tráva)
  jested: { name: 'Ještěd', dl: 2, dp: 2, text: 'hotel a vysílač v jedné stříbrné věži, která plynule navazuje na vrchol hory', from: 1973, yard: null, before: 'Vyhlídka', wait: 'Dřevěná vyhlídka na kopci nad městem' },
  vitkovice: { name: 'Dolní Vítkovice', dl: 4, dp: 2, text: 'vysoké pece se šikmými mosty na rudu, ohříváky a plynojem uprostřed Ostravy', yard: ['gravel', '#7d746a'] },
  barbora: { name: 'Chrám sv. Barbory', dl: 3, dp: 2, text: 'gotický chrám se třemi stanovými střechami, zasvěcený patronce horníků', church: true, yard: ['gravel', '#a39a80'] },
  petrov: { name: 'Petrov', dl: 2, dp: 3, text: 'katedrála sv. Petra a Pavla se dvěma štíhlými věžemi na kopci nad městem', church: true, yard: ['gravel', '#a39a80'] },
  trojice: { name: 'Sloup Nejsvětější Trojice', dl: 1, dp: 1, text: 'barokní sloup s kaplí, sochami světců a zlaceným vrcholem, památka UNESCO', square: true, yard: ['dlazba', '#a79f8e'] },
  prazdroj: { name: 'Brána Prazdroje', dl: 1, dp: 2, text: 'brána se dvěma průjezdy do pivovaru, kde se vaří plzeňský ležák, za ní stojí vodárenská věž', yard: ['dlazba', '#a79f8e'] },
  cbradnice: { name: 'Modrá radnice', dl: 2, dp: 1, text: 'barokní budějovická radnice s modrým průčelím, třemi věžičkami a sochami na štítu' },
  samson: { name: 'Samsonova kašna', dl: 1, dp: 1, text: 'velká barokní kašna uprostřed náměstí, na sloupu Samson se lvem', square: true, yard: ['dlazba', '#a79f8e'] },
  trebon: { name: 'Zámek Třeboň', dl: 4, dp: 3, text: 'bílý renesanční zámek s červenými střechami a štíty, kdysi sídlo Rožmberků a Schwarzenbergů, hned vedle rybníka Svět', yard: ['gravel', '#a39a80'] },
  cernavez: { name: 'Černá věž', dl: 1, dp: 1, text: 'vysoká zvonice z tmavého kamene s ochozem, hned u náměstí' },
  bilavez: { name: 'Bílá věž a chrám sv. Ducha', dl: 2, dp: 2, text: 'světlá kamenná zvonice a vedle ní cihlový gotický chrám se dvěma věžemi', church: true },
  zelena: { name: 'Zelená brána', dl: 1, dp: 1, text: 'městská brána, jejíž strmá zelená střecha je vidět z celého města' },
  veletrh: { name: 'Veletržní palác', dl: 3, dp: 2, text: 'funkcionalistický palác s pásy oken, otevřený roku 1928, dnes Národní galerie', from: 1928, before: 'Prázdná parcela', wait: 'Prázdná parcela, na které má jednou stát veletržní palác' },
  novaradnice: { name: 'Nová radnice', dl: 3, dp: 2, text: 'radnice s vysokou prosklenou věží a hodinami, otevřená 28. října 1930', from: 1930, before: 'Prázdná parcela', wait: 'Prázdná parcela, město tu chystá novou radnici' },
  bata21: { name: 'Baťův mrakodrap', dl: 3, dp: 1, text: 'správní budova obuvnické firmy Baťa číslo 21: betonová mřížka, cihly a pásy oken', from: 1938 },
  mlynska: { name: 'Mlýnská kolonáda', dl: 4, dp: 1, text: 'dlouhá kamenná hala se sloupy, kde lázeňští hosté popíjejí horké prameny', yard: ['dlazba', '#a79f8e'] },
  spalicek: { name: 'Špalíček', dl: 1, dp: 1, text: 'shluk úzkých hrázděných kupeckých domů uprostřed náměstí, prochází jím ulička', square: true, yard: ['dlazba', '#a79f8e'] },
  valdicka: { name: 'Valdická brána', dl: 1, dp: 1, text: 'městská brána s dřevěným ochozem a hodinami' },
  hlaska: { name: 'Hláska', dl: 2, dp: 1, text: 'radnice s vysokou hodinovou věží, ze které se kdysi hlásil požár' },
  truba: { name: 'Trúba', dl: 1, dp: 1, text: 'kulatá věž hradu na skále nad městem, dnes rozhledna', yard: null },
  lednice: { name: 'Zámek Lednice', dl: 4, dp: 3, text: 'světlý zámek s cimbuřím a věžičkami, vedle něj dlouhý prosklený skleník a v parku minaret', yard: null },
  zelenahora: { name: 'Zelená hora', dl: 2, dp: 2, text: 'poutní kostel sv. Jana Nepomuckého s půdorysem pěticípé hvězdy, památka UNESCO', church: true, yard: null },
  mikulov: { name: 'Zámek Mikulov', dl: 3, dp: 2, text: 'zámek na skále uprostřed vinic, s kulatou věží nad střechami města', yard: null },
  decin: { name: 'Zámek Děčín', dl: 3, dp: 2, text: 'dlouhý palác se štíhlou věží na skále nad řekou', yard: null },
  kromeriz: { name: 'Zámek Kroměříž', dl: 3, dp: 3, text: 'arcibiskupský zámek s vysokou věží a zahradou s rotundou, památka UNESCO', yard: null },
  litomysl: { name: 'Zámek Litomyšl', dl: 3, dp: 2, text: 'renesanční zámek se sgrafity, malými štíty po celém obvodu a arkádami, památka UNESCO', yard: ['gravel', '#b3a78e'] },
  bazilika: { name: 'Bazilika sv. Prokopa', dl: 3, dp: 1, text: 'dlouhý žulový chrám se dvěma věžemi a oblou apsidou, památka UNESCO', church: true, yard: null },
  karvina: { name: 'Šikmý kostel', dl: 2, dp: 1, text: 'kostel sv. Petra z Alkantary, který se kvůli těžbě uhlí pod ním propadl a naklonil', church: true, yard: null },
  marianky: { name: 'Hlavní kolonáda', dl: 5, dp: 1, text: 'dlouhá litinová kolonáda s prosklenými oblouky, před ní velká kruhová fontána', yard: ['dlazba', '#a79f8e'] },
  jurkovic: { name: 'Jurkovičův dům', dl: 2, dp: 1, text: 'lázeňský dům s barevným hrázděním od architekta Dušana Jurkoviče', yard: null },
  mostkostel: { name: 'Přesunutý kostel', dl: 3, dp: 2, text: 'kostel Nanebevzetí Panny Marie, který roku 1975 celý přejel po kolejích, aby ustoupil těžbě uhlí', church: true, from: 1975, yard: null, before: 'Louka', wait: 'Louka na kraji města' },
  klatovy: { name: 'Černá věž a jezuitský kostel', dl: 2, dp: 2, text: 'vysoká kamenná věž s ochozem a vedle ní bílý barokní kostel se dvěma věžemi', church: true },
  kotnov: { name: 'Kotnov', dl: 1, dp: 1, text: 'kulatá hradní věž a vedle ní Bechyňská brána', yard: ['gravel', '#a39a80'] },
  podebrady: { name: 'Zámek Poděbrady', dl: 3, dp: 2, text: 'zámek u řeky s kulatou věží, podle kterého se město pozná už zdálky', yard: null },
  // Lednicko-valtický areál (areal.js), tvary areal3d.js
  minaret: { name: 'Minaret', dl: 1, dp: 1, text: 'šedesátimetrová vyhlídková věž v parku u Lednice, postavená v letech 1797 až 1802', yard: null }, janohrad: { name: 'Janohrad', dl: 1, dp: 1, text: 'umělá zřícenina hradu u řeky, lovecký zámeček', yard: null },
  rendezvous: { name: 'Rendez-vous', dl: 1, dp: 1, text: 'lovecký zámeček z roku 1812 v podobě vítězného oblouku, říká se mu i Dianin chrám', yard: null }, reistna: { name: 'Kolonáda na Reistně', dl: 2, dp: 1, text: 'sloupořadí na návrší nad Valticemi, postavené v letech 1817 až 1823', yard: null },
  // rozhledny na skutečné mapě (hory.js), tvary rozhledny3d.js
  klet: { name: 'Josefova věž na Kleti', dl: 1, dp: 1, text: 'první kamenná rozhledna v Čechách, stojí od roku 1825', yard: ['gravel', '#a8a59c'] }, sneznik: { name: 'Rozhledna Děčínský Sněžník', dl: 1, dp: 1, text: 'pískovcová věž s cimbuřím z roku 1864, vysoká 33 m', yard: ['gravel', '#a8a59c'] }, libin: { name: 'Rozhledna Libín', dl: 1, dp: 1, text: 'kamenná rozhledna nad Prachaticemi z roku 1883, vysoká 27 m', yard: ['gravel', '#a8a59c'] },
  stepanka: { name: 'Rozhledna Štěpánka', dl: 1, dp: 1, text: 'osmiboká kamenná věž u Kořenova, otevřená roku 1892 a vysoká 24 m', yard: ['gravel', '#a8a59c'] }, diana: { name: 'Rozhledna Diana', dl: 1, dp: 1, text: 'čtyřicetimetrová věž nad Karlovými Vary z roku 1914', from: 1914, before: 'Lesní vyhlídka', wait: 'Lesní vyhlídka. Rozhledna tu vyroste v roce 1914', yard: ['gravel', '#a8a59c'] },
  praded: { name: 'Praděd', dl: 2, dp: 2, text: 'nejvyšší hora Jeseníků (1491 m). Od roku 1912 tu stála kamenná věž, která se 2. května 1959 zřítila; od roku 1980 je tu vysílač s vyhlídkou', gap: [1959, 1980], break: 'Kamenná věž se v roce 1959 zřítila, nový vysílač bude stát v roce 1980', yard: ['gravel', '#a8a59c'] },
  kravihora: { name: 'Hláska na Kraví hoře', dl: 1, dp: 1, text: 'bývalá vojenská hláska v Novohradských horách, od roku 2001 rozhledna', from: 2001, before: 'Kraví hora', wait: 'Vrchol Novohradských hor. Rozhledna se tu otevře v roce 2001', yard: ['gravel', '#a8a59c'] },
  snezka: { name: 'Sněžka', dl: 2, dp: 2, text: 'nejvyšší hora Česka (1603 m). Na vrcholu stojí kulatá kaple svatého Vavřince a horská bouda', yard: ['gravel', '#a8a59c'] },   // staví ji hory.js
  domazlice: { name: 'Šikmá věž', dl: 1, dp: 1, text: 'vysoká kulatá věž u náměstí, která se od svislice viditelně naklání' },
};
// Hrady: base = turistů za měsíc v běžné době, top = jak vysoko stojí (kolik hladin nad okolím se hledá).
export const CASTLES = {
  karlstejn: { name: 'Karlštejn', dl: 3, dp: 3, base: 90, text: 'hrad založený okolo roku 1348 Karlem IV., který tu dal ukládat říšské korunovační klenoty' },
  trosky: { name: 'Trosky', dl: 3, dp: 2, base: 60, text: 'zřícenina hradu ze 14. století na dvou skalách, Panně a Babě' },
  bezdez: { name: 'Bezděz', dl: 3, dp: 2, base: 60, text: 'zřícenina hradu, který ve 13. století založil Přemysl Otakar II.' },
  krivoklat: { name: 'Křivoklát', dl: 3, dp: 3, base: 75, text: 'jeden z nejstarších hradů českých knížat a králů' },
  kost: { name: 'Kost', dl: 2, dp: 2, base: 75, text: 'gotický hrad založený přibližně v polovině 14. století' },
  hluboka: { name: 'Hluboká', dl: 3, dp: 3, base: 90, text: 'bílý zámek s věžemi, obklopený zahradami a anglickým parkem' },
  krumlov: { name: 'Zámek Krumlov', dl: 4, dp: 1, base: 90, text: 'zámek nad městem, od roku 1992 i s městem na seznamu UNESCO', inTown: true },
  // Slovenské (sk): jen na mapě Československa, polohy SLOVAK_CASTLES v slovensko.js, tvary castlessk3d.js. late = rok, od kterého má stavba pozdější podobu (jinak 1960). Roky v textech jsou z obecné znalosti, viz NAVRH-slovenske-stavby.md
  spis: { name: 'Spišský hrad', dl: 5, dp: 3, base: 90, sk: true, text: 'zřícenina jednoho z největších hradů ve střední Evropě, který vyhořel roku 1780. Stojí na holém travertinovém kopci' },
  orava: { name: 'Oravský hrad', dl: 3, dp: 3, base: 75, sk: true, text: 'hrad ve třech stupních na úzké skále nad řekou Oravou, poprvé připomínaný roku 1267' },
  bojnice: { name: 'Bojnický zámek', dl: 3, dp: 3, base: 90, sk: true, text: 'zámek s vysokými věžemi, který na přelomu 19. a 20. století nechal romanticky přestavět hrabě Ján Pálfi' },
  devin: { name: 'Děvín', dl: 3, dp: 2, base: 60, sk: true, text: 'zřícenina na skále nad soutokem Moravy a Dunaje, zničená Napoleonovým vojskem roku 1809. Na skalním zubu stojí úzká Panenská věž' },
  blava: { name: 'Bratislavský hrad', dl: 3, dp: 3, base: 90, sk: true, late: 1968, text: 'hrad se čtyřmi věžemi v rozích nad Dunajem. Roku 1811 vyhořel a obnovený byl až v letech 1953 až 1968' },
  ...REAL_CASTLES,   // jen na skutečné mapě (hrady.js)
};
export const sightDef = s => SIGHTS[s.k] || CASTLES[s.k];
export const isCastle = s => !!s && !!CASTLES[s.k];
// Ptá se na ně každá zastávka při každém výpočtu, proto se seznam skládá znovu, jen když přibyla nebo ubyla stavba.
let castleList = [], castleKey = [null, 0, null];
export function castles() { const l = state.sights || [], n = l.length, last = l[n - 1]; if (castleKey[0] !== l || castleKey[1] !== n || castleKey[2] !== last) { castleKey = [l, n, last]; castleList = l.filter(isCastle); } return castleList; }
// Místo v podobě, jakou znají zastávky a trasy: hrad má záporné číslo (−id), takže se neplete s městy.
export const castleById = id => id < 0 ? castles().find(s => s.id === -id) || null : null;
export function sightAt(x, y) { const o = state.bld[y] && state.bld[y][x] === B.SIGHT && state.org[y][x]; return o ? state.sights.find(s => s.x === o.x && s.y === o.y && !(sightDef(s) || {}).bridge) || null : null; }
// Obdélník polí pro průčelí otočené směrem d.
export const spanOf = (k, d) => { const q = SIGHTS[k] || CASTLES[k]; return DOORS[d][0] ? [q.dp, q.dl] : [q.dl, q.dp]; };
export const bareTile = (x, y) => inMap(x, y) && !reserved(x, y) && state.map[y][x] !== T.WATER && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.pline[y][x];
export function placeSight(k, x, y, d, town = 0, more) {
  const [w, h] = spanOf(k, d), s = { id: state.sights.reduce((m, q) => Math.max(m, q.id), 0) + 1, k, x, y, w, h, d, town, ...more };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = x + i, b = y + j; state.bld[b][a] = B.SIGHT; state.org[b][a] = { x, y }; if (state.map[b][a] === T.FOREST) { state.map[b][a] = T.GRASS; state.stock[b][a] = 0; } }
  state.sights.push(s); return s;
}
// Obdélník stavby k, která stojí za polem (x, y) u ulice a dívá se směrem d (pole (x, y) je uprostřed průčelí).
export function behind(k, x, y, d) { const [w, h] = spanOf(k, d), [dx, dy] = DOORS[d]; return { x: dx > 0 ? x - w + 1 : dx < 0 ? x : x - (w >> 1), y: dy > 0 ? y - h + 1 : dy < 0 ? y : y - (h >> 1), w, h }; }

// ---------- plošiny ----------
// Srovná obdélník polí do hladiny L a okolí k němu dosvahuje (sousední rohy se smějí lišit nejvýš o 1). Vrací funkci, která úpravu provede, nebo null, když by se pohnulo vodou, stavbou nebo cestou.
export function terrace(x0, y0, w, h, L, cap = 140) {
  const ch = new Map(), W = N + 1, get = (x, y) => { const v = ch.get(y * W + x); return v === undefined ? state.hgt[y][x] : v; };
  const locked = (x, y) => { for (let b = y - 1; b <= y; b++) for (let a = x - 1; a <= x; a++) if (inMap(a, b) && (state.map[b][a] === T.WATER || state.bld[b][a] || state.road[b][a] || state.rail[b][a] || state.bridge[b][a] || state.tunnel[b][a])) return true; return false; };
  if (x0 < 1 || y0 < 1 || x0 + w > N - 1 || y0 + h > NY - 1 || L < 0) return null;
  for (let b = y0; b < y0 + h; b++) for (let a = x0; a < x0 + w; a++) if (!bareTile(a, b)) return null;
  const queue = [], inside = (x, y) => x >= x0 && x <= x0 + w && y >= y0 && y <= y0 + h;
  for (let y = y0; y <= y0 + h; y++) for (let x = x0; x <= x0 + w; x++) { if (state.hgt[y][x] !== L) { if (locked(x, y)) return null; ch.set(y * W + x, L); } queue.push([x, y]); }
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i], v = get(x, y);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const a = x + dx, b = y + dy; if ((!dx && !dy) || a < 0 || b < 0 || a > N || b > NY || inside(a, b)) continue;
      const q = get(a, b), n = Math.max(v - 1, Math.min(v + 1, q)); if (n === q) continue;
      if (locked(a, b) || ch.size > cap) return null; ch.set(b * W + a, n); queue.push([a, b]);
    }
  }
  const run = () => ch.forEach((v, k) => { state.hgt[Math.floor(k / W)][k % W] = v; }); run.moved = ch.size; return run;
}
export function midLevel(x0, y0, w, h) { const l = []; for (let y = y0; y <= y0 + h; y++) for (let x = x0; x <= x0 + w; x++) if (state.hgt[y] && state.hgt[y][x] !== undefined) l.push(state.hgt[y][x]); l.sort((a, b) => a - b); return l[l.length >> 1]; }
export function levelled(x0, y0, w, h, cap) { const m = midLevel(x0, y0, w, h); let best = null; for (const L of [m, m - 1, m + 1]) { const r = terrace(x0, y0, w, h, L, cap); if (r && (!best || r.moved < best.moved)) best = r; } return best; }
