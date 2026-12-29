// Estimación de calorías y alcohol en sangre (fórmula de Widmark). Orientativa, nunca médica.
import { KINDS, MIXERS } from './catalog.js';

export const DENSITY = 0.789; // g/ml de etanol
export const KCAL_PER_GRAM = 7.1;
// g/L que se eliminan por hora. La media ronda 0,15; usamos algo menos para no quedarnos cortos.
export const BURN = 0.12;
export const FULL = 2; // g/L que equivalen al 100 % de borrachera
export const MAX_PCT = 200; // tope del medidor; por encima se enseña «+200%»
/** Costumbre: cambia cuánto se nota (g/L para llegar al 100 %), nunca el alcohol en sangre. */
export const HABITS = {
  nada: { emoji: '🐣', name: 'No bebo nada', full: 1.5 },
  ocasional: { emoji: '🍺', name: 'Bebedor ocasional', full: FULL },
  rey: { emoji: '🎉', name: 'Rey de la borrachera', full: 2.5 },
};
/** Cómo llegas esa noche. Multiplica el porcentaje, nunca los g/L: son ajustes aproximados. */
export const FACTORS = {
  food: { ask: '¿Cuánto has comido?', short: 'comida', normal: 'normal', options: {
    poco: { emoji: '🍽️', name: 'Poco o nada', text: 'poca', by: 1.2 }, normal: { emoji: '🍝', name: 'Lo normal', text: 'normal', by: 1 }, mucho: { emoji: '🍔', name: 'Un montón', text: 'mucha', by: 0.85 } } },
  sleep: { ask: '¿Cuánto has dormido?', short: 'sueño', normal: 'normal', options: {
    poco: { emoji: '🥱', name: 'Poco', text: 'poco', by: 1.15 }, normal: { emoji: '🙂', name: 'Lo normal', text: 'normal', by: 1 }, mucho: { emoji: '😴', name: 'Demasiado', text: 'demasiado', by: 1.05 } } },
  period: { ask: '¿Tienes la regla?', short: 'regla', normal: 'no', options: {
    no: { emoji: '👌', name: 'No', text: 'no', by: 1 }, si: { emoji: '🩸', name: 'Sí', text: 'sí', by: 1.05 } } },
};
export const factorOf = (profile) => Object.entries(FACTORS).reduce((a, [k, f]) =>
  (k === 'period' && profile?.sex !== 'mujer' ? a : a * (f.options[profile?.how?.[k]]?.by ?? 1)), 1);
export const STRONG = 1.5; // g/L a partir de los que siempre se avisa, sea cual sea la costumbre
export const BODY = { hombre: 0.68, mujer: 0.55, media: 0.61 };

const GLASS_ML = 330;
const ICE_ML = 30;
const MAX_MIXER_ML = 250;
const HOUR = 3600e3;

export function mixerMl(d) {
  if (d.type !== 'copa' || d.mixer === 'solo' || KINDS.copa[d.kind].cocktail) return 0;
  return Math.max(0, Math.min(MAX_MIXER_ML, GLASS_ML - d.ml - d.ice * ICE_ML));
}

export const grams = (d) => d.ml * (KINDS[d.type][d.kind].abv / 100) * DENSITY;

export function kcal(d) {
  let total = grams(d) * KCAL_PER_GRAM + (d.ml / 100) * KINDS[d.type][d.kind].sugar * 4;
  if (d.type === 'copa') {
    total += (mixerMl(d) / 100) * MIXERS[d.mixer].kcal + (KINDS.copa[d.kind].extra ?? 0);
    if (d.lemon) total += 2;
  }
  return Math.round(total);
}

/** g/L que suma una bebida a este cuerpo. */
export const rise = (d, profile) => grams(d) / (profile.kg * BODY[profile.sex]);

const sorted = (drinks) => [...drinks].sort((a, b) => a.t - b.t);

/** g/L en el momento t, contando cada bebida como absorbida al instante (peca de prudente). */
export function bacAt(drinks, t, profile) {
  let c = 0;
  let last = null;
  for (const d of sorted(drinks)) {
    if (d.t > t) break;
    if (last !== null) c = Math.max(0, c - (BURN * (d.t - last)) / HOUR);
    c += rise(d, profile);
    last = d.t;
  }
  return last === null ? 0 : Math.max(0, c - (BURN * (t - last)) / HOUR);
}

export const peakBac = (drinks, profile) =>
  drinks.reduce((m, d) => Math.max(m, bacAt(drinks, d.t, profile)), 0);

export const fullOf = (profile) => (HABITS[profile?.habit]?.full ?? FULL) / factorOf(profile);
export const toPct = (bac, profile) => Math.round((bac / fullOf(profile)) * 100);
export const pctText = (p) => (p > MAX_PCT ? `+${MAX_PCT}%` : `${p}%`);
export const clearAt = (bac, t) => t + (bac / BURN) * HOUR;

/** Puntos [t, %] para dibujar la curva: diente de sierra con un salto por bebida. */
export function curve(drinks, end, profile) {
  const list = sorted(drinks);
  const pts = [];
  list.forEach((d, i) => {
    const before = bacAt(list.slice(0, i), d.t, profile);
    if (before > 0 || i === 0) pts.push([d.t, (before / fullOf(profile)) * 100]);
    else {
      const prev = list[i - 1];
      const zero = clearAt(bacAt(list.slice(0, i), prev.t, profile), prev.t);
      pts.push([zero, 0], [d.t, 0]);
    }
    pts.push([d.t, (bacAt(list.slice(0, i + 1), d.t, profile) / fullOf(profile)) * 100]);
  });
  if (list.length) {
    const last = list[list.length - 1].t;
    const stop = Math.min(end, clearAt(bacAt(list, last, profile), last));
    if (stop > last) pts.push([stop, (bacAt(list, stop, profile) / fullOf(profile)) * 100]);
  }
  return pts;
}
