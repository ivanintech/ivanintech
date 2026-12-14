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

    // Si al montar ya esta dentro del margen (salto por ancla, recarga a media
    // pagina, enlace directo a #seccion), el observer no llega a ver el cruce:
    // hay que cargarlo a mano. Comprobado que un scrollTo de golpe al fondo
    // dejaba los tres embeds en placeholder para siempre.
    const caja = el.getBoundingClientRect();
    if (caja.top < window.innerHeight + 400 && caja.bottom > -400) {
      setCargar(true);
      return;
    }

    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          setCargar(true);
          observador.disconnect();
        }
      },
      // 400px de margen: empieza a cargar antes de que se vea, para que al
      // llegar ya este listo y no se note el salto.
      { rootMargin: '400px 0px' }
    );

    observador.observe(el);
    return () => observador.disconnect();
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
