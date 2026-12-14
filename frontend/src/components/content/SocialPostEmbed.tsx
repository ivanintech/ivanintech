'use client';

import React, { useEffect, useRef, useState } from 'react';

interface SocialPostEmbedProps {
  /** El código HTML completo proporcionado por LinkedIn o X para incrustar. */
  embedHtml: string;
  /** Clases CSS adicionales para el contenedor del widget. */
  className?: string;
}

/**
 * Renderiza widgets de LinkedIn o X, pero SIN cargarlos hasta que van a verse.
 *
 * POR QUE EXISTE EL DIFERIDO
 * Antes este componente inyectaba el `dangerouslySetInnerHTML` en el primer
 * render. La portada lleva seis posts, y cada embed de LinkedIn no es una
 * imagen: es un iframe que arranca su propio contexto de navegacion, con su
 * runtime de JavaScript, su CSS y sus peticiones de tracking. Medido con el
 * navegador en produccion, seis iframes tardaban entre 1,3 y 1,8 s cada uno y
 * empujaban el evento `load` hasta los 4,1 s. No era el unico coste: es con
 * diferencia lo mas caro de la portada, muy por encima del chunk de three.js
 * que ya se quito.
 *
 * Ahora el HTML se inyecta cuando el contenedor entra a 400px del viewport.
 * Quien no baja hasta los posts no paga ni una peticion a LinkedIn.
 *
 * POR QUE HAY DOS MECANISMOS
 * IntersectionObserver es el bueno, pero durante las pruebas con Chrome
 * headless se comprobo que un observer recien creado no disparaba NUNCA, ni
 * con scroll progresivo: la pagina se quedaba con los tres placeholders
 * girando para siempre. Puede ser cosa del entorno sin compositor, pero un
 * embed que no carga es peor que uno lento, asi que no se deja la correccion
 * en manos de una sola API: hay tambien un listener de scroll y resize que
 * comprueba el rectangulo a mano. El observer, si funciona, gana la carrera y
 * se desconecta solo.
 *
 * El hueco se reserva con un placeholder de la misma altura (500px, la que
 * impone `.social-embed-container iframe` en globals.css) para que al cargar
 * no salte el layout.
 */
export function SocialPostEmbed({ embedHtml, className }: SocialPostEmbedProps) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [cargar, setCargar] = useState(false);

  useEffect(() => {
    const el = contenedor.current;
    if (!el || cargar) return;

    // Sin IntersectionObserver (navegadores muy viejos), cargamos sin mas:
    // mejor un embed pesado que un hueco vacio para siempre.
    if (typeof IntersectionObserver === 'undefined') {
      setCargar(true);
      return;
    }

    // 400px de margen: empieza a cargar antes de que se vea, para que al
    // llegar ya este listo y no se note el salto. Devuelve true si ya toca.
    const dentroDelMargen = () => {
      const caja = el.getBoundingClientRect();
      return caja.top < window.innerHeight + 400 && caja.bottom > -400;
    };

    // Si al montar ya esta dentro (salto por ancla, recarga a media pagina,
    // enlace directo a #seccion), no esperamos a nada.
    if (dentroDelMargen()) {
      setCargar(true);
      return;
    }

    const alDesplazar = () => {
      if (dentroDelMargen()) setCargar(true);
    };

    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) setCargar(true);
      },
      { rootMargin: '400px 0px' }
    );
    observador.observe(el);

    window.addEventListener('scroll', alDesplazar, { passive: true });
    window.addEventListener('resize', alDesplazar, { passive: true });

    return () => {
      observador.disconnect();
      window.removeEventListener('scroll', alDesplazar);
      window.removeEventListener('resize', alDesplazar);
    };
  }, [cargar]);

  return (
    <div ref={contenedor} className={`social-embed-container ${className || ''}`}>
      {cargar ? (
        <div dangerouslySetInnerHTML={{ __html: embedHtml }} />
      ) : (
        <div
          aria-hidden="true"
          className="w-full animate-pulse rounded-lg border border-border bg-muted"
          style={{ minHeight: 500 }}
        />
      )}
    </div>
  );
}
