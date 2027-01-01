// Příběh, kapitoly 5 Svobodná doba (1989–2003) a 6 Dnešek a zítřek (2004–2026): úkoly a zprávy. Jen data a pravidla, nezná obrazovku; splnění a odměny hlídá story.js,
// které sem předá své pomocníky (t). Zdroje údajů jsou v NAVRH-kapitola5-6.md.
import { state } from './state.js';
import { BORDER, dayAt } from './valka.js';
import { fixer } from './story2.js';

const story = () => (state.real && state.firm && state.firm.story) || null, Y = n => state.towns.find(q => q.name === n) || null;

// Společné pomůcky obou kapitol
function tools(t) {
  const edge = () => { const l = state.towns.filter(q => BORDER.includes(q.name)), c = l.length ? t.near(l, t.home()) : null; return c && c.m; };
  const inland = c => { const l = t.near(state.towns.filter(q => !q.castle && q.pop > 300 && !BORDER.includes(q.name)), c); return l && l.m; };
  const away = k => { const l = [...t.townsOf(k)].map(id => state.towns.find(q => q.id === id)).filter(Boolean); return l.some(q => BORDER.includes(q.name)) && l.some(q => !BORDER.includes(q.name)); };
  const between = (a, b) => k => { const l = t.townsOf(k), x = Y(a), y = Y(b); return !!x && !!y && l.has(x.id) && l.has(y.id); };
  const border = () => { const c = edge(), m = c && inland(c); return m ? t.lines('Autobus', '🚌', c, m) : []; };
  const towns = n => () => state.towns.filter(c => !c.castle).length >= n;
  return { edge, away, between, border, towns };
}

export function freeTasks(t) {
  const fix = fixer(t), h = tools(t), P = () => Y('Praha'), pp = (a, b) => () => Y(a) && Y(b) ? t.lines('Autobus', '🚌', Y(a), Y(b)) : [];
  return [
    fix('turisti', P, { food: 80, beer: 60 }, { icon: '📷', name: 'Praha plná turistů', from: 1990, until: [1993, 1, 1], pay: 10000, can: () => !!P(), why: 'Hranice se otevřely a do Prahy se hrnou návštěvníci.', after: 'Po listopadu 1989 se otevřely hranice a Praha se zaplnila turisty.' }),
    { id: 'hranice', icon: '🛂', name: 'Otevřené hranice', from: 1990, pay: 8000, fresh: true, can: () => !!h.edge(), ask: () => 'Vydělej spojením mezi pohraničím a vnitrozemím.', have: () => [t.sum(h.away), t.kc(4000), t.czk()], way: h.border, after: 'Kde dřív stály dráty, jezdí teď autobusy tam i zpátky.' },
    fix('boleslav', () => Y('Mladá Boleslav'), { bricks: 120, planks: 60, goods: 60 }, { icon: '🚗', name: 'Nová hala', from: 1995, until: [1997, 1, 1], pay: 12000, can: () => !!Y('Mladá Boleslav'), why: 'Automobilka v Mladé Boleslavi staví halu pro nový vůz.', after: 'Výroba Škody Octavie začala v Mladé Boleslavi 3. září 1996.' }),
    { id: 'koridor', icon: '⚡', name: 'Rychlé koridory', from: 1993, pay: 12000, can: () => true, ask: () => 'Ať aspoň pět vlaků s elektrickou lokomotivou vydělá.', have: () => [t.trains('electric'), 5, 'vlaků'], after: 'Od roku 1993 se modernizovaly železniční koridory, aby po nich vlaky jely rychleji.' },
    { id: 'd5', icon: '🛣️', name: 'Na západ', from: 1996, pay: 10000, fresh: true, can: () => !!Y('Praha') && !!Y('Plzeň'), ask: () => 'Vydělej autobusem nebo náklaďákem, který jezdí mezi Prahou a Plzní.', have: () => [t.sum(k => t.road(k) && h.between('Praha', 'Plzeň')(k)), t.kc(5000), t.czk()], way: pp('Praha', 'Plzeň'), after: 'V roce 1997 se po dálnici D5 dalo dojet až k Rozvadovu na německé hranici.' },
    { id: 'palivo', icon: '⚛️', name: 'Palivo pro Temelín', from: 2000, pay: 15000, fresh: true, can: () => (state.inds.nuclear || []).length > 0, ask: () => 'Dovez jaderné palivo od hranice do jaderné elektrárny.', have: () => [t.sent('fuel', 'nuclear'), 20, 'kusů'], after: 'Temelín poslal první proud do sítě na konci roku 2000.' },
    fix('voda', P, { bricks: 150, planks: 150, food: 80 }, { icon: '🌊', name: 'Po povodni', from: 2002, until: [2004, 1, 1], pay: 18000, can: () => !!P() && state.day >= dayAt(2002, 8, 14), why: 'Vltava zaplavila Karlín i metro. Praha potřebuje materiál a jídlo.', after: 'V srpnu 2002 zaplavila povodeň kus Prahy i metro. Celá trať B jezdila znovu až na jaře 2003.' }),
    { id: 'spoje5', icon: '🚌', name: 'Třicet měst v jízdním řádu', from: 1998, pay: 14000, can: h.towns(30), ask: () => 'Spoj autobusy aspoň třicet měst. Počítá se autobus, který už něco vydělal.', have: () => [t.linkedBus(), 30, 'měst'], after: 'Firma, která začínala s jedním povozem, dnes spojuje půl země.' },
    { id: 'flotila5', icon: '🚛', name: 'Soukromý dopravce', from: 1994, pay: 12000, can: () => true, ask: () => 'Měj 60 vozidel najednou.', have: () => [t.fleet(), 60, 'vozidel'], after: 'Šedesát vozidel a žádný národní podnik nad hlavou. Tohle je naše.' },
  ];
}

