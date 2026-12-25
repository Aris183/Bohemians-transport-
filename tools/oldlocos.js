// Pro testy: všechny lokomotivy zůstanou v prodeji i po konci výroby, ať test, který kupuje určitou lokomotivu, nezávisí na roce. Použití hned po otevření stránky: require('./oldlocos.js')(p);
module.exports = p => p.addInitScript(() => { if (/^http/.test(location.protocol)) import('/src/config.js').then(C => C.LOCOS.forEach(l => { l.to = null; }), () => {}); });
