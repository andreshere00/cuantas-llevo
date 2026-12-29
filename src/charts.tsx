import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Area, Bar, BarChart, BarStack, CartesianGrid, ComposedChart, LabelList, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

/** Tarjeta de gráfica con su tabla equivalente. Siempre en tonos oscuros: ahí la paleta contrasta. */
export function Figure({ title, note, head, rows, children }: { title: string; note?: string; head: ReactNode[]; rows: ReactNode[][]; children: ReactNode }) {
  return (
    <Card className="dark mt-5 pb-2 text-foreground" role="group" aria-label={title}>
      <CardHeader><CardTitle>{title}</CardTitle>{note && <CardDescription className="text-[.9375rem]">{note}</CardDescription>}</CardHeader>
      <CardContent>
        {children}
        <Collapsible>
          <CollapsibleTrigger asChild><Button variant="link" className="px-0 font-semibold [&[data-state=open]>svg]:rotate-90"><ChevronRight className="transition-transform duration-300 ease-out-expo" />Ver en tabla</Button></CollapsibleTrigger>
          <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
            <Table className="mb-3 text-[.8125rem]">
              <TableHeader><TableRow>{head.map((h, i) => <TableHead key={i} className="pl-0 text-muted-foreground">{h}</TableHead>)}</TableRow></TableHeader>
              <TableBody>{rows.map((r, i) => <TableRow key={i}>{r.map((c, j) => <TableCell key={j} className="pl-0 whitespace-normal tabular-nums">{c}</TableCell>)}</TableRow>)}</TableBody>
            </Table>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}

const plot = 'aspect-auto w-full tabular-nums [&_.recharts-cartesian-grid_line]:stroke-[#274a8c]';
const margin = { top: 18, right: 4, bottom: 0, left: 0 };
const tick = { fill: '#cfdbea', fontSize: 12 } as any;
const label = { fill: '#ffffff', fontSize: 13, fontWeight: 700 };

/** Columnas, apiladas si hay varias series. */
export function Columns({ data, config, height = 200, yMax, labels, every }: { data: any[]; config: ChartConfig; height?: number; yMax?: number; labels?: boolean; every?: boolean }) {
  const keys = Object.keys(config);
  const bars = keys.map((k) => (
    <Bar key={k} dataKey={k} fill={`var(--color-${k})`} stroke="var(--card)" strokeWidth={keys.length > 1 ? 2 : 0} radius={keys.length > 1 ? 0 : [4, 4, 0, 0]} maxBarSize={24} animationDuration={700}>
      {labels && <LabelList dataKey={k} position="top" {...label} formatter={(v: any) => v || ''} />}
    </Bar>
  ));
  return (
    <ChartContainer config={config} className={plot} style={{ height }}>
      <BarChart data={data} margin={margin}>
        <CartesianGrid vertical={false} />
        <XAxis tick={tick} dataKey="label" tickLine={false} axisLine={false} interval={every ? 0 : 'equidistantPreserveStart'} tickMargin={6} />
        <YAxis tick={tick} width={30} tickLine={false} axisLine={false} allowDecimals={false} tickCount={3} domain={[0, yMax ?? ((m: number) => Math.max(2, m + (m % 2)))]} />
        <ChartTooltip cursor={{ fill: '#2b59ab', opacity: 0.45 }} content={<ChartTooltipContent labelFormatter={(_, p) => p?.[0]?.payload.title} />} />
        {keys.length > 1 ? <BarStack radius={[4, 4, 0, 0]}>{bars}</BarStack> : bars}
        {keys.length > 1 && <ChartLegend itemSorter={null} content={<ChartLegendContent className="flex-wrap gap-y-1 text-[.8125rem]" />} />}
      </BarChart>
    </ChartContainer>
  );
}

/** Barras horizontales con el valor al final. */
export function Bars({ data, color }: { data: { label: string; value: number; color?: string }[]; color?: string }) {
  return (
    <ChartContainer config={{ value: { label: 'Veces', color } }} className={plot} style={{ height: data.length * 38 + 8 }}>
      <BarChart data={data.map((d) => ({ ...d, fill: d.color ?? color }))} layout="vertical" margin={{ right: 34 }}>
        <XAxis type="number" hide domain={[0, 'dataMax']} />
        <YAxis type="category" dataKey="label" width={118} tickLine={false} axisLine={false} interval={0} tick={{ fill: '#ffffff', fontSize: 12.5 } as any} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent hideIndicator />} />
        <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={18} minPointSize={2} animationDuration={700}><LabelList dataKey="value" position="right" {...label} /></Bar>
      </BarChart>
    </ChartContainer>
  );
}