export function todayTasks(t) {
  const fix = fixer(t), h = tools(t), pp = (a, b) => () => Y(a) && Y(b) ? t.lines('Autobus', '🚌', Y(a), Y(b)) : [];
  const edgeFix = () => h.edge();
  return [
    fix('unie', edgeFix, { goods: 150, beer: 60 }, { icon: '🇪🇺', name: 'Zboží bez celnic', from: 2004, until: [2008, 1, 1], pay: 15000, can: () => !!h.edge() && state.day >= dayAt(2004, 5, 1), why: 'Vstoupili jsme do Evropské unie a přes hranici proudí zboží.', after: 'Česko vstoupilo do Evropské unie 1. května 2004.' }),
    { id: 'pendolino', icon: '🚄', name: 'Rychle na Moravu', from: 2005, pay: 20000, fresh: true, can: () => !!Y('Praha') && !!Y('Ostrava'), ask: () => 'Vydělej osobním vlakem, který jezdí mezi Prahou a Ostravou.', have: () => [t.sum(k => t.paxTrain(k) && h.between('Praha', 'Ostrava')(k)), t.kc(8000), t.czk()], after: 'Pendolino začalo pravidelně jezdit z Prahy do Ostravy v prosinci 2005.' },
    { id: 'draty', icon: '⚡', name: 'Země pod dráty', from: 2006, pay: 18000, can: () => true, ask: () => 'Ať aspoň osm vlaků s elektrickou lokomotivou vydělá.', have: () => [t.trains('electric'), 8, 'vlaků'], after: 'Elektrický vlak bere proud z drátu a ve městě po něm nezůstává kouř.' },
    fix('blanka', () => Y('Praha'), { bricks: 200, planks: 80 }, { icon: '🚇', name: 'Tunely pod Prahou', from: 2008, until: [2016, 1, 1], pay: 20000, can: () => !!Y('Praha'), why: 'Praha staví dlouhé silniční tunely, aby ulevila centru.', after: 'Tunelový komplex Blanka se otevřel 19. září 2015, o několik let později, než se čekalo.' }),
    { id: 'vsechno', icon: '🌍', name: 'Po silnici, kolejích i nebem', from: 2010, pay: 20000, can: () => true, ask: () => 'Ať vydělá aspoň po jednom: autobus, náklaďák, vlak, letadlo nebo vrtulník a loď.', have: () => { const l = state.trucks.filter(k => !k.fun && !k.co && k.earned > 0); return [[k => k.type === 'bus' && !k.air && !k.heli && !k.ship, k => k.type === 'truck' && !k.air && !k.heli && !k.ship, k => k.type === 'train', k => k.air || k.heli, k => k.ship].filter(f => l.some(f)).length, 5, 'druhů']; }, after: 'Dneska už dopravce neznamená jen auto. Jezdíme, plujeme i létáme.' },
    { id: 'spoje6', icon: '🚌', name: 'Čtyřicet měst', from: 2012, pay: 20000, can: h.towns(40), ask: () => 'Spoj autobusy aspoň čtyřicet měst. Počítá se autobus, který už něco vydělal.', have: () => [t.linkedBus(), 40, 'měst'], after: 'Kdo nemá auto, jede s námi. I z malé vsi.' },
    { id: 'morava', icon: '🛣️', name: 'Dálnice bez díry', from: 2020, pay: 25000, fresh: true, can: () => !!Y('Brno') && !!Y('Ostrava'), ask: () => 'Vydělej autobusem nebo náklaďákem, který jezdí mezi Brnem a Ostravou.', have: () => [t.sum(k => t.road(k) && h.between('Brno', 'Ostrava')(k)), t.kc(8000), t.czk()], way: pp('Brno', 'Ostrava'), after: 'Poslední chybějící úsek D1 u Přerova se otevřel 19. prosince 2025.' },
    { id: 'flotila6', icon: '🏢', name: 'Dopravní skupina', from: 2015, pay: 25000, can: () => true, ask: () => 'Měj 80 vozidel najednou.', have: () => [t.fleet(), 80, 'vozidel'], after: 'Od prvního povozu k osmdesáti vozidlům. To je kus cesty.' },
  ];
}

