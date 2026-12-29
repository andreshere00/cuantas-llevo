import { ChevronLeft, Share2, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { bacAt, curve, fullOf, toPct } from '@/core/alcohol.js';
import { LEVELS, TYPES, describe } from '@/core/catalog.js';
import { carried, lastEvent, nightStart } from '@/core/store.js';
import { Button } from '@/components/ui/button';
import { Columns, Figure, TimeCurve } from '@/charts';
import { COLORS, HOUR, ORDER, breakdown, calories, count, hhmm, longDay, maxLevel, nf, pctText } from '@/lib/format';
import { S, undoable, type Drink, type Night } from '@/lib/state';
import { Lemon, LogList, Page } from '@/parts';

export default function Detail({ id, onEdit, onShare }: { id: string; onEdit: (n: Night, d: Drink) => void; onShare: (n: Night) => void }) {
  const n = S().nights.find((x) => x.id === id);
  useEffect(() => { if (!n) location.replace('#historial'); }, [!n]);
  if (!n) return null;
  const p = S().profile;
  const l = maxLevel(n);
  // Arrastra lo que quedase de una noche anterior cercana.
  const start = nightStart(n);
  const pool = carried(S(), start).filter((d) => d.t < start || n.drinks.includes(d)) as Drink[];
  const bacs = n.drinks.map((d) => bacAt(pool, d.t, p));
  const pcts = bacs.map((b) => pctText(toPct(b, p)));
  const pts = n.drinks.length ? (curve(pool, Math.max(n.end ?? Date.now(), lastEvent(n) + HOUR), p) as [number, number][]).filter(([t]) => t >= start) : [];
  const remove = () => {
    undoable('Noche borrada', () => S().nights.splice(S().nights.indexOf(n), 1));
    location.hash = 'historial';
  };
  return (
    <Page>
      <a className="-ml-1.5 inline-flex min-h-12 items-center font-semibold text-muted-foreground no-underline" href="#historial"><ChevronLeft className="size-[22px]" />Historial</a>
      <h1 className="mb-4">{longDay(n)}</h1>
      <div className="flex items-center gap-4">
        <div className="animate-in duration-700 ease-out-expo zoom-in-50 spin-in-12"><Lemon level={l} className="w-[84px] drop-shadow-[0_5px_8px_rgb(8_21_48/.35)]" /></div>
        <p>{n.drinks.length ? <>{breakdown(n)}. Fueron <b>{nf(calories(n))} kcal</b> y tocaste techo en el <b>{pctText(toPct(Math.max(...bacs), p))}</b> de borrachera{l ? <>, con un <b>{l}</b> en la escala: {LEVELS[l].toLowerCase()}</> : ''}.</> : 'Noche de agua. Así también se sale.'}</p>
      </div>
      {n.drinks.length > 0 && <>
        <Button variant="secondary" className="mt-4" onClick={() => onShare(n)}><Share2 />Compartir la noche</Button>
        <Figure title="Borrachera estimada durante la noche" head={['Hora', 'Bebida', 'Borrachera']} rows={n.drinks.map((d, i) => [hhmm(d.t), describe(d), pcts[i]])}>
          <TimeCurve pts={pts} legend={ORDER.filter((t) => count(n, t)).map((t) => [TYPES[t].label, COLORS[t]])}
            marks={n.drinks.map((d, i) => ({ t: d.t, value: (bacs[i] / fullOf(p)) * 100, color: COLORS[d.type], title: `${describe(d)}, ${hhmm(d.t)}`, rows: [[pcts[i], 'de borrachera'], [nf(bacs[i], 2), 'g/L en sangre']] }))} />
        </Figure>
        {n.drinks.some((d) => d.level) && (
          <Figure title="Nivel tinkie winkie con cada bebida" head={['N.º', 'Bebida', 'Nivel']} rows={n.drinks.map((d, i) => [i + 1, describe(d), d.level ?? 'Sin apuntar'])}>
            <Columns height={180} yMax={10} labels config={{ level: { label: 'Nivel', color: COLORS.level } }} data={n.drinks.map((d, i) => ({ label: `${i + 1}.ª`, title: `${i + 1}.ª: ${describe(d)}`, level: d.level }))} />
          </Figure>
        )}
      </>}
      <h2 className="mt-8 mb-1">Registro</h2>
      <LogList night={n} onEdit={onEdit} />
      <Button variant="ghost" className="mt-4 w-full text-destructive" onClick={remove}><Trash2 />Borrar esta noche</Button>
    </Page>
  );
}
