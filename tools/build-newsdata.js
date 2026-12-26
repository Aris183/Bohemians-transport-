// Z hlavní tabulky v NAVRH-noviny-data.md vygeneruje src/newsdata.js (rok → 1–3 události). Texty se neupravují, sekce Rezerva se vynechá.
// Použití (v kořeni projektu): node tools/build-newsdata.js
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'NAVRH-noviny-data.md'), 'utf8').split('## Rezerva')[0];
const years = {}, types = ['politika', 'věda', 'doprava', 'průmysl', 'kultura', 'sport'];
main.split('\n').filter(l => /^\|\s*\d{4}\s*\|/.test(l)).forEach(l => {
  const [year, title, text, type, , sure, motif] = l.split('|').slice(1, -1).map(s => s.trim());
  if (!title || !text || !motif || !types.includes(type) || sure !== 'ověřeno') throw new Error('Vadný řádek: ' + l);
  (years[year] ||= []).push([title, text, type, motif]);
});
for (let y = 1918; y <= 2025; y++) if (!years[y] || years[y].length > 3) throw new Error('Rok ' + y + ' má ' + (years[y] || []).length + ' událostí, čekám 1–3');
const body = Object.entries(years).map(([y, list]) => '  ' + y + ': [' + list.map(e => JSON.stringify(e)).join(',\n    ') + '],').join('\n');
fs.writeFileSync(path.join(root, 'src/newsdata.js'), '// VYGENEROVÁNO z NAVRH-noviny-data.md skriptem tools/build-newsdata.js, neupravovat ručně.\n' +
  '// rok: [[titulek, text, typ, motiv obrázku], …]; první událost je hlavní zpráva.\nexport const NEWS = {\n' + body + '\n};\n');
console.log('src/newsdata.js: ' + Object.keys(years).length + ' let, ' + Object.values(years).flat().length + ' událostí');
