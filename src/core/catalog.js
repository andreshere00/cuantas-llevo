// Datos de bebidas. abv en %, sugar en gramos de hidratos por 100 ml, color = líquido del dibujo.

export const TYPES = {
  copa: { one: 'copa', many: 'copas', label: 'Copa', g: 'f' },
  birra: { one: 'birra o vino', many: 'birras y vinos', label: 'Birra o vino', g: 'f' },
  chupito: { one: 'chupito', many: 'chupitos', label: 'Chupito', g: 'm' },
};
export const TYPE_ORDER = ['copa', 'birra', 'chupito'];

export const KINDS = {
  copa: {
    ginebra: { name: 'Ginebra', abv: 40, sugar: 0, color: '#e9f3ee' },
    ron: { name: 'Ron', abv: 38, sugar: 0, color: '#b8692a' },
    whisky: { name: 'Whisky', abv: 40, sugar: 0, color: '#c97a24' },
    vodka: { name: 'Vodka', abv: 40, sugar: 0, color: '#eef4f4' },
    tequila: { name: 'Tequila', abv: 38, sugar: 0, color: '#ecd9a0' },
    licor: { name: 'Licor', abv: 30, sugar: 30, color: '#e0a63a' },
  },
  birra: {
    cerveza: { name: 'Cerveza', abv: 5, sugar: 3.5, color: '#f2ab27', glass: 'cana', sizes: [['Caña', 200], ['Tercio', 330], ['Jarra', 500]] },
    tinto: { name: 'Tinto', abv: 13.5, sugar: 0.5, color: '#8c1f3d', glass: 'vino', sizes: [['Corta', 100], ['Normal', 150], ['Generosa', 200]] },
    blanco: { name: 'Blanco', abv: 12, sugar: 1, color: '#ecd77c', glass: 'vino', sizes: [['Corta', 100], ['Normal', 150], ['Generosa', 200]] },
    verano: { name: 'Tinto de verano', abv: 5, sugar: 5, color: '#b52c47', glass: 'cana', sizes: [['Vaso', 250], ['Tubo', 330], ['Jarra', 500]] },
    calimocho: { name: 'Calimocho', abv: 6, sugar: 5.5, color: '#5c1a2a', glass: 'cana', sizes: [['Vaso', 250], ['Tubo', 330], ['Mini', 750]] },
    cava: { name: 'Cava', abv: 11.5, sugar: 1, color: '#f3dd8e', glass: 'vino', sizes: [['Corta', 80], ['Normal', 120], ['Generosa', 170]] },
    vermut: { name: 'Vermut', abv: 15, sugar: 14, color: '#8f3420', glass: 'vino', sizes: [['Corto', 70], ['Normal', 100], ['Generoso', 150]] },
    sidra: { name: 'Sidra', abv: 6, sugar: 2, color: '#e6c65a', glass: 'cana', sizes: [['Culín', 100], ['Vaso', 250], ['Botellín', 330]] },
  },
  chupito: {
    tequila: { name: 'Tequila', abv: 38, sugar: 0, color: '#ecd9a0' },
    hierbas: { name: 'Hierbas', abv: 32, sugar: 25, color: '#a9b93a' },
    cafe: { name: 'Licor café', abv: 25, sugar: 28, color: '#5a3119' },
    orujo: { name: 'Orujo', abv: 40, sugar: 0, color: '#e9f3ee' },
    crema: { name: 'Crema', abv: 17, sugar: 32, color: '#dfc09a' },
    vodka: { name: 'Vodka', abv: 38, sugar: 0, color: '#eef4f4' },
    whisky: { name: 'Whisky', abv: 40, sugar: 0, color: '#c97a24' },
  },
};

// kcal por 100 ml
export const MIXERS = {
  cola: { name: 'Cola', kcal: 42, color: '#54261a' },
  zero: { name: 'Cola zero', kcal: 0, color: '#3d1c16' },
  tonica: { name: 'Tónica', kcal: 34, color: '#d6ebe6' },
  limon: { name: 'Refresco limón', kcal: 32, color: '#f0dc58' },
  naranja: { name: 'Refresco naranja', kcal: 32, color: '#f59a32' },
  energetica: { name: 'Energética', kcal: 45, color: '#e2cd2f' },
  solo: { name: 'Sin refresco', kcal: 0, color: null },
};

// Las cuatro de siempre: un toque y listo.
export const PRESETS = [
  { name: 'Ron cola', kind: 'ron', mixer: 'cola' },
  { name: 'Whisky cola', kind: 'whisky', mixer: 'cola' },
  { name: 'Vodka limón', kind: 'vodka', mixer: 'limon' },
  { name: 'Gin tonic', kind: 'ginebra', mixer: 'tonica' },
];

