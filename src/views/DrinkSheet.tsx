import { ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { grams, kcal, levelFor, pctAt, pctOf, pctText } from '@/core/alcohol.js';
import { COCKTAILS, KINDS, LEVELS, MAX_ICE, MIXERS, PRESETS, describe, loadOf, recipe, setExtras, sizesFor } from '@/core/catalog.js';
import { carried, cleanExtra, lastEvent } from '@/core/store.js';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { HOUR, hhmm, nf } from '@/lib/format';
import { bodyOf, S, commit, dropIfEmpty, remember, undoable, type Drink, type Night } from '@/lib/state';
import { cn } from '@/lib/utils';
import { Choices, Field, Fine, Glass, Lemon, Stepper } from '@/parts';
import { Sheet } from './Sheet';

const isCocktail = (d: Drink) => d.type === 'copa' && !!KINDS.copa[d.kind].cocktail;
const names = (o: Record<string, any>) => Object.entries(o).map(([id, k]) => [id, k.name] as [string, string]);
const fold = 'overflow-hidden data-[state=open]:animate-collapsible-down data-[state=closed]:animate-collapsible-up';
const lab = 'mb-2 block text-[.9375rem] font-bold';

type Change = (f: (d: Drink) => void) => void;

function ExtraForm({ onSave }: { onSave: (id: string) => void }) {
  const [error, setError] = useState('');
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const form = e.currentTarget;
    const x = cleanExtra(Object.fromEntries(new FormData(form)));
    if (!x) { setError('Ponle un nombre para encontrarla luego.'); (form.elements.namedItem('name') as HTMLInputElement).focus(); return; }
    S().extras.push(x);
    setExtras(S().extras);
    onSave(x.id);
  };
  const box = (name: string, text: string, props: object, full = false) => (
    <div className={cn('grid gap-1', full && 'col-span-2')}><Label htmlFor={`x-${name}`} className="leading-normal font-semibold">{text}</Label><Input id={`x-${name}`} name={name} {...props} /></div>
  );
  return (
    <form onSubmit={submit} noValidate className="mt-2 grid animate-in grid-cols-2 gap-3 px-1 pb-2 duration-400 ease-out-expo fade-in slide-in-from-top-3">
      {box('name', 'Nombre', { maxLength: 28, autoComplete: 'off', placeholder: 'El de la barraca', autoFocus: true, 'aria-invalid': !!error, 'aria-describedby': 'x-error' }, true)}
      {box('ml', 'Alcohol (ml)', { type: 'number', inputMode: 'numeric', defaultValue: 50 })}
      {box('abv', 'Graduación (%)', { type: 'number', inputMode: 'decimal', step: 'any', defaultValue: 40 })}
      {box('extra', 'Calorías del resto (refresco, zumo, azúcar)', { type: 'number', inputMode: 'numeric', defaultValue: 80 }, true)}
      <p id="x-error" role="alert" className={cn('col-span-2 font-semibold text-destructive', !error && 'hidden')}>{error}</p>
      <Button type="submit" className="col-span-2">Guardar y usar</Button>
    </form>
  );
}

function What({ d, change }: { d: Drink; change: Change }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(false);
  if (d.type !== 'copa') {
    return (
      <Field label={d.type === 'birra' ? '¿Qué es?' : '¿De qué?'}>
        <Choices label="Tipo" options={names(KINDS[d.type])} value={d.kind} onChange={(kind) => change((x) => {
          x.kind = kind;
          if (x.type === 'birra') x.ml = sizesFor('birra', kind)[kind === 'cerveza' ? 0 : 1][1];
        })} />
      </Field>
    );
  }
  const preset = PRESETS.findIndex((p) => p.kind === d.kind && p.mixer === d.mixer);
  const other = preset < 0 ? describe(d) : '';
  const extras = S().extras.filter((x) => !x.hidden);
  const use = (id: string) => change((x) => Object.assign(x, recipe(id)));
  return (
    <Field label="¿Qué te has pedido?">
      <Choices label="Las de siempre" grid={2} options={PRESETS.map((p, i) => [String(i), p.name])} value={preset < 0 ? null : String(preset)} onChange={(v) => {
        change((x) => {
          if (isCocktail(x)) Object.assign(x, { ml: 50, ice: 3, lemon: true });
          Object.assign(x, { kind: PRESETS[v].kind, mixer: PRESETS[v].mixer });
        });
        setOpen(false);
      }} />
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger asChild>
          <Button variant={other ? 'default' : 'secondary'} className="mt-2 w-full justify-between px-4 [&[data-state=open]>svg]:rotate-90">
            {other || 'Otros cócteles y extras'}<ChevronRight className="transition-transform duration-300 ease-out-expo" />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className={cn(fold, '-mx-3 px-3')}>
          <h3 className="mt-4 mb-2">Cócteles</h3>
          <Choices label="Cócteles" options={names(COCKTAILS)} value={d.kind} onChange={use} />
          <h3 className="mt-5 mb-2">Extras</h3>
          {extras.length ? <Choices label="Extras" options={extras.map((x) => [x.id, x.name])} value={d.kind} onChange={use} /> : <Fine>Lo que añadas aquí se queda guardado para otras noches.</Fine>}
          {form ? <ExtraForm onSave={(id) => { use(id); setForm(false); }} />
            : <Button variant="ghost" className="mt-1 mb-2 px-2" onClick={() => setForm(true)}><Plus />Añadir una bebida</Button>}
        </CollapsibleContent>
      </Collapsible>
    </Field>
  );
}

