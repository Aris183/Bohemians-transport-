// Osobní auta do garáže v sídle firmy (garage.js). Jen data: auta jsou pro zábavu, nic nevozí a nevydělávají. Podobu ve 3D mají v lab/models/cars3d.js, z dálky v cabcars.js.
// from = od kterého roku jde auto koupit (dál zůstává v prodeji jako veterán), len = délka modelu v metrech, gift = nejde koupit, jen získat; up = za kolik sekund se rozjede naplno.
// speed = pole za krok při PACE 1 jako v eras.js: 0,07 odpovídá 40 km/h (Tatra 43), tedy km/h × 0,00175.
export const CARS = [
  { id: 'praga_alfa', name: 'Praga Alfa', kind: 'car', len: 3.9, from: 1913, speed: 0.098, cap: 4, cost: 2500, up: 9, color: '#23507a', open: true,
    info: { maker: 'Praga (Praha-Libeň)', country: 'Rakousko-Uhersko, Československo', made: '1913–1942', units: 9257, kmh: 56, verified: true, source: 'cs.wikipedia.org (26. 12. 2026)', text: 'Lidový vůz z roku 1913, první provedení se čtyřmi sedadly a plátěnou střechou. Válka výrobu přerušila, znovu se rozjela v roce 1923.' } },
  { id: 'skoda_popular', name: 'Škoda Popular', kind: 'car', len: 3.8, from: 1934, speed: 0.175, cap: 4, cost: 3500, up: 10, color: '#2f5d4a',
    info: { maker: 'ASAP Škoda (Mladá Boleslav)', country: 'Československo', made: '1933–1946', units: 19542, kmh: 100, verified: true, source: 'cs.wikipedia.org (26. 12. 2026)', text: 'Lehký a dostupný vůz s páteřovým rámem, který vrátil Škodovku mezi první. Podle provedení jel 80 až 110 km/h.' } },
  { id: 'tatra_87', name: 'Tatra 87', kind: 'car', len: 4.74, from: 1937, speed: 0.28, cap: 5, cost: 9000, up: 8, color: '#8d979c', low: true,
    info: { maker: 'Tatra (Kopřivnice)', country: 'Československo', made: '1937–1950', units: 3023, kmh: 160, verified: true, source: 'cs.wikipedia.org (26. 12. 2026)', text: 'Aerodynamická limuzína s ploutví na zádi. Vzduchem chlazený osmiválec má vzadu.' } },
  { id: 'wikov_kapka', name: 'Wikov 35 Kapka', kind: 'car', len: 4.3, from: 1931, speed: 0.193, cap: 4, cost: 9000, up: 11, color: '#7a2230', low: true, gift: true,   // jen jako odměna za kapitolu příběhu (story.js)
    info: { maker: 'Wikov (Prostějov)', country: 'Československo', made: '1931', kmh: 110, verified: true, source: 'cs.wikipedia.org (26. 12. 2026)', text: 'Kapkovitý vůz na podvozku typu 35, ukázaný na podzimním pražském autosalonu roku 1931. Do sériové výroby se nedostal, proto ho nejde koupit.' } },
  { id: 'skoda_tudor', name: 'Škoda 1101 Tudor', kind: 'car', len: 4.05, from: 1946, speed: 0.17, cap: 4, cost: 4200, up: 11, color: '#6f7f6a', gift: true,   // jen jako odměna za kapitolu 2 příběhu (story.js)
    info: { maker: 'AZNP (Mladá Boleslav)', country: 'Československo', made: '1946–1952', units: 71591, unitsNote: 'všechny verze typů 1101 a 1102', kmh: 97, verified: true, source: 'cs.wikipedia.org (28. 12. 2026)', text: 'Poválečná Škodovka se dvěma dveřmi, odtud přezdívka Tudor (anglicky two door). Podle provedení jela 90 až 100 km/h a hodně se jich vyvezlo.' } },
  { id: 'tatra_603', name: 'Tatra 603', kind: 'car', len: 5.07, from: 1956, speed: 0.28, cap: 6, cost: 10000, up: 8, color: '#1d2f4f', low: true,
    info: { maker: 'Tatra (Kopřivnice)', country: 'Československo', made: '1956–1975', units: 20422, kmh: 160, verified: true, source: 'cs.wikipedia.org (26. 12. 2026)', text: 'Velký vůz pro úřady a ředitele, běžný zájemce si ho koupit nemohl. Vzduchem chlazený osmiválec má vzadu.' } },
  { id: 'skoda_1000mb', name: 'Škoda 1000 MB', kind: 'car', len: 4.17, from: 1964, speed: 0.21, cap: 5, cost: 3800, up: 10, color: '#d9d0a8',
    info: { maker: 'AZNP (Mladá Boleslav)', country: 'Československo', made: '1964–1969', units: 443141, unitsNote: 'i s typem 1100 MB', kmh: 120, verified: true, source: 'skoda-storyboard.com, Wikipedia (26. 12. 2026)', text: 'První Škoda se samonosnou karoserií a motorem vzadu, vyráběná v nové továrně.' } },
  { id: 'skoda_120', name: 'Škoda 120', kind: 'car', len: 4.16, from: 1976, speed: 0.25, cap: 5, cost: 4000, up: 8, color: '#b3271f',
    info: { maker: 'AZNP (Mladá Boleslav)', country: 'Československo', made: '1976–1990', units: 2020250, unitsNote: 'všechny typy 105 až 136', kmh: 143, verified: true, source: 'cs.wikipedia.org (26. 12. 2026)', text: 'Rodinný sedan s motorem vzadu a zavazadlovým prostorem vpředu. Podle provedení jel 130 až 153 km/h.' } },
];
// Lodičky do garáže (lodka.js): boat = pluje po vodě, oars = má vesla. Obecné typy, ne konkrétní výrobky. Rychlost ve stejných jednotkách jako auta.
export const BOATS = [
  { id: 'lodka_vesla', name: 'Dřevěná loďka', kind: 'car', boat: true, oars: true, len: 4.2, from: 1900, speed: 0.021, cap: 3, cost: 400, up: 2.5, color: '#8a5a32', info: { made: 'na vesla', kmh: 12, verified: false, text: 'Obyčejná prkenná loďka na vesla, jakou měl kdekdo u řeky. Nikam nespěchá.' } },
  { id: 'lodka_motor', name: 'Motorový člun', kind: 'car', boat: true, len: 5.2, from: 1925, speed: 0.079, cap: 4, cost: 3000, up: 4, color: '#f0ede2', info: { made: 'se závěsným motorem', kmh: 45, verified: false, text: 'Lehký člun s motorem na zádi a malým čelním sklem. Na přehradu jako stvořený.' } },
];
