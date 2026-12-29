import { ChevronRight } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { bacAt, pctAt } from '@/core/alcohol.js';
import { COCKTAILS, KINDS, PRESETS, TYPES, describe, recipe } from '@/core/catalog.js';
import { carried, lastTime, spread } from '@/core/store.js';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { DrawerFooter } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { HOUR, capital, countsText, hhmm, nf, pctText, plural } from '@/lib/format';
import { S, addMany, batchMin, bodyNow, spreadMoments, type Counts, type Kind } from '@/lib/state';
import { Choices, Field, Fine, Glass, MOMENT_UI, Stepper } from '@/parts';
import { Sheet } from './Sheet';

const MAX = 20;
const PACE = HOUR / 2;
const wine = (kind: string, size = 1) => ({ type: 'birra', kind, ml: KINDS.birra[kind].sizes[size][1] });
const shot = (kind: string) => ({ type: 'chupito', kind, ml: 30 });
const mix = (id: string) => ({ type: 'copa', ...recipe(id) });
/** Por tipo: lo que más se pide a la vista y el resto plegado. */
const groups = (): [Kind, any[], any[]][] => [
  ['copa', [...PRESETS.map((p) => ({ type: 'copa', kind: p.kind, mixer: p.mixer, ml: 50, ice: 3, lemon: true })), ...S().extras.filter((x) => !x.hidden).map((x) => mix(x.id))], Object.keys(COCKTAILS).map(mix)],
  ['birra', [wine('cerveza', 0), wine('cerveza', 1), wine('tinto'), wine('blanco')], ['verano', 'calimocho', 'cava', 'vermut', 'sidra'].map((k) => wine(k))],
  ['chupito', [shot('tequila'), shot('hierbas')], ['cafe', 'orujo', 'crema', 'vodka', 'whisky'].map(shot)],
];

