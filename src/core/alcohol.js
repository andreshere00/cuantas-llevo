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
/* Tentempié y pitis: cambian el porcentaje, nunca los g/L. Fuentes en el README.
   Tentempié: 210 kcal bajaron un 25 % el pico en ayunas (Fisher 2020); aplicamos la mitad porque aquí ya se
   parte de haber comido. Solo cuenta para lo que se bebe cerca: no quita lo que ya está en la sangre.
   Pitis: los estudios se contradicen, así que suma poco y nunca resta. El tamaño es decisión nuestra. */
export const SNACK = { by: 0.87, before: 0.5 * 3600e3, after: 2 * 3600e3 };
export const SMOKE = { each: 0.02, max: 0.1, lasts: 2 * 3600e3 };
export const snackBy = (d, body) => ((body?.snacks ?? []).some((s) => d.t >= s - SNACK.before && d.t <= s + SNACK.after) ? SNACK.by : 1);
export const smokeBy = (t, body) => 1 + Math.min(SMOKE.max, SMOKE.each * (body?.smokes ?? []).filter((s) => s <= t && t < s + SMOKE.lasts).length);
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

/** g/L en el momento t, contando cada bebida como absorbida al instante (peca de prudente), y cuánto pesa el tentempié. */
function walk(drinks, t, profile) {
  let c = 0, last = null, sum = 0, eased = 0;
  for (const d of sorted(drinks)) {
    if (d.t > t) break;
    if (last !== null) c = Math.max(0, c - (BURN * (d.t - last)) / HOUR);
    if (c === 0) { sum = 0; eased = 0; } // lo ya eliminado no cuenta
    const r = rise(d, profile);
    c += r; sum += r; eased += r * snackBy(d, profile);
    last = d.t;
  }
  return { bac: last === null ? 0 : Math.max(0, c - (BURN * (t - last)) / HOUR), snack: sum ? eased / sum : 1 };
}
export const bacAt = (drinks, t, profile) => walk(drinks, t, profile).bac;

export const fullOf = (profile) => (HABITS[profile?.habit]?.full ?? FULL) / factorOf(profile);
export const toPct = (bac, profile) => Math.round((bac / fullOf(profile)) * 100);
const rawPct = (drinks, t, body) => {
  const { bac, snack } = walk(drinks, t, body);
  return (bac * snack * smokeBy(t, body) * 100) / fullOf(body);
};
/** Porcentaje en el momento t, con todo: cuerpo, costumbre, cómo llegas, tentempiés y pitis. */
export const pctAt = (drinks, t, body) => Math.round(rawPct(drinks, t, body));
export const peakPct = (drinks, body) => drinks.reduce((m, d) => Math.max(m, pctAt(drinks, d.t, body)), 0);
/** Lo que sube una bebida por sí sola. */
export const pctOf = (d, body) => Math.round((rise(d, body) * snackBy(d, body) * 100) / fullOf(body));
/** Ir fuerte: el tentempié no quita el aviso. */
export const isStrong = (pct, bac, body, level) => (level ?? 0) >= 9 || bac >= STRONG || Math.max(pct, toPct(bac, body)) >= 75;
/** Nivel tinkie winkie (1 a 10) que corresponde a un porcentaje; 0 si ya no queda nada. */
export const levelFor = (pct) => (pct > 0 ? Math.min(10, Math.max(1, Math.round(pct / 10))) : 0);
/** Cómo vas ahora: tu última nota, movida lo que haya cambiado el porcentaje desde que la pusiste. */
export const moodNow = (level, pctThen, pctNow) =>
  (!level || pctNow <= 0 ? levelFor(pctNow) : Math.min(10, Math.max(1, level + Math.round((pctNow - pctThen) / 10))));
export const pctText = (p) => (p > MAX_PCT ? `+${MAX_PCT}%` : `${p}%`);
export const clearAt = (bac, t) => t + (bac / BURN) * HOUR;

/** Puntos [t, %] para dibujar la curva: un salto con cada bebida y cada piti, y bajada recta entre medias. */
export function curve(drinks, end, body) {
  const list = sorted(drinks);
  if (!list.length) return [];
  const first = list[0].t;
  const after = list[list.length - 1].t;
  const zeros = list.map((d) => clearAt(bacAt(list, d.t, body), d.t)); // si antes llega otra bebida, sobra y no estorba
  const stop = Math.max(after, Math.min(end, zeros[zeros.length - 1]));
  const smokes = (body?.smokes ?? []).flatMap((s) => [s, s + SMOKE.lasts]);
  const times = [...new Set([...list.map((d) => d.t), ...zeros, ...smokes, stop])].filter((t) => t >= first && t <= stop).sort((a, b) => a - b);
  return times.flatMap((t) => [[t, rawPct(list, t - 1, body)], [t, rawPct(list, t, body)]]);
}
