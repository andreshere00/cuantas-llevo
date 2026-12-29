import { ChevronRight, ListPlus, Plus, Redo2, RotateCcw, Share2, SlidersHorizontal, Undo2, User, Utensils } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import { HABITS, MAX_PCT, SNACK, clearAt, factorOf, smokeBy } from '@/core/alcohol.js';
import { discoBall, garland, lights } from '@/core/art.js';
import { TYPES } from '@/core/catalog.js';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ORDER, breakdown, count, countsText, effectText, fmtDay, hhmm, howText, nf, nightDay, pctText, plural, waterText } from '@/lib/format';
import { S, bodyNow, canRedo, canUndo, current, ensureNight, hangoverDue, howNow, openNight, redo, undo, undoable, type Drink, type Kind, type Moment, type Night } from '@/lib/state';
import { cn } from '@/lib/utils';
import { Art, Glass, Lemon, LogList, MOMENT_UI } from '@/parts';

const WAVE = 'M0 12q50-14 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0V24H0Z';
const ball = discoBall();
const rays = lights();
const flow = 'transition-transform duration-1000 ease-out-expo';

/** Deshacer, rehacer, empezar de nuevo y ajustes, juntos arriba a la derecha. */
function Tools({ onSettings }: { onSettings: () => void }) {
  const n = openNight();
  const restart = () => undoable('Noche a cero', () => { S().nights.splice(S().nights.indexOf(n!), 1); });
  return (
    <div role="group" aria-label="Correcciones y ajustes" className="grid shrink-0 grid-cols-2 rounded-3xl bg-secondary text-secondary-foreground shadow-chip short:-mt-3.5 short:[&>button]:size-11">
      <Button variant="ghost" size="icon" aria-label="Deshacer cambio" disabled={!canUndo()} onClick={undo}><Undo2 /></Button>
      <Button variant="ghost" size="icon" aria-label="Rehacer cambio" disabled={!canRedo()} onClick={redo}><Redo2 /></Button>
      <AlertDialog>
        <AlertDialogTrigger asChild><Button variant="ghost" size="icon" aria-label="Empezar de nuevo" disabled={!n}><RotateCcw /></Button></AlertDialogTrigger>
        {n && (
          <AlertDialogContent size="sm" className="rounded-[22px] border-0 shadow-lift">
            <AlertDialogHeader><AlertDialogTitle className="font-title text-2xl">¿Empezar de nuevo?</AlertDialogTitle>
              <AlertDialogDescription>Se borra lo de esta noche: {[n.drinks.length && breakdown(n), countsText({ waters: n.waters.length, snacks: n.snacks.length, smokes: n.smokes.length })].filter(Boolean).join(', ')}. Tu historial se queda como está.</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel variant="secondary">Cancelar</AlertDialogCancel><AlertDialogAction onClick={restart}>Borrar</AlertDialogAction></AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
      <Button variant="ghost" size="icon" aria-label="Ajustes" onClick={onSettings}><SlidersHorizontal /></Button>
    </div>
  );
}

function Tank({ onSettings }: { onSettings: () => void }) {
  const { now, n, bac, pct, face, total, kcal, strong } = current();
  const tank = useRef<HTMLDivElement>(null);
  const facts = useRef<HTMLDivElement>(null);
  // La tarjeta de datos nunca tapa al limón, mida lo que mida.
  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => tank.current?.style.setProperty('--facts', `${facts.current!.offsetHeight}px`));
    ro.observe(facts.current!);
    return () => ro.disconnect();
  }, []);
  const tilt = face > 2 ? (face - 2) * (total % 2 ? 0.7 : -0.7) : 0;
  return (
    <div ref={tank} data-strong={strong} className="tank relative isolate overflow-hidden" style={{ '--p': Math.min(1, pct / MAX_PCT) } as any}>
      <Art svg={rays} className={cn('absolute top-[calc(env(safe-area-inset-top)+42px)] left-1/2 -z-20 -mt-[460px] -ml-[460px] size-[920px] animate-spin transition-opacity [animation-duration:90s]', strong && 'opacity-35')} />
      <Art svg={ball} className="absolute top-[env(safe-area-inset-top)] left-1/2 z-2 -ml-[29px] w-[58px] drop-shadow-[0_0_14px_rgb(219_254_135/.4)] short:-ml-[22px] short:w-11" />
      <div className={cn('tank-liquid absolute inset-0 -z-10', flow)} aria-hidden="true">
        <div className="absolute -inset-x-[20%] inset-y-0 origin-top transition-transform duration-1000 ease-out-expo" style={{ transform: `rotate(${tilt}deg)` }}>
          <svg viewBox="0 0 800 24" preserveAspectRatio="none" className="absolute bottom-full left-0 h-[30px] w-[200%] animate-in fill-slate-grey [animation-duration:14s] ease-linear repeat-infinite direction-reverse slide-in-from-left-1/2"><path d={WAVE} /></svg>
          <svg viewBox="0 0 800 24" preserveAspectRatio="none" className="absolute bottom-full left-0 h-5 w-[200%] animate-in fill-liquid [animation-duration:9s] ease-linear repeat-infinite slide-in-from-left-1/2"><path d={WAVE} /></svg>
          <div className="absolute inset-x-0 -top-px -bottom-[300px] bg-liquid" />
        </div>
        <div className="absolute inset-x-0 top-10 bottom-0 animate-out [animation-duration:7s] ease-linear repeat-infinite slide-out-to-top-40">
          <div className="tank-bubbles absolute inset-0 animate-in [animation-duration:3.5s] ease-in-out repeat-infinite direction-alternate fade-in" />
        </div>
      </div>
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {[200, 150, 100, 50].map((m) => (
          <i key={m} style={{ '--at': m / MAX_PCT } as any} className={cn('tank-mark absolute right-3 flex -translate-y-1/2 items-center gap-1.5 text-[.8125rem] font-semibold not-italic tabular-nums transition-[color,opacity] delay-300 duration-300 after:h-0.5 after:w-2.5 after:rounded-full after:bg-current', m < pct && 'text-on-liquid', Math.abs(m - pct) < 16 && 'opacity-0')}>{m}</i>
        ))}
      </div>
      <div className={cn('tank-float pointer-events-none absolute inset-0', flow)}>
        <p className="absolute bottom-[calc(100%+26px)] left-5 short:bottom-[calc(100%+12px)] flex max-w-[calc(100%-176px)] flex-wrap items-baseline gap-x-2 text-base leading-[1.1] font-semibold tiny:max-w-[calc(100%-156px)]">
          <strong className="text-[2.625rem] leading-none font-extrabold tracking-[-.03em] short:text-3xl">{pctText(pct)}</strong>de borrachera
        </p>
        <div className="absolute right-[52px] bottom-[calc(100%-34px)] w-[104px] drop-shadow-[0_6px_8px_rgb(8_21_48/.35)] short:w-[84px]">
          <div className="animate-in [animation-duration:3.6s] ease-in-out repeat-infinite direction-alternate slide-in-from-bottom-2 spin-in-6">
            <div key={face} className="animate-in duration-500 ease-out-expo fade-in zoom-in-75"><Lemon level={face} hat className="[&>svg]:overflow-visible" /></div>
          </div>
        </div>
      </div>
      <Art svg={garland(n?.drinks.map((d) => d.type))} className="absolute inset-x-0 top-[env(safe-area-inset-top)] z-2" />
      <header className="absolute inset-x-5 top-[calc(env(safe-area-inset-top)+72px)] z-3 flex items-start justify-between short:top-[calc(env(safe-area-inset-top)+60px)]">
        <h1 className="flex items-baseline gap-3 text-[2rem] tiny:gap-2 tiny:text-2xl">Llevas{' '}
          <strong key={total} className="animate-in font-sans text-[5.75rem] leading-[.84] font-extrabold tracking-[-.05em] duration-500 ease-out-expo zoom-in-125 dark:text-shadow-[0_4px_14px_rgb(8_21_48/.35)] short:text-[4.75rem]">{total}</strong>
        </h1>
        <Tools onSettings={onSettings} />
      </header>
      <Card ref={facts} className="absolute inset-x-4 bottom-3.5 mr-11 short:mr-0 short:[&_.lead]:text-[.9375rem] gap-0 rounded-[18px] px-3.5 py-3 text-[.8125rem] leading-[1.45] [&_.lead]:text-[1.0625rem] [&_.lead]:leading-[1.3] [&_.lead]:font-bold [&_a]:font-bold [&_a]:underline">
        {!total && pct === 0 ? <p className="lead">Toca abajo lo que te acabas de pedir y ya está apuntado.</p> : <>
          <p className="lead">{nf(bac, 2)} g/L en sangre{kcal ? `, ${nf(kcal)} kcal` : ''}</p>
          <p>{strong ? <>Vas fuerte: agua, comida y vuelve con alguien. Si alguien no responde, <a href="tel:112">llama al 112</a>. Si</>
            : bac > 0 ? `A cero sobre las ${hhmm(clearAt(bac, now))}. Es una estimación: si` : 'Si'} has bebido, no conduzcas.</p>
        </>}
      </Card>
    </div>
  );
}

