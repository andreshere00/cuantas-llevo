import { maxLevel, nightDay, fmtDay, plural, breakdown, capital } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { HANGOVERS } from '@/core/catalog.js';
import { S, isDemo, startDemo, type Night } from '@/lib/state';
import { Lemon, LevelBadge, Next, Page, RowLink, RowText } from '@/parts';

export function Empty({ title, children }: { title: string; children: string }) {
  return (
    <Page>
      <h1 className="mb-4">{title}</h1>
      <div className="grid justify-items-center gap-5 px-3 py-8 text-center">
        <div className="animate-in duration-700 ease-out-expo zoom-in-50 spin-in-12"><Lemon level={2} className="w-[132px] drop-shadow-[0_8px_12px_rgb(8_21_48/.35)]" /></div>
        <p className="max-w-[38ch] text-muted-foreground">{children}</p>
        {!isDemo() && <Button variant="secondary" onClick={() => { startDemo(); location.hash = 'datos'; }}>Ver con datos de ejemplo</Button>}
      </div>
    </Page>
  );
}

export function History() {
  const list = S().nights.filter((n) => n.end).reverse();
  if (!list.length) return <Empty title="Historial">Cuando termines una noche se guarda aquí. Si se te olvida cerrarla, se cierra sola a las 8 horas sin apuntar nada.</Empty>;
  const months = new Map<string, Night[]>();
  list.forEach((n) => { const k = fmtDay(nightDay(n), { month: 'long', year: 'numeric' }); months.set(k, [...(months.get(k) ?? []), n]); });
  let i = 0;
  return (
    <Page>
      <h1 className="mb-4">Historial</h1>
      {[...months].map(([m, nights]) => (
        <section key={m}>
          <h2 className="mt-6 mb-1 font-sans text-[.9375rem] font-bold tracking-[.02em] text-muted-foreground">{capital(m)}</h2>
          <ul className="divide-y">
            {nights.map((n) => {
              const l = maxLevel(n);
              const d = nightDay(n);
              return (
                <RowLink key={n.id} href={`#n/${n.id}`} index={i++}>
                  <span className="w-[46px] shrink-0 text-center text-sm leading-[1.1] text-muted-foreground"><b className="block text-2xl font-extrabold text-foreground">{d.getDate()}</b>{fmtDay(d, { weekday: 'short' })}</span>
                  <RowText title={plural(n.drinks.length, 'bebida', 'bebidas')}>{breakdown(n) || 'Solo agua'}{n.hangover !== null && <span className="block">Resaca: {HANGOVERS[n.hangover][1].toLowerCase()} <span aria-hidden="true">{HANGOVERS[n.hangover][0]}</span></span>}</RowText>
                  {l ? <LevelBadge level={l} /> : <Next />}
                </RowLink>
              );
            })}
          </ul>
        </section>
      ))}
    </Page>
  );
}
