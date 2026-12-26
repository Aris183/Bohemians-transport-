// Osobní auta do garáže v sídle firmy (garage.js). Jen data: auta jsou pro zábavu, nic nevozí a nevydělávají. Podobu ve 3D mají v lab/models/cars3d.js, z dálky v cabcars.js.
// from = od kterého roku jde auto koupit (dál zůstává v prodeji jako veterán), len = délka modelu v metrech, gift = nejde koupit, jen získat; up = za kolik sekund se rozjede naplno.
// speed = pole za krok při PACE 1 jako v eras.js: 0,07 odpovídá 40 km/h (Tatra 43), tedy km/h × 0,00175.
export const CARS = [
  { id: 'praga_alfa', name: 'Praga Alfa', kind: 'car', len: 3.9, from: 1913, speed: 0.098, cap: 4, cost: 2500, up: 9, color: '#23507a', open: true,
    info: { maker: 'Praga (Praha-Libeň)', country: 'Rakousko-Uhersko, Československo', made: '1913–1942', units: 9257, kmh: 56, verified: true, source: 'cs.wikipedia.org (26. 12. 2026)', text: 'Lidový vůz z roku 1913, první provedení se čtyřmi sedadly a plátěnou střechou. Válka výrobu přerušila, znovu se rozjela v roce 1923.' } },
  { id: 'tatra_87', name: 'Tatra 87', kind: 'car', len: 4.74, from: 1937, speed: 0.28, cap: 5, cost: 9000, up: 8, color: '#8d979c', low: true,
    info: { maker: 'Tatra (Kopřivnice)', country: 'Československo', made: '1937–1950', units: 3023, kmh: 160, verified: true, source: 'cs.wikipedia.org (26. 12. 2026)', text: 'Aerodynamická limuzína s ploutví na zádi. Vzduchem chlazený osmiválec má vzadu.' } },
  { id: 'wikov_kapka', name: 'Wikov 35 Kapka', kind: 'car', len: 4.3, from: 1931, speed: 0.193, cap: 4, cost: 9000, up: 11, color: '#7a2230', low: true, gift: true,   // jen jako odměna za kapitolu příběhu (story.js)
    info: { maker: 'Wikov (Prostějov)', country: 'Československo', made: '1931', kmh: 110, verified: true, source: 'cs.wikipedia.org (26. 12. 2026)', text: 'Kapkovitý vůz na podvozku typu 35, ukázaný na podzimním pražském autosalonu roku 1931. Do sériové výroby se nedostal, proto ho nejde koupit.' } },
  { id: 'skoda_120', name: 'Škoda 120', kind: 'car', len: 4.16, from: 1976, speed: 0.25, cap: 5, cost: 4000, up: 8, color: '#b3271f',
    info: { maker: 'AZNP (Mladá Boleslav)', country: 'Československo', made: '1976–1990', units: 2020250, unitsNote: 'všechny typy 105 až 136', kmh: 143, verified: true, source: 'cs.wikipedia.org (26. 12. 2026)', text: 'Rodinný sedan s motorem vzadu a zavazadlovým prostorem vpředu. Podle provedení jel 130 až 153 km/h.' } },
];