const TINT = { copa: 'bg-lime-cream', birra: 'bg-sand', chupito: 'bg-slate-grey' };
export function Adders({ onAdd }: { onAdd: (t: Kind) => void }) {
  const n = openNight();
  return (
    <div role="group" aria-label="Apuntar una bebida" className="grid animate-in grid-cols-3 gap-2 px-3 pt-2 pb-0.5 duration-500 ease-out-expo fade-in slide-in-from-bottom-8">
      {ORDER.map((t) => {
        const c = count(n, t);
        return (
          <Button key={t} onClick={() => onAdd(t)} aria-label={`Apuntar ${TYPES[t].one}. Llevas ${c}`}
            className={cn('h-24 short:h-[76px] short:pt-1.5 short:pb-1.5 short:[&_b]:text-[2rem] flex-col justify-between gap-0 rounded-[18px] px-1.5 pt-2.5 pb-[9px] text-ink shadow-[inset_0_1px_0_rgb(255_255_255/.55),0_2px_4px_rgb(4_11_28/.4),0_8px_18px_rgb(4_11_28/.35)] active:scale-[.96] active:shadow-[inset_0_2px_5px_rgb(8_21_48/.3)]', TINT[t], t === 'copa' && 'hover:bg-lime-cream', t === 'birra' && 'hover:bg-sand', t === 'chupito' && 'hover:bg-slate-grey')}>
            <span className="flex items-center justify-center gap-2">
              <Glass d={{ type: t, ...S().last[t] }} className="[&>svg]:h-[46px]! [&>svg]:w-auto! short:[&>svg]:h-[36px]!" />
              <b key={c} className="animate-in text-[2.5rem] leading-none font-black duration-400 ease-out-expo zoom-in-150 tiny:text-[2rem]">{c}</b>
            </span>
            <span className="flex items-center gap-0.5 text-[.8125rem] font-bold tracking-normal tiny:text-xs"><Plus className="size-[17px] stroke-[3.4] tiny:size-[13px]" />{TYPES[t].label}</span>
          </Button>
        );
      })}
    </div>
  );
}

