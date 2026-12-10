'use client';

import Link from 'next/link';

/**
 * Selector de idioma.
 *
 * No lleva JavaScript: los dos enlaces apuntan a la portada con ?lang=xx y el
 * middleware fija la cookie y redirige. Asi funciona aunque el JS falle y no
 * anade un solo byte de script a la pagina.
 */
export function LanguageSwitch({ actual }: { actual: 'es' | 'en' }) {
  const base =
    'px-1.5 py-0.5 rounded transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

  return (
    <div
      className="flex items-center gap-0.5 text-xs font-medium text-muted-foreground"
      aria-label="Idioma / Language"
    >
      <Link
        href="/?lang=es"
        hrefLang="es"
        aria-current={actual === 'es' ? 'true' : undefined}
        className={`${base} ${actual === 'es' ? 'text-foreground font-semibold' : ''}`}
      >
        ES
      </Link>
      <span aria-hidden="true" className="text-border">
        /
      </span>
      <Link
        href="/?lang=en"
        hrefLang="en"
        aria-current={actual === 'en' ? 'true' : undefined}
        className={`${base} ${actual === 'en' ? 'text-foreground font-semibold' : ''}`}
      >
        EN
      </Link>
    </div>
  );
}
