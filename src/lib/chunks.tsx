import { Component, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';

/* Cada publicación cambia el nombre de los archivos. Una app que ya estaba abierta puede pedir uno que
   ya no existe: en ese caso se recarga sola (una vez) y entra con la versión nueva. */
const KEY = 'cuantas-llevo:recarga';
export const reloading = <T,>(load: () => Promise<T>) => () => load().catch((error) => {
  if (Date.now() - Number(sessionStorage.getItem(KEY)) < 20_000) throw error;
  sessionStorage.setItem(KEY, String(Date.now()));
  location.reload();
  return new Promise<T>(() => {});
});

/** Si algo revienta, un botón para recargar en vez de una pantalla en blanco. */
export class Safe extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="grid min-h-[60svh] place-content-center justify-items-center gap-4 px-6 text-center">
        <p className="max-w-[34ch] text-lg font-bold">Algo ha fallado al abrir esta pantalla. Tus noches están guardadas.</p>
        <Button size="lg" onClick={() => location.reload()}>Recargar</Button>
      </div>
    );
  }
}
