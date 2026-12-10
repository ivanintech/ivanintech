"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Vídeo que no descarga nada hasta que está a punto de entrar en pantalla.
 *
 * Antes las tarjetas de proyecto usaban `<video autoPlay loop>` directo: los
 * 1,4 MB de MP4 se descargaban en la primera carga de la home aunque estuvieran
 * muy por debajo del fold. Aquí se muestra solo el póster y el `src` se asigna
 * cuando el elemento se acerca al viewport (200 px de margen).
 */
export function LazyVideo({
  src,
  poster,
  title,
  className,
}: {
  src: string;
  poster?: string;
  title: string;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Navegadores sin IntersectionObserver: cargar directamente y no romper.
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (visible) {
      // play() puede rechazar si el navegador aún no permite autoplay.
      void ref.current?.play().catch(() => {});
    }
  }, [visible]);

  return (
    <video
      ref={ref}
      src={visible ? src : undefined}
      poster={poster}
      title={title}
      loop
      muted
      playsInline
      preload="none"
      className={className}
    />
  );
}
