import { ChevronRight, Droplet } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { bacAt, toPct } from '@/core/alcohol.js';
import { COCKTAILS, KINDS, PRESETS, TYPES, describe, recipe } from '@/core/catalog.js';
import { carried, spread } from '@/core/store.js';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { DrawerFooter } from '@/components/ui/drawer';
import { HOUR, capital, nf, pctText, plural } from '@/lib/format';
import { S, addMany, batchStart, bodyNow, type Kind } from '@/lib/state';
import { Choices, Field, Fine, Glass, Stepper } from '@/parts';
import { Sheet } from './Sheet';

const MAX = 20;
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
  const [ago, setAgo] = useState('2');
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
  const waters = counts.agua ?? 0;
  const now = Date.now();
  const drinks = spread(picked, batchStart(Number(ago) * HOUR), now);
  const bac = bacAt([...carried(S(), now), ...drinks], now, S().profile);
  const what = [total && plural(total, 'bebida', 'bebidas'), waters && plural(waters, 'agua', 'aguas')].filter(Boolean).join(' y ');
  return (
    <Sheet open={open} onClose={onClose} title="Apuntar varias" footer={
      <DrawerFooter className="flex-col gap-2">
        {total > 0 && <p className="text-center text-sm" aria-live="polite">Irías por el <b>{pctText(toPct(bac, bodyNow()))}</b>, con {nf(bac, 2)} g/L ahora mismo</p>}
        <Button size="lg" className="w-full" disabled={!what} onClick={() => { onClose(); addMany(drinks, waters, Number(ago) * HOUR); }}>{what ? `Apuntar ${what}` : 'Suma lo que has bebido'}</Button>
      </DrawerFooter>
    }>
      <Field label="¿Cuándo empezaste con estas?">
        <Choices label="Cuándo" grid={5} className="[&_button]:text-[.8125rem] [&_button]:tracking-normal" value={ago} onChange={setAgo} options={[['0', 'Ahora'], ['1', '1 h'], ['2', '2 h'], ['3', '3 h'], ['5', '5 h']]} />
        <Fine>{ago === '0' ? 'Se apuntan todas a esta hora.' : 'Se reparten entre entonces y ahora.'} Luego puedes cambiar cada una en el registro.</Fine>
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
      <h3 className="mt-6 mb-1 text-lg">Agua</h3>
      <ul>{row('agua', 'Vaso de agua', <Droplet className="h-7 w-8 shrink-0 text-muted-foreground" />)}</ul>
    </Sheet>
  );
}
