// Horní lišta, tlačítka dole (hlavní nabídka a podnabídka Cesty), panel náhledu stavby, panely nahoře (budova, auto, banka, výběr mostu).
import { fuelNote } from './valka.js';
import { czk } from './currency.js';
import { depName } from './bojky.js';
import { yardHelp } from './lodenice.js';
import { bar, infoBtn, infoOpen, winKey } from './wins.js';
import { cargoIcon, plantCard, stopCard } from './stopcard.js';
import { townCard } from './townui.js';
import { kindOfIndustry } from './names2.js';
import { drawOrders, initOrdersUI, openOrders, ordersKey, ordersLeft, ordersOpen } from './ordersui.js';
import { mates, routeProblem, skipTo } from './orders.js';
import { oldModel, swapPlan, swapModel, swapPrice, swapFix, orderSwap, cancelSwap } from './swap.js';
import { SAND } from './config.js';
import { canGrow, plotCost, plotsAround } from './sandpit.js';
import { weatherInfo } from './weather.js';
import { initDepotUI, cloneRow, buildDepot, closeNew, refreshNew, depotSigOf } from './depotui.js';
import { priceOf, AIR_YEAR, POWER_YEAR, EXPORT, HELI, RENEW, BIG_AIRPORT_YEAR, isAirport, WIRE_YEAR, DAY_TICKS, econ, COST, DEMOLISH_COST, START_YEAR, TRAIN_RUN, WAGON_CAP, LOCOS, WAGONS, TRUCK_SPEED, TRUCK_KMH, TRUCK_LIFE, BUS_CAP, MAIL_CAP, SERVICE_AT, LOAN, RATE, HOLE_DAMAGE, B, bridgeType, INDUSTRY_LEVELS, upgradeCost, REGROW_DAYS, SHAFT_RESERVE, shaftCost, industryOfCode, INDUSTRY_TYPES } from './config.js';
import { wagonsOn } from './import.js';
import { state } from './state.js';
import { stationIcon, toolIcon, signalIcon } from './icons.js';
import { SIGNAL_TYPES, signalType } from './signals.js';
import { settings } from './settings.js';
import { keep, touching, whenFree } from './keepscroll.js';
import { th } from './thumbs.js';
import { isEv, batLine, sendToCharge } from './ebus.js';
import { closeStopEdit, stopTitle } from './stopui.js';
import { cityBus, cityFare } from './mhd.js';
import { wagText, buyTruck, buyBus, buyPlankTruck, buyCoalTruck, buyStoneTruck, buyBrickTruck, buyMailTruck, isMail, buyTrain, addWagon, removeWagon, maxWagons, currentYear, locoOf, wagonOf, isTrain, isPax, wagCount, trainLoad, trainStatus, capOf, isBus, isPlanks, modelOf, townOfStop, vehName, sellPrice, busRouteProblem, stationTown, sellTruck, dispatchTruck, recallTruck, trucksOf, depotAt, resolveOrders, ordersOf, curStop, nextStop, truckStatus, stationById, truckAge, truckKmh, isOld, sendToService } from './trucks.js';
import { townButtons } from './townui.js';
import { townOfHouse } from './towns.js';
import { kindNote } from './lift.js';
import { rotateGhost, rotateDepot, moveGhost, confirmGhost, cancelGhost, upgradeIndustry, plantForest, digShaft, buyPlot, buildingInfo, buildBridge, fields, repairHole, repairAllHoles, allHoles } from './buildings.js';
import { airFare, airportsMonthCost, portsMonthCost } from './airecon.js';
import { borrow, repay, monthlyInterest, running, runningOf, truckMonthCost, roadMonthCost } from './economy.js';
import { cycleSpeed } from './gameLoop.js';
import { eraOf, yearOf, VEHICLES } from './eras.js';
import { FIN_INCOME, FIN_EXPENSE, DETAIL, lastYears, sumOf } from './finance.js';
import { level, monthRate } from './difficulty.js';
import { monthBill, billSum, trend, monthsLeft, losers, vehAvg, whyLoss } from './outlook.js';
import { playerParts, playerValue } from './rivals.js';
import { showRivals } from './rivalui.js';
import { townById } from './passengers.js';
import { gateBroken } from './crossing.js';
import { repairGates } from './wreck.js';
import { jobLine } from './jobui.js';
import { dropJob } from './jobs.js';
import { backLost, towHome, parkedOut, callDriver } from './drive.js';
import { soundForMessage } from './sound.js';
import { autoOn, wearRule } from './upkeep.js';
import { showFirm, editingFirm, closeFirmEdit } from './hqui.js';
import { hqCost, hqHere } from './hq.js';
import { firmSquareAt, squareFree } from './firmplace.js';
import { SUB_HELP, EXPORT_HELP, RENEW_HELP } from './power.js';
import { myTrucks } from './owner.js';
import { busInfo } from './rivalinfo.js';

