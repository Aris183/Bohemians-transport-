// Úkoly kapitoly 2: Válka a obnova (od 28. října 1938). Jen data; pravidla kapitoly jsou ve valka.js, splnění a odměny hlídá story.js, které sem předá své pomocníky (t).
// Stejný tvar jako úkoly kapitoly 1. fresh = počítá se až to, co přibylo od chvíle, kdy se úkol ukázal (firma z kapitoly 1 už má něco za sebou). Zdroje údajů: NAVRH-kapitola2.md.
import { state } from './state.js';
import { BORDER, warGot } from './valka.js';

export function warTasks(t) {
  const big = () => { const s = state.firm.story, have = s.food && state.towns.find(q => q.name === s.food); if (have) return have; const p = t.pair('farm', 'mill'), l = state.towns.filter(q => !q.castle).sort((a, b) => b.pop - a.pop).slice(0, 12), c = p && t.near(l, p.e); if (c) s.food = c.m.name; return c && c.m; };   // velké město nejblíž mlýnu
  const edge = () => { const l = state.towns.filter(q => BORDER.includes(q.name)), c = l.length ? t.near(l, t.home()) : null; return c && c.m; };
  const away = k => { const l = [...t.townsOf(k)].map(id => state.towns.find(q => q.id === id)).filter(Boolean); return l.some(q => BORDER.includes(q.name)) && l.some(q => !BORDER.includes(q.name)); };   // jezdí mezi pohraničím a vnitrozemím
  return [
    { id: 'pohranici', icon: '🧳', name: 'Lidé z pohraničí', pay: 3000, fresh: true, can: () => !!edge(), ask: () => 'Odvez 150 lidí z pohraničí do vnitrozemí, autobusem nebo vlakem. Nejblíž je ' + edge().name + '.',
      have: () => [state.trucks.filter(k => !k.co && !k.fun && t.people(k) && away(k)).reduce((s, k) => s + (k.carried || 0), 0), 150, 'lidí'], place: () => { const c = edge(); return c && { x: c.x, y: c.y }; },
      after: 'Do konce roku 1938 opustilo pohraničí přes 114 tisíc Čechů a s nimi tisíce německých antifašistů a Židů. Dveře výpravny jsme tehdy nezamykali ani v noci.' },
    { id: 'chleba', icon: '🍞', name: 'Aby bylo co jíst', pay: 4000, can: () => !!big(), ask: () => 'Voz obilí do mlýna a jídlo do města ' + big().name + '.' + ' Mlýn je ' + t.pair('farm', 'mill').d + ' polí od statku.',
      have: () => { const c = big(); return [c ? warGot(c.name, 'food') : 0, 200, 'kusů']; }, place: () => { const p = t.pair('farm', 'mill'); return p && { x: p.m.x, y: p.m.y }; },
      after: 'Potravinové lístky zavedli 1. října 1939 a poslední zmizely až v roce 1953.' },
    { id: 'topeni', icon: '⚫', name: 'Uhlí na zimu', from: 1939, pay: 4000, fresh: true, can: () => !!t.pair('coal', 'power'), ask: () => 'Zimy jsou tuhé a uhlí chybí. Vydělej na uhlí do elektráren, ať města nezůstanou bez proudu.',
      have: () => [t.total('coal'), t.kc(4000), t.czk()], place: () => { const p = t.pair('coal', 'power'); return p && { x: p.m.x, y: p.m.y }; },
      after: 'Uhlí bylo za protektorátu taky na lístky. Kdo ho dovezl včas, toho na nádraží zdravili jménem.' },
  ];
}
