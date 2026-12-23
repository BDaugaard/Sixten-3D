// The story in numbers: areas, who lives where, and what people say.
const PI = Math.PI;
export const NEED = 4; // strength needed before a boss takes Sixten seriously
export const AREAS = [
  { id: 1, w: 'ude', name: 'Parkeringspladsen', diff: 1, mons: ['keglekurt', 'skraldesnapper', 'cykelslangen', 'parkerpalle'], boss: 'skolebussen', hide: 'græsset og bladbunkerne', taunt: 'Dyt dyt! Du er for lille til at slå mig!', pin: [56, -40] },
  { id: 2, w: 'ude', name: 'Fodboldbanen', diff: 2, mons: ['boldbasse', 'graesgnaveren', 'stoevlen', 'floejtefanten'], boss: 'maalmonstret', hide: 'græsset og bladbunkerne', taunt: 'Ha! Ingen scorer på mig!', pin: [28, -40] },
  { id: 3, w: 'ude', name: 'Legepladsen', diff: 3, mons: ['sandslugeren', 'gyngegrim', 'vippehesten', 'spandeskraek'], boss: 'klatrekuglen', hide: 'græsset og bladbunkerne', taunt: 'Hi hi! Træn lidt mere først!', pin: [-43, -46] },
  { id: 4, w: 'ude', name: 'Skolegården', diff: 4, mons: ['madpakken', 'hinkeruden', 'kridtkrabben', 'bananbanditten'], boss: 'skoleklokken', hide: 'græsset og bladbunkerne', taunt: 'DING DONG! Du får ikke lov at komme ind!', pin: [-2, 15] },
  { id: 5, w: 'aula', name: 'Aulaen', diff: 4, mons: ['vandmanden', 'papirfisken', 'jakken', 'lampelars'], boss: 'flygelbaestet', hide: 'papirbunkerne', taunt: 'Pling plong! Du er ude af takt!', pin: [2, -30] },
  { id: 6, w: 'gym', name: 'Gymnastiksalen', diff: 5, mons: ['maattemons', 'sjipperen', 'fjerfjams', 'hulahopperen'], boss: 'springbukken', hide: 'boldbunkerne', taunt: 'Hop hop! Du er ikke varmet op endnu!', pin: [28, -7] },
  { id: 7, w: 'klasse', name: 'Klasseværelset', diff: 6, mons: ['blyantsbisse', 'tavlesvampen', 'linealligatoren', 'blaeksprutten'], boss: 'lektiebjerget', hide: 'papirbunkerne', taunt: 'Åh nej du! Du mangler at læse lektier!', pin: [-27, -7] },
  { id: 8, w: 'aulaNat', name: 'Aulaen om aftenen', diff: 6, mons: [], boss: 'regnekongen', hide: '', taunt: '', pin: [2, -30] },
];
export const area = n => AREAS[n - 1];
// where Sixten wakes up, or lands when he travels on the map
export const START = { 1: { w: 'ude', x: 49.4, z: -59.5, yaw: PI }, 2: { w: 'ude', x: 35.6, z: -22, yaw: -PI / 2 }, 3: { w: 'ude', x: 29, z: -61.7, yaw: -PI / 2 }, 4: { w: 'ude', x: -60, z: -10, yaw: PI }, 5: { w: 'aula', at: 'syd' }, 6: { w: 'gym', at: 'aula' }, 7: { w: 'klasse', at: 'gym' }, 8: { w: 'aulaNat', at: 'klasse' } };
// low, warm sun from a different side in every outdoor area, so faces and facades are lit
export const SUN = { 0: [.62, 1, .72], 1: [.6, .9, -.55], 2: [.7, 1, -.35], 3: [-.7, 1, -.4], 4: [-.35, 1, .8] };
export const DUST = { ude: '#efe6d6', aula: '#ffe9c8', aulaNat: '#cfc4ff', gym: '#ffe9c8', klasse: '#ffe9c8' };