// Cócteles: ml y abv suman todo lo que lleva alcohol; extra = kcal de zumos, siropes y demás.
const cocktail = (name, ml, abv, extra, color, glass, ice, lemon = false) => ({ name, ml, abv, extra, sugar: 0, color, glass, ice, lemon, cocktail: true });
export const COCKTAILS = {
  mojito: cocktail('Mojito', 45, 40, 45, '#b9dba0', 'largo', 4, true),
  caipirina: cocktail('Caipiriña', 60, 40, 60, '#d5e6a8', 'corto', 3, true),
  margarita: cocktail('Margarita', 70, 39, 50, '#e6eaa0', 'coupe', 0, true),
  pinacolada: cocktail('Piña colada', 50, 40, 230, '#fbeebb', 'largo', 2),
  daiquiri: cocktail('Daiquiri', 60, 40, 45, '#f0e3b0', 'coupe', 0, true),
  cosmopolitan: cocktail('Cosmopolitan', 55, 40, 40, '#ee6a86', 'coupe', 0),
  negroni: cocktail('Negroni', 90, 27, 75, '#d2391f', 'corto', 2),
  spritz: cocktail('Aperol spritz', 150, 11, 70, '#f6782c', 'vino', 3),
  mule: cocktail('Moscow mule', 45, 40, 50, '#eadba6', 'corto', 4, true),
  oldfashioned: cocktail('Old fashioned', 45, 40, 16, '#bd6a22', 'corto', 1),
  manhattan: cocktail('Manhattan', 70, 33, 12, '#a3401f', 'coupe', 0),
  martini: cocktail('Dry martini', 70, 37, 2, '#e6f0e2', 'coupe', 0),
  bloodymary: cocktail('Bloody mary', 45, 40, 20, '#c5301f', 'largo', 3, true),
  sunrise: cocktail('Tequila sunrise', 45, 38, 85, '#f8963a', 'largo', 3),
  sexonthebeach: cocktail('Sex on the beach', 60, 33, 95, '#f57b4d', 'largo', 3),
  longisland: cocktail('Long Island', 75, 38, 75, '#a8622c', 'largo', 4, true),
  espressomartini: cocktail('Espresso martini', 80, 32, 60, '#3d2217', 'coupe', 0),
  piscosour: cocktail('Pisco sour', 60, 40, 60, '#f0eab8', 'coupe', 0, true),
  whiskysour: cocktail('Whisky sour', 45, 40, 55, '#e8a840', 'corto', 2, true),
  rebujito: cocktail('Rebujito', 75, 15, 45, '#eef0b4', 'largo', 4, true),
};
Object.assign(KINDS.copa, COCKTAILS);

/** Registra las bebidas creadas por el usuario para que se comporten como un cóctel más. */
export function setExtras(extras) {
  for (const id of Object.keys(KINDS.copa)) if (KINDS.copa[id].custom) delete KINDS.copa[id];
  for (const x of extras) {
    KINDS.copa[x.id] = { ...cocktail(x.name, x.ml, x.abv, x.extra, '#c79bf0', 'largo', 3), custom: true, hidden: x.hidden };
  }
}

/** Configuración de una copa al elegir un cóctel o un extra. */
export const recipe = (id) => {
  const k = KINDS.copa[id];
  return { kind: id, ml: k.ml, mixer: 'solo', ice: k.ice, lemon: k.lemon };
};

// Cómo de cargado va: [nombre, emoji, factor sobre una carga normal]
export const LOADS = [['Poco', '😅', 0.8], ['Normal', '😉', 1], ['Mucho', '😰', 1.4], ['Nivel sexo', '😈', 2]];
const poured = (ml) => LOADS.map(([name, emoji, f]) => [name, Math.round(ml * f), emoji]);
export const POURS = poured(50);
export const SHOTS = [['Medio', 20], ['Normal', 30], ['Doble', 60]];
export const MAX_ICE = 6;

export const DEFAULTS = {
  copa: { kind: 'ron', ml: 50, mixer: 'cola', ice: 3, lemon: true },
  birra: { kind: 'cerveza', ml: 200 },
  chupito: { kind: 'tequila', ml: 30 },
};

export const LEVELS = [
  null,
  'Como una rosa',
  'Con un puntito',
  'La risa floja',
  'Te vienes arriba',
  'Exaltación de la amistad',
  'Bailas lo que te echen',
  'Lengua de trapo',
  'Modo tinkie winkie',
  'Se mueve el suelo',
  'A casa ya',
];

export function sizesFor(type, kind) {
  if (type === 'copa') {
    const k = KINDS.copa[kind];
    return k.cocktail ? poured(k.ml) : POURS;
  }
  if (type === 'chupito') return SHOTS;
  return KINDS.birra[kind].sizes;
}

/** Índice en LOADS de lo cargada que va una copa. */
export function loadOf(d) {
  const sizes = sizesFor('copa', d.kind);
  return sizes.reduce((best, [, ml], i) => (Math.abs(ml - d.ml) < Math.abs(sizes[best][1] - d.ml) ? i : best), 0);
}

export function describe(d) {
  const k = KINDS[d.type][d.kind];
  if (d.type === 'copa') {
    if (k.cocktail) return k.name;
    const preset = PRESETS.find((p) => p.kind === d.kind && p.mixer === d.mixer);
    if (preset) return preset.name;
    return d.mixer === 'solo' ? `${k.name} sin refresco` : `${k.name} con ${MIXERS[d.mixer].name.toLowerCase()}`;
  }
  if (d.type === 'chupito') return `Chupito de ${k.name.toLowerCase()}`;
  const size = k.sizes.find(([, ml]) => ml === d.ml);
  return size ? `${k.name}, ${size[0].toLowerCase()}` : k.name;
}

/** Resaca del día siguiente, de 0 a 4. */
export const HANGOVERS = [['😎', 'Nada'], ['🙂', 'Poca'], ['😵‍💫', 'Bastante'], ['🤢', 'Mucha'], ['💀', 'Muerte total']];
export const GLASS_WATER = 250; // ml por vaso de agua