// Co panely potřebují od stránky, která kreslí svět: 2D mapa (main.js) a 3D svět (lab/world3d/ops.js) předají při initUI své funkce, texty a pravidla panelů jsou společné.
// find(x, y) = ukázat vozidlo, show(x, y) = ukázat stavbu, ride(k) = [text, funkce] tlačítka jízdy s vozidlem nebo null; nepovinné: say(html) = kam psát hlášky,
// cab(k) = další tlačítko jízdy (3D: pohled z kabiny vedle sledování), jobs(k) = okno zakázek (3D), build(nástroj) = zapnout stavění z panelu, pickStop(k, i) = vybrat i-tou zastávku trasy klepnutím do světa.
let page = { find() {}, show() {}, ride: () => null };
const el = id => document.getElementById(id);
const h = (tag, html, cls) => { const e = document.createElement(tag); if (html !== undefined) e.innerHTML = html; if (cls) e.className = cls; return e; };
const btn = (text, fn, cls) => { const b = h('button', text, cls); b.addEventListener('click', fn); return b; };
const IDLE_TEXT = '';   // ve volném stavu se nic nepíše (hláška překážela; později třeba jako tutoriál)
// Nástroje (klíč = state.mode) a nabídky dolní lišty. Položka 'menu:xxx' přepne na jinou nabídku.
const TOOLS = {   // [ikona, název, malý popisek]
  wire: ['⚡', 'Trolej', 'po trati'], subst: ['🔌', 'Měnírna', 'vedle troleje'], pline: ['🗼', 'Vedení', 'z elektrárny k odběratelům'], exportSub: ['🌍', 'Hraniční rozvodna', 'prodej proudu'], wind: ['🌬️', 'Větrná elektrárna', 'nejlépe na kopec'], solar: ['☀️', 'Solární elektrárna', '3×3 pole'], store: ['🔋', 'Úložiště', 'schová přebytek proudu'],
  road: ['🛣️', 'Silnice', 'rovná čára'], rail: ['🚆', 'Koleje', 'rovně i za roh'], railDepot: ['🏭', 'Žel. depo', 'u koleje'], railStation: ['🚉', 'Nádraží', 'po koleji'], bridge: ['🌉', 'Most', 'přes vodu'], railBridge: ['🌉', 'Žel. most', 'přes vodu'], tunnel: ['⛰️', 'Tunel', 'pod kopcem'], railTunnel: ['⛰️', 'Žel. tunel', 'pod kopcem'], depot: ['🏠', 'Depo', 'u silnice'], tower: ['🚰', 'Vodojem', 've městě'], signal: ['🚦', 'Semafor', 'na rovné koleji'], bulldoze: ['🚜', 'Buldozer', 'bourání'], plant: ['🌲', 'Vysadit stromy', 'tažením plochy'],
  hq: ['🏢', 'Sídlo firmy', '2×2 pole'],
  raise: ['⬆️', 'Zvednout', 'roh pole'], lower: ['⬇️', 'Snížit', 'roh pole'], level: ['▬', 'Srovnat', 'obdélník'], fill: ['🪨', 'Zasypat vodu', 'obdélník'], dig: ['🌊', 'Rozšířit vodu', 'obdélník'],
  port: ['⚓', 'Přístav', '2×2 pole na břehu'], airport: ['✈️', 'Letiště', 'malé, 4×4 pole'], airportBig: ['🛫', 'Velké letiště', '8×5 polí'], heliport: ['🚁', 'Heliport', '2×2 pole, vrtulníky'], stGoods: ['🚚', 'Nákladní zastávka', ''], stPax: ['🚌', 'Osobní zastávka', ''],
  stop: ['🚚', 'Nákl. průjezdná', 'na silnici'], station: ['🚚', 'Nákl. u cesty', 'vedle silnice'], paxStop: ['🚌', 'Osob. průjezdná', 'na silnici'], paxStation: ['🚌', 'Osob. u cesty', 'vedle silnice'],
};
// Tlačítko lišty: jen ikona. Název (.tn) je skrytý pro oči, čtou ho čtečky a testy; hráč ho uvidí v záhlaví nástrojů, v otevřeném panelu a v bublině.
const barBtn = ([, icon, name, desc], fn) => { const b = btn('<span class="ti">' + icon + '</span><span class="tn">' + name + '</span>', fn); b.title = name + ' – ' + desc; b.setAttribute('aria-label', name); return b; };
const MENUS = {
  main: [['menu:roads', '🛣️', 'Silnice', 'cesty, mosty, zastávky'], ['menu:rails', '🚆', 'Železnice', 'koleje, nádraží, depo'], ['menu:ships', '🚢', 'Lodě', 'přístavy a lodě'], ['menu:air', '✈️', 'Letadla', 'letiště, heliport'], ['menu:infra', '⚡', 'Infrastruktura', 'elektřina a voda'], ['menu:land', '⛰️', 'Krajina', 'terén, bourání, sídlo'], ['fleet', '📊', 'Přehled', 'vozidla a finance']],
  land: ['raise', 'lower', 'level', 'fill', 'dig', 'plant', 'hq', 'bulldoze', ['menu:main', '◀', 'Zpět']],
  roads: ['road', 'bridge', 'tunnel', 'stGoods', 'stPax', 'depot', 'bulldoze', ['menu:main', '◀', 'Zpět']],
  rails: ['rail', 'railBridge', 'railTunnel', 'railStation', 'railDepot', 'signal', 'wire', 'bulldoze', ['menu:main', '◀', 'Zpět']],
  ships: ['port', 'bulldoze', ['menu:main', '◀', 'Zpět']],
  air: ['airport', 'airportBig', 'heliport', 'bulldoze', ['menu:main', '◀', 'Zpět']],
  infra: ['wire', 'subst', 'pline', 'exportSub', 'wind', 'solar', 'store', 'tower', 'bulldoze', ['menu:main', '◀', 'Zpět']],   // trolej je i v Železnici
};
const menuHelp = () => ({
  main: IDLE_TEXT, roads: 'Silnice, mosty, tunely, zastávky (všechny 1×1: průjezdná na silnici, nebo vedle cesty) a depo (1×1). 🚜 Buldozer je i tady, když se spleteš. Klepnutím na zapnutý nástroj ho zase vypneš.',
  land: 'Úprava terénu, ' + COST.terra + ' ' + czk() + ' za každý změněný roh (nejde u mostů a vody; u rovných staveb se mění opěrná stěna). Vodu jde <b>zasypat</b> (' + COST.fill + ' ' + czk() + ' za pole) i rozšířit (' + COST.dig + ' ' + czk() + ' za pole). Buldozer je na bourání.',
  ships: 'Postav <b>dva přístavy na stejné vodě</b> (řeka, jezero), nejlépe jeden u dolu nebo lesa a druhý u elektrárny či pily. Loď pak koupíš <b>klepnutím na hotový přístav</b> → <b>Nové vozidlo</b>. Pod mosty lodě proplují.',
  air: 'Postav <b>dvě letiště</b> v různých městech (malé, nebo velké od roku ' + BIG_AIRPORT_YEAR + '). Letadlo pak koupíš klepnutím na hotové letiště → <b>Nové vozidlo</b>. Prodávají se od roku ' + AIR_YEAR + ', dřív letiště postavit nejde. Na kratší cesty přes hory a řeky je od roku ' + HELI.year + ' <b>🚁 heliport</b> (2×2) s vrtulníky.',
  infra: '<b>Elektřina:</b> vedení z elektrárny dotáhni k <b>podnikům</b> (pracují rychleji) a k <b>městům</b> (platí za proud a rychleji rostou). Pro elektrické vlaky (od roku ' + WIRE_YEAR + ') natáhni trolej a vedle ní postav měnírnu. Přebytek proudu prodá <b>hraniční rozvodna</b> na okraji mapy. <b>Voda:</b> vodojem ve městě zásobují auta ze studny.',
  rails: 'Koleje, železniční depo a nádraží. Nejdřív postav koleje, na nich <b>nádraží</b> (1 pole na rovné koleji) a vedle nich <b>depo</b>, napojené kolejí. 🚜 Buldozer je po ruce i tady.',
});
const POWER_KEY = '<b>Barvy:</b> 🟢 pod proudem, 🟡 málo proudu, 🔴 bez proudu.';
export const modeHelp = () => ({
  hq: (state.firm.hq ? 'Sídlo firmy už stojí, tady ho <b>přestěhuješ</b> (' + hqCost() + ' ' + czk() + '). ' : 'Sídlo firmy (první je <b>zdarma</b>). ') + 'Klepni na <b>rovnou volnou trávu</b> (2×2 pole) nebo na náměstí ve městě.',
  stop: 'Klepni na <b>rovnou silnici</b> nejdál 3 pole od lesní těžby nebo pily. Náhled pak šipkami doladíš.',
  station: 'Klepni na <b>volnou trávu vedle silnice</b> (1×1) nejdál 3 pole od lesní těžby nebo pily. Auto do ní zajede z cesty a otočí se. Náhled pak šipkami doladíš.',
  paxStation: 'Klepni na <b>volnou trávu vedle silnice</b> (1×1) ve městě. Cestující chodí z domů do 3 polí (modrá plocha v náhledu). Auto do ní zajede z cesty a otočí se. Náhled pak šipkami doladíš.',
  paxStop: 'Klepni na <b>rovnou silnici</b> ve městě. Cestující chodí z domů do 3 polí (modrá plocha v náhledu). Náhled pak šipkami doladíš.',
  railDepot: 'Klepni na <b>trávu</b> (1×1) vedle koleje, kde má stát železniční depo. Napoj ho kolejí. Náhled pak šipkami doladíš.',
  railStation: 'Táhni jedním prstem <b>po rovné koleji nebo po volné trávě</b> (kolej se tam položí sama): tolik polí, jak dlouhé má být nádraží (' + COST.railStation + ' ' + czk() + ' za pole, aspoň 2). Je <b>společné</b> pro zboží, cestující i poštu: co se naloží, určují vagóny vlaku a to, co je nádraží blízko (les, pila, důl, elektrárna do 3 polí; domy do 3 polí). Vlak se vejde celý: lokomotiva + vagóny = délka nádraží.',
  wire: 'Táhni prstem <b>po trati od koleje ke koleji</b> (' + COST.wire + ' ' + czk() + ' za pole): natáhne se <b>trolej</b> i přes zatáčky, mosty, tunely a celá nádraží. <b>Elektrická lokomotiva</b> jezdí jen pod trolejí, která má <b>proud z elektrárny</b>: v nabídce <b>Infrastruktura</b> postav u trati měnírnu a dotáhni k ní vedení. ' + POWER_KEY + ' Tah po trati, která už trolej má, ji odstraní.',
  subst: SUB_HELP + ' (' + COST.subst + ' ' + czk() + ') Klepni <b>ke koleji s trolejí</b>. ' + POWER_KEY,
  exportSub: EXPORT_HELP + ' (' + COST.exportSub + ' ' + czk() + ') Klepni <b>blízko okraje mapy</b>, potom ji spoj vedením s elektrárnou.',
  wind: RENEW_HELP.wind + ' (' + COST.wind + ' ' + czk() + ') Klepni na trávu, nejlépe <b>na kopec</b>: nahoře fouká víc. Mezi větrníky nech ' + RENEW.wind.gap + ' volná pole.',
  solar: RENEW_HELP.solar + ' (' + COST.solar + ' ' + czk() + ') Klepni na <b>rovnou volnou trávu</b> (3×3 pole).',
  store: RENEW_HELP.store + ' (' + COST.store + ' ' + czk() + ') Klepni na trávu <b>nejvýš ' + RENEW.near + ' pole od elektrárny</b>, jinak ho připoj vedením.',
  pline: 'Táhni prstem <b>od elektrárny k podniku, k domu ve městě, k měnírně nebo rozvodně</b> (' + COST.pline + ' ' + czk() + ' za pole). Trasu a stožáry si hra najde sama: dráty vedou i přes silnice, koleje, vodu a les, jen ne nad budovami. ' + POWER_KEY + ' Tah po stojícím vedení ho odstraní.',
  signal: 'Klepni na <b>kolej</b>: postaví se semafor (' + COST.signal + ' ' + czk() + '). Klepnutím na hotový semafor ho změníš na vybraný typ, další klepnutí mění směr dokola. Odstraní ho buldozer.',
  tower: 'Klepni (nebo táhni a pusť) na <b>rovnou trávu ve městě</b> (1×1, ' + COST.tower + ' ' + czk() + '). Každé město má nejvýš jeden vodojem. Vodu mu pak vozí auta ze <b>studny</b> (nákladní zastávka u studny a u vodojemu).',
  yard: yardHelp(), buoy: 'Klepni <b>na vodu</b>: bójka stojí ' + COST.buoy + ' ' + czk() + '. Lodi ji pak přidáš do trasy a tudy popluje.',
  port: 'Klepni <b>na břeh nebo do vody u břehu</b>, hra najde nejbližší volné místo 2×2 pole a břeh si srovná k hladině. Přístav slouží zboží i lidem a zároveň je to loděnice: lodě kupuješ klepnutím na něj. Obslouží podniky a domy do 3 polí; se zastávkami aut a nádražím do 3 polí má společný sklad překládky.',
  airport: 'Klepni na <b>rovnou volnou plochu</b> (4×4 polí, les se vykácí). Letiště je zároveň osobní zastávka a hangár: letadla kupuješ klepnutím na něj. Lety potřebují dvě letiště v různých městech. Má <b>2 stání</b> a travnatou dráhu, takže jen pro menší letadla. Platí se nízká měsíční údržba.',
  airportBig: 'Klepni na <b>rovnou volnou plochu</b> (8×5 polí, les se vykácí, ' + COST.airportBig + ' ' + czk() + '). Zpevněná dráha a <b>5 stání</b>. Létají odtud i velká letadla (Il-18 a všechna proudová), ta ale potřebují <b>velké letiště na obou koncích</b> trasy. Malá letadla smějí na obě. Měsíční <b>údržba je vysoká</b>: uživí ji až několik letadel mezi velkými městy.',
  heliport: 'Klepni na <b>rovnou volnou trávu</b> (2×2 pole, i uprostřed města, ' + COST.heliport + ' ' + czk() + '). Je to zároveň zastávka i hangár: vrtulníky kupuješ klepnutím na něj. Má <b>2 plochy</b>. Potřebuješ dva heliporty v různých městech; na letiště vrtulníky nelétají.',
  depot: 'Klepni na <b>trávu</b> (1×1) vedle silnice, kde má stát depo. Náhled pak šipkami doladíš.',
  road: 'Táhni jedním prstem: vytyčíš <b>rovnou čáru</b> silnice (' + COST.road + ' ' + czk() + ' za pole), postaví se po puštění prstu. Mapu posouváš <b>dvěma prsty</b>.',
  rail: 'Táhni jedním prstem: vytyčíš <b>rovnou čáru</b> kolejí (' + COST.rail + ' ' + czk() + ' za pole, les +' + DEMOLISH_COST.forest + ' ' + czk() + '). Táhni <b>za roh</b> a vznikne <b>oblouk</b>. Přes <b>rovnou silnici</b> vznikne přejezd (táhni kolmo na silnici). Koleje vedle sebe se samy nespojí: propojíš je tahem <b>z jedné na druhou</b>.',
  railBridge: 'Táhni jedním prstem od <b>trávy</b> (nebo koleje) přes vodu nebo údolí na druhou stranu. Po puštění vybereš typ mostu (stejné jako u silnic); na mostovce jsou koleje. Konce mostu dostanou kousek koleje, napojíš je později.',
  bridge: 'Táhni jedním prstem od <b>trávy</b> přes vodu nebo údolí na <b>trávu</b> na druhé straně (přes souš musí mít konce rovinu ve stejné výšce). Po puštění vybereš typ mostu. Mapu posouváš <b>dvěma prsty</b>.',
  tunnel: 'Táhni jedním prstem <b>rovnou čáru</b> přes kopec, nebo jen <b>klepni na svah</b> a výjezd se najde sám (' + COST.tunnel + ' ' + czk() + ' za pole, délka bez omezení). Podjede i silnici, kolej a dům, které leží výš. Nad hotovým tunelem pak nejde stavět. Mapu posouváš <b>dvěma prsty</b>.',
  railTunnel: 'Táhni jedním prstem <b>rovnou čáru</b> přes kopec, nebo jen <b>klepni na svah</b> a výjezd se najde sám (' + COST.railTunnel + ' ' + czk() + ' za pole, délka bez omezení). Mapu posouváš <b>dvěma prsty</b>.',
  raise: 'Klepni na pole blízko <b>rohu</b>, který chceš zvednout (' + COST.terra + ' ' + czk() + ' za roh; okolí se dorovná). Mapu posouváš <b>dvěma prsty</b>.',
  lower: 'Klepni na pole blízko <b>rohu</b>, který chceš snížit (' + COST.terra + ' ' + czk() + ' za roh; okolí se dorovná). Mapu posouváš <b>dvěma prsty</b>.',
  level: 'Táhni jedním prstem: vytyčíš <b>obdélník</b>, který se srovná na výšku pole, kde jsi začal (' + COST.terra + ' ' + czk() + ' za roh). Mapu posouváš <b>dvěma prsty</b>.',
  dig: 'Táhni <b>obdélník</b> od břehu do země: každé pole (' + COST.dig + ' ' + czk() + ') se vykope a zalije vodou. Musí navazovat na vodu. Vyšší břeh se přitom stáhne k hladině, ' + COST.terra + ' ' + czk() + ' za roh.',
  fill: 'Táhni <b>obdélník</b> přes vodu: každé pole (' + COST.fill + ' ' + czk() + ') se zasype a vznikne z něj rovná tráva, na které jde stavět. Pod mostem to nejde.',
  plant: 'Táhni <b>obdélník</b> přes volnou trávu: na každém poli (' + COST.plant + ' ' + czk() + ') vyroste po ' + REGROW_DAYS / DAY_TICKS + ' dnech les. Nesází se na silnice, koleje, budovy a vodu.',
  bulldoze: 'Klepni na zastávku nebo depo, nebo <b>táhni obdélník</b> přes les (' + DEMOLISH_COST.forest + ' ' + czk() + '), silnice, koleje a mosty: zbourá se všechno v označené ploše (budovy tahem ne). <b>Ulice města</b> klepnutím po jednom poli, nebo rovným tahem začatým na ulici: ' + DEMOLISH_COST.street + ' ' + czk() + ' za pole a horší hodnocení u města. Mapu posouváš <b>dvěma prsty</b>.',
});
let menu = 'main';
const SPEED_LABELS = ['▶ ×1', '▶▶ ×2', '▶▶▶ ×4', '⏸'];
const btns = {};
let rotBtn, confirmBtn, shownTruck = null, shownInfo = null, shownBridge = null, shownHole = null, truckSig = '', depotSig = '';
const sigOf = k => k.co ? [k.id, k.load, k.oi, k.out, k.returning].join() : k.id + ':' + k.out + ':' + k.returning + ':' + !!k.service + ':' + !!k.recharge + ':' + ordersKey(k) + ':' + (page.ride(k) || '')[0];