const TOAST: Record<Moment, () => string> = {
  waters: () => `Agua: llevas ${plural(openNight()!.waters.length, 'vaso', 'vasos')}`,
  snacks: () => 'Tentempié apuntado',
  smokes: () => `Piti: llevas ${openNight()!.smokes.length}`,
};
/** Fila fija sobre los contadores: varias de golpe y lo que se apunta con un toque. */
export function Quick({ onBatch }: { onBatch: () => void }) {
  const add = (k: Moment) => undoable(TOAST[k], () => { ensureNight()[k].push(Date.now()); });
  return (
    <div role="group" aria-label="Apuntar más cosas" className="flex gap-2 px-3 pt-2.5 tiny:gap-1.5">
      <Button className="h-12 min-w-0 flex-1 gap-2 rounded-2xl bg-jasmine px-2 font-bold text-ink hover:bg-jasmine tiny:text-[.8125rem] tiny:tracking-normal" onClick={onBatch}><ListPlus />Apuntar varias</Button>
      {(Object.keys(MOMENT_UI) as Moment[]).map((k) => {
        const { icon: Icon, name } = MOMENT_UI[k];
        return <Button key={k} variant="secondary" aria-label={`Apuntar ${name.toLowerCase()}`} className="h-12 w-14 flex-col gap-0.5 rounded-2xl px-0 text-[.6875rem] leading-none font-bold tracking-normal tiny:w-11" onClick={() => add(k)}><Icon />{k === 'snacks' ? 'Picar' : name}</Button>;
      })}
    </div>
  );
}

