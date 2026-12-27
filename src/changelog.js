// Seznam změn ve hře (zobrazí se v Nastavení → Co je nového). Nejnovější nahoře.
// Při každé větší změně sem přidej nový záznam: { v: 'číslo verze', d: 'datum (nepovinné)', name: 'název', items: ['…', …] }.
// Číslo verze = 0.číslo posledního pull requestu; datum vyplňuj u nových záznamů.
export const CHANGELOG = [
  { v: '0.246', d: '27. 12. 2026', name: 'Okna bez tmavých obdélníků', items: [
    'V rozsvícených oknech a výlohách už v noci nejsou <b>tmavé obdélníky</b>. Svítí celé sklo.',
    'Dveře a brány domů, kostelů a zámků už nevedou přes okna. Nad vchodem do gotického kostela je kamenný oblouk.',
    'Ozdobné pilíře na některých domech a zámcích stojí mezi okny, ne přes ně.',
  ] },
  { v: '0.245', d: '27. 12. 2026', name: 'Mola u přehrad', items: [
    'U každé hotové hráze je dřevěné <b>molo</b>, jedno nahoře u nádrže a jedno dole pod hrází.',
    'Když jsi poblíž, třeba na koruně, zavolej loďku tlačítkem <b>🚗</b>. Čeká u bližšího mola a šipka tě k ní dovede.',
  ] },
  { v: '0.244', d: '27. 12. 2026', name: 'Plavání a loďka', items: [
    'Panáček umí <b>plavat</b>. Vejdi do vody z kteréhokoli břehu, na druhé straně zase vylezeš.',
    'V garáži v sídle firmy jde koupit <b>dřevěná loďka na vesla</b> a <b>motorový člun</b>.',
    'Když stojíš u vody nebo plaveš, klepni na <b>🚗</b> a vyber loďku. Připluje k tobě, nastoupíš a řídíš ji podobně jako auto.',
    'Jezdit se dá po řekách, jezerech i po přehradě nad hrází a pod ní. Přes hráz loďka neprojde, na druhé straně si ji zavolej znovu.',
  ] },
  { v: '0.243', d: '27. 12. 2026', name: 'Silnice přes přehradu', items: [
    'Po koruně každé hotové <b>hráze</b> vede silnice. Stačí na ni na obou koncích navázat vlastní silnicí a auta i autobusy jezdí na druhý břeh.',
    'Silnice po hrázi nic nestojí a zbourat nejde. Do stran je zábradlí, takže z ní nespadneš.',
    'V Testovacím světě jezdí auto přes hráz a most pod ní pořád dokola.',
  ] },
  { v: '0.242', d: '27. 12. 2026', name: 'Opravdové přehrady', items: [
    'Přehrady na <b>skutečných mapách</b> mají vysokou betonovou <b>hráz</b> s přelivy, padající vodou a cestou na koruně. Hladina nad ní je o 1 až 3 úrovně výš než řeka pod ní.',
    'Slapy, Orlík a Lipno na sebe navazují jako schody, Vltava nad každou z nich teče výš.',
    'Než se přehrada postaví, jsou na jejím místě <b>peřeje</b>. Dva roky před dokončením začne růst zeď a pak se údolí napustí.',
    'Lodě přes hráz ani peřeje neproplují. Stavět se na nich nedá.',
    'Platí pro nově založené mapy, rozehrané hry se nezmění. Ukázka hráze je i v Testovacím světě.',
  ] },
  { v: '0.241b', d: '27. 12. 2026', name: 'Zatáčky na sebe navazují', items: [
    '<b>Opraveno:</b> dvě silniční zatáčky blízko sebe na sebe nenavazovaly a auto mezi nimi poskočilo. Esíčko, schody i otočka teď vedou jedním plynulým tahem.',
  ] },
  { v: '0.241', d: '27. 12. 2026', name: 'Velké Československo 2048 × 1024', items: [
    'V <b>Nové hře → Skutečná mapa</b> přibylo <b>Československo velké</b> (2048 × 1024 polí): stejná krajina s dvojnásobnými vzdálenostmi, takže města mají kam růst.',
    'Terén, řeky a přehrady jsou spočítané znovu a podrobněji, hory sahají výš.',
    'Hodí se na <b>počítač</b>. Na telefonu může být pomalé, nebo se nemusí vejít do paměti.',
    'Terén jde zvednout až do výšky 15 (dřív 10).',
  ] },
  { v: '0.240', d: '27. 12. 2026', name: 'Řeky níž než krajina', items: [
    'Na nových mapách leží řeky a jezera vždy <b>aspoň o úroveň níž</b> než krajina kolem a mají svažité břehy. Domy a ulice hned u vody drží kamenné <b>nábřeží</b>.',
    '<b>Mosty</b> vedou z roviny na rovinu přes celý břeh, cesta už neklesá k vodě. Les v trase mostu se vykácí sám.',
    '<b>Přístav</b> si kousek břehu srovná k hladině sám, cena je v náhledu.',
    '<b>Rozšířit vodu</b> se zakousne i do vyššího břehu. Rozehrané hry se nemění.',
  ] },
  { v: '0.239', d: '27. 12. 2026', name: 'Jednosměrné a čtyřproudové silnice', items: [
    'Nový nástroj <b>Silnice → Jeden směr</b>: táhni ve směru jízdy, po trávě i po hotové silnici. Oba pruhy pak vedou tudy.',
    'Druhou natáhni <b>hned vedle zpátky</b> a spojí se ve čtyřproudovou silnici se svodidly.',
    'Rychlejší auta na ní předjíždějí i v hustém provozu, protože nečekají na protisměr.',
    'Klepnutím stejným nástrojem je úsek zase obousměrný.',
  ] },
  { v: '0.238', d: '27. 12. 2026', name: 'Chodníky v centru měst', items: [
    'Ulice s <b>hustou zástavbou</b> mají chodníky s obrubníkem. Jak město roste a zastavuje se, chodníky samy přibývají.',
    'Okraj města a vesnice zůstávají se silnicí a trávou.',
  ] },
  { v: '0.237', d: '27. 12. 2026', name: 'Provoz v zatáčce, stopy a mosty', items: [
    'Když sám řídíš auto a držíš se <b>svého pruhu</b>, protijedoucí před tebou v zatáčce už <b>nezastaví</b>. Zastaví, jen když mu stojíš v cestě.',
    '<b>Stopy pneumatik</b> po smyku zůstanou i na ploše zastávky a na mostě.',
    'Silnice na mostě je <b>stejně široká</b> jako před ním, krajnice i čáry na sebe navazují.',
  ] },
  { v: '0.236', d: '27. 12. 2026', name: 'Potvrzení bourání a dlouhých tahů', items: [
    'Hra se <b>před každým bouráním zeptá</b>. Ukáže, co zmizí a kolik to stojí, u zastávky i kolik na ni jezdí vozidel.',
    'U silnic a kolejí od <b>10 polí</b> se zeptá taky a ukáže cenu i kolik ti zbude. Kratší úseky postaví rovnou.',
    'Dokud nepotvrdíš, nic se nestane. Mapu můžeš mezitím posouvat, ✕ všechno zruší.',
  ] },
  { v: '0.235', d: '27. 12. 2026', name: 'Města dál od sebe', items: [
    'Na nových náhodných mapách <b>od 256 × 256</b> jsou města rozestoupená po celé mapě, takže mají kam růst a hned se nespojí. Na největších mapách je jich o něco méně.',
    'Na <b>skutečné mapě</b> je u měst nová volba <b>Dál od sebe</b>: velká města zůstanou na svých místech a malá těsně vedle nich se vynechají.',
    'Rozehrané hry se nemění.',
  ] },
  { v: '0.234', d: '27. 12. 2026', name: 'Můj panáček', items: [
    'Postava, se kterou chodíš pěšky, má nový zaoblený a podrobný model: holou hlavu, tmavě hnědý <b>plnovous</b>, bundu, pásek a boty. Při chůzi ohýbá kolena a lokty.',
    'V sídle firmy je nové tlačítko <b>🧔 Můj panáček</b>. Vybereš si tam vousy, vlasy a jejich barvu, pleť, čepici, brýle, šálu, oblečení i boty. Výsledek hned vidíš a tažením ho otočíš.',
    'Tlačítko <b>🎲 Náhodně</b> vymyslí vzhled za tebe.',
    '<b>Parašutista</b> je tentýž panáček, jen s batohem.',
  ] },
  { v: '0.233', d: '27. 12. 2026', name: 'Silniční oblouky', items: [
    'Pravoúhlá zatáčka silnice mimo město se ve 3D světě rozloží do <b>velkého oblouku</b> až přes 5 polí, když je kolem ní volná rovina. Stavíš pořád stejně a platí to i pro silnice, které už stojí.',
    'Když zatáčce něco překáží (dům, odbočka, les, svah), je oblouk menší. Po uvolnění místa se zase zvětší.',
    'Auta oblouk projíždějí plynule ve svém pruhu a platí i při vlastním řízení.',
    'V Testovacím světě je na to okruh severozápadně od Alfova.',
  ] },
  { v: '0.232', d: '27. 12. 2026', name: 'Zakázky i z mapy', items: [
    'Zakázky otevřeš i z mapy: <b>☰ → 📦 Zakázky</b> a vybereš auto, nebo tlačítkem v panelu nákladního auta. Auto z depa samo vyjede a hned řídíš.',
    'Nejdřív se nabízejí zakázky, ke kterým auto dojede po silnici. Ostatní jsou označené <b>🚧 Chybí silnice</b>. Když takovou vezmeš z mapy, hra ti ukáže podnik, abys k němu mohl silnici postavit.',
    'Když z auta se zakázkou odejdeš, zůstane vpravo nahoře tlačítko <b>📦 Do auta</b>. Vrátí tě rovnou k řízení a ukazuje, kolik dní zbývá.',
  ] },
  { v: '0.231', d: '27. 12. 2026', name: 'Příjem je vidět i z vozidla', items: [
    'Bublina s částkou při vykládce se ukáže i v pohledu <b>Zezadu</b> a z <b>volné kamery</b>.',
    'V <b>kabině</b> a zezadu je příjem tvého vozidla uprostřed obrazovky, aby ho nezakryly zprávy.',
  ] },
  { v: '0.230', d: '27. 12. 2026', name: 'Opěrná stěna i u koleje do svahu', items: [
    '<b>Krajina → Snížit</b> teď odkope hlínu i vedle koleje, která vede rovně do svahu. Trať zůstane, jak je, a podepře ji kamenná zeď. <b>Zvednout</b> zeď zase zasype.',
    'Opěrná stěna tak jde u domů, silnic, kolejí i nádraží. Nejde jen u koleje na hliněném náspu.',
    'Silnice postavená níž za koncem podepřeného úseku se k němu nepřipojí se schodem.',
    'V Testovacím světě je taková zeď u trati, která stoupá k nádraží u elektrárny.',
  ] },
  { v: '0.229', d: '27. 12. 2026', name: 'Opěrná stěna i u silnice do svahu', items: [
    '<b>Krajina → Snížit</b> teď odkope hlínu i vedle silnice, která vede do svahu. Silnice zůstane, jak je, a podepře ji kamenná zeď. <b>Zvednout</b> zeď zase zasype.',
    'Díky tomu jde v kopcovitém městě upravit většinu míst, kde to hra dřív odmítla.',
    'U koleje, která vede do svahu, to zatím nejde.',
    'V Testovacím světě je taková zeď u silnice od zvedacího mostu přes kanál.',
  ] },
  { v: '0.228', d: '27. 12. 2026', name: 'Opěrná stěna i u domů ve svahu', items: [
    '<b>Krajina → Snížit</b> teď odkope svah i u městských domů, které stojí ve svahu. Dům zůstane na místě a svah nahradí opěrná stěna. Dřív to šlo jen u staveb na rovině.',
    '<b>Zvednout</b> tam naopak stěnu zasype, nejvýš po podlahu domu.',
    'U rohu, kolem kterého jsou samé stavby, si hra už nevezme peníze za neviditelnou změnu a poradí roh na kraji.',
    'Vedle silnice nebo koleje, která vede do svahu, terén měnit nejde. Hra teď napíše, že důvodem je ona.',
  ] },
  { v: '0.227', d: '27. 12. 2026', name: 'Zdymadla', items: [
    '<b>Kanál teď vede i do svahu.</b> Táhni ho přes svah a hra nabídne <b>zdymadlo</b> i s cenou, stejně jako u mostů. Jedno překoná jednu výšku, na vyšší kopec jich dej víc za sebou.',
    'Loď počká, vrata se otevřou, vpluje do komory, voda stoupne nebo klesne a na druhé straně vypluje. V komoře je vždy jen jedna, ostatní čekají.',
    'Zdymadlo potřebuje <b>rovný svah o jednu výšku</b> a před ním i za ním rovné pole. Mezi dvěma svahy musí být aspoň 2 rovná pole. Když to nejde, náhled napíše proč.',
    'Zdymadlo má malou měsíční údržbu, uvidíš ji ve výhledu financí.',
    'V Testovacím světě spojuje zdymadlo kanál na náhorní rovině s řekou.',
  ] },
  { v: '0.226', d: '27. 12. 2026', name: 'Kanály', items: [
    '<b>Krajina → Kanál:</b> táhni rovně po rovině a vykopeš plavební kanál. Jde to <b>v jakékoli výšce</b>, tedy i na kopci, a nemusí začínat u řeky. U řeky se s ní spojí sám.',
    'U kanálu jde postavit <b>přístav</b> a lodě po něm plují stejně jako po řece.',
    'Přes kanál táhni silnici nebo koleje a hra nabídne <b>most</b>. Krátký se před lodí zvedá, od 5 polí loď podjede.',
    'Do svahu kanál zatím nejde. Spojení dvou výšek přinesou <b>zdymadla</b> v další verzi.',
    'V Testovacím světě je kanál na náhorní rovině u řeky, i s přístavy a lodí.',
  ] },
  { v: '0.225', d: '27. 12. 2026', name: 'Klonování vozidel', items: [
    '<b>⧉ Klonovat</b> v okně depa i v panelu vozidla koupí další stejné vozidlo <b>i s trasou</b>. Funguje pro auta, autobusy, vlaky s vagóny, lodě, letadla i vrtulníky.',
    'Vybereš si <b>vlastní trasu</b> (kopie, kterou pak měníš zvlášť), nebo <b>🔗 společnou trasu</b> (změna platí pro všechna).',
    'Volba zůstane otevřená, takže jde koupit víc kusů za sebou. Klon stojí v depu, dokud ho nevyšleš.',
    'Když se původní model už neprodává, koupí se novější a hra to předem napíše.',
  ] },
  { v: '0.224', d: '27. 12. 2026', name: 'Trasy jako v OpenTTD', items: [
    '<b>Jet hned jinam:</b> klepni na vozidlo a pak na zastávku v řádku nahoře. Auto se otočí, jakmile to jde, a jede tam. Náklad i lidé v něm zůstanou, pak pokračuje v pořadí trasy. Funguje i u vlaků, lodí, letadel a vrtulníků.',
    'Nové okno <b>📋 Trasa a příkazy</b>: nahoře seznam se šipkou ▶ u příkazu, kam vozidlo jede, dole tlačítka pro vybraný řádek.',
    'Zastávku jde <b>vložit kamkoli</b> do trasy klepnutím na mapě, posunout, vyměnit i smazat. Nakládek nebo vykládek může být víc za sebou.',
    '<b>Nakládka:</b> naložit, co je / čekat na plno / nenakládat. <b>Vykládka:</b> vyložit / složit do skladu / nevykládat.',
    '<b>🔗 Společná trasa:</b> víc vozidel má jeden seznam a změna platí pro všechna. Trasu jde i jen zkopírovat.',
    '<b>🔧 Do depa na servis</b> jako zastávka na trase: vždy, nebo jen když je potřeba.',
    'Okno upozorní, když se na trase nikde nenakládá nebo nevykládá.',
    'Oprava: v městském autobusu se nezaplatilo za lidi do jiného města, když nastoupili až po místních.',
  ] },
  { v: '0.223', d: '27. 12. 2026', name: 'Volné konce ulic', items: [
    'Města už nestaví domy <b>na konci slepé ulice</b>. Ulici si můžou prodloužit a ty se tam napojíš silnicí. V rozehrané hře tam dřívější domy zůstávají, jdou zbourat.',
    'Oprava: na nové mapě někdy chyběl <b>kus města</b> i se silnicí, když se vedle něj nevešlo další. V horách tak mohl být Suchdol bez silnice k mostu.',
  ] },
  { v: '0.222', d: '27. 12. 2026', name: 'Otáčení jako v TTD a blinkry', items: [
    'Auta a autobusy se <b>v průjezdné zastávce neotáčejí</b>. Jedou dál, objedou blok, nebo se otočí na nejbližší křižovatce či na konci silnice.',
    'Když to jinak nejde a vozidlo se musí otočit na místě, 2 sekundy předtím <b>bliká</b> a počká, až kolem projedeš.',
    'Blinkry svítí i před odbočením a při předjíždění.',
    'Oprava: <b>zvedací most</b> se někdy zasekl navždy, když se na něm potkalo předjíždějící auto s autem čekajícím u závor. Lodě i auta pak stály.',
    'Krátké městské linky kvůli tomu najezdí víc: autobus se zaplatí zhruba za 1 až 1,5 roku místo necelého roku.',
  ] },
  { v: '0.221', d: '27. 12. 2026', name: 'Stíny bez děr', items: [
    'Stíny <b>letadel, aut a domů</b> u země už nemají díry a navazují přímo na kola a zdi. Dřív se stín vykreslil celý, až když se letadlo zvedlo.',
    '<b>Mosty, lodě a stromy vrhají stín i na vodu.</b>',
  ] },
  { v: '0.220', d: '27. 12. 2026', name: 'Klepnutí na vozidlo se trefí', items: [
    'Vozidlo ve 3D vybereš klepnutím <b>kamkoli na něj</b>, i na kabinu, konec korby nebo kterýkoli vagón. Dřív se počítal jen střed a zblízka se klepnutí často minulo.',
    'U <b>jedoucího vozidla</b> rozhoduje okamžik dotyku, takže panel otevřeš i při zrychlené hře.',
    'Když se prst při klepnutí trochu pohne, bere se to pořád jako klepnutí a mapa neujede.',
  ] },
  { v: '0.219', d: '27. 12. 2026', name: 'Výjezd z garáže a zastávky podle testera', items: [
    'Auto z <b>garáže</b> vyjede rovnou na nejbližší silnici u sídla (do 10 polí), ve správném pruhu. Dřív vždycky skončilo v poli.',
    'Auto, které na zastávce <b>čeká na zboží</b>, uvolní místo vozidlu s nákladem, objede kousek a zařadí se znovu. Auta na ocel už tak nezablokují hutě s rudou a uhlím.',
    '<b>Zbouraná zastávka:</b> když do půl roku postavíš poblíž (do 6 polí) novou stejného druhu, převezme její jméno i místo v trasách vozidel.',
  ] },
  { v: '0.218', d: '27. 12. 2026', name: 'Hodnocení zastávek: dobrá linka přiveze víc', items: [
    'Každá zastávka má <b>hodnocení 0 až 100 %</b> zvlášť pro uhlí, cestující, poštu a další náklad. Uvidíš ho v jejím panelu i s důvody, proč je takové.',
    'Zvedá ho <b>častá nakládka</b> (nejvíc), málo čekajícího zboží, rychlé a zachovalé vozidlo. Rychlost se srovnává s tím, co se v té době prodává.',
    'Nad 50 % podnik vyrábí víc a chodí víc lidí, při 100 % <b>o polovinu víc</b>. Pod 50 % čekající zboží a lidé ubývají.',
    'Zastávka, kde se ještě nenakládalo, hodnocení nemá a nic se u ní nemění. Na <b>letišti</b> dobré hodnocení lidi nepřidává.',
  ] },
  { v: '0.217', d: '27. 12. 2026', name: 'Voda se rozlije sama a větší zastávky pojmou víc', items: [
    'Když nástrojem <b>Snížit</b> stáhneš zem u řeky nebo jezera až na hladinu, voda se tam rozlije sama. Náhled ukáže zalitá pole modře.',
    '<b>Srovnat</b> udělá totéž, když tah začneš ve vodě. Tahem ze země zůstane břeh suchý, třeba na místo pro přístav.',
    '<b>Silnice a koleje</b> v cestě voda zničí, náhled to předem napíše. Domy, městské ulice a pole s vozidlem nezalije.',
    '<b>Větší zastávka pojme víc</b> lidí, pošty i zboží: na jedno pole 300 cestujících (dřív 100), 200 ks pošty a 1 000 ks od každého zboží (dřív 400), u nádraží každá dvě pole nástupišť. Kolik se vejde, píše její panel.',
    'Zastávka zvětšená tak, že dosáhne k dolu nebo lesu, už tam spustí těžbu.',
  ] },
  { v: '0.216', d: '27. 12. 2026', name: 'Velké zastávky a jejich spojování', items: [
    'Nákladní i autobusovou zastávku teď ve 3D <b>táhneš obdélníkem</b> jako nádraží, do délky i do hloubky, přes silnici i trávu. Vejde se až 16 polí, tedy 32 vozidel.',
    'Tahem přes <b>hotové zastávky</b> je spojíš do jedné. Zboží, čekající lidé i trasy vozidel se převedou.',
    'Auta uvnitř objíždějí obsazená místa. Dvě auta vedle sebe na sousedních místech se už při zajíždění nepřekrývají.',
  ] },
  { v: '0.215', d: '26. 12. 2026', name: 'Větší zastávky', items: [
    'V nákladní i autobusové zastávce teď stojí <b>dvě vozidla naráz</b> vedle sebe.',
    'Zastávku jde <b>rozšířit</b> jako nádraží: postav další stejného druhu těsně vedle na téže silnici. Vejde se až 6 polí, tedy 12 vozidel, která si volné místo najdou sama.',
    'Auta čekající u huti na ocel tak už nemusí brzdit ta, která vezou uhlí a rudu.',
  ] },
  { v: '0.214', d: '26. 12. 2026', name: 'Křižovatky, prkna a voda', items: [
    '<b>Křižovatky</b> ve 3D mají stejný asfalt jako silnice a krajnice i bílé čáry obcházejí roh obloukem.',
    'Opraveno: u pily, která stojí hned vedle města, auto <b>nenaložilo prkna</b>, protože hra zastávku brala jen jako místo vykládky. Totéž platilo pro vlaky a další zboží.',
    'Opraveno: po náraze se auto v Úplné kontrole <b>zaseklo u budovy</b> a nešlo vycouvat. Teď se podél zdi protáhne.',
    'Nový nástroj <b>🌊 Rozšířit vodu</b> v nabídce Krajina: táhni od břehu do země.',
  ] },
  { v: '0.213', d: '26. 12. 2026', name: 'Barvy a nová auta v garáži', items: [
    'Do garáže přibyly <b>Škoda Popular</b> (od roku 1934), <b>Tatra 603</b> (1956) a <b>Škoda 1000 MB</b> (1964).',
    'Každé auto v garáži jde zdarma přelakovat tlačítkem <b>🎨 Barva</b>.',
    'Po smyku zůstanou na silnici <b>černé stopy pneumatik</b>, které časem vyblednou.',
    'Opraveno: Wikov Kapka, odměna za první kapitolu Příběhu, v panelu garáže chyběl a nešlo s ním vyjet od sídla.',
  ] },
  { v: '0.212', d: '26. 12. 2026', name: 'Světla, paluby a ruční brzda', items: [
    '<b>Světla vozidel</b> v noci svítí vždy dopředu. Na silnicích ze severu na jih mířila obráceně a v zatáčkách do strany. Zblízka mají auta dvě přední a dvě zadní světla.',
    '<b>Lodě</b> už nemají průhlednou palubu.',
    '<b>Ruční brzda</b> v Úplné kontrole hodí pořádný smyk: zatoč a ťukni na ni. Když ji podržíš, auto se otočí skoro do protisměru. Tlačítko při tom svítí červeně.',
    'V panelu vozidla a v seznamu vozidel je vidět <b>typ</b>, třeba Praga L.',
  ] },
  { v: '0.211', d: '26. 12. 2026', name: 'Dotace na skutečné tratě', items: [
    'V Příběhu přibyly v okně úkolů <b>🚂 Dotace</b>. Stav vlakem skutečné tratě, třeba Tábor – Veselí – Třeboň – Suchdol – České Velenice nebo Praha – Olomouc. Za každý úsek dostaneš zhruba cenu kolejí, za celou trať prémii a rok dvojnásobné jízdné.',
    'Tři tratě, které se opravdu stavěly za republiky, se nabídnou až ve svém roce.',
    'Občas přijde malá nabídka spojit dvě města autobusem nebo vlakem. Platí dva roky.',
    'Na skutečné mapě je nově <b>Veselí nad Lužnicí</b>. Uvidíš ho jen v nově založené hře.',
  ] },
  { v: '0.210', d: '26. 12. 2026', name: 'Měna podle doby', items: [
    'Značka peněz se mění podle data ve hře: v roce 1918 K, od dubna 1919 Kč, za okupace K, od listopadu 1945 Kčs a od února 1993 zase Kč. V den změny přijde zpráva.',
    'Částky zůstávají stejné. O peníze nepřijdeš ani při měnové reformě v roce 1953.',
    'V novinách přibyly zprávy o měně z let 1939 a 1945.',
  ] },
  { v: '0.209', d: '26. 12. 2026', name: 'Příběh: První republika', items: [
    'V Nové hře je konečně <b>📖 Příběh</b>. Začínáš 28. října 1918 a starý výpravčí tě provede dvaceti lety republiky: 24 úkolů, odměny a kousky historie.',
    '<b>Velké stavby z tvého materiálu:</b> Veletržní palác, Svatý Vít, Nová radnice v Ostravě, přehrada Vranov a Baťův mrakodrap rostou podle toho, co přivezeš. Mají termín. Když ho nestihneš, dostaví je jiní, ale odměna je pryč.',
    'Za dokončenou kapitolu čeká v garáži vzácný <b>Wikov 35 Kapka</b>, který nejde koupit.',
    'Veletržní palác a Nová radnice v Ostravě stojí i na běžné skutečné mapě, od roku 1928 a 1930. Úkoly už jsou jen v Příběhu; rozehraná hra si je nechá.',
  ] },
  { v: '0.208', d: '26. 12. 2026', name: 'Horní lišta na malém telefonu', items: [
    'Na úzkém telefonu už tlačítko celé obrazovky nezakrývá tlačítko 🏠 pro zprůhlednění staveb. Tlačítko mapy je tam jen s obrázkem.',
  ] },
  { v: '0.207', d: '26. 12. 2026', name: 'První úkoly příběhu', items: [
    'Na skutečné mapě Česka a Československa je vpravo nahoře tlačítko <b>📖 Úkoly</b>. Starý výpravčí tam má pro tebe tři úkoly: první fůru uhlí, autobus do Prahy a turisty na Karlštejn.',
    'U každého úkolu vidíš postup a tlačítko <b>Ukázat na mapě</b>. Po splnění se dozvíš kousek historie.',
    'Úkoly nemají časový limit ani trest. Je to první ochutnávka připravovaného příběhu.',
  ] },
  { v: '0.206', d: '26. 12. 2026', name: 'Garáž a vlastní auta pro zábavu', items: [
    'V sídle firmy je <b>🚗 Garáž</b>. Koupíš si do ní osobní auta: Praga Alfa (od roku 1913), Tatra 87 (1937) a Škoda 120 (1976).',
    'Tlačítkem <b>🔑 Vyjet od sídla</b> do auta rovnou sedneš a jezdíš, kam chceš.',
    'Když jdeš pěšky, tlačítko <b>🚗</b> nabídne auta z garáže a vybrané se objeví vedle tebe.',
    'Auta jsou jen pro radost: nevydělávají a jejich provoz neplatíš. Rozbité nebo utopené auto ti v garáži opraví.',
  ] },
  { v: '0.205', d: '25. 12. 2026', name: 'Plynulá doprava na velkých mapách', items: [
    'Hra s mnoha auty a autobusy počítá <b>mnohem rychleji</b>: se 300 vozidly na mapě Československa zabere doprava asi sedminu dřívějšího času.',
    'Provoz se nezměnil, vozidla jezdí úplně stejně.',
  ] },
  { v: '0.204', d: '26. 12. 2026', name: 'Pouliční lampy', items: [
    'V ulicích měst stojí ve 3D <b>lampy</b>. Mění se s dobou: plynové lucerny, od roku 1930 litinové elektrické, od roku 1962 sloupy s výložníkem a od roku 2010 LED.',
    'Ve vesnicích jsou řidší. Na křižovatkách, mostech, přejezdech, u zastávek a před depy nestojí, takže ničemu nepřekážejí.',
    'V noci <b>svítí</b>, každý druh svou barvou: lucerny teple, LED skoro bíle.',
  ] },
  { v: '0.203', d: '26. 12. 2026', name: 'Další české hrady na skutečné mapě', items: [
    'Na skutečné mapě Česka i Československa přibylo <b>osm hradů a zámků</b> zhruba na svých místech: Konopiště, Zvíkov, Orlík, Český Šternberk, Kunětická hora, Pernštejn, Bouzov a Helfštýn.',
    'Jezdí k nim turisté jako k ostatním hradům, stačí osobní zastávka hned vedle.',
    'Náhodných map se to netýká. V Testovacím světě si prohlédneš Kunětickou horu a Orlík.',
  ] },
  { v: '0.202', d: '26. 12. 2026', name: 'Drobné opravy vzhledu aut', items: [
    'Nárazníky Tatry 24, 43 a 111 a autobusu Praga NDO <b>už nevisí ve vzduchu</b>, drží je konzoly.',
    'Elektrobus <b>Škoda Perun</b> má čelní sklo s hladkým šikmým spodním okrajem, dřív byl zubatý.',
  ] },
  { v: '0.201', d: '25. 12. 2026', name: 'Noc', items: [
    'Ve 3D světě přibylo vpravo tlačítko <b>🌙</b>: setmí se a <b>☀️</b> zase vrátí den.',
    'V noci <b>svítí okna domů</b>, ulice měst a <b>světlomety</b> vozidel, na obloze jsou hvězdy.',
    'Noc je jen vzhled, na výdělky ani na vozidla vliv nemá. Hra si volbu pamatuje.',
  ] },
  { v: '0.200', d: '25. 12. 2026', name: 'Finance jako v TTD', items: [
    'Tabulku financí přepneš na <b>měsíce, nebo roky</b>.',
    'Provoz je rozepsaný na vlaky, autobusy, auta, letadla a lodě, údržba na silnice, koleje, trolej a přístavy. Dole vidíš peníze, půjčku a kolik si ještě můžeš půjčit.',
    'U vozidla, které prodělává, hra napíše <b>proč</b> a co s tím.',
    'Když máš na jedné trase <b>moc vozidel</b> a není pro ně dost nákladu, hra tě upozorní.',
  ] },
  { v: '0.199', d: '25. 12. 2026', name: 'Obtížnost hry', items: [
    'V Nové hře i na skutečné mapě vybereš <b>obtížnost</b>: Lehká, Střední nebo Těžká.',
    '<b>Lehká:</b> 50 000 Kč na začátek, úrok 6 % ročně, bankrot až po roce v mínusu. <b>Střední:</b> 25 000 Kč, 12 % a půl roku.',
    '<b>Těžká</b> jsou dosavadní pravidla: 25 000 Kč, 24 % a dva měsíce. Rozehraných her se změna netýká.',
    'Obtížnost hry vidíš po klepnutí na peníze.',
  ] },
  { v: '0.198', d: '25. 12. 2026', name: 'Slovenské hrady a elektrárny', items: [
    'Na mapě <b>Československa</b> stojí <b>Spišský hrad</b>, <b>Oravský hrad</b>, <b>Bojnický zámek</b>, <b>Děvín</b> a <b>Bratislavský hrad</b>, každý poblízku svého skutečného místa. Jezdí k nim turisté stejně jako k českým hradům.',
    'Bratislavský hrad je zpočátku vyhořelý, opravený s červenými střechami ho uvidíš od roku 1968.',
    'Hra tam postaví i jaderné elektrárny <b>Jaslovské Bohunice</b> (první proud 1978) a <b>Mochovce</b> (1998). Fungují stejně jako Dukovany.',
    'V rozehraných hrách hrady nepřibudou, jen v nových.',
  ] },
  { v: '0.197', d: '25. 12. 2026', name: 'Je vidět, za co platíš', items: [
    '<b>Přehled → Finance</b> nahoře rozepíše, <b>co a za co zaplatíš příští měsíc</b>: vlaky, auta, autobusy, silnice, koleje, letiště, přístavy i úrok z půjčky.',
    'Hned uvidíš, jestli provoz měsíčně vydělává, a když ne, <b>za kolik měsíců dojdou peníze</b>.',
    'Vypíše vozidla, která minulý měsíc <b>prodělala</b>. V seznamu vozidel jde řadit podle minulého měsíce a údaj je i v panelu vozidla.',
    'Když peníze docházejí, hra tě <b>varuje předem</b>, ne až v mínusu.',
  ] },
  { v: '0.196', d: '25. 12. 2026', name: 'Přehrady vznikají ve svém roce', items: [
    'Na skutečné mapě Česka a Československa se <b>přehrady objeví až během hry</b>: Vranov 1934, Orava 1953, Lipno 1960, Orlík 1961, Liptovská Mara 1975 a další.',
    '<b>Dva roky předem</b> přijde zpráva a budoucí hladina se ohraničí v krajině i na mapě. Nic nového se tam už postavit nedá.',
    'Pak se údolí během měsíce postupně <b>napustí</b> a můžou po něm jezdit lodě.',
    'Co v údolí zůstane stát, voda zatím nezničí: zbude tam suchý ostrůvek a zaplaví se, až ho zbouráš.',
    'V Testovacím světě je malá zkušební přehrada na břehu řeky, napouští se 21. července.',
  ] },
  { v: '0.192', d: '25. 12. 2026', name: 'Nádraží jde rozšířit', items: [
    'Táhni nástrojem <b>Nádraží</b> na dotek hotového nádraží a <b>zvětší se</b>: do délky, nebo o další kolej vedle. Stačí i klepnout na jedno pole vedle něj.',
    'Nové nádraží přitom nevznikne. Zůstane název, čekající zboží i trasy vlaků a <b>zvětší se dosah</b>.',
    'Rozjezdy kolejí na koncích se posunou samy, u elektrifikovaného nádraží se natáhne i trolej.',
    'Nádraží je vždy obdélník, chybějící pole se doplní samo. Když to nejde (silnice, voda, výš stojící terén, víc než 8 kolejí), náhled řekne proč.',
  ] },
  { v: '0.191', d: '25. 12. 2026', name: 'Semafor svítí jen dopředu', items: [
    'Světlo semaforu je ve 3D vidět <b>jen z přední strany</b>, tedy tak, jak ho vidí přijíždějící vlak. Zezadu je jen holá hlava, takže hned poznáš, kterým směrem semafor platí.',
  ] },
  { v: '0.190', d: '25. 12. 2026', name: 'Československo na jedné mapě', items: [
    'V <b>Nové hře → Skutečná mapa</b> si vybereš Česko, nebo celé <b>Československo</b> (1024 × 512 polí).',
    'Opravdové hory a řeky od Šumavy po Tatry a od Labe po Dunaj, přes 110 slovenských měst a vesnic na svých místech.',
    'Slovenský průmysl zhruba tam, kde byl: uhlí v Handlové a Novákách, huť v Košicích, víno u Pezinku a na Tokaji, dřevo v Nízkých Tatrách.',
    'Oravská přehrada a Liptovská Mara jsou na mapě, jen když hra začíná po roce, kdy vznikly.',
    'Mapa je velká, na slabším telefonu začni raději Českem.',
  ] },
  { v: '0.189', d: '25. 12. 2026', name: 'Opěrné stěny jde zasypat i vytvořit', items: [
    'Nástrojem <b>Krajina → Zvednout</b> zasypeš opěrnou stěnu u nádraží, trati, silnice nebo budovy, nejvýš po úroveň stavby.',
    'Nástrojem <b>Snížit</b> naopak odkopeš svah u stavby a nahradí ho opěrná stěna.',
    'Stavba se přitom nepohne. Aspoň jeden její roh musí zůstat na zemi, úplně podkopat ji nejde.',
  ] },
  { v: '0.188', d: '25. 12. 2026', name: 'Obdélníkové mapy', items: [
    'V <b>Nové hře</b> si můžeš vybrat i obdélník: <b>256 × 128</b>, <b>512 × 256</b> a na zkoušku <b>1024 × 512</b> polí.',
    'Měst a podniků je podle plochy mapy, řeky tečou napříč i podél.',
    'Starší uložené hry a čtvercové mapy fungují beze změny.',
  ] },
  { v: '0.187b', d: '25. 12. 2026', name: 'Auta na křižovatce', items: [
    'Auto, které odbočuje vpravo za <b>stojící kolonu</b>, počká před křižovatkou, dokud z ní poslední vůz nevyjede. Dřív mohlo zůstat chvíli stát v jeho zádi.',
  ] },
  { v: '0.187', d: '25. 12. 2026', name: 'Zakázky pro řidiče', items: [
    'V kabině nákladního auta je nové tlačítko <b>📦 Zakázky</b>. Vyber si, co odkud a kam odvezeš, a jeď.',
    'Zboží je ze skutečných podniků na mapě. U podniku i u cíle zastav a chvíli počkej, naloží a vyloží se samo.',
    'Vlevo vidíš vzdálenost, směr, termín a odměnu. Ve 3D tě vede žlutá cesta a svítící sloup nad cílem.',
    'Odměna je asi o polovinu vyšší než za běžnou dopravu. Snižuje ji zpoždění a poškození auta.',
    'Rozjetá smí být jen jedna zakázka. Ukládá se s hrou, zrušit ji můžeš zadarmo. Výdělek najdeš ve Financích pod 📦 Zakázky.',
  ] },
  { v: '0.186', d: '25. 12. 2026', name: 'Vystup z auta a projdi se', items: [
    'Ve 3D světě můžeš ze stojícího auta <b>vystoupit</b>: v kabině převezmi řízení, zastav a dej <b>Vystoupit</b> (klávesa E).',
    'Chodí se pákou vlevo, na počítači WASD nebo šipkami. Budovy a voda tě zastaví, lesem projdeš.',
    'Na svoje jedoucí auto mávni tlačítkem <b>✋ Zastavit auto</b>. U stojícího dej <b>🚪 Nastoupit</b> a jedeš dál jiným vozem.',
    'Auto odstavené <b>celé mimo silnici</b> na tebe počká. Auto na silnici hned převezme řidič firmy, takže nikoho neblokuje.',
    'Pro zaparkované auto pošleš řidiče tlačítkem <b>👤 Zavolat řidiče</b> v jeho panelu.',
  ] },
  { v: '0.185', d: '25. 12. 2026', name: 'Lepší jízda, když řídíš sám', items: [
    'V <b>🕹 Úplné kontrole</b> se karoserie naklání v zatáčce, při plynu zvedne příď a při brzdění ji skloní. V trávě se houpe.',
    'Nové tlačítko <b>Ruční brzda</b> (na počítači mezerník): v zatáčce hodí auto do smyku, stojící auto udrží na místě.',
    '<b>V dešti a na sněhu to klouže:</b> brzdná dráha je delší a rychlá zatáčka skončí smykem. Údaje vlevo to řeknou.',
    'Plně naložené auto se hůř rozjíždí, déle brzdí a v zatáčce drží míň.',
    'Motor je slyšet podle rychlosti a plynu, i se řazením.',
    'Vozidel, která řídí hra, se nic z toho netýká.',
  ] },
  { v: '0.184', d: '25. 12. 2026', name: 'Skutečné Česko', items: [
    'V Nové hře je <b>🗺️ Skutečné Česko</b>: mapa 512 × 512 s opravdovým terénem. Krkonoše, Šumava i Jeseníky jsou tam, kde mají být, a stejně tak Vltava, Labe, Otava, Lužnice, Morava nebo Dyje.',
    'Přes 140 měst a vesnic stojí na svých místech, i se svými památkami a hrady.',
    'Průmysl odpovídá krajům: <b>uhlí</b> na Mostecku a Ostravsku, <b>písek</b> na Třeboňsku, <b>chmel</b> na Žatecku, <b>víno</b> na jižní Moravě, hutě v Ostravě, Třinci a Kladně.',
    'Přehrady jako Lipno, Orlík nebo Nechranice se objeví jen ve hře, která začíná po jejich postavení. Temelín a Dukovany vyrostou na svých místech.',
    'Polohy podniků a roky přehrad jsou přibližné. Podklad terénu: EU-DEM, Copernicus.',
  ] },
  { v: '0.183', d: '25. 12. 2026', name: 'Velké mapy 512 × 512 a 1024 × 1024', items: [
    'V <b>Nové hře</b> přibyly velikosti <b>512 × 512</b> a na zkoušku <b>1024 × 1024</b> polí. Největší mapa vzniká déle, na telefonu může trvat i přes půl minuty.',
    'Podniků je na velkých mapách řidčeji (512 × 512 asi polovina), aby zbylo místo na města a tratě. Počet dál měníš volbou Průmysl.','Velké hry se ukládají zhuštěné, takže se jich do prohlížeče vejde víc.',
    'Na přehledové mapě jsou zdálky místo slepených ikon barevné tečky, ikony se ukážou po přiblížení.',
    'Na velkých mapách mají vesnice další česká jména, žádné se neopakuje.',
  ] },
  { v: '0.182', d: '25. 12. 2026', name: 'Zvuky motorů, letadel, lodí a přírody', items: [
    'Nahrané zvuky mají nově <b>auta a autobusy, motorové lokomotivy, vrtulová letadla, vrtulník a lodě</b>. Lodě předtím nebyly slyšet vůbec.',
    'V lese zpívají ptáci (v zimě ne) a u vody je slyšet voda.',
    'Nové je také proudové letadlo, klapání kol na kolejích a zvonek na přejezdu se závorami.',
    'Vypnout nebo ztišit je můžeš v Nastavení → Zvuk.',
  ] },
  { v: '0.181', d: '25. 12. 2026', name: 'Vozidla v barvě firmy', items: [
    'V 📊 Přehledu → <b>Firma a sídlo</b> zapneš <b>🎨 Vozidla v barvě firmy</b>. Všechna auta a autobusy pak jezdí ve tvojí barvě.',
    'Poštovní auta zůstávají žlutá. Vlaky, letadla a lodě mají dál svůj lak.',
    'Bez zapnutí se nic nemění, každý typ má svou historickou barvu.',
  ] },
  { v: '0.180', d: '25. 12. 2026', name: 'Sídlo firmy se snáz najde i postaví', items: [
    'V 📊 Přehledu je záložka <b>🏢 Firma a sídlo</b> a stavba sídla je v ní hned nahoře.',
    'Tlačítko <b>Sídlo firmy</b> je teď i v nabídce ⛰️ Krajina, kde dřív ve 3D chybělo.',
    'Sídlo smí stát i na <b>náměstí kteréhokoli města</b> (kromě Prahy, návsí a náměstí s památkou). Klepni na něj a vyber <b>🏢 Postavit tu sídlo firmy</b>. Když ho přestěhuješ, náměstí se městu vrátí.',
  ] },
  { v: '0.179', d: '25. 12. 2026', name: 'Třeboň a České Budějovice', items: [
    '<b>Třeboň</b> má na nových mapách bílý renesanční zámek, nejraději u vody.',
    '<b>České Budějovice</b> mají vedle Černé věže i modrou radnici a uprostřed náměstí Samsonovu kašnu.',
  ] },
  { v: '0.178', d: '25. 12. 2026', name: 'Výměna starých lokomotiv', items: [
    'Tlačítko <b>♻️ Vyměnit stará za nová</b> umí i <b>lokomotivy</b>. Vlak zajede do depa, dostane novější lokomotivu, aspoň tak silnou a rychlou, a s <b>původními vagóny</b> pokračuje ve své trase.',
    'Elektrická lokomotiva se mění za elektrickou. Parní se vymění za novější parní nebo naftovou.',
  ] },
  { v: '0.177', d: '25. 12. 2026', name: 'Dalších šest měst se svou stavbou', items: [
    'Na nových mapách poznáš i <b>Mariánské Lázně</b> (kolonáda), <b>Luhačovice</b> (Jurkovičův dům), <b>Most</b> (kostel, který roku 1975 přejel po kolejích), <b>Klatovy</b> (Černá věž), <b>Tábor</b> (Kotnov) a <b>Poděbrady</b> (zámek).',
    'Vlastní stavbu má teď vedle Prahy a Suchdola 30 měst.',
  ] },
  { v: '0.176', d: '25. 12. 2026', name: 'Hromadná výměna starých vozidel', items: [
    'V přehledu Vozidla je tlačítko <b>♻️ Vyměnit stará za nová</b>. Nejdřív ukáže, co se za co vymění a kolik to bude stát.',
    'Auta a autobusy si samy zajedou do depa, vymění se za nejnovější model a <b>pokračují ve své trase</b>. Platíš jen rozdíl proti ceně starého.',
    'Jedno vozidlo vyměníš v jeho panelu. Vlaků, letadel a lodí se to zatím netýká.',
  ] },
  { v: '0.175', d: '25. 12. 2026', name: 'Auta se na konečné neprolínají', items: [
    'Když se auto na vytížené zastávce <b>otáčí zpátky</b> a vedlejší pruh je obsazený, vyjede ve svém pruhu a zařadí se až za stojícím autem, nebo chvíli počká. Dřív do stojícího auta občas vjelo.',
  ] },
  { v: '0.174', d: '25. 12. 2026', name: 'Devět nových měst se svou stavbou', items: [
    'Na nových mapách poznáš další města: <b>Lednice</b> (zámek, skleník a minaret), <b>Žďár nad Sázavou</b> (Zelená hora), <b>Mikulov</b>, <b>Děčín</b>, <b>Kroměříž</b>, <b>Litomyšl</b>, <b>Třebíč</b> (bazilika), <b>Karviná</b> (šikmý kostel) a <b>Domažlice</b> (šikmá věž).',
    'Vlastní stavbu má teď vedle Prahy a Suchdola 24 měst.',
  ] },
  { v: '0.173', d: '25. 12. 2026', name: 'Pískovna', items: [
    '<b>Nový podnik Pískovna</b> a nový náklad písek. V cihelně nahradí kámen, s obojím pracuje cihelna o polovinu rychleji.',
    '<b>Jáma se těžbou zvětšuje a zatápí:</b> písčitá plocha, tůň, jezírko a nakonec jezero s pláží.',
    'Na větší vodě těží <b>plovoucí bagr</b>, do roku 1960 parní korečkový.',
    'V panelu pískovny <b>dokoupíš až čtyři sousední pozemky</b>. U těch, které koupit nejdou, je napsáno proč.',
    'Pískovny jsou jen v nových hrách, často u Suchdola nad Lužnicí.',
  ] },
  { v: '0.172', d: '25. 12. 2026', name: 'Předjíždění', items: [
    'Auta a autobusy <b>předjíždějí</b> pomalejší i stojící vozidla, když je v protisměru dost daleko volno. Nová rychlá auta tak nezdržují staré pomalé vozy.',
    'Protijedoucí má přednost. Přes přejezd, most, tunel a zatáčku se nepředjíždí.',
    'U obsazené zastávky auto po chvíli čekání zastaví vedle, když je tam volno, a neprojede skrz.',
  ] },
  { v: '0.171', d: '25. 12. 2026', name: 'Létání: škody jdou přepnout kdykoli', items: [
    'V okně letadla a vrtulníku je tlačítko <b>💥 Se škodami / 🛟 Bezpečně</b>. Přepneš jím režim i za letu.',
    'Dřív se hra na bezpečný režim zeptala jen poprvé a změnit ho šlo jen v Nastavení.',
  ] },
  { v: '0.170', d: '25. 12. 2026', name: 'Auta do sebe nezajíždějí', items: [
    'Oprava: kamiony a autobusy do sebe v koloně zajížděly, protože hra počítala s kratšími vozy, než jaké se kreslí. Každý typ má teď <b>skutečnou délku</b>.',
    'Auta si hlídají rozestup i <b>přes roh</b> a na křižovatce pustí toho, kdo je blíž.',
  ] },
  { v: '0.169', d: '25. 12. 2026', name: 'Městská doprava a malé autobusy', items: [
    '<b>Autobus vozí lidi i po jednom městě.</b> Stačí dvě nebo víc osobních zastávek aspoň 4 pole od sebe.',
    '<b>Šest malých autobusů</b> (🚐 v depu), od roku 1918 je vždy aspoň jeden v prodeji: méně míst, nižší cena a zhruba poloviční provoz.',
    '<b>Tvoje zastávky jsou poznat:</b> označník a stříška v barvě firmy a nad nimi název. Názvy vypneš v Nastavení.',
    'Zastávky dostávají jména podle města a místa, třeba „Tábor, náměstí“. Přejmenuješ je tlačítkem ✏️.',
    'Finance mají řádek <b>Městská doprava</b>.',
    'V Testovacím světě jezdí městská linka v Telči.',
  ] },
  { v: '0.168', d: '25. 12. 2026', name: 'Suchdol nad Lužnicí a stavby českých měst', items: [
    '<b>Suchdol nad Lužnicí</b> je na každé nové mapě s městy: kostel sv. Mikuláše, radnice, dvorce, škola, hotel Bronec a kaple u mostu, když je poblíž řeka.',
    'V Suchdolu je <b>volné místo pro sídlo firmy</b> a pruh pro trať, město je 40 let nezastaví.',
    '<b>15 českých měst má svou známou stavbu:</b> Ještěd, Vítkovice, svatá Barbora, Petrov, Brána Prazdroje a další.',
    'Vesnice mají jména skutečných vesnic a nové podoby návsi.',
    'Platí jen pro nové hry.',
  ] },
  { v: '0.167', d: '25. 12. 2026', name: 'Česká města, Praha a hrady', items: [
    '<b>Domy ve 3D vypadají podle doby stavby</b>, od roubenky po panelák.',
    '<b>Nová města mají náměstí</b> s kašnou, radnicí a kostelem, vesnice často náves s kapličkou.',
    '<b>Praha</b> je na každé nové mapě s městy: Pražský hrad, Týnský chrám, orloj a podle místa i další památky.',
    '<b>Hrady a turistická linka:</b> na mapě stojí 2 až 4 hrady. Postav u hradu osobní zastávku a voz turisty autobusem z města, sezóna je od dubna do října.',
    'Ve starších uložených hrách nové stavby nepřibudou.',
  ] },
  { v: '0.166', d: '25. 12. 2026', name: 'Zvedací a vysoké mosty, nové lodě', items: [
    '<b>Lodě už neprojíždějí skrz mosty.</b> Dlouhé mosty jsou vysoké a lodě pod nimi proplují. Krátký most se před lodí zvedne a auta i vlaky počkají u závor.',
    '<b>Nové modely všech lodí</b> s nákladem podle zboží, zábradlím, světly a brázdou.',
    'Tlačná souprava plynule zatáčí. Parníky před mostem sklápějí komín a kolesa se točí.',
    'Hlavní trať veď raději přes vysoký most, zvedací je při hustém lodním provozu často otevřený.',
  ] },
  { v: '0.165', d: '25. 12. 2026', name: 'Řízení letadla a parašutista', items: [
    '<b>Letadlo i vrtulník jde ve 3D řídit</b> z kabiny: vzlet, let i přistání, s pomocí u dráhy. V panelu letadla dej Z kabiny a řízení → Řídit.',
    '<b>Parašutista:</b> z letadla jde vyskočit, otevřít padák a mířit na terč. Za přesnost jsou body.',
    '<b>Pád letadla</b> zboří, co je pod ním: dům, silnici, depo, koleje, zastávku i les. Podniky a letiště vydrží, lidé vždy vyváznou.',
    'Nastavení → Náklady, poruchy a nehody: <b>bezpečný režim</b> bez škod.',
  ] },
  { v: '0.164', d: '25. 12. 2026', name: 'Uvítací obrazovka, celá obrazovka a ukončení hry', items: [
    '<b>Uvítací obrazovka</b> s názvem hry a dobovou fotografií je hned na šířku, i když držíš telefon na výšku. Tlačítko <b>Hrát</b> zapne celou obrazovku a hru otočí.',
    '<b>Tlačítko ⛶</b> nahoře se ukáže, když není zapnutá celá obrazovka. Zbavíš se jím lišty prohlížeče po návratu do hry.',
    '<b>Ukončit hru</b> v nabídce ☰ i v hlavním menu hru uloží a vypne celou obrazovku.',
  ] },
  { v: '0.163', d: '25. 12. 2026', name: 'Česká krajina, stromy a točící se kola ve 3D', items: [
    '<b>Česká krajina ve 3D:</b> úzká políčka, od 50. let velké lány, od roku 1995 kvetoucí řepka. Plodiny se mění podle měsíce.',
    '<b>Pastviny</b> s krávami a ovcemi, aleje, remízky, boží muka, posedy a seníky. Je to ozdoba, stavět přes ni můžeš.',
    '<b>Nové podrobnější stromy:</b> smrk, borovice, bříza, dub, lípa, topol a ovocný strom. V lese jich stojí méně, zásoba dřeva je stejná.',
    '<b>Kola se točí</b> podle jízdy u aut, vlaků i letadel na dráze, u parních lokomotiv i ojnice.',
  ] },
  { v: '0.162', d: '25. 12. 2026', name: 'Údržba, elektřina a města', items: [
    '<b>Mnohem méně poruch a výmolů.</b> Četnost si zvolíš v nové hře i v Nastavení (Žádné / Méně / Normální).',
    'Náklady, inflace, poruchy a výmoly mají v Nastavení 3D světa vlastní okno.',
    '<b>Automatické opravy</b> výmolů a závor zapneš v Přehled → Firma za měsíční paušál.',
    '<b>Staré lokomotivy</b> a další modely mizí z prodeje. Poslední 2 roky mají označení „doprodej“.',
    '<b>Elektřina od roku 1918:</b> vedení jde stavět hned. Do roku 1950 jedou podniky i bez proudu naplno na páru, s proudem vyrobí o 10 % víc. Trolej přijde s první elektrickou lokomotivou v roce 1978.',
    '<b>Letiště</b> a další stavby jsou zašedlé s letopočtem, dokud pro ně není žádné vozidlo.',
    '<b>Ulice města jdou zbourat</b>, stojí to peníze a hodnocení u města.',
    'Ve městě si zaplatíš <b>reklamní kampaň</b>, která přetáhne lidi a poštu od konkurence, nebo <b>dotaci na domy</b>.',
  ] },
  { v: '0.161', d: '25. 12. 2026', name: 'Koleje: napojení, velké oblouky a otáčení vlaku', items: [
    '<b>Napojení:</b> kolej dotáhneš přesně k hotové trati, i když neleží přesně rovně ani šikmo. Ze šikmé koleje jde odbočit rovně. Když to nejde, náhled řekne proč.',
    '<b>Vlak se otočí celý najednou</b> na konečné, v depu i na slepé koleji. Vagóny už neprojíždějí skrz sebe.',
    '<b>Větší a plynulejší oblouky</b>, když je kolem volná tráva. Změní se i vzhled hotových tratí.',
    'Nové koleje smí v kuse <b>stoupat nejvýš o 2 výšky</b>, pak musí přijít rovné pole. Hotové tratě zůstávají.',
    'Oprava: ve výhybně stojí vagóny za sebou, nesrazí se na jedno místo.',
  ] },
  { v: '0.160', d: '25. 12. 2026', name: 'Průhledné stavby a bubliny s částkami ve 3D', items: [
    '<b>Průhlednost i ve 3D:</b> tlačítko 🏠 nahoře (nebo klávesa X) zprůhlední nebo skryje domy, stromy, podniky, nádraží, mosty, vedení a popisky. Klepnutí pak míří na to, co je za stavbou.',
    '<b>Pohled zezadu:</b> dům nebo les, který zakrývá tvoje vozidlo, se sám zprůhlední.',
    '<b>Bubliny s částkami:</b> nad místem platby vystoupá zelený příjem nebo červený výdaj. Vypneš je v ☰ → Nastavení.',
  ] },
  { v: '0.159', d: '25. 12. 2026', name: 'Pohodlí na telefonu a obrázky vozidel', items: [
    'Při podržení prstu nemají vyskakovat <b>nabídky telefonu</b> (překlad, mapy, hledání).',
    '<b>Celá obrazovka</b> se zapne sama prvním dotykem a obnoví se i po přepnutí aplikace. Hru jde přidat na <b>plochu telefonu</b>, pak se otevírá bez lišty a na šířku.',
    'Displej při hraní <b>nezhasne</b> (dá se vypnout v Nastavení).',
    'Oprava: <b>seznam vagónů</b> a ostatní panely při posouvání neskáčou zpět nahoru a klepnutí nepropadne.',
    'V depu má každé <b>vozidlo a vagón svůj obrázek</b>, stejně tak vlak v Sestavovači. Na malém telefonu je vidět víc řádků.',
  ] },
  { v: '0.158', d: '24. 12. 2026', name: 'Spojka kolejí ve svahu', items: [
    'Dvě koleje těsně vedle sebe jdou <b>propojit i ve svahu</b>: táhni šikmo z jedné na druhou, je to zdarma. Vlak pak může přejet.',
    'Hláška u moc prudké koleje říká, jaká výhybka ve svahu jde a jaká ne.',
    'Testovací svět má spojku ve svahu na vyzkoušení.',
  ] },
  { v: '0.157', d: '24. 12. 2026', name: 'Opravy náspů, výmolů a tunelů ve 3D', items: [
    'Oprava: <b>násep</b>, na který ještě nenavazuje další kolej, je na konci uzavřený.',
    'Oprava: <b>výmol na silnici ve svahu</b> leží na silnici a nezabořuje se do ní.',
    'Oprava: mezi <b>vjezdem do tunelu a podezdívkou domu</b> nezůstává díra.',
  ] },
  { v: '0.156', d: '24. 12. 2026', name: 'Šikmé koleje ve svahu', items: [
    '<b>Šikmé koleje a oblouky</b> jdou stavět i ve svahu, přes hřeben a do kopce. Kde je potřeba, nasype se násep.',
    'Náhled ukáže cenu, stoupání a důvod, když je trať moc prudká.',
    'Vlaky po šikmé trati plynule stoupají a <b>do kopce zpomalí</b>.',
    'Testovací svět má novou šikmou trať přes kopce s vlakem.',
  ] },
  { v: '0.155', d: '24. 12. 2026', name: '3D je hlavní svět hry', items: [
    '<b>Nová hra i Pokračovat</b> vedou rovnou do 3D světa. Při načítání vidíš průběh.',
    'Nová 3D hra má <b>všechny volby</b> včetně vody, průmyslu a konkurence. Nového hráče provedou První kroky.',
    '<b>Uložené hry</b> 3D i 2D jsou v jednom seznamu. Hra z 2D mapy se ve 3D otevře jako <b>kopie</b>, původní zůstane beze změny.',
    'Když ze 3D odejdeš, hra se sama uloží jako <b>Naposledy hraná</b>. Přepsání pozice chce potvrzení.',
    'Ve 3D jde hra uložit do souboru a nahrát z něj, přibylo i další nastavení.',
    '<b>2D mapa zůstává jako záloha</b> pro slabé telefony (hlavní menu → Záložní 2D mapa).',
  ] },
  { v: '0.154', d: '24. 12. 2026', name: 'Připomínky z testování 3D', items: [
    '<b>Zapnutý nástroj</b> ve 3D je celý žlutý s ✓, jeho skupina také.',
    '<b>Domy ve svahu</b> stojí na kamenné podezdívce a mají schody k silnici.',
    'Oprava: autobusy a auta projíždějí <b>křižovatku plynule</b> i po otočení v zastávce.',
    'Při stavění je vidět <b>mřížka terénu</b> se sklonem svahů, u úprav terénu i čísla výšek. Vypneš ji v ☰.',
    'Jména měst neprosvítají pod tlačítky a ukazatel FPS je pod lištou.',
  ] },
  { v: '0.153', d: '24. 12. 2026', name: 'Silnice vedle sebe', items: [
    '<b>Silnice vedené těsně vedle sebe</b> se samy nespojí, ani podél ulice ve městě. Platí ve 2D i 3D.',
    '<b>Křižovatka</b> vznikne, když tah na hotové silnici začne, skončí, nebo ji přejede.',
    'Dvě silnice vedle sebe propojíš <b>tahem z jedné na druhou</b>, zdarma.',
    'Když tah skončí kousek před silnicí nebo kolejí a nespojí se, hra to řekne už v náhledu.',
    'Silnice ze starších her zůstaly propojené. Oddělíš je tak, že jednu zbouráš a položíš znovu.',
  ] },
  { v: '0.152', d: '24. 12. 2026', name: 'Z kabiny a řízení ve 3D', items: [
    'V panelu jedoucího vozidla ve 3D světě je <b>👁 Z kabiny a řízení</b>. Svezeš se autem, vlakem, letadlem, vrtulníkem i lodí.',
    'Přepínáš pohled <b>z kabiny, zezadu a volnou kameru</b>, tahem se rozhlížíš.',
    'Auta, autobusy a vlaky <b>řídíš plynem a brzdou</b>, silniční vozidla i v úplné kontrole.',
    'Vidíš rychlost, povolenou rychlost, nejbližší semafor a u letadel výšku.',
    'Tunely mají vnitřek se světly a je jimi vidět skrz.',
    '✕ nebo Zpět v telefonu tě vrátí tam, kde jsi byl.',
  ] },
  { v: '0.151', d: '24. 12. 2026', name: 'Zvuky a počasí ve 3D', items: [
    'Ve 3D světě slyšíš <b>provoz</b> podle toho, kam se díváš. Čím výš je kamera, tím je tišší, při sledování zní hlavně tvoje vozidlo.',
    'Ve 3D <b>prší a sněží</b>, obloha se zatáhne a v dálce je mlha.',
    '<b>Hudbu, zvuky a počasí</b> nastavíš v ☰ → 🔊 Zvuk, hudba a počasí. Nastavení je společné s mapou.',
    'S otevřenou <b>Energií</b> svítí dráty podle proudu: zeleně, žlutě, nebo červeně. Nástroj Vedení ukáže, co jde připojit.',
    'Oprava: první stavba po načtení 3D světa už je slyšet.',
  ] },
  { v: '0.150', d: '24. 12. 2026', name: 'Semafory podle OpenTTD ve 3D', items: [
    'Semafory postavíš i ve <b>3D světě</b>: klepnutím, nebo <b>tahem po trati</b> se zvoleným rozestupem. Všechny pak míří ve směru tahu.',
    '<b>Další klepnutí</b> na stejné místo mění směr. Semafor odebereš košem nebo buldozerem, který kolej nechá stát.',
    'Semafory jdou i do <b>oblouků a na šikmé koleje</b>. Stojí vpravo od koleje, čelem k vlaku.',
    'Oprava: vlaky se mohly srazit, když úsek teprve opouštěl poslední vagón, a na křížení šikmých kolejí.',
    'Testovací svět má okruh s osmi semafory.',
  ] },
  { v: '0.149', d: '24. 12. 2026', name: 'Letiště a přístavy ve 3D', items: [
    'Ve 3D postavíš <b>letiště, velké letiště, heliport a přístav</b>. Předem vidíš celou stavbu, dosah, cenu, nebo proč to nejde.',
    'Přístav otočíš tlačítkem ⟳ k jiné vodě, modré pole ukazuje místo lodi.',
    'Letadla, vrtulníky a lodě koupíš klepnutím na stavbu. Trasa lodi se kreslí po vodě.',
    '<b>Vodojem</b> je v nabídce Energie. <b>Noviny a nápověda</b> jsou i ve 3D v ☰.',
    '<b>🎥 Sledovat:</b> vozidlo už se neschovává pod panel.',
  ] },
  { v: '0.148', d: '24. 12. 2026', name: 'Koleje vedle sebe se nespojují', items: [
    'Oprava: <b>koleje vedle sebe</b> se samy nepropojí, ve 2D ani ve 3D. Můžeš jich vést těsně vedle sebe, kolik chceš.',
    'Dvě tratě <b>propojíš tahem</b> z jedné na druhou. Výhybka vznikne, když tah začne nebo skončí na hotové koleji.',
    'Semafory, přejezdy, trolej i mosty počítají každou kolej zvlášť.',
    'Ve starší hře zůstaly tratě propojené. Oddělíš je tak, že jednu zbouráš a položíš znovu.',
    'Testovací svět má ukázku souběžných kolejí na jihovýchodě.',
  ] },
  { v: '0.147', d: '23. 12. 2026', name: 'Mosty, tunely a krajina ve 3D', items: [
    'Táhni silnici nebo koleje <b>přes vodu</b> a hra sama nabídne <b>most</b>. Ty jen vybereš typ.',
    'Ve 3D postavíš <b>mosty i tunely</b>. Náhled tunelu je vidět i pod kopcem.',
    'Nová nabídka <b>Krajina</b>: zvednout, snížit, srovnat, zasypat vodu a vysadit les.',
    'Nová nabídka <b>Energie</b>: trolej, vedení, měnírna, elektrárny a úložiště.',
    'Nabídky se vejdou i na nízký displej s lištou prohlížeče. Přehled vozidel je nahoře pod 📊.',
  ] },
  { v: '0.146', d: '23. 12. 2026', name: 'Mapa a filtr průmyslu ve 3D', items: [
    'Tlačítko <b>🗺️ Mapa</b> ve 3D světě ukáže celou krajinu. Klepnutím se na místo přesuneš.',
    '<b>Filtr podniků:</b> zapni si jen druhy, které hledáš.',
    '<b>Filtr zboží:</b> vyber třeba uhlí a uvidíš, kde se nakládá, kam se vozí a jak je to daleko.',
    '<b>Popisky podniků</b> přímo v krajině ukazují sklad a jestli má podnik zastávku. Jdou vypnout.',
    'Hra si zvolený filtr pamatuje.',
  ] },
  { v: '0.145', d: '23. 12. 2026', name: 'První linka ve 3D světě', items: [
    'Ve <b>3D světě</b> postavíš <b>zastávky, nádraží i depa</b>. Náhled ukáže cenu, dosah a co se bude vozit.',
    'Klepnutím na depo koupíš auta, autobusy i vlaky, klepnutím na vozidlo mu nastavíš trasu.',
    'Zastávky trasy vybereš <b>klepnutím přímo ve 3D</b>. Trasa vybraného vozidla je zvýrazněná i s čísly zastávek.',
    '3D svět ukazuje zprávy ze hry, finance a banku.',
    'Oprava: ujetá vzdálenost letadla se v panelu ukazuje jako celé číslo.',
  ] },
  { v: '0.144', d: '23. 12. 2026', name: 'Rychlejší hra', items: [
    '<b>Hra se spustí rychleji:</b> hlavní menu se ukáže dřív a mapa za ním se dokreslí potom.',
    '<b>Plynulejší posouvání mapy</b> a méně práce pro telefon, když je na mapě hodně vozidel a letišť.',
    'Velké mapy s mnoha vlaky a zastávkami se počítají rychleji. Pravidla ani výdělky se nemění.',
  ] },
  { v: '0.143', d: '23. 12. 2026', name: 'Ověřené údaje vozidel', items: [
    'Osobní motorová loď se prodává už od roku 1957, kolesový parník do roku 1956.',
    'L-200 Morava má správné roky, rychlost a dvojitou svislou ocasní plochu.',
    'Karty malých letadel, vrtulníku EC 135 a lodí mají ověřené nebo doplněné údaje. U sedmi aut a autobusů přibyl počet vyrobených kusů.',
    'Tatra 27, Tatra 138 a Karosa ŠM 11 vypadají ve 3D podle fotografií.',
    'Autobusy Škoda, Karosa a Citaro mají kola na správném místě.',
  ] },
  { v: '0.142', d: '23. 12. 2026', name: 'Stavění ve 3D světě', items: [
    'Ve <b>3D světě</b> jde stavět <b>silnice a koleje</b> (rovně, šikmo i obloukem) a <b>bourat</b>. Ikony jsou vlevo, druhé klepnutí nástroj vypne.',
    'Zelený náhled ukáže, kde to jde, červený kde ne. Cena je u prstu a je stejná jako na 2D mapě.',
    'Dva prsty hýbou mapou a rozdělaný tah zruší. U okraje obrazovky se mapa posouvá sama.',
    '3D svět se sám ukládá každý Nový rok do vlastní pozice. Tvoje běžné hry se tím nepřepíšou.',
    'Mosty, tunely, nádraží, depa a nákup vozidel ve 3D přijdou v dalších verzích.',
  ] },
  { v: '0.141', d: '23. 12. 2026', name: 'Hudba na zkoušku', items: [
    '<b>🎵 Hudba:</b> zapneš ji v Nastavení. Na zkoušku je tu 19 skladeb: dixieland, ragtime, blues a jazz. Napiš nám čísla těch, které mají zůstat.',
    'Skladby hrají v náhodném pořadí a mají vlastní hlasitost. Číslo a název té, která hraje, ukazuje tlačítko Další skladba.',
    'Hudba se přehrává z internetu a jedna skladba má 2–14 MB, proto je na začátku vypnutá. Zapni si ji raději na Wi-Fi.',
  ] },
  { v: '0.140', d: '23. 12. 2026', name: 'Plynulejší 3D svět a elektrická auta ve 3D', items: [
    '<b>3D svět běží plynuleji:</b> s mnoha auty kreslí mnohem méně tvarů a nová auta už obraz nezasekávají.',
    'Když se 3D svět trhá, <b>sám sníží kvalitu</b> a po zklidnění ji vrátí. V ☰ → Kvalita ji nastavíš napevno a hra si to pamatuje.',
    'Elektrobusy SOR EBN 10,5, Škoda Perun a Škoda E’City 12 a nákladní i poštovní Tesla Semi mají <b>3D modely</b>. Poznáš je i z kabiny.',
    'Oprava: výletní loď má ve 3D československou vlajku, předtím jí chyběl modrý klín.',
    'Oprava: v Testovacím světě u přístavu nestojí domy na kolejích.',
  ] },
  { v: '0.139', d: '23. 12. 2026', name: 'Zvuky z nahrávek', items: [
    '<b>Skutečné nahrávky</b> mají parní lokomotiva, píšťala, houkačka elektrické lokomotivy, výdělek, bourání a pád auta do vody. Ostatní zvuky zatím dál vytváří počítač.',
    'V Nastavení → <b>Zvuky</b> přepneš mezi nahrávkami a jednoduchými zvuky. Nahrávky jsou malé a stáhnou se, až když jsou potřeba.',
    'V kabině slyšíš okolí svého vozidla, ne místo na mapě, odkud ses do ní přepnul.',
    'Když zní víc zvuků najednou, už nepřebuzují reproduktor.',
  ] },
  { v: '0.138', d: '23. 12. 2026', name: 'Lodě a přístavy', items: [
    '<b>🚢 Lodě</b> mají vlastní nabídku. Postav dva přístavy na stejné vodě, klepni na přístav a kup loď.',
    'Nákladní parník, motorová loď a tlačný remorkér uvezou hodně za levný provoz. Osobní lodě vozí lidi.',
    '<b>Překládka:</b> auto nebo vlak přiveze náklad k přístavu, loď ho odveze dál a výdělek se rozdělí.',
    'Lodě proplouvají pod mosty a v řece se vyhnou. Loď bez trasy zakotví u břehu.',
    'Na nových mapách teče řeka, jen u volby Voda „Skoro žádná“ ne. V rozehrané hře záleží na tom, kolik je tam vody.',
    'Přístav stojí malou měsíční údržbu. Přístavy i lodě jsou vidět také ve 3D krajině.',
  ] },
  { v: '0.137', d: '23. 12. 2026', name: 'Sídlo společnosti', items: [
    '<b>🏢 Sídlo firmy:</b> postavíš ho v nabídce Krajina nebo v Přehledu na záložce Firma. První je zdarma, přestěhování stojí 1 % hodnoty firmy.',
    'Budova <b>roste s hodnotou firmy</b> v pěti stupních, od malé kanceláře po výškovou budovu. Vzhled odpovídá době, ve které vyrostla.',
    'Klepnutím na sídlo uvidíš hodnotu firmy, zisk za rok, počet vozidel a svůj podíl.',
    'Firmě dáš <b>název, logo a barvu</b>. Ukážou se na budově, vlajce, v panelu a v novinách.',
    'Přehled má novou záložku <b>Firma</b>, funguje i bez sídla. Vozidla se zatím nepřebarvují.' ] },
  { v: '0.136', d: '23. 12. 2026', name: 'Auta a autobusy ve 3D', items: [
    '<b>🚚 3D modely</b> mají nákladní a poštovní auta i autobusy, od Pragy L po Citaro. Každý typ má svoji délku a tvar. Tvary jsou zatím odhad, s fotkami je teprve porovnáme.',
    '<b>Na autě vidíš, co veze a kolik:</b> uhlí, klády, prkna, cihly, cisternu s vodou, jutové žoky s chmelem, sudy piva nebo vína.',
    'Auta plynule zatáčejí, na svahu a mostě se naklánějí a v zimě mají na střeše sníh.',
    'Modely uvidíš zblízka i v krajině <b>3D svět (beta)</b>.',
    'V Nastavení je místo „Vlaky“ přepínač <b>Vozidla: 3D modely / kreslené</b>. Elektrická auta a elektrobusy zůstávají zatím kreslené.' ] },
  { v: '0.135', d: '23. 12. 2026', name: 'Konkurence', items: [
    '<b>🏢 Konkurenční firmy:</b> ve Volné hře zapneš klidnou nebo tvrdou konkurenci (výchozí je vypnutá). Firmy vozí lidi mezi městy, rostou i krachují. Vozidla na mapě zatím nemají.',
    'Když nestíháš odvážet cestující, část ti vezmou. Přidej autobusy a firma linku zruší.',
    '<b>Přehled → Konkurence</b> ukáže hodnotu firem, jejich linky a zprávy. Podíly v nich kupuješ a prodáváš po 10 %, až do úplného převzetí.',
    'V nouzi můžeš konkurenci prodat až 40 % své firmy a později je odkoupit zpět.',
    'Dopravní firmy mají rubriku v novinách. Hodnota tvé firmy nově počítá i stavby a zisk.' ] },
  { v: '0.134', d: '23. 12. 2026', name: 'Pivovar, vinohrad a jednodušší růst měst', items: [
    '<b>Města rostou podle tří skupin:</b> Doprava, Zásobování a Stavby. Z každé stačí jedna věc a nic není povinné. Činžákům stačí prkna nebo cihly.',
    '<b>Chmelnice a pivovar:</b> z chmele a obilí se vaří pivo pro města. Farma tak vozí do mlýna i do pivovaru.',
    'Chmelnici můžeš <b>zalévat vodou ze studny</b>, dá pak o polovinu víc. Povinné to není.',
    '<b>Vinohrad se sklepem:</b> víno vozíš rovnou do města.',
    'Od roku 1992 už na nových mapách není železný důl, rudu vozí vlak z hraničního nádraží.',
    'Chmel a réva se mění podle ročního období. Všechno je hned v Testovacím světě u Alfova.' ] },
  { v: '0.133', d: '23. 12. 2026', name: 'Celá mapa ve 3D', items: [
    '<b>🏔️ Nová hra → 3D svět (beta)</b> ukáže celou krajinu ve 3D. Prst posouvá, dva prsty přibližují, otáčejí a naklánějí, 🧭 vrátí výchozí pohled.',
    'Jezdí v ní vlaky, auta a autobusy, létají letadla i <b>vrtulníky s točícím se rotorem</b>. Klepnutím zjistíš údaje a vozidlo můžeš sledovat.',
    'Svoji uloženou hru si v ní prohlédneš jako kopii, původní se nezmění.',
    'Střídají se roční období, jdou vypnout v nabídce. Když telefon nestíhá, kvalita se sama sníží.',
    'Stavět se ve 3D zatím nedá.' ] },
  { v: '0.132', d: '23. 12. 2026', name: 'Vrtulníky a poctivá letiště', items: [
    '<b>🚁 Heliport a vrtulníky:</b> plocha 2×2 pole se vejde i do města. Vrtulník vozí cestující, nebo poštu.',
    '<b>Každé letiště stojí měsíční údržbu</b>, i když z něj nic nelétá. Malé letiště a heliport jsou levné, velké je drahé a uživí ho jen velká města a víc letadel.',
    '<b>Malá letadla až do dneška:</b> Aero Ae-45, L-200 Morava, An-2, L-410 Turbolet, Cessna Caravan a L-410 NG. Il-14 se prodává do roku 1977.',
    'Na velkém letišti si vybereš z malých i velkých letadel.',
    'Před stavbou vidíš údržbu a varování, když v okolí bydlí málo lidí. Klepnutím na letiště zjistíš, jestli vydělává a co s tím.',
    'Lidé chodí na letiště z větší dálky: na malé ze 4 polí, na velké z 8.',
    'Letenka má vyšší základ a nižší cenu za vzdálenost. Velká letadla mají dražší nákup i provoz.' ] },
  { v: '0.130', d: '23. 12. 2026', name: 'Tunely jako v OpenTTD', items: [
    'Stavba tunelu už <b>nemění kopec</b>. Když svah nesedí, hra řekne, co upravit.',
    'Stačí <b>klepnout na svah</b>: hra sama najde výjezd na druhé straně a ukáže celou trasu. Tah přes kopec funguje dál.',
    'Kamenný vjezd sedí přímo ve svahu a výjezd je vidět ze všech stran. Vozidla do tunelu plynule vjíždějí a vyjíždějí.',
    'Z kabiny je vidět kopec nad tunelem a výjezdem i krajina, trať a most za ním.' ] },
  { v: '0.129', d: '23. 12. 2026', name: 'Řízení z kabiny a volná jízda', items: [
    '<b>Vozidla vyjedou i bez příkazů a zastávek</b>: stačí depo u silnice nebo kolejí a jezdí náhodně po síti, vlak i bez vagónů. Letadlo bez trasy jen vyjede na stání a nevzlétne.',
    'V pohledu z kabiny klepni na <b>🎮 Řídit</b>: máš plyn a brzdu, vozidlo drží trasu. Jde to s auty, autobusy i vlaky.',
    '<b>🕹 Úplná kontrola</b> (auta a autobusy): zatáčíš sám a smíš i mimo silnici. Tlačítko <b>Vrátit na trasu</b> předá auto zpátky řidiči.',
    'Náraz auto poškodí, ve vodě se potopí, vlak ho zničí. Závory jdou prorazit; opravíš je klepnutím na přejezd.',
    'Na sněhu auto hůř zatáčí a elektrickým vozidlům ubývá baterie i při ručním řízení.' ] },
  { v: '0.128', d: '23. 12. 2026', name: 'Města rostou pomaleji', items: [
    'Města stavěla domy moc rychle. Tempo je teď podle OpenTTD: bez obsluhy přibude dům jednou za několik let, s autobusem asi dva až čtyři domy za rok, s plným zásobováním až osm.',
    'Tempo ovlivníš jen tím, jak město obsluhuješ: vozíš lidi, poštu a zboží, které potřebuje.',
    'Autobus mezi malými vesnicemi první rok prodělá, od druhého roku začne vydělávat.' ] },
  { v: '0.127', d: '23. 12. 2026', name: 'Hra v souboru a vztahy s městem', items: [
    '<b>Hra z telefonu na PC i zpátky:</b> ☰ → Uložit hru → <b>Uložit do souboru</b>. V telefonu jde soubor rovnou poslat. Na druhém zařízení dej Nahrát hru → Nahrát ze souboru.',
    'Klepni na dům a zlepši si hodnocení města: <b>🌳 Vysadit stromy</b>, nebo <b>🤝 Podplatit město</b>. Úplatek ale může prasknout.',
    '<b>⚖️ Vyvlastnění:</b> dům jde zbourat i proti vůli města. Stojí desetkrát víc než výkup a hodnocení hodně klesne.' ] },
  { v: '0.126', d: '23. 12. 2026', name: 'Roční období a počasí', items: [
    'Krajina se mění podle data: jaro, léto, barevný podzim a <b>zima se sněhem</b> na zemi, střechách, stromech i vlacích. Nová hra začíná 1. ledna, tedy pod sněhem.',
    '<b>Prší a sněží</b>, na mapě i v pohledu z kabiny. Znak počasí je u data.',
    'Na sněhu jezdí auta a autobusy pomaleji, nejvíc v čerstvém. Vlakům sníh nevadí a cestující se za zdržení nezlobí.',
    'V Nastavení jde vypnout Roční období i Počasí na obrazovce.',
    'Testovací svět: v Nastavení jsou tlačítka 🧪 pro skok na další období, déšť nebo sněžení.' ] },
  { v: '0.125', d: '23. 12. 2026', name: 'Opravy podle testera', items: [
    'Opraveno překrývání domů: když za nimi projíždí auto nebo vlak, domy se už nepřekreslují ve špatném pořadí. Semafory, troleje a závory už neprosvítají přes domy, které stojí před nimi.',
    'Opraveno problikávání domů v pohledu z kabiny.',
    'Nový panel <b>Průhlednost</b> (tlačítko 🏠 na dolní liště nebo klávesa X), jako v OpenTTD: domy, stromy, podniky, nádraží, mosty, vedení a popisky jdou zprůhlednit nebo úplně skrýt. Ve městě pak vidíš silnice a snadno stavíš.',
    'Zpráva o výmolu má tlačítko <b>📍 Ukázat</b>, které tě na něj přenese. Výmol je vidět i z kabiny.',
    '<b>Města tě hodnotí</b> (jako v OpenTTD): doprava lidí a zboží hodnocení zlepšuje, kácení lesa u města a bourání domů zhoršuje. S dobrým hodnocením můžeš dům <b>vykoupit a zbourat</b>. Hodnocení najdeš po klepnutí na dům.',
    'Když něco zbouráš, město na tom místě rok nic nepostaví.',
    'V kabině slyšíš okolí vozidla, ne místo, odkud ses do ní přepnul. Oči řidiče jsou níž nad silnicí.' ] },
  { v: '0.124', d: '22. 12. 2026', name: 'Automatické ukládání a volba vody', items: [
    'Hra se <b>sama uloží každý Nový rok</b>. Najdeš ji v Nahrát hru jako „Automaticky“; tvoje tři pozice se nepřepisují. Vypnout jde v Nastavení.',
    'Ve Volné hře si vybereš <b>množství vody</b>: Skoro žádná, Středně, Hodně, nebo Ostrovy.' ] },
  { v: '0.123', d: '22. 12. 2026', name: 'Elektrobusy a elektrická auta', items: [
    'V silničním depu jde koupit <b>elektrobus</b> (SOR EBN 10,5 od roku 2010, později Škoda Perun a Škoda E’City 12) a od roku 2023 <b>elektrické auto Tesla Semi</b>. Naftové modely se prodávají dál, v okně Nové vozidlo přepneš Naftu a Elektřinu.',
    'Depo spoj <b>vedením s elektrárnou</b>, jinak se vozidla nenabijí. U připojeného depa stojí nabíjecí sloupek.',
    'Se slabou baterií zajede vozidlo samo do svého depa, nabije se a pokračuje v trase. S prázdnou baterií jede jen pomalu.',
    'Elektrická vozidla stojí víc, ale mají levnější provoz a rychlejší rozjezd.',
    'V panelu vozidla vidíš nabití a dojezd, v panelu depa kolik proudu nabíjení bere.' ] },
  { v: '0.122', d: '22. 12. 2026', name: 'Přehlednější nová hra', items: [
    'V nabídce Nová hra nejdřív vybereš druh hry: <b>Volná hra</b>, <b>Testovací svět</b>, <b>3D svět (beta)</b> nebo Příběh. Pak se otevře <b>okno s tabulkou</b>, kde vidíš všechny možnosti najednou: velikost mapy, krajinu, města a průmysl, u Testovacího světa rok.',
    '<b>Méně továren:</b> nová volba Průmysl (Málo, Středně, Hodně). Výchozí je Středně, tedy zhruba polovina podniků co dřív. Každý druh je na mapě vždy aspoň jednou.',
    'Příběh je zatím šedý, připravuje se: průběh historie na skutečné mapě.',
    'Tlačítko Test 3D se teď jmenuje 3D svět (beta).' ] },
  { v: '0.121', d: '22. 12. 2026', name: 'Nižší jízdné a méně cestujících', items: [
    'Autobusy a osobní vlaky vydělávaly příliš snadno. <b>Jízdné a pošta jsou proto asi o 60 % nižší</b> a z každého města cestuje polovina lidí. Plný autobus se zaplatí zhruba za 7 až 13 měsíců místo za 3.',
    '<b>Autobus mezi malými vesnicemi teď zpočátku prodělává.</b> Vesnice ale díky němu rostou stejně rychle jako dřív a za rok až dva už trasa vydělává.',
    'Víc autobusů na jedné trase a osobní vlak uživí jen větší města.',
    'Letadlům menší počet cestujících ubere jen trochu, nejvíc nejstarším typům na letištích u malých měst.' ] },
  { v: '0.120', d: '22. 12. 2026', name: 'Rozjezdy a brzdění', items: [
    'Auta, autobusy i vlaky se <b>rozjíždějí postupně</b> a včas <b>brzdí</b> před zastávkou, semaforem, závorami i za vozidlem před sebou. Dřív měly plnou rychlost hned a zastavily na místě.',
    'Záleží na <b>nákladu, výkonu a pohonu</b>: plný vlak se slabou lokomotivou se rozjíždí dlouho, elektrická nejrychleji. Prázdné auto je svižnější než naložené.',
    'Je to vidět i z kabiny na tachometru.',
    'Vozidla kvůli tomu ujedou za rok o něco méně, proto se za zboží platí asi o 5 % víc.' ] },
  { v: '0.119', d: '22. 12. 2026', name: '3D modely všech lokomotiv', items: [
    'Vlastní 3D model teď mají i lokomotivy <b>475.1, 556.0, 751, 150, 363 a 380</b>. Žádná lokomotiva už není jen kreslená.',
    'U strojů 556.0 a 150 je vzhled zatím odhad, ostatní nové jsou podle fotek.' ] },
  { v: '0.118', d: '22. 12. 2026', name: 'Klidnější tempo vozidel', items: [
    'Všechna vozidla (auta, autobusy, vlaky i letadla) se po mapě pohybují <b>poloviční rychlostí</b>. Údaje v km/h a délka roku zůstávají stejné.',
    'Vozidlo za rok ujede polovinu cest, proto se platí víc: <b>za zboží o 80 %</b>, <b>za cestující a poštu o 90 %</b>. Jedno plně vytížené vozidlo tak vydělá za rok zhruba stejně jako dřív.',
    'Provoz za ujeté pole stojí dvojnásobek (za rok to vyjde podobně). Města potřebují k rychlému růstu poloviční množství lidí a zboží.',
    'Kde dřív silný vlak nebo několik aut čekalo na náklad, vydělají teď víc, protože výroba podniků se nezpomalila.',
    '<b>Dražší elektrárny:</b> větrník stojí 15 000 Kč (dřív 6 000), solární pole 25 000 Kč (11 000) a úložiště 20 000 Kč (9 000), v cenách roku 1930.' ] },
  { v: '0.117', d: '22. 12. 2026', name: 'Vítr, slunce a úložiště', items: [
    'Nové stavby v ⚡ Infrastruktuře: <b>větrná elektrárna</b> (od roku 1993), <b>solární elektrárna</b> (od roku 1998) a <b>bateriové úložiště</b> (od roku 2017).',
    'Nepotřebují palivo, ale výkon kolísá podle počasí. V zimě víc fouká, v létě víc svítí a na kopci dá větrník víc než v údolí.',
    'Úložiště si schová přebytek proudu a vrátí ho podnikům, městům i vlakům, když elektrárny nestačí. Pruh na kontejneru ukazuje, jak je nabité.',
    'Stavby do 3 polí od sebe se propojí samy, vedení mezi nimi není potřeba.',
    'V Testovacím světě stojí tři větrníky, solární pole a úložiště u cihelny a napájejí město Cetov. Jsou vidět i z kabiny vlaku.' ] },
  { v: '0.116', d: '22. 12. 2026', name: 'Proud pro podniky a města', items: [
    'Vedením z elektrárny teď připojíš i <b>podniky a města</b>. Stačí ho dotáhnout k podniku nebo ke kterémukoli domu.',
    'Od roku 1950 podniky bez proudu během deseti let zpomalí na 70 %. Nikdy se nezastaví a s proudem pracují naplno. Lesní těžba proud nepotřebuje.',
    'Město za proud každý měsíc platí a rychleji roste. V panelu domu a podniku vidíš, jestli proud má.',
    'Vlaky mají přednost, připojené město je nezpomalí. Sousedům se prodá jen to, co zbude.',
    'V Testovacím světě je připojená huť, továrna, mlýn a město Betov. Ve starší uložené hře začne přechod na elektřinu až od chvíle, kdy ji nahraješ.' ] },
  { v: '0.115', d: '22. 12. 2026', name: 'Úzký sloupec ikon', items: [
    'Tlačítka vpravo jsou teď <b>úzký sloupec ikon</b> a na telefonu je vidět mnohem víc mapy. Název otevřené nabídky nebo zapnutého nástroje je nad ikonami nástrojů.',
    'Okno s nabídkou vozidel je širší a nezakrývá ho sloupec tlačítek. Na velké obrazovce ukáže víc vozidel najednou.',
    'Velká tlačítka v Nastavení zvětší i ikony vpravo.' ] },
  { v: '0.114', d: '22. 12. 2026', name: 'Test 3D: depa, nádraží a letiště', items: [
    'V Testu 3D mají 3D model i depa, nádraží, zastávky, letiště, měnírna a hraniční rozvodna. Běžná hra zůstává kreslená.',
    'Uhlí, ruda a ploty ve 3D ladí s kresbou. Když telefon 3D na chvíli vypne (třeba po návratu z jiné aplikace), samo se obnoví.' ] },
  { v: '0.113', d: '22. 12. 2026', name: 'Dukovany a Temelín', items: [
    'V roce 1975 se na mapě začnou stavět <b>Dukovany</b> a v roce 1987 <b>Temelín</b>. Věže rostou před očima, první proud přijde v letech 1985 a 2000.',
    'Tvoje stavby zůstanou na místě. Když není volná rovná plocha, stavbaři to zkusí za rok.',
    'Jaderné palivo vozí vlak z hraničního nádraží na okraji mapy. Bez paliva reaktor bezpečně stojí a po dodávce se sám rozjede. Při plném skladu vlak počká.',
    'Dukovany dají až 80 MW, Temelín až 120 MW. Přebytek prodáš přes hraniční rozvodny.',
    'V Testovacím světě Dukovany už běží a Temelín se staví. Starší uložená hra je začne stavět nejbližší Nový rok.' ] },
  { v: '0.112', d: '22. 12. 2026', name: 'Výmoly a další opravy', items: [
    'Na tvých silnicích konečně vznikají <b>výmoly</b>. Auto, které přes výmol přejede, se opotřebí. Klepni na výmol a oprav ho, nebo oprav všechny najednou. Ulice ve městech si město opravuje samo.',
    'Pod výzvou „Otoč telefon na šířku“ hra stojí a po otočení jede dál.',
    'Hra ze staré verze, kterou už nejde nahrát, se netváří jako prázdná pozice. Přepíše se až po potvrzení.',
    'Panel auta ukazuje správnou kapacitu a nápověda správnou denní výrobu a dobu čekání na náklad.' ] },
  { v: '0.111', d: '22. 12. 2026', name: 'Opravy ovládání', items: [
    'Když zbouráš nádraží nebo zastávku na trase, vozidlo už potichu nejezdí jinam. Vrátí se do depa a hra to napíše. Postavíš-li zastávku znovu na stejném místě, trasa se sama obnoví.',
    'Nový vlak dostane trasu podle nákladu: nakládku co nejblíž depu a k ní nejbližší vykládku. Když vhodná nádraží nejsou, hra napíše, co chybí.',
    '<b>Hotový vlak</b> koupí jen tolik vagónů, kolik se vejde na nástupiště, a předem ukáže, kam pojede.',
    'Koleje jde prodat za výkup, i když je firma v mínusu.',
    'Zpráva dole už nezakrývá tlačítka v panelu vlevo.',
    'Oblouk nevznikne, když ti prst na konci rovné koleje jen trochu ujede. Za rohem musí ujet kus cesty i na oddálené mapě.',
    'Při nedostatku peněz na koleje hra řekne pravý důvod.' ] },
  { v: '0.110', d: '22. 12. 2026', name: 'Podněty od testera: zasypání vody, mosty a přejezdy', items: [
    'V nabídce Krajina je nový nástroj <b>Zasypat vodu</b>: táhni obdélník přes řeku nebo jezero a vznikne rovná tráva, na které jde stavět. Pod mostem to nejde.',
    'Oprava: z kabiny už není vidět most skrz kopec, který stojí před ním.',
    'Z kabiny jsou vidět závory, výstražné kříže a blikající světla na přejezdech. Mezi kolejemi jsou dřevěné panely.',
    'Mosty vypadají stejně shora i z kabiny. Vlak teď shora projíždí mezi nosníky mostu, ne přes ně.' ] },
  { v: '0.109', d: '22. 12. 2026', name: 'Hraniční nádraží a podniky ve 3D na zkoušku', items: [
    'V Testovacím světě stojí na východním okraji mapy hraniční nádraží, kam přijíždí jaderné palivo ze zahraničí. V depu u trati čeká vlak s novými vagóny: pošli ho na cestu a odveze palivo do zkušebního skladu za řekou.',
    'V běžné hře se dovoz objeví až s jadernými elektrárnami, které teď připravujeme.',
    'Test 3D: všech 13 podniků má 3D model ve třech úrovních a zásoby na dvoře přibývají ve čtyřech stupních. Běžná hra zůstává kreslená.' ] },
  { v: '0.108', d: '22. 12. 2026', name: 'Velké kolejové oblouky', items: [
    'Když při stavbě koleje zatočíš prstem za roh, položí se sám velký oblouk. Za rohem táhni aspoň 3 pole.',
    'Oblouk se kreslí přes několik polí najednou, vlaky i trolej jedou přesně po něm. Zaoblí se i šikmé koleje, které už máš postavené.',
    'Když v rohu něco překáží, oblouk se zkrátí. Když se nevejde vůbec, zůstane ostrá zatáčka a hra to napíše.',
    'V Testovacím světě je pod Cetovem nový okruh se čtyřmi oblouky.' ] },
  { v: '0.107', d: '22. 12. 2026', name: 'Na Nový rok se neztratí varování', items: [
    'Když na 1. ledna připadlo víc zpráv, ukázala se jen poslední. Teď uvidíš všechny pod sebou, hlavně varování, že je firma v mínusu, a seznam dosloužilých vozidel.' ] },
  { v: '0.106', d: '22. 12. 2026', name: 'Podniky v novém kabátě a pole kolem farem', items: [
    'Všechny podniky jsou překreslené podle skutečných staveb a ve správném měřítku: doly, lom, pila, cihelna, huť, továrna, elektrárna, farma, mlýn, studna i vodojem. Zásoby na dvoře přibývají a ubývají.',
    'Kolem farem jsou pole (obilí, řepa, brambory, louka, oranice) a ohrady s krávami a ovcemi. Plodiny se během roku mění. Je to jen vzhled, stavět přes ně jde normálně.',
    'Podnik u pravého okraje obrazovky už nemizí.' ] },
  { v: '0.105', d: '22. 12. 2026', name: 'Prodej elektřiny sousedům', items: [
    'Nová hraniční rozvodna na okraji mapy (Infrastruktura, od roku 1962) prodává přebytečný proud sousedům. Kdo ho kupuje, záleží na straně mapy.',
    'Prodá se jen to, co nespotřebují vlaky, a jen když elektrárna pálí uhlí. Vlaky mají vždy přednost.',
    'Peníze přijdou jednou za měsíc a ve financích mají vlastní řádek.' ] },
  { v: '0.104', d: '22. 12. 2026', name: 'Nápověda ke celé hře a stavba na lese', items: [
    'Nové tlačítko ❓ dole na liště (i v hlavním menu a v pauze): 16 kapitol o tom, jak hra funguje. První kroky, výrobní řetězce, města, vlaky, semafory, elektřina, voda, letadla, trasy, peníze a další.',
    'Když máš otevřenou třeba nabídku Železnice, ❓ ukáže rovnou kapitolu o železnici. Hra při čtení stojí.',
    'Zastávky, nádraží, depa, letiště, měnírna i vodojem jdou postavit na les. Stromy se vykácejí samy za příplatek, který uvidíš v náhledu.' ] },
  { v: '0.103', d: '22. 12. 2026', name: '3D vlaky v běžné hře', items: [
    'Vlaky s lokomotivami ČSD 310.0, 423.0, 534.0 a 720 (T 435.0) mají i v běžné hře skutečné 3D modely a hezky kopírují oblouky. Ostatní lokomotivy zatím zůstávají kreslené, modely se dodělávají.',
    'Kdyby to na telefonu trhalo: Nastavení → Vlaky přepne na původní kreslené.',
    'Lokomotiva s tendrem už v zatáčce nepřečnívá: stroj a tendr stojí na koleji každý zvlášť.' ] },
  { v: '0.102', d: '22. 12. 2026', name: 'Nabídky Letadla a Infrastruktura', items: [
    'Nové hlavní tlačítko ✈️ Letadla: malé a velké letiště (dřív schované v Silnicích). Nápověda říká, kde se letadlo kupuje: klepnutím na hotové letiště.',
    'Nové hlavní tlačítko ⚡ Infrastruktura: trolej, měnírna, vedení a vodojem na jednom místě. Měnírna a vedení už nejsou v Železnici a vodojem v Silnicích, trolej zůstala i v Železnici.',
    'Na nízkém displeji se hlavní tlačítka vejdou bez posouvání (ikona je vedle názvu, malé popisky se tam schovají).',
    'Testovací svět po spuštění nezakrývají cedulky s cenami staveb.' ] },
  { v: '0.101', d: '22. 12. 2026', name: 'Test 3D: tři nové lokomotivy', items: [
    'V Testu 3D jsou v depu nově ČSD 423.0, ČSD 534.0 s tendrem a motorová ČSD 720 (T 435.0). Dohromady s ČSD 310.0 už čtyři lokomotivy podle fotek a výkresů.' ] },
  { v: '0.100', d: '22. 12. 2026', name: 'Domy podle doby', items: [
    'Města vypadají podle roku: roubenky a selské baroko, činžovní domy, funkcionalismus, sorela, paneláky, šumperáky i dnešní domy. Celkem 38 podob ve třech barvách.',
    'Nový nebo přestavěný dům dostane podobu své doby, starší domy ve městě zůstávají. V okně domu je název podoby a rok stavby.',
    'V Testovacím světě je ukázka všech podob. Ve starších hrách dostanou domy rok stavby samy.' ] },
  { v: '0.99', d: '22. 12. 2026', name: 'Rok v Testovacím světě', items: [
    'Nová hra → „📅 Rok pro test“ přepíná rok, ve kterém Testovací svět začne: 1918, 1930, 1950, 1970, 1990, 2005 nebo 2020. Podle něj jsou v depech a hangárech vozidla a odemčené stavby. Běžná hra začíná dál v roce 1918.' ] },
  { v: '0.98', d: '22. 12. 2026', name: 'Přirozená louka, skutečné koleje a oprava hangáru', items: [
    'Oprava: v roce, kdy se letadla ještě neprodávají, tlačítko Nové vozidlo v hangáru neudělalo nic. Teď se otevře okno a napíše, od kterého roku letadla budou (1923).',
    'Tráva má stébla, trsy, kvítky a kameny a plynule mění odstín. Mřížka polí je vidět jen při stavění.',
    'Řeky a jezera mají zaoblené břehy s pískem a mělčinou.',
    'Koleje mají štěrk, dřevěné pražce a ocelové kolejnice. Oprava: kolejnice už nejsou na hranicích polí přerušené.',
    'Přejezd má dřevěné desky, silnice jemnou texturu a krajnici.' ] },
  { v: '0.97', d: '22. 12. 2026', name: 'Velké letiště a letový provoz', items: [
    'Nové velké letiště (Silnice → Velké letiště, 8×5 polí, 30 000 Kč, od roku 1937): zpevněná dráha, pojezdová dráha, terminál s věží, hangár a 5 stání.',
    'Velká letadla (Il-18 a proudová) potřebují velké letiště na obou koncích trasy. Letadla z uložených her létají dál i na malá.',
    'Na dráze je vždy jen jedno letadlo, ostatní čekají na zemi nebo krouží. Panel letiště ukazuje obsazená stání a stav dráhy.',
    'Všech 12 typů letadel má vlastní vzhled a stín, letadla se v zatáčkách naklánějí a pojíždějí po ploše, ne přes trávu.',
    'Oprava: doba letu se cestujícím počítala dvakrát a snižovala jízdné; auto mohlo „stát v koloně“ za letícím letadlem.' ] },
  { v: '0.96', d: '22. 12. 2026', name: 'Semafory: 6 typů a oprava zámku trati', items: [
    'Oprava: semafor svítí červeně celou dobu, kdy je za ním vlak, dokud z úseku nevyjede poslední vagón. Dřív se přepnul na zelenou hned po vjezdu.',
    'Oprava: vlak už nevyjede z depa do obsazeného úseku a neprojede na červenou po bourání, změně troleje, odvolání ani po načtení hry.',
    'Nové typy: vjezdový, výjezdový, kombinovaný, cestový a cestový jednosměrný. Klepni na Semafor, vyber typ a přečti si, co dělá, kdy svítí červeně a kam patří.',
    'Vlaky se vyhýbají jednosměrným semaforům v protisměru, takže dvě koleje vedle sebe fungují jako pravý a levý pruh.',
    'V Testovacím světě je okruh se všemi typy. Semafory ze starších her se načtou jako blokové.' ] },
  { v: '0.95', d: '22. 12. 2026', name: 'Trolej potřebuje proud z elektrárny', items: [
    'Nová měnírna (Železnice, 3000 Kč, vedle koleje s trolejí) a vedení na stožárech (50 Kč za pole). Vedení postavíš tahem od elektrárny k měnírně.',
    'Bez připojení elektrické vlaky čekají a napíšou, co chybí. Když elektrárně dojde uhlí nebo jezdí moc vlaků najednou, jedou na půl rychlosti, ale nezastaví.',
    'Při nástroji Trolej, Měnírna nebo Vedení je síť zelená (v pořádku), žlutá (málo proudu) nebo červená (bez proudu). Panel elektrárny a měnírny ukazuje výkon a odběr.',
    'Uložené hry, které už mají trolej, jezdí dál jako dřív. Napájení v nich zapneš v panelu měnírny.' ] },
  { v: '0.94', d: '22. 12. 2026', name: 'Kabina letadla a vozidla ve správné velikosti', items: [
    'Pohled z kabiny jde otevřít i u letadla: skutečná výška, náklon v zatáčce, rychloměr, výškoměr, umělý horizont a kompas. Palubní deska se liší podle doby.',
    'Auta, autobusy, vlaky, domy a podniky jsou v kabině prostorové a mají správnou velikost. Protijedoucí auto jede ve svém pruhu a vlak sedí na kolejích i v oblouku.',
    'V kabině jsou hezčí stromy (smrky, borovice, listnáče a břízy), keře a kameny.' ] },
  { v: '0.93', d: '22. 12. 2026', name: 'Detailnější stromy na mapě a oprava Testu 3D', items: [
    'Les tvoří smrky, borovice, duby, buky a břízy s keři a mladými stromky, každý se stínem. Někde převládají jehličnany, jinde listnáče. Po kácení zůstávají pařezy.',
    'Vysázené stromky jsou hned vidět a postupně rostou. Stromy u trati a silnice jsou nižší, aby méně zakrývaly vozidla.',
    'Oprava: tlačítko laboratoře (Testu 3D) otevřené uvnitř laboratoře vedlo na neexistující stránku (chyba 404). Teď je tam „← Zpět do běžné hry“.' ] },
  { v: '0.92', d: '22. 12. 2026', name: 'Dobové noviny', items: [
    'Na Nový rok vyjdou noviny „Bohemský Návěstník“ se skutečnými událostmi daného roku (1918–2025) a s obrázkem. Vzhled se mění podle doby: rytina, tečkový rastr, barevný tisk, web.',
    'V novinách jsou i nové stroje v prodeji: lokomotivy, auta, autobusy a letadla. Nahradily dřívější okno s novou lokomotivou.',
    'Hra běží dál a objeví se jen malé upozornění, klepnutím noviny otevřeš. V Nastavení → Noviny jde zvolit „vždy ukázat“ nebo „vypnuto“.',
    'V nabídce ☰ je „📰 Archiv novin“ se všemi roky od začátku hry.' ] },
  { v: '0.91', d: '22. 12. 2026', name: 'Test 3D: vlak, domy a stromy na mapě', items: [
    'Nová hra → „🚂 Test 3D“ otevře samostatnou kopii hry s hotovou mapou. V železničním depu koupíš lokomotivu ČSD 310.0 s vagóny, pošleš ji na cestu a po mapě jede skutečný 3D model. Nahradilo to okno grafické laboratoře.',
    'V depu jsou jen vozidla, která už mají 3D model. Auta a letadla tam zatím nejsou.',
    '3D jsou i všechny vagóny, pět druhů domů a les (smrk, borovice, dub, lípa, bříza). Podniky, nádraží, koleje a tráva jsou zatím kreslené postaru.',
    'V zatáčkách sedí na kolejích přední i zadní podvozek každého vozu. Mapa jde víc přiblížit.',
    'Opraveno i v běžné hře: vagóny se už nekreslí přes stromy a domy, které stojí před nimi, a boky střech přístřešků nejsou černé.' ] },
  { v: '0.90', d: '22. 12. 2026', name: 'Nová nádraží a jízda tunelem a po mostě z kabiny', items: [
    'Jednoduché nádraží stojí na betonovém peronu po obou stranách koleje, má jednu čekárnu uprostřed a jednu ceduli (ne na každém poli).',
    'Pohled z kabiny: průjezd tunelem je vidět zevnitř – tma, světla na stropě, trubky a kabely na stěnách a denní světlo u výjezdu. Dřív vlak vyjel po povrchu kopce.',
    'Pohled z kabiny: most má mostovku ve správné výšce, zábradlí nebo ocelovou konstrukci a lana podle typu. Dřív vlak jel po hladině vody.',
    'Opraveno: přední peron se kreslil jen na prvním poli nádraží; podnik za nádražím překrýval jeho zadní část.' ] },
  { v: '0.89', d: '22. 12. 2026', name: 'Trolej a elektrické vlaky', items: [
    'Nový nástroj Železnice → ⚡ Trolej: táhni prstem po hotové trati od koleje ke koleji. Trolej se natáhne i přes zatáčky, mosty, tunely a celá nádraží (90 Kč za pole). Depo ji nepotřebuje. Stejný tah po hotové troleji ji odstraní.',
    'Tlačítko je do roku 1950 zašedlé, potom se samo odemkne.',
    'Elektrická lokomotiva jezdí jen pod trolejí. Když trolej na trase chybí, vlak čeká a napíše to. Když mu ji zbouráš nad hlavou, pomalu dojede do depa. Parní a motorové vlaky jezdí všude.',
    'Trolej se udržuje stejně draze jako kolej. Starší uložená hra, která už má elektrickou lokomotivu, dostane všechny koleje s trolejí.' ] },
  { v: '0.88', d: '22. 12. 2026', name: 'Závory na přejezdech', items: [
    'Kde silnice kříží kolej, jsou závory s výstražným křížem. Před vlakem se spustí a po jeho průjezdu zase zvednou.',
    'Auta a autobusy před spuštěnými závorami čekají v koloně, takže už neprojíždějí vlakem.' ] },
  { v: '0.87', d: '22. 12. 2026', name: 'Grafická laboratoř (3D zkouška)', items: [
    'V nabídce Nová hra přibylo tlačítko „🎨 Grafická laboratoř (zkušební)“. Otevře samostatnou kopii hry (složka lab/) s vlastními uloženými hrami, takže nijak neovlivní běžnou hru.',
    'V laboratoři je nahoře tlačítko „🚂 3D“ s otočným 3D modelem lokomotivy ČSD 310.0. Je postavený podle výkresu se skutečnými rozměry a podle fotografie stroje 310.076, i s pohyblivými ojnicemi (knihovna Three.js jen ve složce lab/). Zatím je to jen zkouška vzhledu, ve hře se model nepoužívá.' ] },
  { v: '0.86', d: '22. 12. 2026', name: 'Skutečná letadla', items: [
    'Zástupná letadla nahradilo 12 ověřených typů, které létaly v československé a české dopravě: Aero A-10 (1923), Farman Goliath, Avia F-VIIb-3m, Douglas DC-3, Il-12, Il-14, Il-18, Il-62, Tu-134, Airbus A310, Boeing 737-500 a Airbus A320. V kartě ⓘ je historie, počet kusů a rok nasazení.',
    'Letadla se prodávají od roku 1923. Rychlost a kapacita jsou ve hře zmenšené, aby vše vyšlo na mapu (rychlejší model letí rychleji a víc vydělá). Ve vývojářské simulaci vychází roční zisk letadla přibližně na 15–40 % ceny, pozdní modely jsou omezené počtem cestujících.',
    'Letadlo má teď měsíční provoz podle modelu.' ] },
  { v: '0.85', d: '22. 12. 2026', name: 'Dvě nové elektrické lokomotivy', items: [
    'Do železničního depa přibyla ČSD 363 („eso“, od roku 1984) a řada 380 (Škoda 109E, od roku 2009). Obě mají kartu ⓘ s ověřenou historií.',
    'Ostatní modely z nového kola ověřování (Avia, Praga, LIAZ, Tatra Phoenix a další) čekají na schválení, jak je nabízet v depu (zatím se nabízí jen nejnovější model druhu).' ] },
  { v: '0.84', d: '22. 12. 2026', name: 'Letiště a letadla (první verze)', items: [
    'Nová stavba Letiště (Silnice → ✈️, 4×4 polí rovné trávy): je to osobní zastávka i hangár. Klepnutím na letiště kupuješ letadla.',
    'Letadlo létá po přímce mezi dvěma letišti v různých městech: rolování, rozjezd po dráze, stoupání, let ve výšce, klesání a přistání, se stínem na zemi. Má stejné příkazy a cestující jako autobus, jízdné je ale vyšší.',
    'Letadla se prodávají od roku 1925. Modely jsou zatím zástupné (Z1, Z2, Z3), skutečné typy přijdou po ověření. Letadla se neopotřebují ani nerozbíjejí.',
    'Autobusy letiště nenavštěvují, letadla létají jen mezi letišti. Letiště je v Testovacím světě.' ] },
  { v: '0.83', d: '22. 12. 2026', name: 'Autobus pro roky 1940–1946', items: [
    'Do nabídky přibyl ověřený autobus Praga NDO (podvozek z konce 30. let, karoserie od firmy Sodomka z Vysokého Mýta) pro roky 1940–1946. V kartě ⓘ je jeho historie.',
    'Zástupný Autobus K1 už zbývá jen pro roky 1918–1929.' ] },
  { v: '0.82', d: '22. 12. 2026', name: 'Devět období hry', items: [
    'Hra má devět období: První republika (1918), Protektorát a válka (1939), Poválečná obnova (1945), Budování socialismu (1948), Normalizace (1969), Pád režimu a přechod (1989), Česká republika (1993), Evropská unie (2004) a Současnost a budoucnost (2020).',
    'Při přechodu do nového období přijde 1. ledna zpráva s krátkým popisem. Období se zobrazí v Přehledu (Finance) a po podržení na datu.',
    'Období zatím mění jen text, ne pravidla hry. Vzhled budov a měst podle období přijde až s grafikou.' ] },
  { v: '0.81', d: '22. 12. 2026', name: 'Hra začíná v roce 1918', items: [
    'Nová hra začíná 1. 1. 1918 (vznik Československa). Rok začátku se ukládá do uložené hry; starší uložení zůstávají v roce 1930.',
    'Do roku 1929 jezdí nákladní Praga L a zástupný autobus K1; z lokomotiv nejdřív malá ČSD 310.0, od 1921 423.0 a od 1923 534.0 (310.0 se prodává do 1925).',
    'Ceny a výdělky jsou stejné jako dřív (platí pro začátek hry), jen kalendář se posunul o 12 let. Při ×1 trvá rok 12 minut.' ] },
  { v: '0.80', d: '22. 12. 2026', name: 'Předválečné modely vozidel', items: [
    'Přibyly ověřené předválečné typy: nákladní Tatra 27 (1937–1946) a Tatra 24 v provedení autobus (1930–1939); parní lokomotivy ČSD 534.0 (od 1930) a 475.1 Šlechtična (od 1947).',
    'Zástupný Autobus K1 zůstává jen pro roky 1940–1946, na které nemáme ověřený typ. Tatra 43 se nabízí do roku 1936, Tatra 111 od 1947.',
    'Do roku 1947 se dají postavit dvě parní lokomotivy (423.0 a 534.0). Staré uložené hry se převedou na nový autobus (Tatra 24).' ] },
  { v: '0.79', d: '22. 12. 2026', name: 'Skutečné modely vozidel a karta ⓘ Historie', items: [
    'Auta, autobusy a lokomotivy mají skutečné typy: Tatra 43, 111, 138, 148 a 815; Škoda 706 RO a RTO, Karosa ŠM 11, B 731 a B 931, Mercedes-Benz Citaro; lokomotivy ČSD 423.0, 475.1 Šlechtična, 556.0 „štokr“, 720, 751 Bardotka a 150. Do roku 1946 jezdí zástupný autobus (K1), protože pro něj nemáme ověřené údaje.',
    'V depu u každého modelu rozklikneš ⓘ Historie modelu: výrobce, roky výroby, počet vyrobených kusů (když je znám), krátký popis a zdroj údajů.',
    'Model se v depu nabízí v době, kdy ve hře začíná; novější lokomotivy přicházejí později (Šlechtična 1947, štokr 1951, 720 v 1958, Bardotka 1964, řada 150 v 1978). Do roku 1947 je v nabídce jen malá parní lokomotiva.',
    'Staré uložené hry se převedou na nejbližší model (VERSION 37). Výkon a ceny zůstávají podle stupně modelu, ne podle skutečných hodnot.' ] },
  { v: '0.78', d: '22. 12. 2026', name: 'Nové názvy aut', items: [
    'Nákladní auta se jmenují Soda N1–N3 (dřív Poda). Autobusy se jmenují Karoza K1–K3 (dřív Brada).' ] },
  { v: '0.77', d: '22. 12. 2026', name: 'Záchrana před bankrotem', items: [
    'Když firma zkrachuje, hra už hned neskončí: nabídne se půjčka v bance. Pokud by půjčka firmu vytáhla z mínusu, hra pokračuje.',
    'Když je půjčka vyčerpaná, nabídne se nouzový prodej všech vozidel (za 70 % ceny), ale jen když by firmu opravdu zachránil.',
    'Pokud nic nepomůže, zůstane Nová hra a Nahrát hru.' ] },
  { v: '0.76', d: '22. 12. 2026', name: 'Pomalejší herní čas (rok ≈ 12 minut)', items: [
    'Čas ve hře běží pomaleji, podobně jako v OpenTTD: při ×1 trvá den 2 vteřiny, měsíc minutu a rok (pořád 360 dní, 12 měsíců) asi 12 minut. Dřív to bylo 6 minut.',
    'Výroba, jízda, cestující i růst měst jsou za vteřinu stejně rychlé jako dřív, takže vydělávání se nezměnilo. Zpomalil se jen kalendář: roky, ceny po inflaci, stárnutí vozidel a nové modely přijdou později.',
    'Měsíční částky jsou odpovídajícím způsobem větší (provoz aut a silnic, úrok 2 % měsíčně, výmoly). V panelech podniků je „ks za den“ dvojnásobné.' ] },
  { v: '0.75', d: '22. 12. 2026', name: 'Období a modely vozidel podle roku (rozpracované)', items: [
    'Nový datový soubor eras.js: tři období (První republika, Socialistická éra, Současnost), modely vozidel a budovy podle roku. Města se zatím nemění.',
    'V depu se nabízí nejnovější model auta a autobusu, který se v daném roce prodává (Soda N1/N2/N3, Karoza K1/K2/K3); vyšší modely vozí víc a jezdí rychleji. V roce 1930 je všechno jako dřív.',
    'Vozidlo si pamatuje model z doby nákupu; 1. ledna hlásí zpráva nové modely a začátek nové doby.' ] },
  { v: '0.74', d: '22. 12. 2026', name: 'Kabina: rozhlížení do stran a víc detailů', items: [
    'V pohledu z kabiny se lze rozhlédnout doleva i doprava: táhni prstem, drž tlačítka ◀ ▶ nebo šipky na klávesnici. Po puštění se pohled vrátí dopředu a kapota při otočení odjede.',
    'Kabina auta: sluneční clona, vnitřní zrcátko, houpající se ozdoba, blinkry při zatáčení, řadicí páka, počítadlo kilometrů a odlesk na kapotě.',
    'Kabina vlaku: záře z topeniště, mosazné potrubí, regulátor podle rychlosti, hodiny, píšťalová šňůra a kontrolky (stojí / čeká na semafor).' ] },
  { v: '0.73', d: '22. 12. 2026', name: 'Jednosměrné semafory, bez nástroje Výhybna', items: [
    'Klepnutí na postavený semafor ho změní na jednosměrný (široká žlutá cedulka se šipkou na sloupku ukazuje povolený směr); další klepnutí šipku otočí a třetí semafor odstraní.',
    'Vlak v protisměru za jednosměrný semafor nevjede (po delším čekání se vrátí do depa).',
    'Semafor má hezčí vzhled: betonový základ, sloupek s přírubou, hlavice s kulatými čočkami, stříškami, odleskem a zářením rozsvíceného světla.',
    'Nástroj Výhybna je pryč – výhybnu si postavíš z kolejí sám. Vlaky na jednokolejce se v ní minou dál.' ] },
  { v: '0.72', d: '22. 12. 2026', name: 'Okamžité uhýbání a správné couvání vlaku', items: [
    'Vlak, který se potkal s protijedoucím u semaforů, uhne do výhybny už po zhruba sekundě (dřív čekal přes 40 s).',
    'Couvání je vidět správně: lokomotiva couvá a vagóny jsou před ní (už se „neskládají“ na lokomotivu). Po zajetí do výhybny se vlak otočí a vyjede lokomotivou napřed.',
    'Pohled z kabiny: u kolejí už nestojí zbytečně mnoho sloupů (v pohledu shora nejsou).' ] },
  { v: '0.71', d: '22. 12. 2026', name: 'Výhybna a uhýbání vlaků na jednokolejné trati', items: [
    'Nový nástroj Železnice → Výhybna: klepni na první ze 6 rovných polí koleje a vedle se postaví vedlejší kolej (smyčka), kde se mohou dva vlaky minout.',
    'Dva vlaky proti sobě na jednokolejné trati se semafory se už nezablokují navždy: jeden uhne do výhybny, druhý projede a pak jede dál.',
    'Dva vlaky, které vjížděly za semafor ve stejném okamžiku, se už nesrazí (úsek je od vjezdu „zabraný“).',
    'Oprava „blikání bokem“: lokomotiva se na jeden snímek otočila o 180° (a „poskočila“ bokem), když byl cíl kroku přesně tam, kde vlak stál. Navíc se lokomotiva natáčí podle skutečné stopy jako vagóny.',
    'Testovací svět má jednokolejnou trať s výhybnou a semafory (y 92).' ] },
  { v: '0.70', d: '22. 12. 2026', name: 'Velké nádraží jako celek (beton, střecha)', items: [
    'Velké nádraží (víc kolejí) stojí na betonovém podloží přes celou plochu, takže vypadá jako jeden celek (inspirace TTD).',
    'Mezi páry kolejí jsou ostrovní nástupiště se sloupky a lavičkami a přes ně lehká průhledná střecha přes obě sousední koleje.' ] },
  { v: '0.69', d: '22. 12. 2026', name: 'Semafory se dvěma světly, hezčí velká nádraží', items: [
    'Semafor má červené i zelené světlo (svítí jedno). Červená svítí, když před ním vlak čeká nebo na něm stojí, jinak zelená (dřív byla skoro vždy jen červená).',
    'Velké nádraží: koleje vedle sebe už se nekříží, mezi páry kolejí jsou ostrovní nástupiště s jednou souvislou střechou.',
    'Oprava: lokomotiva na zlomu koleje se při jízdě z šikmé na rovnou nakreslila na chvíli čelem vzad.' ] },
  { v: '0.68', d: '22. 12. 2026', name: 'Široká nádraží (2 až 8 kolejí)', items: [
    'Nádraží jde postavit tažením obdélníku: kratší strana = počet kolejí (2 až 8), delší = délka. Mezi kolejemi jsou nástupiště se střechami.',
    'Na obou koncích se automaticky položí rozjezd (sloupec koleje přes všechny koleje), kam napojíš trať. Vlak si vybere volnou kolej; když jsou všechny obsazené, počká („čeká na volnou kolej nádraží“).',
    'Vlaky vyjíždějící z jednoho depa se už nesrazí ve vratech: další počká, až je před depem volno.',
    'Testovací svět má široké nádraží (3 koleje × 8 polí) s přívody a depem.' ] },
  { v: '0.67', d: '22. 12. 2026', name: 'Překládky a oprava čekajících cestujících', items: [
    'Chyba od testera: na zastávce čekali lidé i do měst, kam nic nejezdí, zaplnili ji a autobus pak neměl koho vozit. Teď přicházejí jen lidé (a pošta) do měst, která zastávka opravdu obsluhuje (vozidlo má v trase tuto zastávku i zastávku v tom městě); starší čekající do neobsluhovaných měst zmizí.',
    'Překládky: u příkazu trasy (nákladní auto a vlak) jde přepnout „📥 složit do skladu“ (náklad se vyloží do skladu zastávky, nic se neplatí) a „📤 naložit ze skladu“ (jiné vozidlo sklad odveze). Sklad je vidět v informacích o zastávce.',
    'Výdělek za přeloženou dávku se vyplatí při konečném vyložení z celé vzdálenosti od původního zdroje a rozdělí se mezi vozidla podle jejich úseků.' ] },
  { v: '0.66', d: '21. 12. 2026', name: 'Trasa s až 20 zastávkami', items: [
    'Vozidlo (nákladní auto, autobus i vlak) už nemá jen Odkud a Kam: v panelu je seznam příkazů (trasa) až s 20 zastávkami, které objíždí dokola.',
    'U každé zastávky jde změnit stanici (◀ ▶), zapnout „plno“ (čeká na plný náklad), posunout nahoru (↑) a odebrat (✖). Tlačítko ➕ přidá další zastávku. ▶ ukazuje, kam vozidlo jede.',
    'Autobus a vlak nakládají cestující a poštu směrem k další zastávce trasy; zboží se platí od zastávky, kde se naložilo.',
    'Uložené hry se převedou (VERSION 35). Překládky a široká nádraží s víc kolejemi přijdou v dalších krocích.' ] },
  { v: '0.65', d: '21. 12. 2026', name: 'Semafory a srážky vlaků', items: [
    'Nový nástroj Železnice → 🚦 Semafor (150 Kč): klepni na rovnou kolej. Semafor dělí trať na úseky; vlak nevjede za semafor, dokud je úsek za ním obsazený jiným vlakem (světlo svítí červeně, ve stavu vlaku „čeká před semaforem“). Klepnutím na semafor ho odstraníš.',
    'Srážky: když se vlaky dotknou (rychlejší dojede pomalejší, nebo se potkají na jedné koleji), oba se zničí i s nákladem, zaplatíš pokutu 3000 Kč a na místě hoří vrak (30 dní). Chrání jen semafory.',
    'Dva protijedoucí vlaky na jedné koleji se u semaforů zablokují; po chvíli jeden sám couvne do depa. Pro dva vlaky na jedné trati je zatím potřeba druhá kolej (směrové semafory a výhybny jsou v plánu).',
    'Uložená hra má semafory a vraky (VERSION 34, starší hry se načtou).' ] },
  { v: '0.64', d: '21. 12. 2026', name: 'Tunely: rovné vjezdy', items: [
    'Chyba: koleje a silnice končily uprostřed pole před tunelem a vjezd (rám) stál stranou, takže tunel graficky nenavazoval. Teď vedou až k otvoru.',
    'Vjezdy tunelu se při stavbě srovnají: vjezdové pole i pole před ním dostanou rovný terén (kopec se tam lehce zařízne), takže vlak ani auto nejedou do svahu. Zařezání se připočítá k ceně tunelu.',
    'Vjezd smí být i na šikmém svahu (dřív jen na svahu ve směru tunelu).',
    'Nový vzhled vjezdu podle TTD: nízký zaoblený kamenný oblouk s tmavým otvorem, do kterého kolej nebo silnice přímo vjíždí (dřív tenký rám).',
    'Výjezd z tunelu (strana k divákovi zády) se už nekreslí jako rám ve vzduchu: kolej nebo silnice prostě zmizí pod svahem.' ] },
  { v: '0.63', d: '21. 12. 2026', name: 'Větší testovací svět', items: [
    'Testovací svět je větší (96 × 96) a má řeku s mosty pro silnici i koleje, tři města spojená silnicí a dvě tratě.',
    'Řetězec podniků: uhelný důl, železný důl, huť, továrna, elektrárna; lesní těžba s pilou, lom s cihelnou; farma s mlýnem. U každého je nádraží.',
    'Na jihu je železniční a silniční tunel pod kopcem, pozvolný svah s kolejí a silnicí a kopcovitý terén.' ] },
  { v: '0.62', d: '21. 12. 2026', name: 'Kolony aut', items: [
    'Auta a autobusy už nejezdí jedno přes druhé: za vozidlem před sebou počkají a jedou v koloně.',
    'Ve stavu vozidla uvidíš „🚦 stojí v koloně za vozidlem“.',
    'Vlaky se zatím ještě nezdržují (to přijde další krok: semafory na trati).' ] },
  { v: '0.61', d: '21. 12. 2026', name: 'Pohled z kabiny i u aut', items: [
    'Tlačítko „👁 Z kabiny“ mají teď i nákladní auta, autobusy a poštovní auta (jedoucí).',
    'Auto jede v pravém pruhu: vidíš kapotu v barvě vozidla, stěrače, zrcátka, volant (natáčí se v zatáčkách), rychloměr a palivo.',
    'V pohledu se objevují i ostatní vozidla na cestě.' ] },
  { v: '0.60', d: '21. 12. 2026', name: 'Sestavovač vlaku', items: [
    'Nákup vlaku v železničním depu je přehlednější: nahoře vidíš sestavu vlaku (lokomotiva a vagóny s ikonou i názvem nákladu).',
    'Záložky Lokomotivy a Vagóny, jedno tlačítko pro koupi a „⚡ Hotový vlak“ (lokomotiva + vagóny zvoleného nákladu jedním klepnutím).',
    'Klepnutím na vagón v sestavě ho odebereš (vrátí se část ceny); volná místa a krátké nádraží jsou vidět.',
    'Zmizelo „Vyslat vše“ a „Vše do depa“: každé vozidlo v depu má vlastní tlačítko ▶ Vyslat.',
    'Lokomotivy, které ještě nejsou v prodeji (podle roku), se v nabídce vůbec neukazují.',
    'V okně depa zmizelo „➖ Vagón“; vagóny se odebírají v sestavovači.',
    'Vagóny v seznamu vozidel v depu jsou čitelné (dřív to byla šedá kolečka).' ] },
  { v: '0.59', d: '21. 12. 2026', name: 'Testovací svět', items: [
    'Nová hra → „🧪 Testovací svět (vývoj)“: malá plochá mapa se vším hned postaveným.',
    'Dvě města spojená silnicí se zastávkami a depem; uhelný důl a elektrárna spojené kolejí s nádražími a železničním depem.',
    'Slouží k rychlému ověření vozidel a kreslení, ne k hraní; začínáš s 500 000 Kč.' ] },
  { v: '0.58', d: '21. 12. 2026', name: 'Kratší vagóny', items: [
    'Vagóny jsou kratší (14 m místo 19 m), vlak vypadá proporčněji a na nádraží se vejde víc vagónů.' ] },
  { v: '0.57', d: '21. 12. 2026', name: 'Pohled z kabiny: méně blikání, víc detailů', items: [
    'Kamera v kabině jede plynule (dřív se trhala po krocích simulace) a plynuleji se zatáčí.',
    'Koleje a silnice už na dálku neblikají: kolejnice jsou vždy aspoň pixel široké a pražce i čára na silnici mizí postupně.',
    'Víc detailů: sloupy telegrafu u trati, keře, kameny, kytičky a skvrnky v trávě, tři druhy stromů.',
    'Domy mají dveře a komín s kouřem, podniky okna a kouřící komíny, zastávky stříšku a lavičku.' ] },
  { v: '0.56', d: '21. 12. 2026', name: 'Plynulé 45° oblouky', items: [
    'Pole, kde se rovná kolej láme do šikmé, se kreslí jako plynulý oblouk a vlak v něm zatáčí plynule, ne ostrým zlomem.',
    'V pohledu z kabiny se tento oblouk zatím kreslí jako zlom.' ] },
  { v: '0.55', d: '21. 12. 2026', name: 'Zvuky', items: [
    'Hra má zvuky: klepnutí, stavba, cinknutí při výdělku, píšťala a šum vlaku, motor aut.',
    'Zvuk i hlasitost nastavíš v Nastavení; vlak je slyšet podle toho, jak je blízko středu obrazovky.' ] },
  { v: '0.54', d: '21. 12. 2026', name: 'Pohled z kabiny', items: [
    'Klepni na jedoucí vlak a zvol „👁 Z kabiny“: uvidíš trať očima strojvedoucího.',
    'Pohled ukazuje terén, koleje, domy, stromy, podniky a zastávky, kabinu s přístroji a další zastávku.',
    'Zavřeš ho tlačítkem ✕ nebo klávesou Esc. Mosty a tunely se zatím nekreslí.' ] },
  { v: '0.53', d: '21. 12. 2026', name: 'Železo, huť a továrna', items: [
    'Nový řetězec: železný důl (ruda) + uhlí → huť (ocel) → továrna (výrobky) → města.',
    'Uhlí teď vozíš i do hutě, ne jen do elektrárny; huť potřebuje rudu i uhlí.',
    'Výrobky zrychlují růst měst (nová potřeba „Výrobky“); auta a vagóny na rudu, ocel a výrobky koupíš v depu.' ] },
  { v: '0.51', d: '21. 12. 2026', name: 'Verze a datum v seznamu změn', items: [
    'Seznam změn ukazuje číslo verze (a u novějších záznamů datum); verze je vidět i v hlavním menu.' ] },
  { v: '0.50', name: 'Voda a seznam změn', items: [
    'Studny po mapě a vodojem (1×1) ve městě; vodu vozí auta i vlaky (cisternový vagón).',
    'Činžáky se staví jen ve městech zásobených cihlami i vodou; město s vodou roste rychleji.',
    'Nastavení → Co je nového: tento seznam změn.' ] },
  { v: '0.47', name: 'Farma a mlýn', items: [
    'Nový řetězec: farma (obilí) → mlýn → jídlo do měst; jídlo zrychluje růst měst.',
    'Obilí a jídlo vozí auta i vlaky (nové vagóny).' ] },
  { v: '0.46', name: 'Cihly pro činžáky', items: [
    'Největší dům (činžák) se bez dodávky cihel nepostaví; stávající zůstanou stát.' ] },
  { v: '0.45', name: 'Šikmé koleje', items: [
    'Koleje lze klást i pod úhlem 45° (táhnutím šikmo), vlaky na nich jedou otočené.',
    'Šikmé koleje se nenapojují na nádraží, mosty ani tunely a nejdou na svahu.',
    'Oprava: tlačítka vpravo už neujíždějí doleva; zmizela úvodní hláška „Táhni prstem“.' ] },
  { v: '0.42', name: 'Okno depa, posouvání oken', items: [
    'Okno depa a Nová vozidla podle OpenTTD.',
    'Okna se dají posouvat za úchyt; opraveno ujíždění menu.' ] },
  { v: '0.41', name: 'Lom a cihelna', items: [
    'Nové podniky: lom (kámen) a cihelna (cihly); cihly vozíš do měst.' ] },
  { v: '0.40', name: 'Vzhled a vyvážení', items: [
    'Kostel a činžák v novém stylu (oblouky, římsy, válcové prvky).',
    'Domy s taškami, okny, komíny a podezdívkou na svahu.',
    'Nižší sazby za cestující a poštu (asi o třetinu).' ] },
  { v: '0.37', name: 'Minimapa a koleje', items: [
    'Minimapa s posouváním a legendou.',
    'Oblouky kolejí v zatáčkách a plynulá jízda vlaků po nich.' ] },
  { v: '0.35', name: 'Ikony a zastávky', items: [
    'Ikonová stavební lišta, nové ikony (most, tunel, depo).',
    'Zastávky: viditelný dosah, tabulka co přijímá, nádraží i na volné trávě.',
    'Prostorovější podniky a vlaková kola (točící se paprsky, táhla).' ] },
  { v: '0.33', name: 'Vozidla a depa', items: [
    'Auta a autobusy ve stylu vlaků, správná kola.',
    'Depa mají vrata a dají se otáčet; buldozer i v nabídkách Silnice a Železnice.' ] },
  { v: '0.31', name: 'Mosty, tunely, přehledy', items: [
    'Železniční mosty, rovná mostovka přes údolí, bourání celého mostu najednou, portál tunelu.',
    'Přehled vozidel a financí, výkup železa při bourání, postupný odpis vozidel.',
    'Posun mapy šipkami, WASD a myší na okraji okna.' ] },
];

export const GAME_VERSION = CHANGELOG[0].v;
