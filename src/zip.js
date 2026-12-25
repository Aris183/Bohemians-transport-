// Zhuštění textu velké uložené hry (LZW): opakované kusy se nahradí číslem, jedno číslo = jeden znak. Bez knihoven, umí ho každý prohlížeč.
// Malé hry zůstávají obyčejný text. Na začátku zhuštěné je „LZ1{"time":…}|“, aby šel čas uložení přečíst bez rozbalení.
const HEAD = 'LZ1{', MAX = 60000, FROM = 300000;   // MAX = největší slovník, potom se začne znovu; FROM = od kolika znaků se zhušťuje
const chr = c => String.fromCharCode(c < 55264 ? c + 32 : c + 2080), ord = v => (v < 55296 ? v - 32 : v - 2080);   // vynechá znaky, které prohlížeč neumí uložit samostatně
export function squeeze(text) {
  const alpha = [...new Set(text.split(''))], base = alpha.length, at = new Map(alpha.map((c, i) => [c.charCodeAt(0), i])), out = []; let dict = new Map(), next = base, w = -1;
  for (let i = 0; i < text.length; i++) {
    const c = at.get(text.charCodeAt(i)); if (w < 0) { w = c; continue; }
    const key = w * 4096 + c, hit = dict.get(key); if (hit !== undefined) { w = hit; continue; }
    out.push(chr(w)); if (next < MAX) dict.set(key, next++); else { dict = new Map(); next = base; } w = c;
  }
  if (w >= 0) out.push(chr(w)); return JSON.stringify(alpha.join('')) + '|' + out.join('');
}
export function expand(packed) {
  const cut = /^"(?:[^"\\]|\\.)*"\|/.exec(packed)[0].length, alpha = JSON.parse(packed.slice(0, cut - 1)).split(''), base = alpha.length, out = []; let dict = alpha.slice(), prev = null;
  for (let i = cut; i < packed.length; i++) {
    const c = ord(packed.charCodeAt(i)), s = c < dict.length ? dict[c] : prev + prev[0];
    if (prev !== null) { if (dict.length < MAX) dict.push(prev + s[0]); else dict = alpha.slice(0, base); } out.push(s); prev = s;
  }
  return out.join('');
}
// Text do úložiště a zpátky. Rozbalit jde i obyčejný text (starší a malé hry).
export function toStore(text) { if (text.length < FROM) return text; const t = /"time":(\d+)/.exec(text.slice(0, 80)); return HEAD + '"time":' + (t ? t[1] : 0) + '}|' + squeeze(text); }
export const fromStore = raw => (raw && raw.startsWith(HEAD) ? expand(raw.slice(raw.indexOf('|') + 1)) : raw);