// Datum z čísla dne (rok má 12 měsíců po 30 dnech).
export function formatDate(day, startYear = state.startYear) {
  const yr = startYear + Math.floor(day / 360), mo = Math.floor(day % 360 / 30) + 1, dd = day % 30 + 1;
  return dd + '. ' + mo + '. ' + yr;
}

const eraOfDay = day => eraOf(yearOf(day, state.startYear));   // období podle data hry
export const say = html => { if (page.say) page.say(html); else el('i').innerHTML = html; soundForMessage(html); };
// Nápověda se zobrazí jen když je zapnutá v Nastavení. Důležité hlášky (chyby, výsledky) jdou přes say().
export const sayHint = html => say(settings.hints ? html : '');

let shownFactor = 1;
let barYear = 0;
export function refreshHud() {
  const hold = touching(); if (hold) whenFree(refreshHud);   // na panelu je prst nebo dojíždí posunutý seznam: samovolné překreslení počká (keepscroll.js)
  if (barYear !== currentYear()) { barYear = currentYear(); refreshButtons(); }   // nový rok může odemknout nástroj
  if (econ.factor !== shownFactor && !hold) { shownFactor = econ.factor; buildBar(); }   // ceny na tlačítkách se po zdražení přepíšou
  const cash = '<b' + (state.money < 0 ? ' class="neg"' : '') + '>' + state.money + ' ' + czk() + '</b>' + (state.loan ? ' · dluh ' + state.loan : '') + ' ▾'; if (!hold || !el('m').firstChild) el('m').innerHTML = cash;   // v mínusu červeně
  const wi = weatherInfo(); el('d').textContent = formatDate(state.day) + ' ' + wi.icon; el('d').title = eraOfDay(state.day).name + ', ' + wi.text;
  if (hold) return;
  if (el('fp').style.display === 'flex' && Date.now() - fleetAt > 1500 && !(fleetView === 'firm' && editingFirm())) showFleet();   // přehled vozidel se průběžně obnovuje
  if (state.truckSel) {
    if (sigOf(state.truckSel) !== truckSig) showTruck(state.truckSel);   // vlaječka se změnila (auto dojelo do depa)
    else if (!state.truckSel.co) { const t = truckStatus(state.truckSel), e = el('ts'); if (e.dataset.t !== t) { e.dataset.t = t; e.innerHTML = t; }   // stejný text se nepřepisuje, ať jde klepnout na tlačítko v něm
      if (el('tc')) el('tc').innerHTML = truckCard(state.truckSel); if (el('td')) el('td').innerHTML = truckDetails(state.truckSel); }   // v okně trasy podrobnosti nejsou
  }
  if (state.infoSel) {
    const info = buildingInfo(state.infoSel);
    if (!info) { state.infoSel = null; refreshPanels(); }
    else if (!info.co && isDepotBld(state.bld[state.infoSel.y][state.infoSel.x]) && depotAt(state.infoSel) && depotSigOf(depotAt(state.infoSel)) !== depotSig) showInfo();
    else if (el('bl')) { el('bl').innerHTML = info.lines.join('<br>'); if (el('sc')) { const c = cardOf(state.infoSel); if (c && el('sc').dataset.h !== c) { el('sc').dataset.h = c; el('sc').innerHTML = c; } } }   // u depa seznam vozidel není (panel se obnoví, když se změní vozidla)
    const dd = state.infoSel && info && !info.co && depotAt(state.infoSel); if (dd) refreshNew(dd);   // okno Nová vozidla: tlačítko Postavit se podle peněz zapne nebo vypne
  }
}

// Panely nahoře vlevo jsou na stejném místě, proto je otevřený vždy nejvýš jeden:
// kind = 'info' (budova o), 'truck' (auto o), 'bridge' (plán mostu o), 'loan' (banka) nebo null (zavřít vše).
export function openPanel(kind, o) {
  ordersLeft(kind === 'truck' ? o : null);
  shownPanel = kind; closeFirmEdit(); closeStopEdit();
  state.infoSel = kind === 'info' ? { x: o.x, y: o.y } : null;
  state.truckSel = kind === 'truck' ? o : null;
  state.bridgePlan = kind === 'bridge' ? o : null;
  state.holeSel = kind === 'hole' ? { x: o.x, y: o.y } : null;
  if (kind && sigOpen) { sigOpen = false; showStationPanel(); }   // výběr semaforu je na stejném místě
  if (kind !== 'loan') el('lp').style.display = 'none';
  if (kind !== 'fleet') el('fp').style.display = 'none';
  state.redraw = true; refreshPanels();
}
// Otevře panel s informacemi o budově (o = její levý horní roh).
export function openInfo(o) { openPanel('info', o); say(''); }
// Okno depa a okno „Nová vozidla“ (seznam vlaků a aut, koupě lokomotiv, vagónů a aut) je v depotui.js.
// Proužek vagónů: lokomotiva a za ní vagóny; klepnutím na vagón ho odebereš (onTap(index)).
function consistStrip(ids, loco, onTap) {
  const strip = h('div', '', 'full strip');
  strip.appendChild(h('span', th('L' + loco, '🚂'), 'car'));
  ids.forEach((id, i) => { const w = WAGONS.find(q => q.id === id) || WAGONS[0]; const c = btn(th('W' + w.cargo, w.icon), () => onTap(i), 'car'); c.title = w.name + ' – klepnutím odebereš'; strip.appendChild(c); });
  if (!ids.length) strip.appendChild(h('small', ' zatím žádný vagón – přidej níže'));
  return strip;
}
// Co panel firmy potřebuje od rozhraní: překreslení, stavba sídla (otevře nabídku Krajina s nástrojem) a případně ukázání na mapě.
const firmUi = (refresh, show) => ({ h, btn, say, refresh: () => { refreshHud(); refresh(); }, show, drive: page.drive, preview: page.preview, build: () => { openPanel(null); if (page.build) return page.build('hq'); menu = 'land'; buildBar(); selectTool('hq'); say(modeHelp().hq); } });
// Karta na první pohled (stopcard.js, townui.js) k budově na poli o, nebo ''.
function cardOf(o) {
  const st = state.stations.find(q => q.x === o.x && q.y === o.y); if (st) return stopCard(st); const b = state.bld[o.y][o.x];
  if (b === B.HOUSE) { const t = townOfHouse(o.x, o.y); return t ? townCard(t) : ''; } const k = industryOfCode(b) && kindOfIndustry(o); return k ? plantCard(k, state.inds[k].find(q => q.x === o.x && q.y === o.y)) : '';
}
const shut = (p, fn) => { if (!page.pickStop) p.appendChild(btn('Zavřít', fn)); };   // ve 3D má každé okno ✕ (ops.js)
function showInfo() { const o = state.infoSel; keep(el('bp'), o ? o.x + ',' + o.y : '', drawInfo); }
// Dokupování pozemků pískovny: číslo tlačítka odpovídá číslu pozemku v mapě. U pozemku, který koupit nejde, je napsáno proč.
function plotRows(m, bp) {
  if (!canGrow(m)) { bp.appendChild(h('div', '<small>Pískovna má všechny pozemky, které jdou dokoupit (' + SAND.plots + ').</small>', 'full')); return; }
  const l = plotsAround(m), c = plotCost(m), ok = l.filter(q => !q.why), no = l.filter(q => q.why), kc = n => n.toLocaleString('cs-CZ') + ' ' + czk();
  bp.appendChild(h('div', '<b>Dokoupit pozemek za ' + kc(c) + '</b> <small>(zbývá ' + (SAND.plots + 1 - m.cells.length) + ' ze ' + SAND.plots + ')<br>Přidá ' + SAND.plot.toLocaleString('cs-CZ') + ' ks písku, těžbu o ' + Math.round(SAND.more * 100) + ' % základu a místo pro jámu. Další pozemek bude o polovinu dražší.</small>', 'full'));
  if (ok.length) { const row = h('div', '', 'full'); ok.forEach(q => { const e = btn('🏖️ ' + q.n + ' · ' + q.dir + (q.wood ? ' (les)' : ''), () => { say(buyPlot(state.infoSel, q.x, q.y) || 'Pozemek je tvůj, bagr na něm začne těžit.'); refreshHud(); showInfo(); }, 'ok'); e.dataset.plot = q.x + ',' + q.y; e.disabled = state.money < c; row.appendChild(e); }); bp.appendChild(row); }
  if (ok.length && state.money < c) bp.appendChild(h('div', '<small class="neg">Na pozemek teď chybí ' + kc(c - state.money) + '.</small>', 'full'));
  if (no.length) bp.appendChild(h('div', '<small><b>Koupit nejde:</b> ' + no.map(q => q.n + ' (' + q.dir + '): ' + q.why).join(' · ') + '.</small>', 'full'));
}
function drawInfo() {
  const bp = el('bp'), info = buildingInfo(state.infoSel);
  bp.replaceChildren();
  if (!info) { state.infoSel = null; shownInfo = null; bp.style.display = 'none'; return; }
  if (info.co) { bp.append(h('div', '<b>' + info.title + '</b>', 'full'), Object.assign(h('div', info.lines.join('<br>'), 'full'), { id: 'bl' })); shut(bp, () => openPanel(null)); bp.style.display = 'flex'; return; }   // stavba soupeře: jen informace (rivalinfo.js)
  if (hqHere(state.infoSel)) { showFirm(bp, firmUi(showInfo)); shut(bp, () => openPanel(null)); bp.style.display = 'flex'; return; }   // sídlo firmy (hqui.js)
  const own = state.stations.find(q => q.x === state.infoSel.x && q.y === state.infoSel.y); const card = cardOf(state.infoSel); winKey('b' + state.infoSel.x + ',' + state.infoSel.y);
  const more = card || depotAt(state.infoSel) ? infoBtn(btn, 'win', showInfo) : null; if (own) stopTitle(bp, own, { h, btn, say, refresh: showInfo, more }); else { const r = h('div', '', 'full stopn'); r.appendChild(h('b', info.title.replace(/ \(úroveň \d+\)$/, ''))); if (more) r.appendChild(more); bp.appendChild(r); }
  if (card) { const c = h('div', card, 'full card'); c.id = 'sc'; bp.appendChild(c); }
  const depot = isDepotBld(state.bld[state.infoSel.y][state.infoSel.x]) ? depotAt(state.infoSel) : null;
  const s0 = state.infoSel; if (state.bld[s0.y][s0.x] === B.HOUSE && townOfHouse(s0.x, s0.y)) townButtons(bp, { x: s0.x, y: s0.y }, { h, btn, say, redraw: () => showInfo(), done: () => { refreshHud(); state.infoSel ? showInfo() : refreshPanels(); } });   // nahoře, aby byla na telefonu vidět bez posouvání
  const l = h('div', info.lines.join('<br>'), 'full'); l.id = 'bl'; if (more && !infoOpen('win')) l.style.display = 'none'; bp.appendChild(l);   // vysvětlivky jsou až pod ⓘ (wins.js)
  const ib = state.bld[state.infoSel.y][state.infoSel.x];
  const sq0 = page.build && firmSquareAt(s0.x, s0.y); if (squareFree(sq0)) bp.appendChild(btn(state.firm.hq ? '🏢 Přestěhovat sem sídlo (' + hqCost().toLocaleString('cs-CZ') + ' ' + czk() + ')' : '🏢 Postavit tu sídlo firmy (zdarma)', () => { openPanel(null); page.build('hq', sq0); }, 'wide ok'));
  const ik = industryOfCode(ib);
  if (ik && !INDUSTRY_TYPES[ik].fixed) {   // vylepšení podniku, výsadba lesa, nová šachta
    const m = state.inds[ik].find(q => q.x === state.infoSel.x && q.y === state.infoSel.y), row = h('div', '', 'full');
    if (m && (m.lv || 1) < INDUSTRY_LEVELS.length) row.appendChild(btn('⬆ Vylepšit (' + upgradeCost(m).toLocaleString('cs-CZ') + ' ' + czk() + ')', () => { say(upgradeIndustry(state.infoSel) || 'Vylepšeno!'); refreshHud(); showInfo(); }, 'ok'));
    if (ib === B.LUMBER) row.appendChild(btn('🌲 Vysadit les (' + COST.plant + ' ' + czk() + '/pole)', () => { say(plantForest(state.infoSel) || 'Vysazeno, stromky dospějí za ' + REGROW_DAYS / DAY_TICKS + ' dní.'); refreshHud(); showInfo(); }));
    if (ib === B.COAL) row.appendChild(btn('⛏ Nová šachta +' + SHAFT_RESERVE * ((m && m.lv) || 1) + ' (' + shaftCost().toLocaleString('cs-CZ') + ' ' + czk() + ')', () => { say(digShaft(state.infoSel) || 'Nová šachta hotová, zásoba se doplnila.'); refreshHud(); showInfo(); }));
    bp.appendChild(row); if (ib === B.SANDPIT && m) plotRows(m, bp);
  }
  if (ib === B.SUBST && !state.powerRule) bp.appendChild(btn('⚡ Zapnout napájení z elektrárny', () => { state.powerRule = true; say('Napájení zapnuto: elektrické vlaky teď potřebují proud z elektrárny.'); refreshHud(); showInfo(); }, 'wide'));   // stará uložená hra může přejít na nové pravidlo
  if (depot) { depotSig = depotSigOf(depot); const bar = buildDepot(depot, bp); if (!depot.air && !depot.heli && !depot.port) { const r = btn('↻ Vrata', () => { say(rotateDepot(state.infoSel)); refreshButtons(); showInfo(); }); r.title = 'Otočit vrata'; bar.appendChild(r); } }   // okno depa jako v OpenTTD (viz depotui.js)
  shut(bp, () => { state.infoSel = null; state.redraw = true; refreshPanels(); });
  bp.style.display = 'flex';
}

