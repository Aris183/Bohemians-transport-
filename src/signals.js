// Typy semaforů: názvy a popisy pro výběrový panel a základní pravidla směru. Jak semafory zastavují vlaky, je v traffic.js.
// Semafor v uloženém stavu: { x, y, type, dir }. dir = 1 / −1 je směr šipky (po ose k vyšším / nižším souřadnicím), bez dir platí semafor pro oba směry.
export const SIGNAL_TYPES = [
  { id: 'block', name: 'Blokový', short: 'základní',
    what: 'Dělí trať na <b>úseky</b> (od semaforu k semaforu). Do úseku pustí vždy jen <b>jeden vlak</b>.',
    red: 'v úseku za ním je jiný vlak, třeba jen poslední vagón.',
    where: 'na kolej mezi výhybkami, obvykle v odstupu aspoň délky vlaku. Na jednokolejce před nádraží a výhybnu, na dlouhé trati každých 8–15 polí.',
    example: 'Dva vlaky jedou za sebou. První minul semafor, ten zčervená a druhý čeká, dokud první neodjede za další semafor.' },
  { id: 'entry', name: 'Vjezdový', short: 'před rozvětvení',
    what: 'Hlídá <b>místo, kde se trať větví</b>. Dívá se dopředu na výjezdové semafory úseku za sebou a pustí vlak, jen když má kam pokračovat.',
    red: 'je v úseku za ním vlak, nebo svítí červeně <b>všechny</b> výjezdové semafory toho úseku. Bez výjezdových semaforů se chová jako blokový.',
    where: 'před první výhybku nádraží nebo odstavných kolejí. Na každou kolej za výhybkou patří výjezdový semafor.',
    example: 'Za výhybkou jsou tři koleje. Dvě jsou plné, třetí volná: vjezdový svítí zeleně a vlak si vybere tu volnou. Když se zaplní i ta, čeká před výhybkou a nezacpe ji.' },
  { id: 'exit', name: 'Výjezdový', short: 'na každou kolej',
    what: 'Sám pracuje jako blokový, ale navíc <b>hlásí vjezdovému semaforu</b>, jestli je jeho kolej volná.',
    red: 'je v úseku za ním jiný vlak.',
    where: 'za výhybku na začátek <b>každé</b> koleje, do které se dá odbočit. Vždy ve dvojici s vjezdovým před výhybkou.',
    example: 'Vjezdový → výhybka → na každé koleji jeden výjezdový → kolej, kde vlak zastaví.' },
  { id: 'combo', name: 'Kombinovaný', short: 'vjezd i výjezd',
    what: 'Je <b>výjezdový i vjezdový zároveň</b>. Hodí se, když se trať větví dvakrát po sobě: předává zprávu od zadních kolejí až k prvnímu semaforu.',
    red: 'je v úseku za ním vlak, nebo svítí červeně všechny další výjezdové (či kombinované) semafory za ním.',
    where: 'mezi dvě rozvětvení: vjezdový → výhybka → kombinovaný → další výhybka → výjezdové.',
    example: 'Velké nádraží: první výhybka dělí vlaky doleva a doprava, na obou větvích stojí kombinovaný a za ním další koleje s výjezdovými.' },
  { id: 'path', name: 'Cestový', short: 'víc vlaků naráz',
    what: 'Vlak si u něj <b>zamluví cestu</b> přes výhybky až k dalšímu semaforu nebo do nádraží. V jednom úseku tak může být <b>víc vlaků</b>, když se jejich cesty nekříží. Z druhé strany ho vlaky volně projíždějí.',
    red: 'svítí <b>skoro pořád</b>, i když je volno. Zezelená, až když si přijíždějící vlak cestu zamluví.',
    where: 'před výhybky nádraží s více kolejemi a před křižovatky. Ne hned za výhybku: vlak, který tam čeká, by ji zablokoval. Šipka ukazuje směr, pro který platí.',
    example: 'Nádraží se třemi kolejemi: jeden vlak stojí na první, druhý přijíždí na třetí a nemusí čekat. S blokovým semaforem by čekal.' },
  { id: 'path1', name: 'Cestový jednosměrný', short: 'jen po šipce',
    what: 'Stejný jako cestový, ale z druhé strany ho <b>nikdo neprojede</b>. Vlaky si hledají jinou cestu.',
    red: 'jako cestový: skoro pořád, zezelená až pro vlak se zamluvenou cestou. V protisměru je zavřeno vždy.',
    where: 'na dvoukolejku, kde má každá kolej svůj směr, a na okruhy.',
    example: 'Horní kolej se šipkou doprava, dolní se šipkou doleva: protijedoucí vlaky se nikdy nepotkají.' },
];
export const signalType = id => SIGNAL_TYPES.find(t => t.id === id) || SIGNAL_TYPES[0];
export const isPathSignal = s => s.type === 'path' || s.type === 'path1';
export const isEntry = s => s.type === 'entry' || s.type === 'combo';   // dívá se na výjezdové semafory za sebou
export const isExit = s => s.type === 'exit' || s.type === 'combo';     // vjezdové semafory se dívají na něj
// Platí semafor pro vlak, který jede směrem mv (1 / −1 po ose koleje)?
export const controls = (s, mv) => !s.dir || s.dir === mv;
// Je to protisměr jednosměrného semaforu? (Cestový semafor se z druhé strany projíždí volně.)
export const wrongWay = (s, mv) => !!s.dir && s.dir !== mv && s.type !== 'path';
