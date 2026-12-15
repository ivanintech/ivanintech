'use client';

import { useEffect, useRef } from 'react';

interface AnimatedSectionProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Aparicion al entrar en pantalla, sin framer-motion.
 *
 * Antes esto era un motion.div con initial="hidden" (opacity:0, y:20). Dos
 * problemas serios:
 *
 *  1. El HTML que servia el servidor llevaba opacity:0 en decenas de bloques.
 *     Sin JavaScript, o si la hidratacion falla, ese contenido no se ve nunca.
 *  2. Costaba 119 KB de framer-motion en TODAS las rutas, cargados para animar
 *     dos propiedades.
 *
 * Ahora el HTML sale visible siempre. La animacion la aplica el navegador y solo
 * a los bloques que estan por debajo del pliegue: si el bloque ya se ve al
 * cargar, no se toca y no hay parpadeo.
 *
 * Tres redes para que nada quede invisible: IntersectionObserver, un repaso del
 * rectangulo en scroll/resize, y un temporizador de 3 s. Si la animacion falla,
 * el contenido aparece igual.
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

    // Quien pide menos movimiento ve todo quieto y de una pieza.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Si ya esta a la vista al cargar, no se anima: aparece tal cual.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;

    let hecho = false;
    let io: IntersectionObserver | null = null;

    function limpiar() {
      window.clearTimeout(reloj);
      window.removeEventListener('scroll', porRect);
      window.removeEventListener('resize', porRect);
      if (io) io.disconnect();
    }

    function mostrar() {
      if (hecho) return;
      hecho = true;
      el!.classList.remove('anim-pendiente');
      el!.classList.add('anim-entrando');
      if (delay) el!.style.animationDelay = `${delay}s`;
      el!.addEventListener(
        'animationend',
        () => el!.classList.remove('anim-entrando'),
        { once: true },
      );
      limpiar();
    }

    function porRect() {
      const caja = el!.getBoundingClientRect();
      if (caja.top < window.innerHeight * 0.9 && caja.bottom > 0) mostrar();
    }

    // La clase la pone el navegador, nunca el servidor.
    el.classList.add('anim-pendiente');

    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entradas) => {
          if (entradas.some((e) => e.isIntersecting)) mostrar();
        },
        { threshold: 0.15 },
      );
      io.observe(el);
    }

    window.addEventListener('scroll', porRect, { passive: true });
    window.addEventListener('resize', porRect);
    const reloj = window.setTimeout(mostrar, 3000);

    return limpiar;
  }, [delay]);

  return (
    <div ref={ref} className={className} {...rest}>
      {children}
    </div>
  );
}
