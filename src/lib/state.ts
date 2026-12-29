import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { bacAt, isStrong, kcal, moodNow, pctAt } from '@/core/alcohol.js';
import { setExtras } from '@/core/catalog.js';
import { createHistory } from '@/core/history.js';
import { countsText } from '@/lib/format';
import * as store from '@/core/store.js';

export type Kind = 'copa' | 'birra' | 'chupito';
export type Drink = { id: string; t: number; type: Kind; kind: string; ml: number; level: number | null; mixer?: string; ice?: number; lemon?: boolean };
export type Night = { id: string; drinks: Drink[]; waters: number[]; snacks: number[]; smokes: number[]; end: number | null; how: How | null; hangover: number | null };
export type Moment = 'waters' | 'snacks' | 'smokes';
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
export const setBusy = (v: boolean) => { busy = v; if (!v) joined = false; };
export function useApp() {
  useSyncExternalStore(subscribe, () => version);
  return S();
}

/* Lo que se deshace: las noches y cómo llegas hoy. Perfil, tema y extras no se tocan. */
const undoPart = () => ({ nights: S().nights, how: S().how });
const past = createHistory(undoPart());
let joined = false; // lo que se retoca en la misma hoja cuenta como un solo paso
let edits = 0;
function save() {
  edits++;
  toast.dismiss(); // un «Deshacer» anterior ya no vale: se llevaría también este cambio
  if (!demo && !store.save(state)) toast('No se ha podido guardar. Libera espacio o sal del modo privado.');
  bump();
}
export function commit() {
  if (past.push(undoPart(), joined) && busy) joined = true;
  save();
}
export function startDemo() { toast.dismiss(); demo = store.demo() as State; past.reset(undoPart()); bump(); }
export function stopDemo() { toast.dismiss(); demo = null; setExtras(state.extras); past.reset(undoPart()); bump(); }

function travel(to: ReturnType<typeof undoPart> | null) {
  if (!to) return false;
  Object.assign(S(), to);
  save();
  return true;
}
export const canUndo = () => past.canUndo();
export const canRedo = () => past.canRedo();
export const undo = () => { if (travel(past.undo())) toast('Deshecho', { duration: 2000 }); };
export const redo = () => { if (travel(past.redo())) toast('Rehecho', { duration: 2000 }); };

/** Aviso con «Deshacer». Caduca con cualquier cambio posterior, para no llevárselo por delante. */
function undoToast(text: string, restore: () => void) {
  const mine = edits;
  toast(text, { action: { label: 'Deshacer', onClick: () => { if (mine === edits) restore(); } } });
}

/** Un cambio que siempre es un paso propio y se puede deshacer también desde el aviso. */
export function undoable(label: string | (() => string), change: () => void) {
  const hash = location.hash;
  change();
  joined = false;
  const text = typeof label === 'string' ? label : label();
  const changed = past.push(undoPart());
  save();
  if (changed) undoToast(text, () => { travel(past.undo()); location.hash = hash; });
  else toast(text);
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
export const bodyOf = (n: Night) => ({ ...S().profile, how: n.how, snacks: n.snacks, smokes: n.smokes });
export const bodyNow = () => { const n = openNight(); return { ...S().profile, how: howNow(), snacks: n?.snacks ?? [], smokes: n?.smokes ?? [] }; };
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
  if (!n) { n = { id: store.uid(), drinks: [], waters: [], snacks: [], smokes: [], end: null, how: howNow(), hangover: null }; S().nights.push(n); }
  return n;
}
export function dropIfEmpty(n: Night) {
  if (!store.events(n).length) S().nights.splice(S().nights.indexOf(n), 1);
}
export function addDrink(type: Kind) {
  const n = ensureNight();
  const d: Drink = { id: store.uid(), t: Date.now(), type, ...S().last[type], level: null };
  n.drinks.push(d);
  navigator.vibrate?.(18);
  navigator.storage?.persist?.();
  commit();
  joined = true; // se abre su hoja: apuntarla y ajustarla es un solo paso
  return { night: n, drink: d };
}
/** Antes de esta hora ya está la noche anterior, que no se pisa. */
export function batchMin() {
  const prev = S().nights.findLast((n) => n.end);
  return prev ? store.lastEvent(prev) + 60e3 : 0;
}
export type Counts = Record<Moment, number>;
/** Reparte `count` momentos. El milisegundo de más evita dos con la misma hora. */
export const spreadMoments = (count: number, start: number, end: number) => Array.from({ length: count }, (_, i) => Math.round(start + ((end - start) * i) / count) + i);
export function addMany(drinks: Drink[], extra: Counts, start: number, end: number) {
  const what = [drinks.length && `${drinks.length} de golpe`, countsText(extra)].filter(Boolean).join(' y ');
  // Si todo pasó hace rato, la noche entra ya terminada: se decide antes para poder contarlo.
  const n = openNight();
  const old = Date.now() - Math.max(end, n ? store.lastEvent(n) : 0) > store.AUTO_CLOSE;
  undoable(`Apuntado: ${what}${old ? ', en el historial' : ''}`, () => {
    const n = ensureNight();
    n.drinks = [...n.drinks, ...drinks].sort((a, b) => a.t - b.t);
    for (const k of store.MOMENTS as Moment[]) n[k] = [...n[k], ...spreadMoments(extra[k], start, end)].sort((a, b) => a - b);
    if (old) n.end = store.lastEvent(n);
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
  const body = bodyNow();
  const pct = pctAt(store.carried(S(), now), now, body);
  const noted = n?.drinks.findLast((d) => d.level);
  const level = noted?.level ?? 0;
  // La cara del limón es tu última nota corregida con el tiempo; sin nota, sale de la estimación.
  const face = moodNow(level, noted ? pctAt(store.carried(S(), noted.t), noted.t, body) : 0, pct);
  return { now, n, bac, pct, level, face, total: n?.drinks.length ?? 0, kcal: n ? n.drinks.reduce((a, d) => a + kcal(d), 0) : 0, strong: isStrong(pct, bac, body, level) };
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
  past.reset(undoPart()); // borrar todo es borrar todo: tampoco queda en el historial
  save();
  undoToast('Todo borrado', () => { state = store.clean(before) as State; past.reset(undoPart()); save(); });
}

/* ---------- reloj, pestañas y ruta ---------- */
export function tick() {
  applyTheme();
  if (document.hidden) return;
  if (store.autoClose(S())) { past.sync(undoPart()); save(); } else bump();
}
export function startClock() {
  tick();
  setInterval(tick, 30e3);
  document.addEventListener('visibilitychange', tick);
  addEventListener('hashchange', tick);
  addEventListener('storage', () => { if (!busy) { state = store.load() as State; if (demo) setExtras(demo.extras); else past.reset(undoPart()); applyTheme(); bump(); } });
}
export const useHash = () => useSyncExternalStore((f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, () => location.hash.slice(1));

/* ---------- instalación ---------- */
let installEvent: any = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; bump(); });
export const canInstall = () => !!installEvent;
export async function install() { await installEvent?.prompt(); installEvent = null; bump(); }