export function refreshButtons() { for (const k in btns) { btns[k].className = k === state.mode || k === stGroup || (k === 'signal' && sigOpen) ? 'on' : ''; const y = lockedTill(k); btns[k].style.opacity = y ? 0.4 : ''; if (y) btns[k].dataset.till = y; else delete btns[k].dataset.till; } for (const k in catBtns) catBtns[k].className = k === menu || k === shownPanel ? 'on' : ''; showToolName(); }
// Záhlaví nástrojů: název zapnutého nástroje, jinak název otevřené nabídky (na ikonách popisky nejsou).
function showToolName() { const t = el('tbh'), k = sigOpen ? 'signal' : stGroup || (btns[state.mode] ? state.mode : null); if (t) t.textContent = k ? TOOLS[k][1] : (MENUS.main.find(q => q[0] === 'menu:' + menu) || [])[2] || ''; }

// Zapne nástroj key (null = vypne). Klepnutí na už zapnutý nástroj ho vypne (to řeší volající).
const POWER_TOOL = { wire: 'Trolej', subst: 'Měnírnu', pline: 'Vedení', exportSub: 'Hraniční rozvodnu', wind: 'Větrnou elektrárnu', solar: 'Solární elektrárnu', store: 'Úložiště' };
// Od kterého roku jde nástroj použít a proč (stavba bez použitelného vozidla by hráči byla k ničemu); platí pro 2D i 3D. Rok je podle nabídky v eras.js.
const YEARS = { airport: AIR_YEAR, airportBig: BIG_AIRPORT_YEAR, heliport: HELI.year, exportSub: EXPORT.year, wire: WIRE_YEAR, subst: WIRE_YEAR, pline: POWER_YEAR };
const firstName = f => { const l = VEHICLES.filter(f).sort((a, b) => a.from - b.from)[0]; return l ? l.name : ''; };
export const lockedTill = key => { const y = YEARS[key] || (RENEW[key] ? RENEW[key].year : 0); return currentYear() < y ? y : 0; };   // 0 = nástroj už jde použít
const LOCK_WHY = {
  airport: () => '✈️ Letiště půjde stavět až <b>od roku ' + AIR_YEAR + '</b>. Letadla se ještě neprodávají, první bude ' + firstName(v => v.kind === 'plane') + '.',
  airportBig: () => '🛫 Velké letiště půjde stavět až <b>od roku ' + BIG_AIRPORT_YEAR + '</b> (tehdy začala létat Praha-Ruzyně).',
  heliport: () => '🚁 Heliport půjde stavět až <b>od roku ' + HELI.year + '</b>. Vrtulníky se ještě neprodávají, první bude československý ' + firstName(v => v.kind === 'heli') + '.',
  wire: () => '⚡ Trolej půjde stavět až <b>od roku ' + WIRE_YEAR + '</b>. Elektrické lokomotivy se ještě neprodávají, první bude ' + firstName(v => v.drive === 'electric') + '.',
  subst: () => '⚡ Měnírnu půjde stavět až <b>od roku ' + WIRE_YEAR + '</b>. Napájí jen trolej a elektrické lokomotivy se ještě neprodávají.',
};
export const lockText = key => (lockedTill(key) ? LOCK_WHY[key] ? LOCK_WHY[key]() : '⚡ ' + (POWER_TOOL[key] || 'Tohle') + ' půjde stavět až <b>od roku ' + lockedTill(key) + '</b>.' : '');   // proč nástroj ještě nejde (i pro 3D svět), jinak nic
function selectTool(key, keep) {
  if (lockedTill(key)) { say(lockText(key)); return; }
  cancelGhost();
  if (key !== 'signal') sigOpen = false;
  stGroup = keep ? stGroup : groupOf(key); showStationPanel();   // zruší i náhled stavby a nastaví mode = null
  state.mode = key; state.sel = null; state.infoSel = null; state.bridgePlan = null; state.redraw = true;
  refreshButtons(); refreshPanels();
  if (stGroup) showStationPanel();
  sayHint(key ? modeHelp()[key] : menuHelp()[menu]);
}
// Postaví dolní lištu podle aktuální nabídky (hlavní nebo Cesty).
// Ikona nástroje na stavební liště (bez popisků): [ikona, malý znak v rohu pro rozlišení podobných nástrojů].
const TB_ICON = { stop: ['🚚', '↔'], station: ['🚚', '⌂'], paxStop: ['🚌', '↔'], paxStation: ['🚌', '⌂'], railBridge: ['🌉', '🚆'], railTunnel: ['⛰️', '🚆'], depot: ['🏠', ''], airport: ['✈️', ''], airportBig: ['🛫', ''], heliport: ['🚁', ''], railDepot: ['🏭', ''], level: ['▬', ''] };
const catBtns = {};
export const openMenu = () => (sigOpen || state.mode === 'signal' ? 'signals' : state.mode === 'tower' ? 'water' : menu);   // která nabídka je otevřená (pro nápovědu)
// Zastávky: v liště jen dvě položky; po klepnutí vyjede panel s obrázky variant (průjezdná na silnici / u cesty vedle silnice).
const ST_GROUPS = {
  stGoods: { pax: false, variants: [['stop', 'through', 'Průjezdná', 'na rovné silnici'], ['station', 'bay', 'U cesty', 'vedle silnice, auto zajede a otočí se']], sum: ['dřevo, uhlí a prkna podle podniků a domů v dosahu', 'nakládku a vykládku zboží'] },
  stPax: { pax: true, variants: [['paxStop', 'through', 'Průjezdná', 'na rovné silnici'], ['paxStation', 'bay', 'U cesty', 'vedle silnice, auto zajede a otočí se']], sum: ['cestující z domů v dosahu (město)', 'nástup, výstup cestujících a poštu'] },
};
let stGroup = null, shownPanel = null;   // shownPanel = druh naposledy otevřeného panelu (openPanel)
const groupOf = mode => Object.keys(ST_GROUPS).find(k => ST_GROUPS[k].variants.some(v => v[0] === mode)) || null;
function showStationPanel() {
  const p = el('stp'); p.replaceChildren(); p.classList.toggle('sig', sigOpen);
  if (sigOpen) { showSignalPanel(p); return; }
  if (!stGroup) { p.style.display = 'none'; return; }
  const G = ST_GROUPS[stGroup];
  p.appendChild(h('div', '<b>' + TOOLS[stGroup][1] + '</b>', 'full'));
  const row = h('div', '', 'sprow');
  G.variants.forEach(([mode, kind, name, desc]) => {
    const b = h('button', '', state.mode === mode ? 'on' : ''); b.appendChild(stationIcon(kind, G.pax)); b.appendChild(h('span', '<b>' + name + '</b><small>' + desc + '</small>', 'splbl'));
    b.addEventListener('click', () => { selectTool(state.mode === mode ? null : mode, true); }); row.appendChild(b);
  });
  p.appendChild(row);
  const tg = h('div', '<span>Zvýraznění dosahu</span>', 'sptg');
  [['Vypnuto', false], ['Zapnuto', true]].forEach(([t, v]) => { const b = btn(t, () => { state.reachOn = v; showStationPanel(); state.redraw = true; }, (state.reachOn !== false) === v ? 'on' : ''); tg.appendChild(b); });
  p.appendChild(tg);
  p.appendChild(h('div', '<b>Přijímá:</b> ' + G.sum[0] + '<br><b>Poskytuje:</b> ' + G.sum[1] + '', 'full small'));
  p.style.display = 'flex';
}
// Semafory: výběr typu s popisem. Po klepnutí na typ se ukáže, co dělá a kam patří; „Stavět“ popis sbalí, aby nezakrýval mapu.
let sigOpen = false, sigMore = true, sigMode = null;   // sigOpen = panel je vidět, sigMore = ukazuje se výběr a popis (jinak jen řádek s vybraným typem)
function openSignals() { selectTool(null); sigOpen = true; sigMore = true; showStationPanel(); refreshButtons(); sayHint('Vyber typ semaforu. Začni <b>blokovým</b>, ten stačí na většinu tratí.'); }
function pickSignal(id, more) { state.sigType = id; sigMore = more; if (state.mode !== 'signal') selectTool('signal'); else showStationPanel(); say(more ? '' : modeHelp().signal); }   // u otevřeného popisu nápověda dole nepřekáží
function showSignalPanel(p) {
  const on = state.mode === 'signal', T = signalType(state.sigType); p.style.display = 'flex'; sigMode = state.mode;
  if (on && !sigMore) {   // sbalený: vybraný typ a tlačítko zpět k popisu
    const row = h('div', '', 'sgmini'); row.appendChild(signalIcon(T.id));
    row.appendChild(h('span', '<b>' + T.name + '</b><small>klepni na rovnou kolej</small>'));
    row.appendChild(btn('ⓘ Typy a popis', () => { pickSignal(state.sigType, true); })); p.appendChild(row); return;
  }
  p.appendChild(h('div', '<b>Semafor</b> · ' + COST.signal + ' ' + czk(), 'full'));
  const row = h('div', '', 'sgrow');
  SIGNAL_TYPES.forEach(t => {
    const b = h('button', '', on && t.id === T.id ? 'on' : ''); b.appendChild(signalIcon(t.id)); b.appendChild(h('span', '<b>' + t.name + '</b><small>' + t.short + '</small>', 'splbl'));
    b.addEventListener('click', () => { pickSignal(t.id, true); p.scrollTop = 0; }); row.appendChild(b);
  });
  p.appendChild(row);
  if (!on) { p.appendChild(h('div', 'Klepni na typ a přečti si, co dělá. <b>Bez semaforů se vlaky srazí</b>, když se potkají na jedné koleji (pokuta ' + COST.crash + ' ' + czk() + ').', 'full')); return; }
  const info = h('div', '<b class="sgname">' + T.name + ' semafor</b><p>' + T.what + '</p><p>🔴 <b>Červená:</b> ' + T.red + '</p><p>📍 <b>Kam:</b> ' + T.where + '</p><p>💡 <b>Příklad:</b> ' + T.example + '</p>', 'full sginfo');
  const go = btn('🔨 Stavět', () => { pickSignal(state.sigType, false); }, 'ok sggo');
  p.insertBefore(go, p.lastChild); p.appendChild(info);
}
// Pravý úzký sloupec ikon má vždy hlavní nabídku; po klepnutí na Silnice / Železnice / … vyjedou vlevo od něj ikony nástrojů, nad nimi je název.
function buildBar() {
  const bar = el('bar'), tb = el('tb'); bar.replaceChildren(); tb.replaceChildren();
  for (const k in btns) delete btns[k]; for (const k in catBtns) delete catBtns[k];
  MENUS.main.forEach(item => {
    const panel = { fleet: ['fp', showFleet] }[item[0]], cat = panel ? item[0] : item[0].slice(5);
    const b = barBtn(item, panel ? () => { const open = el(panel[0]).style.display === 'flex'; menu = 'main'; selectTool(null); openPanel(open ? null : cat); if (!open) panel[1](); buildBar(); }
      : () => { openPanel(null); menu = menu === cat ? 'main' : cat; selectTool(null); buildBar(); sayHint(menuHelp()[menu]); });
    catBtns[cat] = b; bar.appendChild(b);
  });
  if (menu !== 'main') { const t = h('div', ''); t.id = 'tbh'; tb.appendChild(t); }
  if (menu !== 'main') MENUS[menu].forEach(item => {
    if (Array.isArray(item)) return;
    const [icon, name] = TOOLS[item], ti = TB_ICON[item] || [icon, ''];
    const ic = toolIcon(item), b = btn(ic ? '' : '<span class="ti">' + ti[0] + '</span>', () => { if (item === 'signal') { if (sigOpen) selectTool(null); else openSignals(); } else if (ST_GROUPS[item]) { const open = stGroup === item; selectTool(null); if (!open) { stGroup = item; showStationPanel(); sayHint('Vyber variantu zastávky na panelu.'); } refreshButtons(); } else selectTool(state.mode === item ? null : item); });
    if (ic) b.appendChild(ic);
    b.title = name; b.setAttribute('aria-label', name); btns[item] = b; tb.appendChild(b);
  });
  tb.style.display = menu === 'main' || state.ghost ? 'none' : 'flex';
  refreshButtons();
}

