import { ChartColumn, Flag, List, Moon } from 'lucide-react';
import { Suspense, lazy, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { garland } from '@/core/art.js';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { Safe, reloading } from '@/lib/chunks';
import { Confetti } from '@/confetti';
import { addDrink, current, isDemo, openNight, setBusy, stopDemo, useApp, useHash, type Drink, type Kind, type Night as NightT } from '@/lib/state';
import { cn } from '@/lib/utils';
import { Art } from '@/parts';
import { BatchSheet } from '@/views/BatchSheet';
import { DrinkSheet } from '@/views/DrinkSheet';
import { HangoverSheet } from '@/views/HangoverSheet';
import { History } from '@/views/History';
import { HowSheet } from '@/views/HowSheet';
import Night, { Adders, Quick, finishNight } from '@/views/Night';
import { SettingsSheet } from '@/views/SettingsSheet';
import { ShareSheet } from '@/views/ShareSheet';

// Las gráficas pesan: se cargan aparte, solo al entrar.
const loadStats = () => import('@/views/Stats');
const loadDetail = () => import('@/views/Detail');
const Stats = lazy(reloading(loadStats));
const Detail = lazy(reloading(loadDetail));

const TABS = [['noche', 'Esta noche', Moon], ['historial', 'Historial', List], ['datos', 'Estadísticas', ChartColumn]] as const;
const LIGHTS = garland(['copa', 'birra', 'chupito', 'birra', 'copa', 'chupito', 'copa', 'birra', 'chupito', 'copa', 'birra', 'chupito']);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

type Open = { sheet: 'drink' | 'settings' | 'share' | 'how' | 'batch' | 'hangover'; key: number; night?: NightT; drink?: Drink };

export default function App() {
  useApp();
  const hash = useHash();
  const id = hash.startsWith('n/') ? hash.slice(2) : null;
  const view = id ? 'detalle' : TABS.some(([t]) => t === hash) ? hash : 'noche';
  // `what` se conserva al cerrar para que la hoja salga animada con su contenido.
  const [what, setWhat] = useState<Open | null>(null);
  const [open, setOpen] = useState(false);
  const [party, setParty] = useState<{ type: Kind; key: number } | null>(null);
  const show = (o: Omit<Open, 'key'>) => { toast.dismiss(); setWhat({ ...o, key: Date.now() }); setOpen(true); setBusy(true); };
  const close = () => { setOpen(false); setBusy(false); };
  useEffect(() => { scrollTo(0, 0); }, [hash]);
  // Se traen enseguida: así ya están cuando hacen falta, aunque entre tanto se publique otra versión.
  useEffect(() => { const t = setTimeout(() => { loadStats().catch(() => {}); loadDetail().catch(() => {}); }, 1200); return () => clearTimeout(t); }, []);

  const onEdit = (night: NightT, drink: Drink) => show({ sheet: 'drink', night, drink });
  const onShare = (night: NightT) => show({ sheet: 'share', night });
  const onHangover = (night: NightT) => show({ sheet: 'hangover', night });
  const onBatch = () => show({ sheet: 'batch' });
  const onHow = () => show({ sheet: 'how' });
  const onSettings = () => show({ sheet: 'settings' });
  const onAdd = (type: Kind) => {
    onEdit(...(({ night, drink }) => [night, drink] as const)(addDrink(type)));
    if (!calm() && !current().strong) setParty({ type, key: Date.now() });
  };

  return (
    <>
      {isDemo() && (
        <div className="sticky top-0 z-6 flex animate-in items-center justify-center gap-4 bg-jasmine px-4 pt-[env(safe-area-inset-top)] font-bold text-ink duration-400 ease-out-expo slide-in-from-top">
          <span>Datos de ejemplo</span><Button variant="link" className="min-h-11 px-2 text-ink underline" onClick={stopDemo}>Salir</Button>
        </div>
      )}
      <div className="fixed inset-x-0 top-0 z-7 h-[env(safe-area-inset-top)] bg-french-blue dark:hidden" />
      <main className={cn('mx-auto max-w-[620px]', view === 'noche' ? 'pb-[calc(var(--dock)+84px)]' : 'pb-[calc(88px+env(safe-area-inset-bottom))]')}>
        {view === 'noche' ? <Night onSettings={onSettings} onHow={onHow} onHangover={onHangover} onEdit={onEdit} onShare={onShare} /> : <>
          <div className="pointer-events-none h-[calc(78px+env(safe-area-inset-top))] overflow-hidden pt-[env(safe-area-inset-top)]"><Art svg={LIGHTS} /></div>
          <Safe key={hash}><Suspense fallback={<div className="min-h-svh" />}>
            {view === 'historial' && <History key="h" />}
            {view === 'datos' && <Stats key="s" />}
            {view === 'detalle' && <Detail key={id} id={id!} onEdit={onEdit} onShare={onShare} onHangover={onHangover} />}
          </Suspense></Safe>
        </>}
      </main>

      <div className="dock dark fixed inset-x-0 bottom-0 z-5 rounded-t-3xl bg-card pb-[env(safe-area-inset-bottom)] text-foreground shadow-[inset_0_1px_0_rgb(255_255_255/.16),0_-6px_24px_rgb(8_21_48/.22)]">
        <div className="mx-auto max-w-[620px]">
          {view === 'noche' && <><Quick onBatch={onBatch} /><Adders onAdd={onAdd} /></>}
          <div className="flex h-[60px]">
          <nav aria-label="Secciones" className="grid flex-1 grid-cols-3">
            {TABS.map(([t, label, Icon]) => {
              const on = t === view || (t === 'historial' && !!id);
              return (
                <a key={t} href={`#${t}`} aria-current={on ? 'page' : undefined} className="group flex flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-semibold text-muted-foreground no-underline transition-colors duration-300 focus-visible:-outline-offset-4 aria-[current]:text-foreground">
                  <Icon className="size-[22px] transition-[transform,color,filter] duration-300 ease-out-expo group-active:scale-90 group-aria-[current]:-translate-y-px group-aria-[current]:scale-110 group-aria-[current]:text-primary group-aria-[current]:drop-shadow-[0_0_7px_rgb(219_254_135/.55)]" />
                  <span>{label}</span>
                </a>
              );
            })}
          </nav>
          {view === 'noche' && openNight() && (
            <Button aria-label="Terminar la noche" className="mx-2 h-12 w-[78px] shrink-0 flex-col gap-0.5 self-center rounded-2xl bg-jasmine px-0 text-xs font-bold tracking-normal text-ink hover:bg-jasmine tiny:w-[68px]" onClick={finishNight}><Flag className="size-[22px]" />Terminar</Button>
          )}
          </div>
        </div>
      </div>

      {what?.sheet === 'drink' && <DrinkSheet key={`s${what.key}`} open={open} night={what.night!} drink={what.drink!} onClose={close} />}
      {what?.sheet === 'settings' && <SettingsSheet key={`s${what.key}`} open={open} onClose={close} />}
      {what?.sheet === 'share' && <ShareSheet key={`s${what.key}`} open={open} night={what.night!} onClose={close} />}
      {what?.sheet === 'batch' && <BatchSheet key={`s${what.key}`} open={open} onClose={close} />}
      {what?.sheet === 'how' && <HowSheet key={`s${what.key}`} open={open} onClose={close} />}
      {what?.sheet === 'hangover' && <HangoverSheet key={`s${what.key}`} open={open} night={what.night!} onClose={close} />}
      {party && <Confetti key={`c${party.key}`} type={party.type} onDone={() => setParty(null)} />}
      <Toaster position="bottom-center" duration={6000} visibleToasts={1}
        offset={{ bottom: view === 'noche' ? 'calc(var(--dock) + 10px)' : 'calc(72px + env(safe-area-inset-bottom))' }} mobileOffset={{ bottom: view === 'noche' ? 'calc(var(--dock) + 10px)' : 'calc(72px + env(safe-area-inset-bottom))', left: 12, right: 12 }}
        toastOptions={{ classNames: {
          toast: 'font-sans! border-0! shadow-lift! py-1! pr-2! pl-4.5! min-h-[52px]! gap-3!',
          title: 'text-[.9375rem]! font-semibold! tracking-[.025em]',
          actionButton: 'h-11! bg-transparent! text-current! px-3! text-[.9375rem]! font-extrabold! underline underline-offset-3',
        } }} />
    </>
  );
}
