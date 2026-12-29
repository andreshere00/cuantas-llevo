import { ChevronRight, Cigarette, Droplet, Minus, Plus, Sandwich, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { kcal, pctOf } from '@/core/alcohol.js';
import { glass, lemon } from '@/core/art.js';
import { describe } from '@/core/catalog.js';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { COLORS, hhmm, nf } from '@/lib/format';
import { bodyOf, dropIfEmpty, undoable, type Drink, type Moment, type Night } from '@/lib/state';
import { cn } from '@/lib/utils';

export { COLORS };

/** Pinta un SVG propio (solo se genera con datos del catálogo, nunca con texto del usuario). */
export function Art({ svg, className, ...rest }: { svg: string; className?: string } & React.ComponentProps<'span'>) {
  return <span aria-hidden="true" className={cn('block shrink-0 [&>svg]:block [&>svg]:w-full', className)} {...rest} dangerouslySetInnerHTML={{ __html: svg }} />;
}
export const Glass = ({ d, className }: { d: any; className?: string }) => <Art svg={glass(d)} className={className} />;
export const Lemon = ({ level = 0, hat = false, className }: { level?: number; hat?: boolean; className?: string }) => <Art svg={lemon(level, hat)} className={className} />;

export const Page = ({ children }: { children: ReactNode }) => (
  <section className="animate-in px-4 pt-1 pb-6 duration-500 ease-out-expo fade-in slide-in-from-bottom-4">{children}</section>
);

export function Field({ label, children, className, hideLabel }: { label: ReactNode; children: ReactNode; className?: string; hideLabel?: boolean }) {
  return (
    <fieldset className={cn('mt-[18px] min-w-0', className)}>
      <legend className={hideLabel ? 'sr-only' : 'mb-2 block font-bold'}>{label}</legend>
      {children}
    </fieldset>
  );
}
export const Fine = ({ children }: { children: ReactNode }) => <p className="mt-2 max-w-[60ch] text-sm text-muted-foreground">{children}</p>;

/** Elección única con chips. `grid` reparte las opciones en columnas iguales. */
export function Choices({ label, options, value, onChange, grid, className }: {
  label: string; options: [string, ReactNode, ReactNode?][]; value: string | null; onChange: (v: string) => void; grid?: number; className?: string;
}) {
  return (
    <ToggleGroup type="single" aria-label={label} variant="chip" size="touch" spacing={2} value={value ?? ''} onValueChange={(v) => v && onChange(v)}
      className={cn(grid ? 'grid w-full items-stretch' : 'w-full flex-wrap', className)} style={grid ? { gridTemplateColumns: `repeat(${grid}, minmax(0, 1fr))`, gap: grid > 2 ? 6 : 8 } : { gap: 8 }}>
      {options.map(([v, text, sub]) => (
        <ToggleGroupItem key={v} value={v} className={cn(grid && 'px-1.5')}>
          <span>{text}</span>{sub && <small className="text-xs font-medium opacity-85">{sub}</small>}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export function Stepper({ label, down, up, onStep, children }: { label: string; down: string; up: string; onStep: (by: number) => void; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-[14px] bg-secondary text-secondary-foreground shadow-chip">
      <Button variant="ghost" size="icon-lg" className="rounded-[14px]" aria-label={down} onClick={() => onStep(-1)}><Minus /></Button>
      <div className="min-w-12 text-center text-[1.1875rem] font-extrabold tabular-nums">{children}</div>
      <Button variant="ghost" size="icon-lg" className="rounded-[14px]" aria-label={up} onClick={() => onStep(1)}><Plus /></Button>
    </div>
  );
}

export const LevelBadge = ({ level }: { level: number }) => (
  <span className="flex items-center gap-1.5 text-xl">
    <Lemon level={level} className="w-[38px] drop-shadow-[0_2px_3px_rgb(8_21_48/.35)]" />
    <b className="min-w-[1.3em] text-center font-extrabold"><span className="sr-only">Nivel </span>{level}</b>
  </span>
);

const rowClass = 'flex min-h-[68px] w-full items-center gap-3.5 py-2.5 text-left transition-colors duration-200';
const enter = 'animate-in fade-in slide-in-from-left-3 duration-400 ease-out-expo fill-mode-backwards';
const stagger = (i: number) => ({ animationDelay: `${Math.min(i, 8) * 45}ms` });

export function RowLink({ href, index, children }: { href: string; index: number; children: ReactNode }) {
  return <li className={enter} style={stagger(index)}><a href={href} className={cn(rowClass, 'text-inherit no-underline active:bg-accent')}>{children}</a></li>;
}
export function RowText({ title, children }: { title: ReactNode; children: ReactNode }) {
  return <span className="min-w-0 flex-1"><strong className="block text-base font-bold wrap-anywhere">{title}</strong><span className="text-[.8125rem] text-muted-foreground">{children}</span></span>;
}

export const MOMENT_UI = {
  waters: { icon: Droplet, name: 'Agua', the: 'el agua' },
  snacks: { icon: Sandwich, name: 'Tentempié', the: 'el tentempié' },
  smokes: { icon: Cigarette, name: 'Piti', the: 'el piti' },
};
export function LogList({ night, onEdit }: { night: Night; onEdit: (n: Night, d: Drink) => void }) {
  const p = bodyOf(night);
  const rows = [...night.drinks.map((d) => ({ t: d.t, k: 'waters' as Moment, d: d as Drink | null })), ...(Object.keys(MOMENT_UI) as Moment[]).flatMap((k) => night[k].map((t) => ({ t, k, d: null as Drink | null })))].sort((a, b) => b.t - a.t);
  return (
    <ul className="divide-y">
      {rows.map(({ t, k, d }, i) => { const { icon: Icon, name, the } = MOMENT_UI[k]; return d ? (
        <li key={d.id} className={enter} style={stagger(i)}>
          <button type="button" className={cn(rowClass, 'active:bg-accent')} onClick={() => onEdit(night, d)}>
            <Glass d={d} className="w-[38px]" />
            <RowText title={describe(d)}>{hhmm(d.t)}, {nf(kcal(d))} kcal, +{pctOf(d, p)}%</RowText>
            {d.level ? <LevelBadge level={d.level} /> : <span className="font-bold text-primary">¿Nivel?</span>}
          </button>
        </li>
      ) : (
        <li key={`${k}${t}`} className={cn(rowClass, enter)} style={stagger(i)}>
          <Icon className="h-7 w-[38px] shrink-0 text-muted-foreground" />
          <RowText title={name}>{hhmm(t)}</RowText>
          <Button variant="ghost" size="icon" aria-label={`Quitar ${the} de las ${hhmm(t)}`} onClick={() => undoable(`${name}: fuera`, () => { night[k].splice(night[k].indexOf(t), 1); dropIfEmpty(night); })}><X /></Button>
        </li>
      ); })}
    </ul>
  );
}
export const Next = () => <ChevronRight className="size-[22px] shrink-0" />;
