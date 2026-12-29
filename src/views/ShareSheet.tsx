import { Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { bacAt, isStrong, pctAt } from '@/core/alcohol.js';
import { TYPES } from '@/core/catalog.js';
import { shareCard, shareText } from '@/core/share.js';
import { carried, nightStart } from '@/core/store.js';
import { Button } from '@/components/ui/button';
import { DrawerFooter } from '@/components/ui/drawer';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { COLORS, ORDER, breakdown, calories, count, longDay, maxLevel, nf, pctText } from '@/lib/format';
import { S, bodyOf, current, type Night } from '@/lib/state';
import { GitHubLinks } from './GitHubLinks';
import { Sheet } from './Sheet';

function summary(n: Night) {
  const open = !n.end;
  const p = bodyOf(n);
  const start = nightStart(n);
  const pool = carried(S(), start).filter((d) => d.t < start || n.drinks.includes(d));
  const bac = open ? current().bac : Math.max(...n.drinks.map((d) => bacAt(pool, d.t, p)));
  const pct = open ? current().pct : Math.max(...n.drinks.map((d) => pctAt(pool, d.t, p)));
  const level = (open ? current().level : maxLevel(n)) || null;
  return {
    open, level: open && level ? current().face || null : level, pctValue: pct, pct: pctText(pct), total: n.drinks.length, types: n.drinks.map((d) => d.type), breakdown: breakdown(n),
    kcal: nf(calories(n)), date: longDay(n), strong: isStrong(pct, bac, p, level),
    counts: ORDER.map((t) => ({ count: count(n, t), label: TYPES[t].label, color: t === 'chupito' ? '#cfdbea' : COLORS[t], config: n.drinks.findLast((d) => d.type === t) ?? { type: t, ...S().last[t] } })),
  };
}

const appUrl = () => location.origin + location.pathname;
const enc = encodeURIComponent;
const canShareFiles = () => !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });

export function ShareSheet({ open, night, onClose }: { open: boolean; night: Night; onClose: () => void }) {
  const [data] = useState(() => summary(night));
  const [on, setOn] = useState(['pct', 'level', 'kcal']);
  const [card, setCard] = useState<{ file: File; src: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState('Copiar');
  const show = { pct: on.includes('pct'), level: on.includes('level'), kcal: on.includes('kcal') };
  const text = shareText(data, show, appUrl());
  // La imagen se prepara antes del toque: el móvil solo abre su menú justo al pulsar.
  useEffect(() => {
    let live = true;
    let src = '';
    shareCard(data, show).then((blob: Blob) => {
      if (!live) return;
      src = URL.createObjectURL(blob);
      setCard({ file: new File([blob], 'cuantas-llevo.png', { type: 'image/png' }), src });
    }).catch(() => live && setFailed(true));
    return () => { live = false; setCopied('Copiar'); if (src) setTimeout(() => URL.revokeObjectURL(src), 3000); };
  }, [on]);
  const save = () => { if (card) Object.assign(document.createElement('a'), { href: card.src, download: 'cuantas-llevo.png' }).click(); };
  const send = async () => {
    try { await navigator.share({ files: [card!.file], text }); onClose(); } catch (e: any) { if (e.name !== 'AbortError') save(); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied('Copiado'); } catch { setCopied('No se pudo'); } };
  const native = canShareFiles();
  const nets = [['WhatsApp', `https://wa.me/?text=${enc(text)}`], ['Telegram', `https://t.me/share/url?url=${enc(appUrl())}&text=${enc(shareText(data, show))}`], ['X', `https://x.com/intent/post?text=${enc(text)}`]];
  const options = [['pct', 'Borrachera'], ['level', 'Tinkie winkie'], ['kcal', 'Calorías']].filter(([k]) => k !== 'level' || data.level);
  const link = 'px-1 text-[.8125rem] tracking-normal';
  return (
    <Sheet open={open} onClose={onClose} title="Compartir" footer={
      <DrawerFooter>
        {native ? <><Button variant="ghost" onClick={save}>Guardar</Button><Button size="lg" className="flex-1" disabled={!card} onClick={send}><Share2 />Compartir</Button></>
          : <Button size="lg" className="flex-1" disabled={!card} onClick={save}>Guardar imagen</Button>}
      </DrawerFooter>
    }>
      <div className="grid justify-items-center gap-3.5 pt-2.5">
        <div className="aspect-9/16 h-[min(50svh,440px)] overflow-hidden rounded-[22px] bg-french-blue shadow-lift">
          {failed ? <p className="p-5 text-white">No se ha podido crear la imagen. Puedes mandar el texto con los botones de abajo.</p>
            : card && <img src={card.src} alt={text} className="size-full animate-in duration-500 ease-out-expo fade-in" />}
        </div>
        <ToggleGroup type="multiple" aria-label="Qué se ve" variant="chip" size="touch" spacing={2} className="flex-wrap justify-center gap-2" value={on} onValueChange={setOn}>
          {options.map(([v, l]) => <ToggleGroupItem key={v} value={v}>{l}</ToggleGroupItem>)}
        </ToggleGroup>
        <div className="grid w-full grid-cols-4 gap-1.5 tiny:grid-cols-2">
          {nets.map(([name, href]) => <Button key={name} asChild variant="secondary" className={link}><a href={href} target="_blank" rel="noopener">{name}</a></Button>)}
          <Button variant="secondary" className={link} onClick={copy}><span aria-live="polite">{copied}</span></Button>
        </div>
        <div className="mt-3 w-full"><GitHubLinks /></div>
      </div>
    </Sheet>
  );
}
