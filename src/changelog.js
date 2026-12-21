// Seznam změn ve hře (zobrazí se v Nastavení → Co je nového). Nejnovější nahoře.
// Při každé větší změně sem přidej nový záznam: { v: 'název', items: ['…', …] }.
export const CHANGELOG = [
  { v: 'Voda a seznam změn', items: [
    'Studny po mapě a vodojem (1×1) ve městě; vodu vozí auta i vlaky (cisternový vagón).',
    'Činžáky se staví jen ve městech zásobených cihlami i vodou; město s vodou roste rychleji.',
    'Nastavení → Co je nového: tento seznam změn.' ] },
  { v: 'Farma a mlýn', items: [
    'Nový řetězec: farma (obilí) → mlýn → jídlo do měst; jídlo zrychluje růst měst.',
    'Obilí a jídlo vozí auta i vlaky (nové vagóny).' ] },
  { v: 'Cihly pro činžáky', items: [
    'Největší dům (činžák) se bez dodávky cihel nepostaví; stávající zůstanou stát.' ] },
  { v: 'Šikmé koleje', items: [
    'Koleje lze klást i pod úhlem 45° (táhnutím šikmo), vlaky na nich jedou otočené.',
    'Šikmé koleje se nenapojují na nádraží, mosty ani tunely a nejdou na svahu.',
    'Oprava: tlačítka vpravo už neujíždějí doleva; zmizela úvodní hláška „Táhni prstem“.' ] },
  { v: 'Okno depa, posouvání oken', items: [
    'Okno depa a Nová vozidla podle OpenTTD.',
    'Okna se dají posouvat za úchyt; opraveno ujíždění menu.' ] },
  { v: 'Lom a cihelna', items: [
    'Nové podniky: lom (kámen) a cihelna (cihly); cihly vozíš do měst.' ] },
  { v: 'Vzhled a vyvážení', items: [
    'Kostel a činžák v novém stylu (oblouky, římsy, válcové prvky).',
    'Domy s taškami, okny, komíny a podezdívkou na svahu.',
    'Nižší sazby za cestující a poštu (asi o třetinu).' ] },
  { v: 'Minimapa a koleje', items: [
    'Minimapa s posouváním a legendou.',
    'Oblouky kolejí v zatáčkách a plynulá jízda vlaků po nich.' ] },
  { v: 'Ikony a zastávky', items: [
    'Ikonová stavební lišta, nové ikony (most, tunel, depo).',
    'Zastávky: viditelný dosah, tabulka co přijímá, nádraží i na volné trávě.',
    'Prostorovější podniky a vlaková kola (točící se paprsky, táhla).' ] },
  { v: 'Vozidla a depa', items: [
    'Auta a autobusy ve stylu vlaků, správná kola.',
    'Depa mají vrata a dají se otáčet; buldozer i v nabídkách Silnice a Železnice.' ] },
  { v: 'Mosty, tunely, přehledy', items: [
    'Železniční mosty, rovná mostovka přes údolí, bourání celého mostu najednou, portál tunelu.',
    'Přehled vozidel a financí, výkup železa při bourání, postupný odpis vozidel.',
    'Posun mapy šipkami, WASD a myší na okraji okna.' ] },
];