type Mark = { t: number; color: string; title: string; rows: [string, string][] };
const HOUR = 3600e3;

/** Curva de la noche, con un punto por bebida. */
export function TimeCurve({ pts, marks, legend }: { pts: [number, number][]; marks: Mark[]; legend: [string, string][] }) {
  const at = new Map(marks.map((m) => [m.t, m]));
  const data = pts.map(([t, v], i) => ({ t, v, mark: pts[i + 1]?.[0] === t ? undefined : at.get(t) }));
  const t0 = pts[0][0];
  const t1 = Math.max(pts.at(-1)![0], t0 + HOUR / 2);
  const step = [1, 2, 3, 4, 6, 12].find((n) => (t1 - t0) / HOUR / n <= 5) ?? 24;
  const ticks: number[] = [];
  const first = new Date(t0);
  first.setMinutes(0, 0, 0);
  for (let t = first.getTime() + HOUR; t <= t1; t += step * HOUR) ticks.push(t);
  const top = [20, 40, 60, 80, 100, 120, 160, 200, 300, 400].find((n) => n >= Math.max(...pts.map((p) => p[1]))) ?? 600;
  return <>
    <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[.8125rem] text-muted-foreground">
      {legend.map(([name, color]) => <li key={name} className="flex items-center gap-[7px]"><i className="size-3 rounded-full" style={{ background: color }} />{name}</li>)}
    </ul>
    <ChartContainer config={{ v: { label: 'Borrachera', color: '#ffffff' } }} className={plot} style={{ height: 210 }}>
      <ComposedChart data={data} margin={{ ...margin, right: 10 }}>
        <CartesianGrid vertical={false} />
        <XAxis tick={tick} dataKey="t" type="number" domain={[t0, t1]} ticks={ticks} tickFormatter={(t) => `${new Date(t).getHours()} h`} tickLine={false} axisLine={false} tickMargin={6} padding={{ left: 8, right: 4 }} />
        <YAxis tick={tick} width={42} tickLine={false} axisLine={false} domain={[0, top]} ticks={[0, top / 2, top]} tickFormatter={(v) => `${v}%`} />
        <ChartTooltip cursor={{ stroke: '#6f8695' }} content={({ active, label: t }: any) => {
          const m = at.get(t);
          const v = data.findLast((d) => d.t === t)?.v;
          if (!active || v === undefined) return null;
          return (
            <div className="rounded-lg bg-popover px-3 py-2 text-[.8125rem] text-popover-foreground shadow-lift">
              <p className="font-semibold">{m?.title ?? new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</p>
              {(m?.rows ?? [[`${Math.round(v)}%`, 'de borrachera']]).map(([n, l]) => <p key={l}><b className="font-extrabold">{n}</b> {l}</p>)}
            </div>
          );
        }} />
        <Area dataKey="v" type="linear" stroke="#ffffff" strokeWidth={2} fill="#ffffff" fillOpacity={0.09} animationDuration={900}
          dot={({ cx, cy, payload, index }: any) => (payload.mark ? <circle key={index} cx={cx} cy={cy} r={6} fill={payload.mark.color} stroke="var(--card)" strokeWidth={2} /> : <g key={index} />)}
          activeDot={{ r: 7, stroke: '#ffffff', strokeWidth: 2, fill: '#102a5e' }} />
      </ComposedChart>
    </ChartContainer>
  </>;
}
