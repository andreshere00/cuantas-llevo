import { DEFAULTS, HANGOVERS, KINDS, MIXERS, MAX_ICE, TYPE_ORDER, recipe, setExtras } from './catalog.js';
import { BODY, FACTORS, HABITS } from './alcohol.js';

const KEY = 'cuantas-llevo:v1';
const HOUR = 3600e3;
/** Lo que se apunta solo con su hora: agua, tentempiés y pitis. */
export const MOMENTS = ['waters', 'snacks', 'smokes'];
export const AUTO_CLOSE = 8 * HOUR;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Tema que toca: el elegido o, en automático, claro de 8 a 20 h. */
export const themeAt = (pref, date = new Date()) =>
  (pref === 'light' || pref === 'dark' ? pref : date.getHours() >= 8 && date.getHours() < 20 ? 'light' : 'dark');

const num = (v, min, max, fallback) => {
  const n = Number(v);
  return v !== null && v !== '' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const id = (v) => (/^[a-z0-9]{1,40}$/i.test(v) ? String(v) : uid());

// Todo lo que entra (almacén o copia importada) pasa por aquí: solo ids conocidos y números.
export function cleanConfig(type, d = {}) {
  const base = type === 'copa' && has(KINDS.copa, d?.kind) && KINDS.copa[d.kind].cocktail ? recipe(d.kind) : DEFAULTS[type];
  const out = { kind: has(KINDS[type], d?.kind) ? d.kind : base.kind, ml: Math.round(num(d?.ml, 5, 1000, base.ml)) };
  if (type === 'copa') {
    out.mixer = !KINDS.copa[out.kind].cocktail && has(MIXERS, d?.mixer) ? d.mixer : base.mixer;
    out.ice = Math.round(num(d?.ice, 0, MAX_ICE, base.ice));
    out.lemon = typeof d?.lemon === 'boolean' ? d.lemon : base.lemon;
  }
  return out;
}

/** Bebida propia. Los ids llevan prefijo para no pisar nunca el catálogo. */
export function cleanExtra(x) {
  const name = String(x?.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 28);
  if (!name) return null;
  return {
    id: /^x_[a-z0-9]{1,40}$/.test(x.id) ? x.id : `x_${uid()}`,
    name,
    ml: Math.round(num(x.ml, 5, 1000, 50)),
    abv: num(x.abv, 0, 96, 40),
    extra: Math.round(num(x.extra, 0, 1500, 0)),
    hidden: x.hidden === true,
  };
}

function cleanDrink(d) {
  if (!TYPE_ORDER.includes(d?.type)) return null;
  const t = num(d.t, 1, 8e15, null);
  if (t === null) return null;
  const level = num(d.level, 1, 10, null);
  return { id: id(d.id), t, type: d.type, ...cleanConfig(d.type, d), level: level && Math.round(level) };
}

/** Comida, sueño y regla de una noche; null si no se ha dicho nada. */
function cleanHow(h) {
  if (!h || typeof h !== 'object') return null;
  return Object.fromEntries(Object.entries(FACTORS).map(([k, f]) => [k, has(f.options, h[k]) ? h[k] : f.normal]));
}

function cleanNight(n) {
  if (!n || !Array.isArray(n.drinks)) return null;
  const drinks = n.drinks.map(cleanDrink).filter(Boolean).sort((a, b) => a.t - b.t);
  const extras = Object.fromEntries(MOMENTS.map((k) => [k, (Array.isArray(n[k]) ? n[k] : []).map((t) => num(t, 1, 8e15, null)).filter(Boolean).sort((a, b) => a - b)]));
  if (!drinks.length && MOMENTS.every((k) => !extras[k].length)) return null;
  const hangover = num(n.hangover, 0, HANGOVERS.length - 1, null);
  return { id: id(n.id), drinks, ...extras, end: num(n.end, 1, 8e15, null), how: cleanHow(n.how), hangover: hangover === null ? null : Math.round(hangover) };
}

export function clean(raw) {
  const p = raw?.profile ?? {};
  const extras = (Array.isArray(raw?.extras) ? raw.extras : []).map(cleanExtra).filter(Boolean);
  setExtras(extras); // antes que las noches: sus bebidas pueden usarlos
  const nights = (Array.isArray(raw?.nights) ? raw.nights : []).map(cleanNight).filter(Boolean);
  nights.sort((a, b) => nightStart(a) - nightStart(b));
  // Como mucho una noche abierta, y siempre la última.
  nights.forEach((n, i) => { if (!n.end && i < nights.length - 1) n.end = lastEvent(n); });
  return {
    profile: { kg: num(p.kg, 35, 220, 70), sex: has(BODY, p.sex) ? p.sex : 'media', habit: has(HABITS, p.habit) ? p.habit : 'ocasional', set: p.set === true },
    last: Object.fromEntries(TYPE_ORDER.map((t) => [t, cleanConfig(t, raw?.last?.[t])])),
    theme: ['light', 'dark'].includes(raw?.theme) ? raw.theme : 'auto',
    extras,
    // Lo último que se dijo de cómo se llega: vale también antes de la primera bebida.
    how: raw?.how && num(raw.how.t, 1, 8e15, null) ? { ...cleanHow(raw.how), t: Number(raw.how.t) } : null,
    nights,
  };
}

export const events = (n) => [...n.drinks.map((d) => d.t), ...MOMENTS.flatMap((k) => n[k])];
export const nightStart = (n) => Math.min(...events(n));
export const lastEvent = (n) => Math.max(...events(n));

export function load(storage = globalThis.localStorage) {
  try { return clean(JSON.parse(storage.getItem(KEY))); } catch { return clean(null); }
}
export function save(state, storage = globalThis.localStorage) {
  try { storage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}

export const openNight = (state) => {
  const n = state.nights.at(-1);
  return n && !n.end ? n : null;
};

/** Cómo llegas hoy: lo de la noche abierta o lo dicho en las últimas 16 h. */
export function howAt(state, now = Date.now()) {
  const n = openNight(state);
  if (n) return n.how;
  if (!state.how || now - state.how.t > 16 * HOUR) return null;
  const { t: _t, ...how } = state.how;
  return how;
}

/** Noche de la que toca preguntar la resaca: la última, entre 6 h y 3 días después de la última bebida. */
export function hangoverDue(state, now = Date.now()) {
  const n = state.nights.at(-1);
  if (!n || !n.end || !n.drinks.length || n.hangover !== null) return null;
  const since = now - n.drinks.at(-1).t;
  return since >= 6 * HOUR && since < 72 * HOUR ? n : null;
}

/** Última vez que fueron las «hh:mm» sin pasar de `limit`: hoy o, si aún no han llegado, ayer. */
export function lastTime(text, limit) {
  const [h, m] = text.split(':').map(Number);
  const d = new Date(limit);
  d.setHours(h, m, 0, 0);
  if (d.getTime() > limit) d.setDate(d.getDate() - 1);
  return d.getTime();
}

/** Reparte varias bebidas entre `start` y `now`, alternando tipos. `groups`: una lista por tipo. */
export function spread(groups, start, now) {
  const mixed = groups.flatMap((g) => g.map((d, i) => ({ d, at: (i + 0.5) / g.length }))).sort((a, b) => a.at - b.at);
  return mixed.map(({ d }, i) => ({ id: uid(), ...d, t: Math.round(start + ((now - start) * i) / mixed.length), level: null }));
}

/** Cierra sola la noche si llevas 8 h sin apuntar nada. */
export function autoClose(state, now = Date.now()) {
  const n = openNight(state);
  if (n && now - lastEvent(n) > AUTO_CLOSE) { n.end = lastEvent(n); return true; }
  return false;
}

/** Une una copia importada sin duplicar noches. */
export function merge(state, raw) {
  if (!raw || !Array.isArray(raw.nights)) throw new Error('formato');
  const incoming = clean(raw);
  const known = new Set(state.nights.map((n) => n.id));
  const fresh = incoming.nights.filter((n) => !known.has(n.id));
  const mine = new Set(state.extras.map((x) => x.id));
  const extras = [...state.extras, ...incoming.extras.filter((x) => !mine.has(x.id))];
  const merged = clean({ ...state, extras, profile: state.profile.set ? state.profile : incoming.profile, nights: [...state.nights, ...fresh] });
  return { state: merged, added: fresh.length };
}

/** Bebidas de noches previas que aún podrían contar en el cuerpo. */
export function carried(state, since) {
  return state.nights.flatMap((n) => n.drinks).filter((d) => d.t > since - 24 * HOUR);
}

// Datos de ejemplo: deterministas y solo en memoria.
export function demo(now = Date.now()) {
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const nights = [];
  const day = new Date(now);
  day.setHours(21, 30, 0, 0);
  for (let back = 88; back > 1; back--) {
    const d = new Date(day);
    d.setDate(d.getDate() - back);
    const wd = d.getDay();
    if (r() > { 6: 0.62, 5: 0.5, 4: 0.3, 0: 0.12 }[wd] * 1 || ![0, 4, 5, 6].includes(wd)) continue;
    const n = 2 + Math.floor(r() * (wd === 6 ? 7 : 5));
    let t = d.getTime() + r() * HOUR;
    const drinks = [];
    for (let i = 0; i < n; i++) {
      const type = i < 2 ? 'birra' : pick(['copa', 'copa', 'birra', 'copa', 'chupito']);
      drinks.push(cleanDrink({
        id: `d${back}x${i}`, t, type, ...DEFAULTS[type],
        kind: type === 'copa' ? pick(['ginebra', 'ron', 'ron', 'whisky', 'mojito', 'vodka']) : type === 'birra' ? pick(['cerveza', 'cerveza', 'tinto', 'blanco']) : pick(['tequila', 'hierbas', 'cafe']),
        ...(type === 'birra' ? { ml: 150 } : {}),
        level: Math.min(10, Math.max(1, Math.round(0.6 + i * 1.05 + r() * 1.4))),
      }));
      t += (0.45 + r() * 0.5) * HOUR;
    }
    const waters = Array.from({ length: Math.floor(r() * (n + 1)) }, (_, i) => d.getTime() + (i + 1) * 0.6 * HOUR);
    const how = { food: pick(['poco', 'normal', 'normal', 'mucho']), sleep: pick(['poco', 'normal', 'normal']) };
    const hangover = Math.min(4, Math.max(0, Math.round(n * 0.55 - waters.length * 0.4 + r() * 1.2 - 0.6)));
    const snacks = r() < 0.5 ? [d.getTime() + 1.2 * HOUR] : [];
    const smokes = r() < 0.4 ? Array.from({ length: 1 + Math.floor(r() * 5) }, (_, i) => d.getTime() + (i + 1) * 0.55 * HOUR) : [];
    nights.push({ id: `demo${back}`, drinks, waters, snacks, smokes, end: t, how, hangover });
  }
  nights.forEach((n) => n.drinks.forEach((d) => {
    if (d.type === 'birra') d.ml = { cerveza: 200, tinto: 150, blanco: 150 }[d.kind];
    if (d.type === 'copa') d.mixer = { ginebra: 'tonica', vodka: 'limon', mojito: 'solo' }[d.kind] ?? 'cola';
    if (d.type === 'copa') d.ml = Math.round(KINDS.copa[d.kind].cocktail ? d.ml : 50 * [0.8, 1, 1, 1.4, 1.4, 2][Math.floor(r() * 6)]);
  }));
  return clean({ profile: { kg: 72, sex: 'media', set: true }, nights });
}