// Přepíná, který panel je vidět: náhled stavby (místo spodních tlačítek) a panel vybraného auta.
export function refreshPanels() {
  const g = state.ghost;
  if (sigOpen && sigMode !== state.mode) showStationPanel();   // nástroj vypnulo něco jiného (menu)
  el('bar').style.display = g ? 'none' : 'flex';
  el('tb').style.display = g || menu === 'main' ? 'none' : 'flex';
  el('gp').style.display = g ? 'flex' : 'none';
  if (g) { confirmBtn.textContent = 'Potvrdit'; rotBtn.style.display = g.face >= 0 || g.mode === 'port' ? '' : 'none'; }
  if (state.truckSel !== shownTruck) {
    shownTruck = state.truckSel;
    if (shownTruck) showTruck(shownTruck); else { el('tp').style.display = 'none'; el('tp').classList.remove('trasa'); ordersLeft(null); }
  }
  const ik = state.infoSel ? state.infoSel.x + ',' + state.infoSel.y : null;
  if (ik !== shownInfo) { shownInfo = ik; closeNew(); if (ik) showInfo(); else el('bp').style.display = 'none'; }
  const hk = state.holeSel ? state.holeSel.x + ',' + state.holeSel.y : null;
  if (hk !== shownHole) { shownHole = hk; if (hk) showHole(); else el('hp').style.display = 'none'; }
  if (state.bridgePlan !== shownBridge) { shownBridge = state.bridgePlan; if (shownBridge) showBridge(); else el('brp').style.display = 'none'; }
}

// Panel výmolu: oprava za peníze.
function showHole() {
  const p = el('hp'), t = state.holeSel;
  p.replaceChildren(); p.style.display = 'flex';
  if (gateBroken(t.x, t.y)) {
    p.appendChild(h('div', '🚧 <b>Zničené závory</b><br><small>Auta tu zastaví, rozhlédnou se a vlak pustí. Přejezd je pomalejší, ale bezpečný.</small>', 'full'));
    p.appendChild(btn('🔧 Opravit závory (' + COST.gateRepair + ' ' + czk() + ')', () => { say(repairGates(t)); if (!gateBroken(t.x, t.y)) openPanel(null); refreshHud(); }, 'ok')); p.appendChild(btn('Zavřít', () => openPanel(null))); return;
  }
  p.appendChild(h('div', '🕳️ <b>Výmol na silnici</b><br><small>Každé auto, které přes něj přejede, se poškodí o ' + HOLE_DAMAGE + ' %.</small>', 'full'));
  const b = btn('Opravit (' + COST.holeRepair + ' ' + czk() + ')', () => { say(repairHole(t)); openPanel(null); refreshHud(); }, 'ok');
  b.disabled = state.money < COST.holeRepair;
  p.appendChild(b);
  const n = allHoles().length; if (n > 1) { const all = btn('Opravit všechny (' + n + ') za ' + n * COST.holeRepair + ' ' + czk(), () => { say(repairAllHoles()); openPanel(null); refreshHud(); }); all.disabled = state.money < COST.holeRepair; p.appendChild(all); }
  if (autoOn()) p.appendChild(h('div', '<small>Automatické opravy jsou zapnuté, výmol zmizí do deseti dnů i sám.</small>', 'full'));
  p.appendChild(btn('Zavřít', () => openPanel(null)));
  p.style.display = 'flex';
}
// Výběr typu mostu po natažení přes vodu: každý typ s cenou; příliš dlouhý nebo drahý nejde vybrat.
function showBridge() {
  const p = el('brp'), bp = state.bridgePlan;
  p.replaceChildren();
  p.appendChild(h('div', '<b>' + (bp.rail ? 'Železniční most' : 'Most') + ' přes ' + fields(bp.len) + ' vody</b>' + (bp.ends.length ? '<br><small>v ceně je i ' + (bp.rail ? 'kolej' : 'silnice') + ' na ' + (bp.ends.length === 1 ? 'konci' : 'obou koncích') + '</small>' : '') + (bp.water.some(t => state.map[t.y][t.x] === 2) ? '<br><small>' + kindNote(bp.kind, bp.rail) + '</small>' : ''), 'full'));
  bp.options.forEach(o => {
    const br = bridgeType(o.id), row = h('div', '', 'orow');
    const len = br.max >= 99 ? 'libovolně dlouhý' : 'nejvýš ' + fields(br.max);
    const why = !o.fits ? ' · <b>sem je krátký</b>' : state.money < o.total ? ' · <b>nemáš dost peněz</b>' : '';
    row.appendChild(h('span', br.icon + ' <b>' + br.name + '</b> · ' + o.total + ' ' + czk() + '<br><small>' + len + ', ' + (br.speed < 1 ? (bp.rail ? 'vlaky jedou pomaleji' : 'auta jedou pomaleji') : 'plná rychlost') + why + '</small>'));
    const b = btn('Postavit', () => { say(buildBridge(bp, o.id)); openPanel(null); refreshHud(); }, 'ok');
    b.disabled = !o.fits || state.money < o.total;
    row.appendChild(b); p.appendChild(row);
  });
  p.appendChild(btn('Zrušit', () => { openPanel(null); sayHint(modeHelp()[bp.rail ? 'railBridge' : 'bridge']); }));
  p.style.display = 'flex';
}

// Po spuštění nové nebo načtené hry srovná celé rozhraní se stavem hry.
export function syncUI() {
  state.ghost = null; state.mode = null; state.sel = null;
  openPanel(null); menu = 'main'; buildBar();
  el('sp').textContent = SPEED_LABELS[state.speedIndex];
  refreshHud(); refreshButtons(); refreshPanels(); sayHint(IDLE_TEXT);
}