export default function Night({ onSettings, onHow, onHangover, onEdit, onShare }: { onSettings: () => void; onHow: () => void; onHangover: (n: Night) => void; onEdit: (n: Night, d: Drink) => void; onShare: (n: Night) => void }) {
  const n = openNight();
  const { strong } = current();
  const p = S().profile;
  const how = howNow();
  const due = hangoverDue();
  const drinks = n?.drinks.length ?? 0;
  const glasses = n?.waters.length ?? 0;
  const left = drinks - glasses;
  const finish = () => {
    undoable('Noche guardada', () => { n!.end = Date.now(); });
    location.hash = `n/${n!.id}`;
  };
  return (
    <>
      <Tank onSettings={onSettings} />
      <section className="px-4 pt-[9px]" aria-label="Registro">
        {due && (
          <Button className="mt-1 mb-3 h-auto min-h-14 w-full animate-in justify-start gap-3 bg-jasmine px-4 py-2.5 text-left whitespace-normal text-ink duration-500 ease-out-expo fade-in zoom-in-95 hover:bg-jasmine" onClick={() => onHangover(due)}>
            <span aria-hidden="true" className="text-2xl leading-none">🤕</span><span className="flex-1">¿Qué tal la resaca del {fmtDay(nightDay(due), { weekday: 'long' })}?</span><ChevronRight />
          </Button>
        )}
        <div className="mb-3.5 flex items-center">
          <h2 className="mr-auto">Registro</h2>
          {!!n?.drinks.length && <Button variant="ghost" className="px-2.5" onClick={() => onShare(n)}><Share2 /><span className="tiny:sr-only">Compartir</span></Button>}
        </div>
        {strong && (
          <Card role="note" className="mb-3 animate-in gap-1.5 rounded-2xl bg-jasmine px-4 py-3.5 text-ink duration-500 ease-out-expo fade-in zoom-in-95">
            <p><strong>Vas fuerte.</strong> Para un rato, bebe agua y come algo. No vuelvas a casa por tu cuenta.</p>
            <p>Si alguien no responde, respira raro o no se despierta, túmbalo de lado y llama al <a className="font-extrabold underline" href="tel:112">112</a>.</p>
          </Card>
        )}
        {!p.set && (
          <Button variant="secondary" className="mb-2 h-auto min-h-14 w-full justify-start gap-3 px-3.5 py-2.5 text-left font-medium whitespace-normal" onClick={onSettings}>
            <User /><span>El porcentaje está hecho para {p.kg} kg y {HABITS[p.habit].emoji} {HABITS[p.habit].name.toLowerCase()}. <b className="text-primary">Pon lo tuyo</b></span>
          </Button>
        )}
        <Button variant="secondary" className="mb-2 h-auto min-h-14 w-full justify-start gap-3 px-3.5 py-2.5 text-left font-medium whitespace-normal" onClick={onHow}>
          <Utensils /><span className="flex-1"><b className="block">¿Cómo llegas hoy?</b><span className="text-[.8125rem]">{how ? `${howText(how, p.sex)}: te sube ${effectText(factorOf(bodyNow()))}` : `${p.sex === 'mujer' ? 'Comida, sueño o regla' : 'Comida y sueño'} cambian cuánto te sube`}</span></span><ChevronRight />
        </Button>
        {n && (
          <Card className="mb-2 gap-2 rounded-2xl px-3.5 py-3">
            <p className="flex items-baseline justify-between gap-3"><b>Agua: {waterText(glasses)}</b>{drinks > 0 && <span className="text-[.8125rem] text-muted-foreground">{glasses} de {drinks}</span>}</p>
            {drinks > 0 && <Progress aria-label="Vasos de agua por bebida" value={Math.min(100, (glasses / drinks) * 100)} />}
            <p className="text-[.8125rem] text-muted-foreground">{left > 0 ? `Te ${left === 1 ? 'falta 1 vaso' : `faltan ${left} vasos`} para ir a uno por bebida.` : 'Vas a un vaso o más por bebida.'} Ayuda con la sed y la resaca, pero no baja el alcohol.</p>
            {n.snacks.length > 0 && <p className="text-[.8125rem] text-muted-foreground"><b className="text-foreground">{plural(n.snacks.length, 'tentempié', 'tentempiés')}.</b> Lo que bebes desde media hora antes hasta 2 h después te sube {effectText(SNACK.by)}. Los g/L no bajan.</p>}
            {n.smokes.length > 0 && <p className="text-[.8125rem] text-muted-foreground"><b className="text-foreground">{plural(n.smokes.length, 'piti', 'pitis')}.</b> {smokeBy(Date.now(), n) > 1 ? `Los de las últimas 2 h te suben ${effectText(smokeBy(Date.now(), n))}. ` : ''}Fumar bebiendo también se asocia a peor resaca.</p>}
          </Card>
        )}
        {n ? <>
          <LogList night={n} onEdit={onEdit} />
          <Button variant="secondary" className="mt-4 w-full" onClick={finish}>Terminar la noche</Button>
        </> : <p className="max-w-[46ch] pt-1 pb-5 text-muted-foreground">Aquí saldrá cada bebida con su hora, sus calorías y lo tinkie winkie que ibas. Puedes tocarla para corregirla.</p>}
      </section>
    </>
  );
}