// Zprávy obou kapitol: [datum, nadpis, text]. Vážně a věcně, každý údaj má zdroj v NAVRH-kapitola5-6.md.
const NEWS = {
  5: [
    [[1989, 11, 17], '17. listopad', 'V Praze policie tvrdě zasáhla proti studentskému průvodu. Začíná sametová revoluce.'],
    [[1993, 1, 1], 'Dva státy', 'Československo se pokojně rozdělilo. Od dnešního dne je tu samostatná Česká republika.'],
    [[1996, 9, 3], 'Nová Octavia', 'V Mladé Boleslavi se rozběhla výroba Škody Octavie.'],
    [[2002, 8, 14], 'Velká voda', 'Vltava zaplavuje Prahu. Voda je i v metru.'],
  ],
  6: [
    [[2004, 5, 1], 'Jsme v Unii', 'Česká republika vstoupila do Evropské unie.'],
    [[2005, 12, 11], 'Pendolino', 'Mezi Prahou a Ostravou začaly pravidelně jezdit naklápěcí vlaky.'],
    [[2015, 9, 19], 'Blanka', 'V Praze se otevřel tunelový komplex Blanka.'],
    [[2025, 12, 19], 'D1 hotová', 'U Přerova se otevřel poslední úsek dálnice D1.'],
  ],
};
export function freeNews() {
  const s = story(), list = s && NEWS[s.ch], out = []; if (!list) return out; const said = 'said' + s.ch; if (s[said] === undefined) s[said] = list.filter(n => dayAt(...n[0]) < state.day).length;
  while (s[said] < list.length && dayAt(...list[s[said]][0]) <= state.day) { const n = list[s[said]++]; out.push({ head: n[1], text: n[2] }); } return out;
}