const isDepotBld = b => b === B.DEPOT || b === B.RDEPOT || b === B.HELIPORT || b === B.PORT || b === B.YARD || isAirport(b);
const years = n => n + (n === 1 ? ' rok' : n >= 2 && n <= 4 ? ' roky' : ' let');
// Stav auta jako barevný proužek a procenta (zelená, žlutá, červená).
function condBar(c) {
  const col = c >= 70 ? '#7ddc6f' : c >= SERVICE_AT ? '#f0d35a' : '#ff8d8d', w = Math.round(c * 0.6);
  return '<span style="display:inline-block;width:60px;height:8px;background:rgba(255,255,255,.15);border-radius:4px;vertical-align:middle">' +
    '<span style="display:block;width:' + w + 'px;height:8px;background:' + col + ';border-radius:4px"></span></span> <b>' + Math.round(c) + ' %</b>';
}
// Údaje o autě: rychlost, náklad, stáří, ujeto, provoz a výdělek (obnovuje se každou chvíli).
function truckDetails(k) {
  const r = runningOf(isEv(k)), age = truckAge(k), old = isOld(k);
  return [
    (isTrain(k) ? '🚂 <b>' + truckKmh(k) + ' km/h</b> · ' + wagText(wagCount(k)) + ' · naloženo ' + trainLoad(k) + '/' + capOf(k): isBus(k) ? (k.heli ? '🚁 <b>' : k.ship ? '⛴️ <b>' : k.air ? '✈️ <b>' : '🚌 <b>') + truckKmh(k) + ' km/h</b> · cestujících ' + (k.load || 0) + '/' + capOf(k) : (k.ship ? '🚢' : isMail(k) ? '✉️' : isPlanks(k) ? '🚛' : '🚚') + ' <b>' + truckKmh(k) + ' km/h</b> · náklad ' + (isMail(k) ? 'pošty ' : isPlanks(k) ? 'prken ' : '') + (k.load || 0) + '/' + capOf(k)) + (k.ship ? '' : ' · stav ' + condBar(k.cond ?? 100)),
    ...(isEv(k) ? [batLine(k)] : []), ...(fuelNote(k) ? [fuelNote(k)] : []),
    (old ? '⚠️ <b class="neg">' : '') + 'Stáří ' + years(age) + ' z ' + TRUCK_LIFE + (old ? ' – dosloužilé</b>' : '') + (k.ship ? '' : ' · poruch ' + (k.breaks || 0) +
      (k.air || k.heli ? '' : wearRule().wear ? ' · <small>servis sám pod ' + SERVICE_AT + ' % (' + COST.service + ' ' + czk() + ')</small>' : ' · <small>poruchy vypnuté</small>')),
    'Ujeto ' + Math.round(k.odo || 0) + ' polí · provoz ' + Math.round(r.truck * (k.air || k.heli || k.ship ? modelOf(k).run || 4 : (modelOf(k) || {}).run || 1)) + ' ' + czk() + '/měs.' + (r.perTile ? ' + ' + (Math.round(r.perTile * ((modelOf(k) || {}).tile || 1) * 10) / 10).toLocaleString('cs-CZ') + ' ' + czk() + '/pole' : '') + ' (tento měsíc ' + truckMonthCost(k) + ' ' + czk() + ')' + (!isTrain(k) && !k.air && !k.heli && weatherInfo().slow > 0 ? '<br>❄️ Sníh na silnici: o <b>' + weatherInfo().slow + ' %</b> pomaleji' : ''),
    (k.ship ? 'Vydělala' : isBus(k) || isTrain(k) ? 'Vydělal' : 'Vydělalo') + ' <b>' + (k.earned || 0) + ' ' + czk() + '</b> · provoz a servis celkem ' + (k.costs || 0) + ' ' + czk() + (k.m1 === undefined ? '' : ' · minulý měsíc <b' + (k.m1 < 0 ? ' class="neg"' : '') + '>' + (k.m1 > 0 ? '+' : '') + k.m1 + ' ' + czk() + '</b>') +
      (isPax(k) ? (k.ship ? '<br>Převezla ' : '<br>Převezl ') + (k.carried || 0) + (isMail(k) ? ' ks pošty' : ' lidí') + (k.lastTrip ? ' · poslední jízda: ' + k.lastTrip.n + (isMail(k) ? ' ks, ' : ' lidí, ') + k.lastTrip.days + ' d., ' + k.lastTrip.gain + ' ' + czk() + ' (' + k.lastTrip.pct + ' % ceny)' : '') : ''),
  ].join('<br>');
}
// Typ vozidla do nadpisu a seznamu, např. „ · Praga L“; auto z garáže ho má rovnou jako jméno.
const typeName = k => { const m = k.fun ? null : isTrain(k) ? locoOf(k) : modelOf(k); return m && m.name ? ' · <span class="vt">' + m.name + '</span>' : ''; };
// Autobus soupeře: jen čí je a kudy jezdí, řídit ho nejde.
function drawAlien(k) { const tp = el('tp'), i = busInfo(k); tp.classList.remove('trasa'); tp.replaceChildren(h('div', '<b>' + i.title + '</b>', 'full'), ...i.lines.map(t => h('div', t, 'full'))); shut(tp, () => openPanel(null)); tp.style.display = 'flex'; }
function showTruck(k) { keep(el('tp'), k.id + (ordersOpen(k) ? 't' : ''), () => drawTruck(k)); }
// To podstatné o vozidle jedním řádkem: náklad, stav, zisk; ostatní je pod ⓘ (truckDetails).
function truckCard(k) {
  const m = k.m1 === undefined ? (k.earned || 0) - (k.costs || 0) : k.m1, load = isTrain(k) ? trainLoad(k) : k.load || 0, icon = isTrain(k) ? '🚃' : isMail(k) ? '✉️' : isBus(k) ? '🧍' : cargoIcon(k.cargo);
  return '<div class="crow"><span class="chip">' + icon + ' <b>' + load + '/' + capOf(k) + '</b></span>' + (k.ship || k.air || k.heli ? '' : '<span class="chip" title="stav ' + Math.round(k.cond ?? 100) + ' %">🔧' + bar(k.cond ?? 100) + '</span>') + (isEv(k) ? '<span class="chip">🔋 <b>' + Math.round(k.bat * 100) + ' %</b></span>' : '') + '<span class="chip">💰 <b' + (m < 0 ? ' class="neg"' : '') + '>' + (m > 0 ? '+' : '') + m.toLocaleString('cs-CZ') + ' ' + czk() + '</b><small>' + (k.m1 === undefined ? '' : ' /měs.') + '</small></span></div>';
}
function drawTruck(k) {
  truckSig = sigOf(k); if (k.co) return drawAlien(k);
  const tp = el('tp'), list = ordersOpen(k); tp.replaceChildren(); resolveOrders(k); tp.classList.toggle('trasa', list);
  if (list) { drawOrders(tp, k); tp.style.display = 'flex'; el('ts').innerHTML = truckStatus(k); return; }
  winKey('t' + k.id); const show = infoOpen('win'), head = h('div', '', 'full stopn'); head.append(h('b', vehName(k) + '<small>' + typeName(k) + '</small>'), infoBtn(btn, 'win', () => showTruck(k))); tp.append(head, h('div', '<span id="ts"></span>', 'full'));
  const tc = h('div', truckCard(k), 'full card'); tc.id = 'tc'; tp.appendChild(tc);
  // trasa v kostce, celé okno je v ordersui.js
  const l = ordersOf(k), n = l.filter(o => !o.dep).length, warn = !isPax(k) && routeProblem(k), all = mates(k).length;
  if (warn) tp.appendChild(h('div', '⚠️ <b class="neg">' + warn + '</b>', 'full'));
  const stops = h('div', '', 'gostops'); if (n > 1) l.forEach((o, i) => { const now = k.out && !k.returning && (k.oi || 0) === i, b = btn((now ? '▶ ' : '') + (i + 1) + '. ' + (o.dep ? depName(k, o) : (stationById(o.id) || { name: '?' }).name), () => { say(skipTo(k, i)); showTruck(k); }, now ? 'on' : ''); b.setAttribute('aria-label', 'Jet hned na ' + (i + 1) + '. zastávku'); stops.appendChild(b); }); if (n > 1) tp.appendChild(stops);
  const acts = h('div', '', 'full vbar'); acts.appendChild(btn('📋 Trasa' + (all > 1 ? ' 🔗 ' + all : ''), () => { openOrders(k); showTruck(k); }, 'ok'));
  const det = h('div', truckDetails(k), 'full'); det.id = 'td'; if (!show) det.style.display = 'none'; tp.appendChild(det);
  if (k.job) { tp.appendChild(h('div', jobLine(k), 'full')); acts.appendChild(btn('📦 Zrušit zakázku', () => { dropJob(k); showTruck(k); })); }
  if (isTrain(k)) {   // vlak: vagóny se přidávají a odebírají jen v depu
    const ws = (k.wagons || []).map(w => (WAGONS.find(q => q.cargo === w.cargo) || WAGONS[0]).id);
    if (show) tp.appendChild(h('div', '<b>' + wagText(wagCount(k)) + '</b> · kapacita ' + capOf(k) + ' <small>(' + (maxWagons(k) < locoOf(k).power ? 'na nástupiště trasy se vejde ' + maxWagons(k) : 'lokomotiva utáhne ' + maxWagons(k)) + ')</small>', 'full'));
    if (show || !k.out) tp.appendChild(consistStrip(ws, locoOf(k).id, i => { say(removeWagon(k, i)); refreshHud(); showTruck(k); }));
    const addRow = h('div', '', 'orow');
    wagonsOn().forEach(w => { const b = btn('➕ ' + w.icon, () => { say(addWagon(k, w.id)); refreshHud(); showTruck(k); }); b.title = w.name; b.disabled = k.out || wagCount(k) >= Math.min(maxWagons(k), locoOf(k).power); addRow.appendChild(b); });
    if (!k.out) tp.appendChild(addRow);
    if (k.out && show) tp.appendChild(h('div', '<small>Vagóny jdou přidat nebo odebrat jen ve vlaku stojícím v depu. ' + (trainStatus(k) || '') + '</small>', 'full'));
  }
  if (isPax(k)) {   // autobus nebo osobní vlak: kontrola trasy a jízdné
    const bad = busRouteProblem(k), a = curStop(k), b = nextStop(k);
    const dist = a && b ? Math.abs(a.x - b.x) + Math.abs(a.y - b.y) : 0;
    if (bad || show) tp.appendChild(h('div', bad ? '⚠️ <b class="neg">' + bad + '</b>' :
      '<small>Vzdálenost ' + dist + ' polí · ' + (isMail(k) ? 'platba' : 'jízdné') + ' až ' + Math.round(k.air || k.heli ? airFare(k, dist) : isMail(k) ? RATE.mailBase + RATE.mailTile * dist : a && b && cityBus(k) && stationTown(a) === stationTown(b) ? cityFare(dist) : RATE.paxBase + RATE.paxTile * dist) + ' ' + czk() + ' za ' + (isMail(k) ? 'kus pošty' : 'člověka') + (a && b && cityBus(k) && stationTown(a) === stationTown(b) ? ' po městě' : '') + ' (při pomalé jízdě méně)</small>', 'full'));
  }
  if (k.swap) acts.appendChild(btn('♻️ Zrušit výměnu', () => { cancelSwap(k); showTruck(k); }));
  else if (swapModel(k) && !swapFix(k)) { const m = swapModel(k), p = swapPrice(k), b = btn('♻️ Vyměnit za ' + m.name + ' (' + p + ' ' + czk() + ')', () => { const out = k.out; say(orderSwap(k) ? out ? vehName(k) + ' jede do depa na výměnu.' : vehName(k) + ' je teď <b>' + m.name + '</b>.' : 'Výměna se nepovedla, chybí peníze.'); refreshHud(); showTruck(k); }); b.disabled = state.money < p; acts.appendChild(b); }
  // vlaječka: zelená = jede podle trasy, červená = stojí v depu (jedoucí auto se pošle zpět)
  const ride = k.out && page.ride(k); if (ride) acts.appendChild(btn(ride[0], () => { ride[1](); if (state.truckSel === k) showTruck(k); }));   // 2D: pohled z kabiny, 3D: sledování kamerou
  const cab = k.out && page.cab && page.cab(k); if (cab) acts.appendChild(btn(cab[0], cab[1], 'ok')); const jobs = page.jobs && page.jobs(k); if (jobs) acts.appendChild(btn(jobs[0], jobs[1]));
  if (k.out && parkedOut(k)) acts.appendChild(btn('👤 Zavolat řidiče', () => { const t = callDriver(k); if (t) say(t); showTruck(k); }, 'ok'));   // hráč ho nechal stát a odešel (walk.js)
  if (k.out && backLost(k)) acts.appendChild(btn('🛻 Odtáhnout do depa (' + COST.service + ' ' + czk() + ')', () => { say(towHome(k)); refreshHud(); showTruck(k); }, 'ok'));   // nepojízdné, nebo mimo silnici bez cesty (drive.js)
  if (k.out && !k.dead && !k.sink) {
    acts.appendChild(btn(k.ship ? (k.returning ? '🔴 Vrací se domů' : '🔴 Domů') : k.returning ? '🔴 Vrací se do depa' : '🔴 Do depa', () => { say(recallTruck(k)); showTruck(k); }));
    if (!k.returning && !k.service && (k.cond ?? 100) < 100) acts.appendChild(btn('🔧 Do servisu', () => { say(sendToService(k)); showTruck(k); }));
    if (isEv(k) && !k.returning && !k.service && k.bat < 0.95) acts.appendChild(btn('🔌 Nabít v depu', () => { say(sendToCharge(k)); showTruck(k); }));
  }
  else if (!k.out) {
    if (k.recharge) acts.appendChild(btn('🔴 Po nabití nechat v depu', () => { k.recharge = false; showTruck(k); }));
    acts.appendChild(btn('🟢 Poslat na cestu', () => { say(dispatchTruck(k)); showTruck(k); }, 'ok'));
    acts.appendChild(btn((isTrain(k) ? 'Prodat vlak (+' : k.heli ? 'Prodat vrtulník (+' : k.ship ? 'Prodat loď (+' : isBus(k) ? 'Prodat autobus (+' : 'Prodat auto (+') + sellPrice(k) + ' ' + czk() + ')', () => { say(sellTruck(k)); state.truckSel = null; refreshHud(); refreshPanels(); }));
  }
  tp.appendChild(acts); cloneRow(k, tp, () => { refreshHud(); showTruck(k); }, acts);
  shut(tp, () => { state.truckSel = null; state.redraw = true; refreshPanels(); });
  tp.style.display = 'flex'; el('ts').innerHTML = truckStatus(k);
}

