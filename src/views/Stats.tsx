import { useState } from 'react';
import { kcal, peakPct } from '@/core/alcohol.js';
import { HANGOVERS, KINDS, LOADS, TYPES, describe, loadOf } from '@/core/catalog.js';
import { nightStart } from '@/core/store.js';
import { Card } from '@/components/ui/card';
import { Bars, Columns, Figure } from '@/charts';
import { COLORS, HOUR, ORDER, capital, count, fmtDay, longDay, maxLevel, nf, nightDay, pctText, plural, sum } from '@/lib/format';
import { S, bodyOf, type Night } from '@/lib/state';
import { Choices, Page } from '@/parts';
import { Empty } from './History';

function buckets(nights: Night[]) {
  if (nights.length <= 14) return { unit: 'noche', list: nights.map((n) => ({ key: fmtDay(nightDay(n), { day: 'numeric', month: 'short' }), title: longDay(n), nights: [n] })) };
  const first = nightDay(nights[0]);
  const last = nightDay(nights.at(-1)!);
  const weekly = (+last - +first) / (24 * HOUR) <= 7 * 18;
  const list: { key: string; title: string; nights: Night[] }[] = [];
  const at = first;
  at.setHours(0, 0, 0, 0);
  if (weekly) at.setDate(at.getDate() - ((at.getDay() + 6) % 7)); else at.setDate(1);
  while (at <= last) {
    const next = new Date(at);
    if (weekly) next.setDate(next.getDate() + 7); else next.setMonth(next.getMonth() + 1);
    const from = +at, to = +next;
    list.push({
      key: fmtDay(at, weekly ? { day: 'numeric', month: 'short' } : { month: 'short' }),
      title: weekly ? `Semana del ${fmtDay(at, { day: 'numeric', month: 'long' })}` : fmtDay(at, { month: 'long', year: 'numeric' }),
      nights: nights.filter((n) => +nightDay(n) >= from && +nightDay(n) < to),
    });
    at.setTime(to);
  }
  return { unit: weekly ? 'semana' : 'mes', list };
}

let remembered = '90';
const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export default function Stats() {
  const [range, setRange] = useState(remembered);
  const all = S().nights.filter((n) => n.end && n.drinks.length);
  if (!all.length) return <Empty title="Estadísticas">Con tu primera noche terminada empiezan las gráficas: cuánto bebes, qué días y a qué ritmo subes de nivel.</Empty>;
  const from = range === '0' ? 0 : Date.now() - Number(range) * 24 * HOUR;
  const nights = all.filter((n) => nightStart(n) >= from);
  return (
    <Page>
      <h1 className="mb-4">Estadísticas</h1>
      <Choices label="Periodo" grid={4} className="mb-5" options={[['30', '30 días'], ['90', '3 meses'], ['365', '1 año'], ['0', 'Todo']]} value={range} onChange={(v) => { remembered = v; setRange(v); }} />
      {nights.length ? <Report key={range} nights={nights} /> : <p className="text-muted-foreground">Ninguna noche en este periodo. Prueba con uno más largo.</p>}
    </Page>
  );
}

