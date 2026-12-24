// Vedlejší vlákno: staví podrobné modely aut a autobusů, aby se kvůli nim nezasekl obraz (viz roadcars.js).
import { roadArrays } from './roadparts.js';
onmessage = e => { const { n, spec, far } = e.data; let part = null; try { part = roadArrays(spec, far); } catch (err) { /* postaví se v hlavním vlákně */ } postMessage({ n, part }, part ? [part.pos.buffer, part.nor.buffer, part.col.buffer, part.whl.buffer, part.idx.buffer, part.far.buffer] : []); };