// Přehled všech vozidel (jako seznam vozidel v OpenTTD): filtr podle druhu, řazení, stav, stáří a zisk; „Najít“ přesune mapu k vozidlu.
export const extraTab = {};   // záložka navíc ve 3D světě { key, name, draw(p) } (lab/world3d/menu3.js)
let fleetFilter = 'all', fleetSort = 'id', fleetAt = 0, fleetView = 'cars';
const FLEET_KINDS = { all: ['Vše', () => true], truck: ['🚚 Nákladní', k => !k.ship && !isTrain(k) && !isBus(k) && !isMail(k)], bus: ['🚌 Autobusy', k => isBus(k) && !k.heli && !k.ship], heli: ['🚁 Vrtulníky', k => !!k.heli], ship: ['🚢 Lodě', k => !!k.ship], mail: ['✉️ Pošta', isMail], train: ['🚂 Vlaky', isTrain] };
const vehIcon = k => k.heli ? '🚁' : k.air ? '✈️' : k.ship ? '🚢' : isTrain(k) ? '🚂' : isBus(k) ? '🚌' : isMail(k) ? '✉️' : isPlanks(k) ? '🚛' : '🚚';
const profitOf = k => (k.earned || 0) - (k.costs || 0);
function viewTabs(p) {
  const t = h('div', '', 'tabs');
  [['cars', '🚚 Vozidla'], ['money', '💶 Finance'], ['firm', '🏢 Firma a sídlo'], ['rivals', '⚔️ Konkurence'], ...(extraTab.key ? [[extraTab.key, extraTab.name]] : [])].forEach(([key, name]) => { const b = btn(name, () => { fleetView = key; closeFirmEdit(); showFleet(); }); if (key === fleetView) b.className = 'on'; t.appendChild(b); });
  p.appendChild(t);
}
// Výhled nad účetní knihou: co se zaplatí příští měsíc a za co, jak dlouho vydrží peníze, která vozidla prodělávají (outlook.js).
function showOutlook(p) {
  const bill = monthBill(), sum = billSum(bill), t = trend(), n = monthsLeft(), bad = losers(), box = h('div', '', 'full'); box.id = 'outlook';
  const word = t === null ? 'Jak si firma vede, se ukáže po prvním celém měsíci.' : t >= 0 ? '📈 Provoz měsíčně <b>vydělává ' + t + ' ' + czk() + '</b> (průměr, bez nákupů a staveb).' : '📉 <span class="neg">Provoz měsíčně <b>prodělává ' + -t + ' ' + czk() + '</b></span> (průměr, bez nákupů a staveb).' + (n === null ? '' : n < 1 ? ' <b class="neg">Peníze dojdou už příští měsíc.</b>' : n < 24 ? ' Peníze vydrží asi <b' + (n < 4 ? ' class="neg"' : '') + '>' + n + (n === 1 ? ' měsíc' : n < 5 ? ' měsíce' : ' měsíců') + '</b>.' : '');
  box.innerHTML = word + '<table class="ft" style="margin-top:6px"><tr class="sec"><td colspan="3">Příští měsíc zaplatíš asi</td></tr>' + bill.map(q => '<tr><td>' + q[0] + '</td><td>' + q[1] + '</td><td>' + (q[2] ? q[2] + ' ' + czk() : 'zdarma') + '</td></tr>').join('') + '<tr class="sum big"><td><b>Celkem</b></td><td></td><td><b>' + sum + ' ' + czk() + '</b></td></tr></table><small>Opravy v depu a pokuty se platí zvlášť. Výši provozních nákladů změníš v Nastavení (teď ' + running().name + ').</small>';
  p.appendChild(box); if (!bad.length) return;
  p.appendChild(h('div', '<b class="neg">Prodělávají vozidla: ' + bad.length + '</b> <small>(průměr za poslední měsíce)</small>', 'full')); const l = h('div', '', 'fl');
  bad.slice(0, 5).forEach(k => { const row = h('div', '', 'fr'); row.appendChild(h('span', '<b>' + vehIcon(k) + ' ' + vehName(k) + '</b> <b class="neg">' + vehAvg(k) + ' ' + czk() + ' měsíčně</b><br><small>' + whyLoss(k) + '</small>', 'fi')); row.appendChild(btn('Nastavit', () => openPanel('truck', k))); l.appendChild(row); }); p.appendChild(l);
}
// Finance (jako v OpenTTD): příjmy podle druhu nákladu, výdaje podle druhu; sloupce = běžný a dva uzavřené měsíce a celkem od začátku.
let moneyYears = false;
function showMoney(p) {
  showOutlook(p); const pickT = h('div', '', 'tabs'); [[false, 'Po měsících'], [true, 'Po rocích']].forEach(([v, name]) => { const b = btn(name, () => { moneyYears = v; showFleet(); }); if (v === moneyYears) b.className = 'on'; pickT.appendChild(b); }); p.appendChild(pickT);
  const f = state.fin || { cur: {}, hist: [], total: {} }, cols = [...(moneyYears ? lastYears().map(q => [q.y, q.rec]) : [['Tento měs.', f.cur], ['Minulý', f.hist[0] || {}], ['Před 2', f.hist[1] || {}]]), ['Celkem', f.total]];
  const num = v => v ? (v > 0 ? '+' : '−') + Math.abs(Math.round(v)).toLocaleString('cs-CZ').replace(/\s/g, '\u202f') : '–';
  const row = (name, vals, cls) => '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + name + '</td>' + vals.map(v => '<td class="' + (v < 0 ? 'neg' : '') + '">' + num(v) + '</td>').join('') + '</tr>';
  const era = eraOfDay(state.day); let t = '<div class="era"><b>' + (state.startYear + Math.floor(state.day / 360)) + ' – ' + era.name + '</b><br><small>' + era.tone + '</small></div><table class="ft"><tr><th></th>' + cols.map(c => '<th>' + c[0] + '</th>').join('') + '</tr>';
  t += '<tr class="sec"><td colspan="5">Příjmy</td></tr>';
  FIN_INCOME.forEach(([k, n]) => { if (cols.some(c => c[1][k])) t += row(n, cols.map(c => c[1][k] || 0)); });
  t += row('<b>Příjmy celkem</b>', cols.map(c => sumOf(c[1], FIN_INCOME)), 'sum');
  t += '<tr class="sec"><td colspan="5">Výdaje</td></tr>';
  FIN_EXPENSE.forEach(([k, n]) => { if (cols.some(c => c[1][k])) t += row(n, cols.map(c => c[1][k] || 0)); (DETAIL[k] || []).forEach(([q, m]) => { if (cols.some(c => c[1][q])) t += row(m, cols.map(c => c[1][q] || 0), 'sub'); }); });
  t += row('<b>Výdaje celkem</b>', cols.map(c => sumOf(c[1], FIN_EXPENSE)), 'sum');
  t += row('<b>Zisk</b>', cols.map(c => sumOf(c[1], FIN_INCOME) + sumOf(c[1], FIN_EXPENSE)), 'sum big') + '</table><table class="ft"><tr class="sec"><td colspan="2">Účet</td></tr><tr><td>Peníze v bance</td><td' + (state.money < 0 ? ' class="neg"' : '') + '>' + Math.round(state.money).toLocaleString('cs-CZ') + ' ' + czk() + '</td></tr><tr><td>Půjčka</td><td>' + state.loan.toLocaleString('cs-CZ') + ' ' + czk() + '</td></tr><tr><td>Půjčit si ještě můžeš</td><td>' + Math.max(0, LOAN.max - state.loan).toLocaleString('cs-CZ') + ' ' + czk() + '</td></tr></table>';
  const w = playerParts(), worth = playerValue();   // stejný výpočet jako u konkurence (rivals.js)
  p.appendChild(h('div', t, 'full'));
  p.appendChild(h('div', '<small>Peníze ' + w.money + ' ' + czk() + ' − dluh ' + w.loan + ' ' + czk() + ' + vozidla (prodejní cena) ' + w.cars + ' ' + czk() + ' + stavby (30 % ceny) ' + w.infra + ' ' + czk() + ' + zisk za tři roky ' + w.good + ' ' + czk() + (w.stakes ? ' + podíly v konkurenci ' + w.stakes + ' ' + czk() : '') + '</small><br><b>Hodnota firmy: <span class="' + (worth < 0 ? 'neg' : '') + '">' + worth + ' ' + czk() + '</span></b>', 'full'));
}
const closeFleet = () => { openPanel(null); refreshButtons(); };
// Hromadná výměna starých vozidel (swap.js): nejdřív tlačítko s počtem, po klepnutí rozpis a potvrzení.
let swapOpen = false;
function swapBox(sw, list) {
  const n = sw.can.length, box = h('div', '', 'full'), row = h('div', '', 'orow'); box.id = 'swapbox';
  if (sw.due) { box.appendChild(h('small', '♻️ Na výměnu jede do depa: <b>' + sw.due + '</b>')); row.appendChild(btn('Zrušit objednané výměny', () => { list.forEach(cancelSwap); showFleet(); })); }
  if (sw.all.length && !swapOpen) row.appendChild(btn('♻️ Vyměnit stará za nová (' + sw.all.length + ')', () => { swapOpen = true; showFleet(); }));
  if (sw.all.length && swapOpen) {
    const by = new Map(); sw.can.forEach(k => { const key = oldModel(k).name + ' → <b>' + swapModel(k).name + '</b>', q = by.get(key) || [0, 0]; q[0]++; q[1] += swapPrice(k); by.set(key, q); });
    box.appendChild(h('div', (n ? [...by].map(([t, [c, p]]) => c + '× ' + t + ' <small>(' + p + ' ' + czk() + ')</small>').join('<br>') : '<b class="neg">Na výměnu teď nemáš peníze.</b>') + '<br><small>Cena je po odečtení toho, co dostaneš za staré. ' + (n && n < sw.all.length ? 'Peníze stačí na ' + n + ' z ' + sw.all.length + ', začne se nejstaršími. ' : '') + 'Každé vozidlo si zajede do depa a pak pokračuje ve své trase.</small>'));
    if (n) { const b = btn('Vyměnit ' + n + ' za ' + sw.cost + ' ' + czk(), () => { let done = 0, go = 0; sw.can.forEach(k => { const out = k.out; if (orderSwap(k)) out ? go++ : done++; }); swapOpen = false; say('♻️ ' + (done ? 'Vyměněno v depu: ' + done + '. ' : '') + (go ? 'Do depa na výměnu jede: ' + go + '.' : '')); refreshHud(); showFleet(); }); b.className = 'ok'; row.appendChild(b); }
    row.appendChild(btn('Zpět', () => { swapOpen = false; showFleet(); }));
  }
  box.appendChild(row); return box;
}
function showFleet() { keep(el('fp'), fleetView + fleetFilter, drawFleet); }
function drawFleet() {
  const p = el('fp'); fleetAt = Date.now();
  p.replaceChildren(); viewTabs(p);
  if (fleetView === 'firm') { showFirm(p, firmUi(showFleet, () => { const q = state.firm.hq; openPanel('info', q); page.show(q.x + 0.5, q.y + 0.5); state.redraw = true; })); p.appendChild(btn('Zavřít', closeFleet)); p.style.display = 'flex'; return; }
  if (fleetView === 'rivals') { showRivals(p, { h, btn, say, refresh: () => { refreshHud(); showFleet(); }, show: q => { openPanel('info', q); page.show(q.x + 1, q.y + 1); state.redraw = true; } }); p.appendChild(btn('Zavřít', closeFleet)); p.style.display = 'flex'; return; }
  if (extraTab.key && fleetView === extraTab.key) { extraTab.draw(p); p.appendChild(btn('Zavřít', closeFleet)); p.style.display = 'flex'; return; }
  if (fleetView === 'money') { showMoney(p); p.appendChild(btn('Zavřít', closeFleet)); p.style.display = 'flex'; return; }
  const all = state.trucks.filter(k => !k.fun && !k.co), list = all.filter(FLEET_KINDS[fleetFilter][1]);
  list.sort(fleetSort === 'month' ? (a, b) => (a.m1 ?? 0) - (b.m1 ?? 0) : fleetSort === 'profit' ? (a, b) => profitOf(b) - profitOf(a) : fleetSort === 'age' ? (a, b) => (a.built || 0) - (b.built || 0) : (a, b) => a.id - b.id);
  const total = all.reduce((s, k) => s + profitOf(k), 0), run = all.filter(k => k.out).length, old = all.filter(isOld).length;
  p.appendChild(h('div', '<b>🚚 Vozidla ' + all.length + '</b> <small>(na cestě ' + run + (old ? ', dosloužilých ' + old : '') + ')</small><br><small>Zisk všech celkem: <b' + (total < 0 ? ' class="neg"' : '') + '>' + total + ' ' + czk() + '</b> (výdělky − provoz a opravy)</small>', 'full'));
  const tabs = h('div', '', 'tabs');
  Object.keys(FLEET_KINDS).forEach(key => { const n = all.filter(FLEET_KINDS[key][1]).length; if (key !== 'all' && !n) return; const b = btn(FLEET_KINDS[key][0] + ' ' + n, () => { fleetFilter = key; showFleet(); }); if (key === fleetFilter) b.className = 'on'; tabs.appendChild(b); });
  p.appendChild(tabs);
  const sorts = h('div', '', 'tabs'); sorts.appendChild(h('small', 'Řadit: '));
  [['id', 'číslo'], ['month', 'minulý měsíc'], ['profit', 'zisk celkem'], ['age', 'stáří']].forEach(([key, name]) => { const b = btn(name, () => { fleetSort = key; showFleet(); }); if (key === fleetSort) b.className = 'on'; sorts.appendChild(b); });
  p.appendChild(sorts);
  const sw = swapPlan(list); if (sw.all.length || sw.due) p.appendChild(swapBox(sw, list));
  const box = h('div', '', 'fl');
  if (!list.length) box.appendChild(h('small', all.length ? 'V tomto filtru nic není.' : 'Zatím nemáš žádné vozidlo. Kup ho v depu.'));
  list.forEach(k => {
    const pr = profitOf(k), row = h('div', '', 'fr');
    row.appendChild(h('span', '<b>' + vehIcon(k) + ' ' + vehName(k) + '</b>' + typeName(k) + ' ' + (k.out ? '🟢' : '🔴') + (k.broken > 0 ? ' 🔧' : '') + (isOld(k) ? ' ⚠️' : '') + '<br><small>' + truckStatus(k).replace(/<button.*?<\/button>|<[^>]+>/g, '') + '</small><small>stáří ' + years(truckAge(k)) + ' · zisk <b' + (pr < 0 ? ' class="neg"' : '') + '>' + pr + ' ' + czk() + '</b>' + (k.m1 === undefined ? '' : ', minulý měsíc <b' + (k.m1 < 0 ? ' class="neg"' : '') + '>' + k.m1 + ' ' + czk() + '</b>') + '</small>', 'fi'));
    if (k.out) row.appendChild(btn('Najít', () => { page.find(k.x, k.y); state.redraw = true; openPanel('truck', k); }));
    row.appendChild(btn('Nastavit', () => openPanel('truck', k)));
    box.appendChild(row);
  });
  p.appendChild(box);
  p.appendChild(btn('Zavřít', closeFleet));
  p.style.display = 'flex';
}
function showLoan() {
  const lp = el('lp');
  lp.innerHTML = '<div style="width:100%;margin-bottom:6px">Dluh: <b>' + state.loan + ' ' + czk() + '</b> · úrok ' + Math.round(monthRate() * 1000) / 10 + ' % měsíčně' +
    (state.loan ? ' (≈ ' + monthlyInterest() + ' ' + czk() + ')' : '') + '<br>Limit půjčky: ' + LOAN.max + ' ' + czk() + ' · obtížnost ' + level().name + ' (bankrot po ' + level().red + ' měsících v mínusu)' +
    '<br><small>Provoz (' + running().name + ', změníš v Nastavení): auta ' + myTrucks().reduce((a, k) => a + truckMonthCost(k), 0) + ' ' + czk() + ', silnice ' + roadMonthCost() + ' ' + czk() + ', přístavy ' + portsMonthCost() + ' ' + czk() + ' a letiště ' + airportsMonthCost() + ' ' + czk() + ' tento měsíc' +
    (state.lastCosts ? '; minulý měsíc auta ' + state.lastCosts.trucks + ' ' + czk() + ', silnice ' + state.lastCosts.roads + ' ' + czk() + (state.lastCosts.airports ? ', letiště ' + state.lastCosts.airports + ' ' + czk() : '') : '') + '<br>Ceny: ' + (econ.factor >= 1.005 ? '+' + Math.round((econ.factor - 1) * 100) + ' % oproti roku ' + START_YEAR : 'jako v roce ' + START_YEAR) + ' (inflaci změníš v Nastavení)</small></div>' +
    '<button id="lb">Půjčit ' + LOAN.step + '</button><button id="lr">Splatit ' + LOAN.step + '</button><button id="lc">Zavřít</button>';
  el('lb').onclick = () => { const msg = borrow(); if (msg) say(msg); refreshHud(); showLoan(); };
  el('lr').onclick = () => { repay(); refreshHud(); showLoan(); };
  el('lc').onclick = () => { lp.style.display = 'none'; };
}

