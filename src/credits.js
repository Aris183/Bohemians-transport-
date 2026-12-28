// O hře a zdroje: čí data, zvuky a knihovna ve hře jsou a za jakých podmínek (Nastavení → O hře a zdroje, ve 3D i v hlavním menu).
// Uvést zdroj je u GeoNames (CC BY 4.0) a výšek terénu povinné: texty v uvozovkách neměň. Přibude-li cizí soubor nebo data, zapiš je sem i do audio/ZDROJE.md.
const a = (url, text) => '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + text + '</a>', p = (name, text) => '<p><b>' + name + '</b><br>' + text + '</p>';
export const ABOUT = [
  p('Bohemian Transport', 'Hra o dopravě v Čechách, na Moravě a na Slovensku. Pravidly se inspiruje hrami Transport Tycoon a OpenTTD, nepoužívá ale jejich kód, obrázky ani zvuky a není s nimi nijak spojená.'),
  p('Historie ve hře', 'Hra vychází ze skutečné historie, není to ale učebnice. Některé historické údaje, data, místa a události jsou zjednodušené nebo upravené pro potřeby hry.'),
  p('Města a obce', 'Poloha a počet obyvatel: ' + a('https://www.geonames.org', 'GeoNames') + ', licence ' + a('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0') + '. Údaje jsou pro hru upravené: vybraná místa, poloha zaokrouhlená na pole mapy, počty obyvatel přizpůsobené hře.'),
  p('Výšky terénu a řeky', 'Spočítané a zjednodušené z ' + a('https://registry.opendata.aws/terrain-tiles/', 'Terrain Tiles') + ' (Mapzen). „Produced using Copernicus data and information funded by the European Union – EU-DEM layers.“ „SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey.“'),
  p('Zvuky', 'Nahrávky jsou CC0 nebo volné dílo z ' + a('https://commons.wikimedia.org', 'Wikimedia Commons') + ' a ' + a('https://opengameart.org', 'OpenGameArt') + '. Autoři: aradlaw, Alex Alex Lep, NIRVAAN222222, ezwa, gradha, stephan, Spring Spring, domasx2, Mish7913, aquinn a Thimras. Děkujeme.'),
  p('Hudba', 'Hraje přímo z ' + a('https://commons.wikimedia.org', 'Wikimedia Commons') + ', kde jsou skladby vedené jako volné dílo. Většinu nahrály hudební soubory amerického letectva a námořní pěchoty. Název a interpreta ukazuje přehrávač.'),
  p('3D kreslení', 'Knihovna ' + a('https://threejs.org', 'Three.js') + ', © 2010–2026 autoři three.js, ' + a(new URL('../lab/vendor/three-LICENSE.txt', import.meta.url).href, 'licence MIT') + '.'),
  p('Názvy firem a vozidel', 'Některé názvy mohou být z licenčních důvodů pozměněné. Skutečné značky patří svým majitelům. Ve hře jen popisují historii, nikdo z nich hru nevytvořil ani nepodporuje. Modely jsou zjednodušené a nakreslené pro tuhle hru.'),
].join('');
