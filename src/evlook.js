// Podoba elektrických aut a autobusů ve zjednodušených modelech pohledu z kabiny (cabcars.js), které 3D mapa používá i z dálky. Klíč = id modelu v eras.js.
// Délky (L, metry) a barvy odpovídají podrobným modelům v lab/models/electric3d.js; bat = schránky na střeše [od zádi, do, výška].
export const EV_LOOK = {
  sor_ebn: { L: 10.4, body: '#eceeed', band: '#3f9a4a', upper: '#38424a', roof: '#eceeed', bat: [[5, 6.8, 0.2]] },
  skoda_perun: { L: 12, body: '#2a8a4e', band: '#2a8a4e', upper: '#333d45', roof: '#eef0ef', bat: [[1.1, 3.9, 0.32], [4.6, 7.6, 0.32]] },
  skoda_ecity: { L: 12.1, body: '#b52a24', band: '#b52a24', upper: '#30383f', roof: '#d5d9dc', bat: [[2.2, 10.8, 0.36]] },
  tesla_semi: { L: 12.1, bed: 8 },   // tahač s krátkým návěsem
};
