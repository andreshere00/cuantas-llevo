import { X } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerClose, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';

/** Hoja inferior común: título, contenido con desplazamiento y pie fijo. */
export function Sheet({ open, onClose, title, header, footer, children }: { open: boolean; onClose: () => void; title: ReactNode; header?: ReactNode; footer: ReactNode; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <Drawer open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DrawerContent {...(header ? {} : { 'aria-describedby': undefined })} onOpenAutoFocus={(e) => { e.preventDefault(); heading.current?.focus({ preventScroll: true }); }}>
        {header ?? (
          <DrawerHeader className="justify-between pb-1">
            <DrawerTitle ref={heading} tabIndex={-1}>{title}</DrawerTitle>
            <DrawerClose asChild><Button variant="secondary" size="icon" aria-label="Cerrar"><X /></Button></DrawerClose>
          </DrawerHeader>
        )}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-5">{children}</div>
        {footer}
      </DrawerContent>
    </Drawer>
  );
}
