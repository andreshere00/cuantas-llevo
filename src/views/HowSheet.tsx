import { FACTORS, factorOf } from '@/core/alcohol.js';
import { Button } from '@/components/ui/button';
import { DrawerFooter } from '@/components/ui/drawer';
import { effectText } from '@/lib/format';
import { S, bodyNow, howNow, setHow } from '@/lib/state';
import { Choices, Field, Fine } from '@/parts';
import { Sheet } from './Sheet';

const big = '[&_button]:min-h-[84px] [&_button]:gap-1 [&_button]:text-[.8125rem] [&_button]:tracking-normal';
const face = (emoji: string, name: string) => <><span aria-hidden="true" className="block text-[1.625rem] leading-tight">{emoji}</span>{name}</>;

/** Lo que cambia de una noche a otra: comida, sueño y regla. Se usa aquí y en Ajustes. */
export function HowFields() {
  const how = howNow();
  const woman = S().profile.sex === 'mujer';
  const factors = Object.entries(FACTORS).filter(([k]) => k !== 'period' || woman);
  return <>
    <p className="mt-2 text-muted-foreground" aria-live="polite">Tal como llegas, cada bebida te sube <b className="text-foreground">{effectText(factorOf(bodyNow()))}</b>.</p>
    {factors.map(([k, f]) => (
      <Field key={k} label={f.ask}>
        <Choices label={f.ask} grid={Object.keys(f.options).length} className={big} value={how?.[k] ?? f.normal} onChange={(v) => setHow({ [k]: v })}
          options={Object.entries(f.options).map(([id, o]: [string, any]) => [id, face(o.emoji, o.name)])} />
      </Field>
    ))}
    <Fine>Con el estómago vacío el alcohol sube antes, y con sueño se nota más.{woman && ' Lo de la regla cambia mucho de una persona a otra y está poco estudiado, así que aquí suma solo un poco.'}</Fine>
    <Fine>Son ajustes aproximados del porcentaje. Los g/L en sangre no cambian.</Fine>
  </>;
}

export function HowSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="¿Cómo llegas hoy?" footer={<DrawerFooter><Button size="lg" className="flex-1" onClick={() => { setHow({}); onClose(); }}>Listo</Button></DrawerFooter>}>
      <HowFields />
    </Sheet>
  );
}
