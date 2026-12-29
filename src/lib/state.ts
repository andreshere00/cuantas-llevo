import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { STRONG, bacAt, kcal, toPct } from '@/core/alcohol.js';
import { setExtras } from '@/core/catalog.js';
import * as store from '@/core/store.js';

export type Kind = 'copa' | 'birra' | 'chupito';
export type Drink = { id: string; t: number; type: Kind; kind: string; ml: number; level: number | null; mixer?: string; ice?: number; lemon?: boolean };
export type Night = { id: string; drinks: Drink[]; waters: number[]; end: number | null; how: How | null; hangover: number | null };
export type How = { food: string; sleep: string; period: string };
export type Extra = { id: string; name: string; ml: number; abv: number; extra: number; hidden: boolean };
export type State = { profile: { kg: number; sex: string; habit: string; set: boolean }; last: Record<Kind, any>; theme: string; extras: Extra[]; how: (How & { t: number }) | null; nights: Night[] };

/* El estado se cambia en el sitio y `commit` guarda y avisa a React. */
let state = store.load() as State;
let demo: State | null = null;
let version = 0;
let busy = false; // hay una hoja abierta: no se pisa el estado desde otra pestaña
const listeners = new Set<() => void>();
const bump = () => { version++; listeners.forEach((f) => f()); };
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

export const S = () => demo ?? state;
export const isDemo = () => !!demo;
export const setBusy = (v: boolean) => { busy = v; };
export function useApp() {
  useSyncExternalStore(subscribe, () => version);
  return S();
}

let edits = 0;
export function commit() {
  edits++;
  toast.dismiss(); // un «Deshacer» anterior ya no vale: se llevaría también este cambio
  if (!demo && !store.save(state)) toast('No se ha podido guardar. Libera espacio o sal del modo privado.');
  bump();
}
export function startDemo() { toast.dismiss(); demo = store.demo() as State; bump(); }
export function stopDemo() { toast.dismiss(); demo = null; setExtras(state.extras); bump(); }

/** Aviso con «Deshacer». Caduca con cualquier cambio posterior, para no llevárselo por delante. */
export function undoToast(text: string, restore: () => void) {
  const mine = edits;
  toast(text, { action: { label: 'Deshacer', onClick: () => { if (mine === edits) restore(); } } });
}

/** Copia de las noches para que el aviso pueda deshacer el cambio. */
export function undoable(text: string, change: () => void) {
  const before = structuredClone(S().nights);
  const hash = location.hash;
  change();
  commit();
  undoToast(text, () => { S().nights = before; commit(); location.hash = hash; });
}

/* ---------- tema ---------- */
export function applyTheme() {
  const dark = store.themeAt(state.theme) === 'dark';
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = dark ? '#1c448e' : '#e8effa';
}
export const themePref = () => state.theme;
export function setTheme(theme: string) { state.theme = theme; store.save(state); applyTheme(); bump(); }

/* ---------- noches ---------- */
export const openNight = () => store.openNight(S()) as Night | null;
export const howNow = () => store.howAt(S()) as How | null;
/** Perfil con lo propio de una noche: es lo que piden los cálculos de porcentaje. */
export const bodyOf = (n: Night) => ({ ...S().profile, how: n.how });
export const bodyNow = () => ({ ...S().profile, how: howNow() });
export function setHow(o: Partial<How>) {
  const how = { food: 'normal', sleep: 'normal', period: 'no', ...howNow(), ...o };
  S().how = { ...how, t: Date.now() };
  const n = openNight();
  if (n) n.how = how;
  commit();
}
export const hangoverDue = () => store.hangoverDue(S()) as Night | null;
export function ensureNight() {
  let n = openNight();
  if (!n) { n = { id: store.uid(), drinks: [], waters: [], end: null, how: howNow(), hangover: null }; S().nights.push(n); }
  return n;
}
export function dropIfEmpty(n: Night) {
  if (!n.drinks.length && !n.waters.length) S().nights.splice(S().nights.indexOf(n), 1);
}
export function addDrink(type: Kind) {
  const n = ensureNight();
  const d: Drink = { id: store.uid(), t: Date.now(), type, ...S().last[type], level: null };
  n.drinks.push(d);
  navigator.vibrate?.(18);
  navigator.storage?.persist?.();
  commit();
  return { night: n, drink: d };
}
/** Hora desde la que se reparten: nunca antes de que acabase la noche anterior. */
export function batchStart(ago: number) {
  const prev = S().nights.findLast((n) => n.end);
  return Math.min(Date.now(), Math.max(Date.now() - ago, prev ? store.lastEvent(prev) + 60e3 : 0));
}
export function addMany(drinks: Drink[], waters: number, ago: number) {
  const now = Date.now();
  const start = batchStart(ago);
  undoable(`Apuntado: ${[drinks.length && `${drinks.length} de golpe`, waters && `${waters} de agua`].filter(Boolean).join(' y ')}`, () => {
    const n = ensureNight();
    n.drinks = [...n.drinks, ...drinks].sort((a, b) => a.t - b.t);
    // El milisegundo de más evita dos vasos con la misma hora.
    n.waters = [...n.waters, ...Array.from({ length: waters }, (_, i) => Math.round(start + ((now - start) * i) / waters) + i)].sort((a, b) => a - b);
  });
}
export function remember(d: Drink) {
  const { id: _i, t: _t, level: _l, type, ...conf } = d;
  S().last[type] = conf;
}

/** Cómo vas ahora mismo. */
export function current() {
  const now = Date.now();
  const n = openNight();
  const bac = bacAt(store.carried(S(), now), now, S().profile);
  const pct = toPct(bac, bodyNow());
  const level = n?.drinks.findLast((d) => d.level)?.level ?? 0;
  // Sin nivel marcado, la cara del limón sale de la estimación.
  const face = level || Math.min(10, Math.round(pct / 10));
  return { now, n, bac, pct, level, face, total: n?.drinks.length ?? 0, kcal: n ? n.drinks.reduce((a, d) => a + kcal(d), 0) : 0, strong: level >= 9 || pct >= 75 || bac >= STRONG };
}

/* ---------- copia de seguridad ---------- */
export function exportData() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: `cuantas-llevo-${new Date().toISOString().slice(0, 10)}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export async function importData(file: File) {
  try {
    const { state: next, added } = store.merge(state, JSON.parse(await file.text()));
    state = next as State;
    applyTheme();
    commit();
    toast(added ? `Recuperadas ${added} ${added === 1 ? 'noche' : 'noches'}` : 'Esa copia ya estaba entera aquí');
  } catch {
    toast('Ese archivo no es una copia de esta app. Busca uno que empiece por «cuantas-llevo».');
  }
}
export function wipe() {
  const before = structuredClone(state);
  state = store.clean({ profile: state.profile, theme: state.theme }) as State;
  commit();
  undoToast('Todo borrado', () => { state = store.clean(before) as State; commit(); });
}

/* ---------- reloj, pestañas y ruta ---------- */
export function tick() {
  applyTheme();
  if (document.hidden) return;
  if (store.autoClose(S())) commit(); else bump();
}
export function startClock() {
  tick();
  setInterval(tick, 30e3);
  document.addEventListener('visibilitychange', tick);
  addEventListener('hashchange', tick);
  addEventListener('storage', () => { if (!busy) { state = store.load() as State; if (demo) setExtras(demo.extras); applyTheme(); bump(); } });
}
export const useHash = () => useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, () => location.hash.slice(1));

/* ---------- instalación ---------- */
let installEvent: any = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; bump(); });
export const canInstall = () => !!installEvent;
export async function install() { await installEvent?.prompt(); installEvent = null; bump(); }
