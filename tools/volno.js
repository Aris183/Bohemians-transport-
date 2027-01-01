// Uvolní v Testovacím světě louku pod náhorní rovinou s kanálem (x 49–59, y 68–78) a místo zkušební přehrady (x 21–37, y 71–84) a silnici nad tunelem (x 43–44, y 82–85) a kopeček s lanovkou (x 0–20, y 71–85) a rozhledny (y 65). Zkoušky, které si tam stavějí vlastní trať nebo silnici, ji volají hned po spuštění světa.
module.exports = p => p.evaluate(async () => {
  const { state: s } = await import('/src/state.js'), Sh = await import('/src/ships.js'), W = await import('/src/world.js');
  for (const [X, Y, keep] of [[[49, 59], [68, 78]], [[21, 37], [71, 84]], [[43, 44], [82, 85], 1], [[0, 20], [71, 85]], [[0, 18], [65, 65]]]) {
    const at = o => o.x >= X[0] && o.x <= X[1] && o.y >= Y[0] && o.y <= Y[1];
    s.stations = s.stations.filter(o => !at(o)); s.depots = s.depots.filter(o => !at(o)); s.trucks = s.trucks.filter(k => !at(k)); s.sights = s.sights.filter(o => !at(o)); s.walls = null;
    for (let y = Y[0]; y <= Y[1]; y++) for (let x = X[0]; x <= X[1]; x++) { if (s.pline[y][x]) continue; for (const k of ['map', 'bld', 'house', 'road', 'rail', 'bridge', 'stock', 'fnd', 'bw']) s[k][y][x] = 0; s.org[y][x] = null; }
    for (let y = Y[0]; y <= Y[1]; y++) for (let x = X[0]; x <= X[1]; x++) if (!keep) s.hgt[y][x] = 0;
  }
  Sh.waterChanged(); W.heightsChanged();
});
