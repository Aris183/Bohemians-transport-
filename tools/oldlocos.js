// Pro testy: všechny lokomotivy zůstanou v prodeji i po konci výroby, ať test, který kupuje určitou lokomotivu, nezávisí na roce. Použití hned po otevření stránky: require('./oldlocos.js')(p);
// Po každém goto a reload se na úpravu počká, jinak by ji na vytíženém počítači test předběhl.
const free = () => /^http/.test(location.protocol) ? import('/src/config.js').then(C => C.LOCOS.forEach(l => { l.to = null; }), () => {}) : null;
module.exports = p => { const r = p.addInitScript(`(${free})()`); for (const n of ['goto', 'reload']) { const f = p[n].bind(p); p[n] = async (...a) => { await r; const q = await f(...a); await p.evaluate(free); return q; }; } return r; };
