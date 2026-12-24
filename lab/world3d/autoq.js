// Automatická kvalita: podle délky snímků ubere stupeň, a když je dlouho rezerva, vrátí ho. Čistý výpočet bez obrazovky, aby šel otestovat.
// Rozhoduje medián z okna 1,5 s, takže jeden dlouhý snímek nic nezpůsobí. Mezi SLOW a FAST se neděje nic a každý stupeň se zkouší nejvýš dvakrát: kvalita proto nemůže kmitat.
export const LEVELS = ['low', 'medium', 'high'];
const SLOW = 1000 / 24, FAST = 1000 / 45, WIN = 1500, BAD = 3, GOOD = 20, REST = 2000;   // ms na snímek; ms okna; kolik oken po sobě ubírá / přidává; klid po změně
const CRAWL = 1000 / 16, STUCK = 14;   // i nízká kvalita pod 16 snímků za vteřinu zhruba 20 s v kuse: auto.stuck, hra nabídne 2D mapu
export class AutoQuality {
  constructor(top = 'medium') { this.top = LEVELS.indexOf(top); this.downs = [0, 0, 0]; this.buf = new Float32Array(400); this.reset(); }
  reset() { this.n = 0; this.sum = 0; this.bad = 0; this.good = 0; this.rest = REST; this.crawl = 0; this.stuck = false; }
  // dt = délka snímku v ms, level = současný stupeň. Vrací nový stupeň, nebo null.
  feed(dt, level) {
    if (dt > 1000) { this.reset(); return null; }   // hra byla na pozadí
    if (this.rest > 0) { this.rest -= dt; return null; }
    if (this.n < this.buf.length) this.buf[this.n++] = dt; this.sum += dt; if (this.sum < WIN) return null;
    const m = this.buf.subarray(0, this.n).sort()[this.n >> 1], i = LEVELS.indexOf(level); this.n = 0; this.sum = 0;
    this.bad = m > SLOW ? this.bad + 1 : 0; this.good = m < FAST ? this.good + 1 : 0;
    this.crawl = i === 0 && m > CRAWL ? this.crawl + 1 : 0; this.stuck = this.crawl >= STUCK;
    if (this.bad >= BAD && i > 0) { this.downs[i]++; this.reset(); return LEVELS[i - 1]; }
    if (this.good >= GOOD && i < this.top && this.downs[i + 1] < 2) { this.reset(); return LEVELS[i + 1]; }
    return null;
  }
}