/** Apuntar varias de golpe, para cuando se te ha olvidado ir apuntando. */
export function BatchSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [list] = useState(groups);
  const [counts, setCounts] = useState<Record<string, number>>({});
  // Sin tocar nada: una cada 30 min hasta ahora. `from` y `to` son horas puestas a mano.
  const [when, setWhen] = useState({ from: '', to: '', together: false });
  const step = (key: string) => (by: number) => setCounts((c) => ({ ...c, [key]: Math.min(MAX, Math.max(0, (c[key] ?? 0) + by)) }));
  const row = (key: string, name: string, icon: ReactNode) => (
    <li key={key} className="flex min-h-[60px] items-center gap-3 py-1.5">
      {icon}<span className="min-w-0 flex-1 leading-tight font-semibold wrap-anywhere">{name}</span>
      <Stepper label={name} down={`Quitar: ${name}`} up={`Añadir: ${name}`} onStep={step(key)}><span aria-live="polite">{counts[key] ?? 0}</span></Stepper>
    </li>
  );
  const drinkRow = (d: any) => row(`${d.type}-${d.kind}-${d.ml}`, describe(d), <Glass d={d} className="w-8" />);
  const picked = list.map(([, main, more]) => [...main, ...more].flatMap((d) => Array.from({ length: counts[`${d.type}-${d.kind}-${d.ml}`] ?? 0 }, () => d)));
  const total = picked.flat().length;
  const extra: Counts = { waters: counts.waters ?? 0, snacks: counts.snacks ?? 0, smokes: counts.smokes ?? 0 };
  const most = Math.max(...Object.values(extra));
  const now = Date.now();
  const end = when.to ? lastTime(when.to, now) : now;
  const from = when.together ? end : when.from ? lastTime(when.from, end) : end - (total || most) * PACE;
  const min = batchMin();
  const start = Math.min(end, Math.max(from, min));
  const clash = end < min;
  const drinks = spread(picked, start, end);
  const gap = total > 1 ? Math.round((end - start) / total / 60e3) : 0;
  const every = gap >= 60 ? `${Math.floor(gap / 60)} h${gap % 60 ? ` ${gap % 60} min` : ''}` : `${gap} min`;
  const time = (id: string, text: string, value: number, set: (v: string) => void) => (
    <div className="min-w-0"><Label htmlFor={id} className="mb-1 leading-normal font-semibold">{text}</Label>
      <Input id={id} type="time" value={hhmm(value)} aria-invalid={clash} aria-describedby="b-when" className="appearance-none text-center tiny:px-1 tiny:text-base tiny:[&::-webkit-calendar-picker-indicator]:hidden font-semibold tabular-nums dark:[color-scheme:dark]" onChange={(e) => { if (e.target.value) set(e.target.value); }} /></div>
  );
  const pool = [...carried(S(), now), ...drinks];
  const mine = bodyNow();
  const body = { ...mine, snacks: [...mine.snacks, ...spreadMoments(extra.snacks, start, end)], smokes: [...mine.smokes, ...spreadMoments(extra.smokes, start, end)] };
  const bac = bacAt(pool, now, body);
  const what = [total && plural(total, 'bebida', 'bebidas'), countsText(extra)].filter(Boolean).join(', ');
  return (
    <Sheet open={open} onClose={onClose} title="Apuntar varias" footer={
      <DrawerFooter className="flex-col gap-2">
        {total > 0 && <p className="text-center text-sm" aria-live="polite">Ahora irías por el <b>{pctText(pctAt(pool, now, body))}</b>, con {nf(bac, 2)} g/L</p>}
        <Button size="lg" className="w-full" disabled={!what || clash} onClick={() => { onClose(); addMany(drinks, extra, start, end); }}>{what ? `Apuntar ${what}` : 'Suma lo que has bebido'}</Button>
      </DrawerFooter>
    }>
      <Field label="¿Entre qué horas?">
        <div className="mb-2.5 grid grid-cols-2 gap-2.5">
          {time('b-from', 'Desde', from, (v) => setWhen({ from: v, to: when.to, together: false }))}
          {time('b-to', 'Hasta', end, (v) => setWhen({ ...when, to: v }))}
        </div>
        <Choices label="Ritmo" grid={2} className="[&_button]:px-1 [&_button]:text-[.8125rem] [&_button]:tracking-normal" value={when.together ? 'juntas' : when.from ? null : 'ritmo'} onChange={(v) => setWhen({ from: '', to: when.to, together: v === 'juntas' })} options={[['ritmo', 'Una cada 30 min'], ['juntas', 'Todas a la vez']]} />
        <div id="b-when" aria-live="polite"><Fine>{clash ? <b className="text-destructive">A esa hora ya tienes otra noche guardada, que acabó a las {hhmm(min - 60e3)}. Pon una hora posterior.</b>
          : <>{from < min && `La noche anterior acabó a las ${hhmm(min - 60e3)}, así que se cuentan desde ahí. `}{!total && !most && !when.from && !when.together ? 'Si no pones hora, contamos una cada 30 minutos.' : end - start < 60e3 ? `Se apuntan todas a las ${hhmm(end)}.` : gap ? `La primera a las ${hhmm(start)} y luego una cada ${every}.` : 'Se reparten entre esas dos horas.'} Luego puedes cambiar cada una en el registro.</>}</Fine></div>
      </Field>
      {list.map(([t, main, more]) => (
        <section key={t} aria-label={TYPES[t].label}>
          <h3 className="mt-6 mb-1 text-lg">{capital(TYPES[t].many)}</h3>
          <ul className="divide-y">{main.map(drinkRow)}</ul>
          <Collapsible>
            <CollapsibleTrigger asChild><Button variant="link" className="px-0 font-semibold [&[data-state=open]>svg]:rotate-90"><ChevronRight className="transition-transform duration-300 ease-out-expo" />{t === 'copa' ? 'Cócteles' : `Más ${TYPES[t].many}`}</Button></CollapsibleTrigger>
            <CollapsibleContent className="-mx-3 overflow-hidden px-3 data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down"><ul className="divide-y">{more.map(drinkRow)}</ul></CollapsibleContent>
          </Collapsible>
        </section>
      ))}
      <h3 className="mt-6 mb-1 text-lg">Y además</h3>
      <ul className="divide-y">{Object.entries(MOMENT_UI).map(([k, { icon: Icon, name }]) => row(k, k === 'waters' ? 'Vaso de agua' : name, <Icon className="h-7 w-8 shrink-0 text-muted-foreground" />))}</ul>
    </Sheet>
  );
}