function Report({ nights }: { nights: Night[] }) {
  const drinks = nights.flatMap((n) => n.drinks);
  const levels = nights.map(maxLevel).filter(Boolean);
  const top = nights.reduce((a, b) => (b.drinks.length > a.drinks.length ? b : a));
  const rated = nights.filter((n) => n.hangover !== null);
  const mean = (a: Night[]) => sum(a, (n) => n.hangover!) / a.length;
  const stats = [
    ['Noches', nights.length], ['Bebidas por noche', nf(drinks.length / nights.length, 1)], ['Calorías', nf(sum(drinks, kcal))],
    ['Borrachera máxima media', pctText(Math.round(sum(nights, (n) => peakPct(n.drinks, bodyOf(n))) / nights.length))],
    ['Vasos de agua por noche', nf(sum(nights, (n) => n.waters.length) / nights.length, 1)],
    ['Tentempiés por noche', nf(sum(nights, (n) => n.snacks.length) / nights.length, 1)], ['Pitis por noche', nf(sum(nights, (n) => n.smokes.length) / nights.length, 1)],
    ['Resaca media (0 a 4)', rated.length ? nf(mean(rated), 1) : 'Sin datos'],
  ];
  const { unit, list } = buckets(nights);

  const byN: number[][] = [];
  nights.forEach((n) => n.drinks.forEach((d, i) => { if (d.level && i < 12) (byN[i] ??= []).push(d.level); }));
  const ramp = Array.from(byN, (a, i) => ({ n: i + 1, avg: a?.length ? sum(a, (x) => x) / a.length : 0, c: a?.length ?? 0 }));
  const hit = ramp.find((r) => r.avg >= 7);

  const days = [1, 2, 3, 4, 5, 6, 0].map((w) => { const ns = nights.filter((n) => nightDay(n).getDay() === w); return { name: DAYS[w], n: ns.length, avg: ns.length ? nf(sum(ns, (n) => n.drinks.length) / ns.length, 1) : '0' }; });

  const tally = new Map<string, { label: string; value: number; color: string }>();
  drinks.forEach((d) => { const label = d.type === 'birra' ? KINDS.birra[d.kind].name : describe(d); const e = tally.get(label) ?? { label, value: 0, color: COLORS[d.type] }; e.value++; tally.set(label, e); });
  const fav = [...tally.values()].sort((a, b) => b.value - a.value);

  // Resaca según lo bebido y según el agua (al menos medio vaso por bebida).
  const after = [[1, 2], [3, 4], [5, 6], [7, Infinity]].map(([a, b]) => {
    const ns = rated.filter((n) => n.drinks.length >= a && n.drinks.length <= b);
    return { label: b === Infinity ? `${a} o más` : `${a}-${b}`, c: ns.length, avg: ns.length ? mean(ns) : 0 };
  });
  const wet = rated.filter((n) => n.waters.length >= n.drinks.length / 2);
  const dry = rated.filter((n) => n.waters.length < n.drinks.length / 2);
  const waterNote = wet.length > 1 && dry.length > 1 ? ` Con agua (medio vaso o más por bebida) te sale un ${nf(mean(wet), 1)}; con menos, un ${nf(mean(dry), 1)}.` : '';

  const cubatas = drinks.filter((d) => d.type === 'copa');
  const loads = LOADS.map(([name, emoji], i) => ({ name: String(name), label: `${emoji} ${name}`, value: cubatas.filter((d) => loadOf(d) === i).length }));
  const usual = loads.reduce((a, b) => (b.value > a.value ? b : a));

  return <>
    <Card className="px-4 py-[18px]">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-[18px]">
        {stats.map(([k, v]) => <div key={k}><dt className="text-[.8125rem] text-muted-foreground">{k}</dt><dd className="text-[1.75rem] leading-[1.2] font-extrabold tracking-[-.01em]">{v}</dd></div>)}
      </dl>
    </Card>
    <p className="mt-5 max-w-[60ch]">La más larga: <a className="text-primary underline underline-offset-3" href={`#n/${top.id}`}>{longDay(top).toLowerCase()}</a>, con {plural(top.drinks.length, 'bebida', 'bebidas')}.{levels.length > 0 && ` De media acabas en un ${nf(sum(levels, (x) => x) / levels.length, 1)} tinkie winkie.`}</p>

    <Figure title={`Bebidas por ${unit}`} head={[capital(unit), ...ORDER.map((t) => TYPES[t].label)]} rows={list.map((b) => [b.key, ...ORDER.map((t) => sum(b.nights, (n) => count(n, t)))])}>
      <Columns height={230} config={Object.fromEntries(ORDER.map((t) => [t, { label: capital(TYPES[t].many), color: COLORS[t] }]))}
        data={list.map((b) => ({ label: b.key, title: b.title, ...Object.fromEntries(ORDER.map((t) => [t, sum(b.nights, (n) => count(n, t))])) }))} />
    </Figure>
    {ramp.length > 0 && (
      <Figure title="Cómo subes con cada bebida" note={hit ? `Tu nivel medio llega al 7 en la ${hit.n}.ª.` : 'Nivel tinkie winkie medio según cuántas llevabas.'} head={['Bebida', 'Nivel medio', 'Veces apuntado']} rows={ramp.map((r) => [`${r.n}.ª`, r.c ? nf(r.avg, 1) : 'Sin datos', r.c])}>
        <Columns yMax={10} config={{ avg: { label: 'Nivel medio', color: COLORS.level } }} data={ramp.map((r) => ({ label: `${r.n}.ª`, title: `${r.n}.ª bebida, ${plural(r.c, 'vez', 'veces')}`, avg: r.avg }))} />
      </Figure>
    )}
    {rated.length > 0 && (
      <Figure title="Resaca según lo que bebes" note={`De 0 (${HANGOVERS[0][1].toLowerCase()}) a 4 (${HANGOVERS[4][1].toLowerCase()}).${waterNote}`} head={['Bebidas', 'Resaca media', 'Noches']} rows={after.map((a) => [a.label, a.c ? nf(a.avg, 1) : 'Sin datos', a.c])}>
        <Columns height={180} yMax={4} every config={{ avg: { label: 'Resaca media', color: COLORS.birra } }} data={after.map((a) => ({ label: a.label, title: `${a.label} bebidas, ${plural(a.c, 'noche', 'noches')}`, avg: Number(a.avg.toFixed(1)) }))} />
      </Figure>
    )}
    <Figure title="Noches por día de la semana" head={['Día', 'Noches', 'Bebidas por noche']} rows={days.map((d) => [d.name, d.n, d.avg])}>
      <Columns height={180} labels every config={{ n: { label: 'Noches', color: COLORS.level } }} data={days.map((d) => ({ label: d.name, title: `${d.name}, ${d.avg} bebidas de media`, n: d.n }))} />
    </Figure>
    <Figure title="Lo que más pides" head={['Bebida', 'Veces']} rows={fav.map((f) => [f.label, f.value])}><Bars data={fav.slice(0, 6)} /></Figure>
    {cubatas.length > 0 && (
      <Figure title="Cómo te cargas los cubatas" note={`Lo más habitual: ${usual.name.toLowerCase()}, con ${nf(sum(cubatas, (d) => d.ml) / cubatas.length)} ml de alcohol de media.`} head={['Carga', 'Copas']} rows={loads.map((l) => [l.label, l.value])}>
        <Bars data={loads} color={COLORS.copa} />
      </Figure>
    )}
  </>;
}
