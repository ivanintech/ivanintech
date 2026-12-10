'use client';

/**
 * BottomSheet — hoja deslizante desde abajo, para móvil.
 *
 * Construido sobre `@radix-ui/react-dialog` (ya instalado; es el mismo motor que
 * `@/components/ui/dialog`), así heredamos gratis:
 *   - focus trap, cierre con Esc y bloqueo del scroll de fondo,
 *   - `role="dialog"` + `aria-modal` correctos,
 *   - portal fuera del navbar sticky (evita que el nav lo recorte).
 *
 * Diferencias con `ui/dialog`: entra/sale por abajo (`slide-in-from-bottom`),
 * tiene "asa" decorativa, respeta `env(safe-area-inset-bottom)` y su alto máximo
 * (`85dvh`) deja ver contenido arriba. Usa `tw-animate-css`, ya en el proyecto.
 */

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { FiX } from 'react-icons/fi';
import { cn } from '@/lib/utils';

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  /** Título visible; también es el nombre accesible del diálogo. */
  title: string;
  children: React.ReactNode;
};

/** Distancia (px) que hay que arrastrar hacia abajo para cerrar la hoja. */
const SWIPE_CLOSE_THRESHOLD = 80;

export default function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  // Swipe-to-dismiss: seguimos el dedo con translateY y cerramos si pasa el umbral.
  // Sin esto, en móvil el gesto natural (arrastrar hacia abajo) no funcionaba.
  const [dragY, setDragY] = React.useState(0);
  const startY = React.useRef<number | null>(null);

  const onTouchStart = (e: React.TouchEvent) => {
    // Sólo iniciamos el arrastre si el contenido ya está arriba del todo:
    // si el usuario está scrolleando la lista, no queremos cerrar la hoja.
    const scroller = e.currentTarget.querySelector<HTMLElement>('[data-sheet-scroll]');
    startY.current = scroller && scroller.scrollTop > 0 ? null : e.touches[0].clientY;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (startY.current === null) return;
    const delta = e.touches[0].clientY - startY.current;
    setDragY(Math.max(0, delta));
  };

  const onTouchEnd = () => {
    // Usar el estado actual aquí funciona porque se leyó en el último render
    // (touchmove provoca render); con el guardamos también por si acaso.
    if (dragY > SWIPE_CLOSE_THRESHOLD) onClose();
    setDragY(0);
    startY.current = null;
  };

  // Al cerrar, el offset vuelve a 0 para que la próxima apertura entre limpia.
  React.useEffect(() => {
    if (!open) setDragY(0);
  }, [open]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogPrimitive.Portal>
        {/* Backdrop con desenfoque ligero del fondo */}
        <DialogPrimitive.Overlay
          className={cn(
            'md:hidden fixed inset-0 z-[60] bg-black/40 backdrop-blur-[2px]',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:duration-200',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-150',
          )}
        />

        <DialogPrimitive.Content
          className={cn(
            'md:hidden fixed bottom-0 inset-x-0 z-[61] flex flex-col',
            'max-h-[85dvh] rounded-t-2xl border-t border-border bg-background text-foreground shadow-2xl',
            'data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=open]:duration-300 data-[state=open]:ease-out',
            'data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=closed]:duration-200 data-[state=closed]:ease-in',
            'focus:outline-none',
            // Mientras se arrastra, que el navegador no seleccione texto bajo el dedo.
            dragY > 0 && 'select-none',
          )}
          style={{
            // El safe-area va aquí (no en el padding interno) para que el fondo
            // del sheet llegue hasta el borde inferior de la pantalla.
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            transform: dragY ? `translateY(${dragY}px)` : undefined,
            transition: dragY ? 'none' : 'transform 200ms ease-out',
          }}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onTouchCancel={onTouchEnd}
        >
          {/* Asa decorativa */}
          <div className="flex justify-center pt-3 pb-1 shrink-0" aria-hidden="true">
            <span className="h-1.5 w-10 rounded-full bg-foreground/20" />
          </div>

          <div className="flex items-center justify-between gap-4 px-5 pb-2 shrink-0" aria-hidden={false}>
            <DialogPrimitive.Title className="text-base font-semibold tracking-tight">
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close
              aria-label="Cerrar menú"
              className="flex items-center justify-center w-10 h-10 -mr-2 rounded-full text-foreground/70 transition-colors hover:bg-muted hover:text-foreground active:scale-90"
            >
              <FiX size={20} />
            </DialogPrimitive.Close>
          </div>

          {/* Contenido con scroll propio */}
          <div data-sheet-scroll className="overflow-y-auto overscroll-contain px-3 pb-4">
            {children}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
