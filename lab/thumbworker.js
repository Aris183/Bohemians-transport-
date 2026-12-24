// Vedlejší vlákno, které kreslí náhledy vozidel do depa (src/thumbs.js).
globalThis.document ??= { createElement: () => new OffscreenCanvas(1, 1) };   // číselné tabulky lokomotiv se malují do plátna
const lib = import('./thumb3d.js');
onmessage = async e => { let d = null; try { d = (await lib).thumbOf(e.data); } catch (err) { console.warn('Náhled ' + e.data + ': ' + (err && err.message)); } postMessage({ key: e.data, d }, d ? [d.px.buffer] : []); };
