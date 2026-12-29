import { Trash2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { BURN, HABITS } from '@/core/alcohol.js';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { DrawerFooter } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { nf } from '@/lib/format';
import { S, canInstall, commit, exportData, importData, install, setTheme, themePref, wipe } from '@/lib/state';
import { Choices, Field, Fine, Stepper } from '@/parts';
import { Sheet } from './Sheet';

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const p = S().profile;
  const [kg, setText] = useState(String(p.kg));
  const file = useRef<HTMLInputElement>(null);
  const extras = S().extras.filter((x) => !x.hidden);
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
  const set = (o: object) => { Object.assign(p, o, { set: true }); commit(); };
  const setKg = (v: unknown) => {
    const n = Math.round(Math.min(220, Math.max(35, Number(v) || p.kg)));
    setText(String(n));
    set({ kg: n });
  };
  const done = () => { setKg(kg); onClose(); };
  return (
    <Sheet open={open} onClose={onClose} title="Ajustes" footer={<DrawerFooter><Button size="lg" className="flex-1" onClick={done}>Guardar</Button></DrawerFooter>}>
      <h3 className="mt-3 text-lg">Tu perfil</h3>
      <Field className="mt-3" label="¿Cuánto bebes normalmente?">
        <Choices label="Costumbre" grid={3} value={p.habit} onChange={(habit) => set({ habit })}
          className="[&_button]:min-h-[84px] [&_button]:gap-1 [&_button]:text-[.8125rem] [&_button]:tracking-normal"
          options={Object.entries(HABITS).map(([id, h]) => [id, <><span aria-hidden="true" className="block text-[1.625rem] leading-tight">{h.emoji}</span>{h.name}</>])} />
        <Fine>Regula cuánto te sube el porcentaje con cada copa. El alcohol en sangre es el mismo para todos: estar acostumbrado no te hace dar menos.</Fine>
      </Field>
      <div className="mt-[18px]">
        <label className="mb-2 block font-bold" htmlFor="kg">Peso (kg)</label>
        <Stepper label="Peso" down="Un kilo menos" up="Un kilo más" onStep={(by) => setKg((Number(kg) || p.kg) + by)}>
          <Input id="kg" type="number" inputMode="numeric" min={35} max={220} value={kg} onChange={(e) => setText(e.target.value)} onBlur={() => { if (Number(kg) !== p.kg) setKg(kg); }}
            className="w-[72px] [appearance:textfield] border-0 bg-transparent px-0 text-center text-[1.1875rem] font-extrabold shadow-none dark:bg-transparent [&::-webkit-inner-spin-button]:appearance-none" />
        </Stepper>
      </div>
      <Field label="Cuerpo para el cálculo">
        <Choices label="Cuerpo" grid={3} options={[['hombre', 'Hombre'], ['mujer', 'Mujer'], ['media', 'Media']]} value={p.sex} onChange={(sex) => set({ sex })} />
        <Fine>El alcohol se reparte distinto según el peso y el agua del cuerpo. Con «Media» usamos un valor intermedio.</Fine>
      </Field>
      {extras.length > 0 && <>
        <h3 className="mt-6 mb-2">Tus extras</h3>
        <ul className="divide-y">{extras.map((x) => (
          <li key={x.id} className="flex min-h-[52px] items-center justify-between font-semibold">
            <span>{x.name}<small className="block text-sm font-normal text-muted-foreground">{x.ml} ml al {nf(x.abv, x.abv % 1 ? 1 : 0)}%</small></span>
            <Button variant="ghost" size="icon" aria-label={`Quitar ${x.name}`} onClick={() => { x.hidden = true; commit(); }}><X /></Button>
          </li>))}</ul>
      </>}
      <h3 className="mt-8 text-lg">La app</h3>
      <Field className="mt-3" label="Apariencia">
        <Choices label="Apariencia" grid={3} options={[['auto', 'Automática'], ['light', 'Clara'], ['dark', 'Oscura']]} value={themePref()} onChange={setTheme} />
        <Fine>En automático es clara de 8:00 a 20:00 y oscura por la noche.</Fine>
      </Field>
      {!standalone && <>
        <h3 className="mt-6">Ponla en tu pantalla de inicio</h3>
        <Fine>{canInstall() ? 'Se abre como una app y funciona sin cobertura.' : 'En iPhone: Compartir y «Añadir a pantalla de inicio». En Android: menú del navegador e «Instalar». Así funciona sin cobertura y el móvil no borra tu historial.'}</Fine>
        {canInstall() && <Button variant="secondary" className="mt-3 w-full" onClick={install}>Instalar</Button>}
      </>}
      <h3 className="mt-6">Tus datos</h3>
      <Fine>Todo se guarda solo en este móvil. Haz una copia si vas a cambiar de teléfono.</Fine>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="secondary" className="px-2" onClick={exportData}>Guardar copia</Button>
        <Button variant="secondary" className="px-2" onClick={() => file.current!.click()}>Recuperar copia</Button>
        <input ref={file} id="import" type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) { onClose(); importData(f); } }} />
      </div>
      <Collapsible className="mt-3">
        <CollapsibleTrigger asChild><Button variant="link" className="px-0 text-left font-semibold whitespace-normal">Cómo se calcula el porcentaje</Button></CollapsibleTrigger>
        <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
          <p className="max-w-[65ch] text-muted-foreground">Usamos la fórmula de Widmark: los gramos de alcohol entre tu peso y el agua de tu cuerpo, restando {nf(BURN, 2)} g/L por hora. El 100% equivale a {Object.values(HABITS).map((h, i) => `${i ? (i === 2 ? ' o ' : ', ') : ''}${nf(h.full, h.full % 1 ? 1 : 0)} g/L (${h.emoji})`).join('')}, una intoxicación seria en cualquier caso. Lo que pones en «¿Cómo llegas hoy?» lo sube o lo baja con ajustes aproximados. </p>
          <p className="mt-3 max-w-[65ch] text-muted-foreground">Un tentempié rebaja un 13% lo que bebes desde media hora antes hasta 2 horas después: en un <a className="underline" href="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7185312/" target="_blank" rel="noreferrer">ensayo</a>, 210 kcal en ayunas bajaron el pico alrededor de un 25%, y aplicamos la mitad por prudencia. Con el tabaco los estudios se contradicen: en <a className="underline" href="https://pubmed.ncbi.nlm.nih.gov/7659768/" target="_blank" rel="noreferrer">unos</a> te notas menos borracho y en otros más. Por eso cada piti suma solo un 2% durante 2 horas, con un tope del 10%, y nunca resta. Los g/L no cambian con ninguno de los dos.</p>
          <p className="mt-3 max-w-[65ch] text-muted-foreground">La medicación o la salud también influyen y no se cuentan, así que no sirve para decidir si puedes conducir ni como dato médico.</p>
        </CollapsibleContent>
      </Collapsible>
      <AlertDialog>
        <AlertDialogTrigger asChild><Button variant="ghost" className="mt-3 w-full text-destructive"><Trash2 />Borrar todo</Button></AlertDialogTrigger>
        <AlertDialogContent size="sm" className="rounded-[22px] border-0 shadow-lift">
          <AlertDialogHeader><AlertDialogTitle className="font-title text-2xl">¿Borrar todo?</AlertDialogTitle>
            <AlertDialogDescription>Se van todas tus noches y tus extras. Tu perfil se queda.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel variant="secondary">Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => { onClose(); wipe(); }}>Borrar</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Fine>Solo para mayores de 18 años.</Fine>
    </Sheet>
  );
}