export const INTRO = [
  ['pedel', 'Godmorgen, Sixten! Godt, du kom!'],
  ['regnekongen', 'HA HA HA! Jeg er Regnekongen! Nu har jeg fortryllet hele skolen!'],
  ['pedel', 'Åh nej! Der gemmer sig monstre i højt græs og bladbunker. De hopper frem, når du går forbi!'],
  ['pedel', 'Regn rigtigt, så rammer dit sværd. Slå 4 monstre, eller find skolemælk. Så er du stærk nok til bossen!'],
];
export const AFTER = {
  1: [['regnekongen', 'Min flotte bus! Men du kommer aldrig ind på skolen!']],
  4: [['pedel', 'Døren er åben! Kom med ind i aulaen, Sixten!']],
  5: [['regnekongen', 'Grrr! Mit flygel! Vent bare, lille ridder!']],
  7: [['pedel', 'Det er blevet aften. Regnekongen venter på scenen i aulaen!']],
};
export const FINAL = [['regnekongen', 'Så du kom helt herind! Men INGEN regner bedre end mig!']];
export const GIVEUP = [['regnekongen', 'Okay, okay … jeg giver op! Du er den bedste til at regne!']];
// classmates: [look, name, x, z, lines]
export const FOLK = {
  ude: [
    ['pedel', 'Pedel Preben', 52.2, -56.2, ['Løb ind i det høje græs, og se, hvem der gemmer sig!', 'Kan du se en blå mælkekarton? Mælk gør dig stærk!', 'Prøv løbehjulet! Det er hurtigt.', 'Træk oppe på skærmen, så kan du kigge dig omkring.']],
    ['malthe', 'Malthe', 53.6, -26.4, ['Bussen spærrer vejen! Du skal have 4 i styrke.', 'Hop op på bilerne! Jeg så noget mælk deroppe.']],
    ['noah', 'Noah', 33.6, -34.6, ['Man går ind i buret ved siden af målet.', 'Skyd bolden i mål!']],
    ['oscar', 'Oscar', 26.2, -47.4, ['Målmonstret holder øje med udgangen …', 'Jeg er god til plus. Hvad med dig?']],
    ['alma', 'Alma', -30.4, -46.4, ['Hvis bladene rasler, er der et monster!', 'Tag en tur på rutsjebanen!']],
    ['ida', 'Ida', -51.6, -26.6, ['Klatrekuplen er løbet væk og spærrer vejen!', '3 × 4 er 12. Det ved jeg bare.']],
    ['karla', 'Karla', -47.6, 19.4, ['Kom og se de store jordbær i haven!', 'Kridtkrabben går kun sidelæns.']],
    ['yusuf', 'Yusuf', 8.4, 21.4, ['Hop højt på trampolinen! Der hænger noget over den.', 'Skoleklokken vogter hoveddøren.']],
    ['freja', 'Freja', 24.4, 17.6, ['Et æble giver dig mere liv.', 'Du er sej, Sixten!']],
    ['laerer', 'Lone Lærer', 3.2, 13.2, ['Tag dig god tid, når du regner.', 'Vil du se alle monstrene? Kig i Monsterbogen!']],
  ],
  aula: [['laerer', 'Lone Lærer', 3.4, 15.2, ['Velkommen i aulaen! Vandmændene i loftet har vi selv lavet.', 'Flyglet spærrer døren til gymnastiksalen.']], ['karla', 'Karla', -5.4, 13.4, ['Pas på papirbunkerne!', 'Jakkerne på knagerne hvisker …']], ['malthe', 'Malthe', -6.4, -11.2, ['Der står mælk oppe på scenen!']]],
  gym: [['noah', 'Noah', -6.4, 13.8, ['Boldene bevæger sig helt af sig selv!', 'Hop på trampolinen, og grib mælken!']], ['oscar', 'Oscar', 8.4, 9.8, ['Man kan hoppe op på plinten.', 'Springbukken bukker ikke for nogen!']]],
  klasse: [['alma', 'Alma', -4.8, 5.6, ['Lektiebjerget er blevet KÆMPE!', '7 × 8 er 56. Det står på tavlen!']], ['yusuf', 'Yusuf', 8.2, 8.6, ['Blæksprutten har drukket alt blækket.', 'Kom så, Sixten!']]],
  aulaNat: [['pedel', 'Pedel Preben', 3.4, 15.4, ['Han står på scenen. Du kan godt, Sixten!']], ['freja', 'Freja', -3.6, 15.2, ['Vi hepper på dig!']]],
};
