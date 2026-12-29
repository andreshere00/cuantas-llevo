import { HANGOVERS } from '@/core/catalog.js';
import { Button } from '@/components/ui/button';
import { DrawerFooter } from '@/components/ui/drawer';
import { longDay } from '@/lib/format';
import { undoable, type Night } from '@/lib/state';
import { Choices, Fine } from '@/parts';
import { Sheet } from './Sheet';

export function HangoverSheet({ open, night, onClose }: { open: boolean; night: Night; onClose: () => void }) {
  const pick = (v: string) => {
    onClose();
    undoable(`Resaca: ${HANGOVERS[Number(v)][1].toLowerCase()}`, () => { night.hangover = Number(v); });
  };
  return (
    <Sheet open={open} onClose={onClose} title="¿Cuánta resaca?" footer={<DrawerFooter><Button size="lg" variant="secondary" className="flex-1" onClick={onClose}>Ahora no</Button></DrawerFooter>}>
      <p className="mt-2 mb-4 text-muted-foreground">Después de la noche del {longDay(night).toLowerCase()}.</p>
      <Choices label="Resaca" grid={1} value={night.hangover === null ? null : String(night.hangover)} onChange={pick}
        className="[&_button]:min-h-14 [&_button]:flex-row [&_button]:justify-start [&_button]:gap-3 [&_button]:px-4 [&_button>span]:flex [&_button>span]:items-center [&_button>span]:gap-3"
        options={HANGOVERS.map(([emoji, name], i) => [String(i), <><span aria-hidden="true" className="text-[1.625rem] leading-none">{emoji}</span>{name}</>])} />
      <Fine>Agua, comida y descanso. Si no paras de vomitar, estás confuso o te cuesta respirar, llama al <a className="font-bold underline" href="tel:112">112</a>.</Fine>
    </Sheet>
  );
}
