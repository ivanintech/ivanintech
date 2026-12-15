'use client';

import { useEffect, useRef } from 'react';

interface AnimatedSectionProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

/** Pixeles de antelacion con los que se dispara la animacion. */
const MARGEN = 300;

/**
 * Aparicion al entrar en pantalla, sin framer-motion.
 *
 * Regla de oro: el estado por defecto es VISIBLE. Nunca se pone una clase que
 * oculte a la espera de un evento, porque si el evento no llega el contenido
 * desaparece. (La version anterior hacia justo eso: anadia `.anim-pendiente` con
 * opacity 0 y esperaba a quitarla. En pruebas quedaron 3 bloques invisibles.)
 *
 * Aqui el navegador solo ANADE una animacion de entrada al bloque que aun no se
 * ve, y se dispara 300 px antes de que entre, asi que el arranque desde opacity 0
 * ocurre fuera de la pantalla y no se aprecia ningun salto. Si nada dispara, el
 * bloque se queda como estaba: visible.
 *
 * Sustituye a framer-motion, que costaba 119 KB en todas las rutas para animar
 * dos propiedades y, con initial="hidden", dejaba opacity:0 en el HTML servido:
 * sin JavaScript ese contenido no se veia nunca.
 */
export function AnimatedSection({
  children,
  className = '',
  delay = 0,
  ...rest
}: AnimatedSectionProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Quien pide menos movimiento lo ve todo quieto.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Si ya esta en pantalla al cargar, no se anima: aparece tal cual.
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    let hecho = false;
    let io: IntersectionObserver | null = null;

    function limpiar() {
      window.removeEventListener('scroll', porRect);
      window.removeEventListener('resize', porRect);
      if (io) io.disconnect();
    }

    function animar() {
      if (hecho) return;
      hecho = true;
      if (delay) el!.style.animationDelay = `${delay}s`;
      el!.classList.add('anim-entrando');
      el!.addEventListener(
        'animationend',
        () => {
          el!.classList.remove('anim-entrando');
          el!.style.animationDelay = '';
        },
        { once: true },
      );
      limpiar();
    }

    function porRect() {
      if (el!.getBoundingClientRect().top < window.innerHeight + MARGEN) animar();
    }

    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entradas) => {
          if (entradas.some((e) => e.isIntersecting)) animar();
        },
        { rootMargin: `0px 0px ${MARGEN}px 0px` },
      );
      io.observe(el);
    }

    // Red por si el observer no dispara (pasa en entornos sin compositor).
    window.addEventListener('scroll', porRect, { passive: true });
    window.addEventListener('resize', porRect);

    return limpiar;
  }, [delay]);

  return (
    <div ref={ref} className={className} {...rest}>
      {children}
    </div>
  );
}
