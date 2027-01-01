// Další české hrady a zámky, jen na skutečné mapě Česka a Československa (na náhodných mapách se nic nemění). Jen data; tvary jsou v lab/world3d/hrady3d.js.
// geo = skutečná poloha (přibližná), want = na čem při hledání místa záleží [výška, les, voda], ostatní pole jako v CASTLES (sights.js).
// Texty jen popisují, co je vidět. Pořadí = pořadí umisťování; nový hrad přidej na konec, ať se už umístěné neposunou.
export const REAL_CASTLES = {
  konopiste: { name: 'Konopiště', dl: 3, dp: 3, base: 75, geo: [49.779, 14.657], want: [0.6, 2, 1], text: 'zámek s kulatými věžemi uprostřed velkého parku' },
  zvikov: { name: 'Zvíkov', dl: 3, dp: 3, base: 60, geo: [49.439, 14.192], want: [0.4, 1, 8], text: 'královský hrad na skále nad soutokem Vltavy a Otavy, s hranatou věží Markomankou' },
  orlik: { name: 'Orlík', dl: 3, dp: 3, base: 75, geo: [49.513, 14.170], want: [0.4, 1, 8], text: 'bílý zámek s kulatými nárožními věžemi na skále nad Vltavou' },
  sternberk: { name: 'Český Šternberk', dl: 4, dp: 2, base: 60, geo: [49.810, 14.927], want: [0.6, 1, 6], text: 'dlouhý hrad na úzkém skalním hřebeni nad Sázavou' },
  kunetice: { name: 'Kunětická hora', dl: 3, dp: 3, base: 60, geo: [50.080, 15.812], want: [1, 0.5, 0], text: 'hrad na osamělém kopci, který je v rovině Polabí vidět na desítky kilometrů' },
  pernstejn: { name: 'Pernštejn', dl: 3, dp: 3, base: 75, geo: [49.451, 16.318], want: [1, 3, 1], text: 'mohutný hrad plný arkýřů, s dřevěným mostkem k samostatné věži' },
  bouzov: { name: 'Bouzov', dl: 3, dp: 3, base: 75, geo: [49.705, 16.891], want: [1, 1.5, 0], text: 'romanticky přestavěný hrad s vysokou věží a strmými střechami' },
  helfstyn: { name: 'Helfštýn', dl: 4, dp: 3, base: 60, geo: [49.517, 17.629], want: [1.4, 1.5, 0], text: 'rozlehlá zřícenina s dlouhými hradbami a několika branami za sebou' },
  pec: { name: 'Pec pod Sněžkou', dl: 3, dp: 2, base: 75, geo: [50.655, 15.732], want: [-0.5, 1, 0], late: 1949, resort: 1024, text: 'horské středisko v údolí pod Sněžkou. Od roku 1949 odsud jezdí lanovka přes Růžovou horu až na vrchol' },   // resort = není to hrad; jen na mapě aspoň tak velké; stojí asi o 10 polí jižněji než doopravdy, ať se mezi ni a Sněžku vejde celý svah
  valtice: { name: 'Zámek Valtice', dl: 4, dp: 3, base: 75, geo: [48.741, 16.755], want: [0.2, 0.2, 0], min: 1024, text: 'rozlehlý barokní zámek Lichtenštejnů. S Lednicí ho spojuje krajina rybníků, alejí a drobných zámečků, od roku 1996 památka UNESCO' },   // min = nejmenší mapa, kam se vejde
};