function Mood({ d, night, change }: { d: Drink; night: Night; change: Change }) {
  // La sugerencia cuenta el tiempo: sale del porcentaje que llevabas al tomar esta bebida.
  const pct = pctAt(carried(S(), d.t), d.t, bodyOf(night));
  const idea = d.level ? 0 : levelFor(pct);
  return (
    <Field hideLabel label="¿Cómo de tinkie winkie vas?">
      <div className="mb-2.5 flex items-center gap-3">
        <div key={d.level} className="animate-in duration-400 ease-out-expo fade-in zoom-in-50 spin-in-12"><Lemon level={d.level ?? idea} className="w-[54px]" /></div>
        <p className="leading-[1.3] font-bold"><span aria-hidden="true">¿Cómo de tinkie winkie vas?</span>
          <strong key={d.level} aria-live="polite" className="block animate-in font-semibold text-ring duration-300 fade-in slide-in-from-left-2">{d.level ? LEVELS[d.level] : idea ? `Vas al ${pctText(pct)}: yo diría un ${idea}. Tócalo o pon otro.` : 'Del 1 al 10, sin mentir'}</strong></p>
      </div>
      <ToggleGroup type="single" aria-label="Nivel tinkie winkie" variant="chip" size="touch" spacing={2} className="grid w-full grid-cols-5 gap-2" value={String(d.level ?? '')}
        onValueChange={(v) => { if (!v) return; navigator.vibrate?.(8 + Number(v) * 3); change((x) => { x.level = Number(v); }); }}>
        {LEVELS.slice(1).map((l, i) => (
          <ToggleGroupItem key={l} value={String(i + 1)} aria-label={`${i + 1}, ${l}${i + 1 === idea ? ' (sugerido)' : ''}`} data-idea={i + 1 === idea || undefined} className="data-[idea]:outline-2 data-[idea]:outline-ring data-[idea]:outline-dashed data-[idea]:-outline-offset-4 h-[52px] px-0 text-[1.375rem] font-extrabold data-[state=on]:scale-[1.08] data-[state=on]:bg-jasmine data-[state=on]:text-ink data-[state=on]:shadow-lift data-[state=on]:hover:bg-jasmine data-[state=on]:hover:text-ink">{i + 1}</ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  );
}

const FILL = ['dark:bg-slate-grey', 'dark:bg-sand', 'dark:bg-jasmine', 'dark:bg-lime-cream'];
function Size({ d, change }: { d: Drink; change: Change }) {
  const sizes = sizesFor(d.type, d.kind);
  if (d.type !== 'copa') {
    return (
      <Field label="¿Qué tamaño?">
        <Choices label="Tamaño" grid={3} options={sizes.map(([n, ml]) => [String(ml), n, `${ml} ml`])} value={String(d.ml)} onChange={(v) => change((x) => { x.ml = Number(v); })} />
      </Field>
    );
  }
  const now = loadOf(d);
  return (
    <Field label="¿Cómo de cargado va?">
      <ToggleGroup type="single" aria-label="Carga" spacing={1} className="grid w-full grid-cols-4 gap-1" value={String(now)} onValueChange={(v) => { if (v) change((x) => { x.ml = sizes[Number(v)][1]; }); }}>
        {sizes.map(([name, ml, emoji], i) => (
          <ToggleGroupItem key={name} value={String(i)} className="group h-auto flex-col gap-0 rounded-t-md rounded-b-[14px] px-0 pb-2 leading-[1.15] text-foreground transition-[background-color,box-shadow] duration-200 hover:bg-transparent hover:text-foreground data-[state=on]:bg-secondary data-[state=on]:text-secondary-foreground data-[state=on]:shadow-chip">
            <span aria-hidden="true" className={cn('relative mb-2 h-3 w-full overflow-hidden rounded-[3px] bg-muted shadow-well', i === 0 && 'rounded-l-lg', i === 3 && 'rounded-r-lg')}>
              <span className={cn('absolute inset-0 origin-left bg-primary transition-[scale,background-color] duration-300 ease-out-expo', FILL[now], i > now && 'scale-x-0')} />
            </span>
            <span aria-hidden="true" className="text-[1.75rem] leading-[1.2] drop-shadow-[0_2px_3px_rgb(8_21_48/.35)] transition-transform duration-300 ease-out-expo group-data-[state=on]:-translate-y-px group-data-[state=on]:scale-[1.22]">{emoji}</span>
            <b className="text-xs tracking-normal whitespace-nowrap tiny:text-[.6875rem]">{name}</b>
            <small className="text-xs font-medium text-muted-foreground">{ml} ml</small>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  );
}

export function DrinkSheet({ open, night, drink: d, onClose }: { open: boolean; night: Night; drink: Drink; onClose: () => void }) {
  const p = bodyOf(night);
  const change: Change = (f) => { f(d); remember(d); commit(); };
  const step = (by: number) => change((x) => {
    x.t = Math.max(lastEvent(night) - 20 * HOUR, Math.min(Date.now(), x.t + by * 15 * 60e3));
    night.drinks.sort((a, b) => a.t - b.t);
    if (night.end) night.end = Math.max(night.end, lastEvent(night));
  });
  const remove = () => {
    undoable(`${describe(d)}: fuera`, () => { night.drinks.splice(night.drinks.indexOf(d), 1); dropIfEmpty(night); });
    if (!S().nights.includes(night) && location.hash.startsWith('#n/')) location.hash = 'historial';
    onClose();
  };
  const spirits = Object.entries(KINDS.copa).filter(([, k]: any) => !k.cocktail).map(([id, k]: any) => [id, k.name] as [string, string]);
  return (
    <Sheet open={open} onClose={onClose} title="" header={
      <DrawerHeader className="z-1 bg-liquid text-on-liquid shadow-[0_4px_14px_rgb(8_21_48/.28)]">
        <div key={d.kind + d.mixer} className="animate-in duration-500 ease-out-expo fade-in zoom-in-75"><Glass d={d} className="w-[58px]" /></div>
        <div>
          <DrawerTitle className="text-current">{describe(d)}</DrawerTitle>
          <DrawerDescription className="mt-1"><b>{nf(kcal(d))}</b> kcal, <b>{nf(grams(d), 1)}</b> g de alcohol, <b>+{pctOf(d, p)}%</b></DrawerDescription>
        </div>
      </DrawerHeader>
    } footer={
      <DrawerFooter>
        <Button variant="ghost" className="px-2.5" onClick={remove}><Trash2 />Quitar</Button>
        <Button size="lg" className="flex-1" onClick={onClose}>Listo</Button>
      </DrawerFooter>
    }>
      <What d={d} change={change} />
      <Mood d={d} night={night} change={change} />
      <Size d={d} change={change} />
      {d.type === 'copa' && (
        <div className="mt-[18px] flex gap-8">
          <div><span className={lab}>Hielos</span><Stepper label="Hielos" down="Quitar un hielo" up="Añadir un hielo" onStep={(by) => change((x) => { x.ice = Math.min(MAX_ICE, Math.max(0, x.ice! + by)); })}><output>{d.ice}</output></Stepper></div>
          <div><Label htmlFor="lemon" className={cn(lab, 'leading-normal')}>Limón</Label><Switch id="lemon" className="mt-1" checked={d.lemon} onCheckedChange={(v) => change((x) => { x.lemon = v; })} /></div>
        </div>
      )}
      {d.type === 'copa' && !isCocktail(d) && <>
        <Field label="Refresco"><Choices label="Refresco" options={names(MIXERS)} value={d.mixer!} onChange={(v) => change((x) => { x.mixer = v; })} /></Field>
        <Field label="Alcohol"><Choices label="Alcohol" options={spirits} value={d.kind} onChange={(v) => change((x) => { x.kind = v; })} /></Field>
      </>}
      <div className="mt-[18px]"><span className={lab}>Hora</span><Stepper label="Hora" down="15 minutos antes" up="15 minutos después" onStep={step}><output className="px-1">{hhmm(d.t)}</output></Stepper></div>
    </Sheet>
  );
}
