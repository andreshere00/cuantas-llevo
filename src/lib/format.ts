import { FACTORS, kcal } from '@/core/alcohol.js';
import { GLASS_WATER, TYPES, TYPE_ORDER } from '@/core/catalog.js';
import { nightStart } from '@/core/store.js';
import type { How, Kind, Night } from './state';

export const HOUR = 3600e3;
export const COLORS = { copa: '#dbfe87', birra: '#cec288', chupito: '#6f8695', level: '#ffe381' };
export const ORDER = TYPE_ORDER as Kind[];

export const nf = (n: number, d = 0) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' } as any);
export const hhmm = (t: number) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
/** Lo que pasa antes de las 7 de la mañana pertenece a la noche anterior. */
export const nightDay = (n: Night) => new Date(nightStart(n) - 7 * HOUR);
export const fmtDay = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('es-ES', o);
export const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
export const longDay = (n: Night) => capital(fmtDay(nightDay(n), { weekday: 'long', day: 'numeric', month: 'long' }));
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const count = (n: Night | null, type: Kind) => n?.drinks.filter((d) => d.type === type).length ?? 0;
export const sum = <T,>(a: T[], f: (x: T) => number) => a.reduce((x, y) => x + f(y), 0);
export const calories = (n: Night) => sum(n.drinks, kcal);
export { pctText } from '@/core/alcohol.js';
export const maxLevel = (n: Night) => Math.max(0, ...n.drinks.map((d) => d.level ?? 0));
export const breakdown = (n: Night) => ORDER.filter((t) => count(n, t)).map((t) => plural(count(n, t), TYPES[t].one, TYPES[t].many)).join(', ');

/** «2 aguas, 1 tentempié y 3 pitis»; vacío si no hay nada. */
export const MOMENT_NAMES = { waters: ['agua', 'aguas'], snacks: ['tentempié', 'tentempiés'], smokes: ['piti', 'pitis'] } as const;
export const countsText = (c: Record<keyof typeof MOMENT_NAMES, number>) => Object.entries(MOMENT_NAMES).filter(([k]) => c[k as keyof typeof MOMENT_NAMES]).map(([k, [one, many]]) => plural(c[k as keyof typeof MOMENT_NAMES], one, many)).join(', ');
export const waterText = (glasses: number) => `${plural(glasses, 'vaso', 'vasos')} (${nf((glasses * GLASS_WATER) / 1000, glasses % 4 ? (glasses % 2 ? 2 : 1) : 0)} L)`;
/** «Comida poca, sueño normal, con la regla». */
export const howText = (h: How, sex: string) => `Comida ${FACTORS.food.options[h.food].text}, sueño ${FACTORS.sleep.options[h.sleep].text}${sex === 'mujer' && h.period === 'si' ? ', con la regla' : ''}`;
export const effectText = (f: number) => { const p = Math.round((f - 1) * 100); return p ? `un ${Math.abs(p)}% ${p > 0 ? 'más' : 'menos'}` : 'lo de siempre'; };