export function initUI(p) {
  page = { ...page, ...p };
  initDepotUI({ h, btn, el, say, refresh: () => { refreshHud(); showInfo(); }, openTruck: (k, trasa) => { if (trasa) openOrders(k); openPanel('truck', k); } }); initOrdersUI({ h, btn, say, page, show: showTruck, open: k => openPanel('truck', k), close: () => openPanel(null) });
  buildBar();
  // panel náhledu: šipky (po směru os izometrické mapy) + potvrdit/zrušit
  const gp = el('gp');
  [['↖', -1, 0], ['↗', 0, -1], ['↙', 0, 1], ['↘', 1, 0]].forEach(([sym, dx, dy]) => gp.appendChild(btn(sym, () => say(moveGhost(dx, dy)), 'arrow')));
  rotBtn = btn('↻ Otočit', () => say(rotateGhost()), 'wide');
  gp.appendChild(rotBtn);
  confirmBtn = btn('Potvrdit', () => { say(confirmGhost()); refreshButtons(); refreshPanels(); }, 'wide ok');
  gp.appendChild(confirmBtn);
  gp.appendChild(btn('Zrušit', () => { cancelGhost(); refreshButtons(); refreshPanels(); sayHint(IDLE_TEXT); }, 'wide'));

  new ResizeObserver(() => document.documentElement.style.setProperty('--ih', el('i').offsetHeight + 'px')).observe(el('i'));   // panely vlevo končí nad hláškou, aby nezakryla jejich tlačítka
  el('sp').addEventListener('click', () => { cycleSpeed(); el('sp').textContent = SPEED_LABELS[state.speedIndex]; });
  el('m').addEventListener('click', () => {
    const lp = el('lp');
    if (lp.style.display === 'flex') lp.style.display = 'none'; else { openPanel('loan'); lp.style.display = 'flex'; showLoan(); }
  });
  refreshHud();
}
