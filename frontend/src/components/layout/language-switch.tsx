import Link from 'next/link';

/**
 * Selector de idioma.
 *
 * No lleva JavaScript: son dos enlaces normales. Por defecto apuntan a la
 * portada con ?lang=xx y el middleware fija la cookie y redirige; desde una
 * pagina interna se le pasan `rutaEs` / `rutaEn` para que cada enlace lleve a
 * la MISMA pagina en el otro idioma (/portfolio <-> /en/portfolio).
 *
 * La ruta se pasa como prop y no con usePathname a proposito: derivarla en el
 * cliente obligaria a marcar el componente como cliente y a hidratar solo para
 * calcular un href. Asi sigue siendo HTML plano y funciona sin JS.
 */
interface LanguageSwitchProps {
  actual: 'es' | 'en';
  /** Equivalente en espanol de la pagina actual. */
  rutaEs?: string;
  /** Equivalente en ingles de la pagina actual. */
  rutaEn?: string;
}

export function LanguageSwitch({ actual, rutaEs, rutaEn }: LanguageSwitchProps) {
  const base =
    'px-1.5 py-0.5 rounded transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

  const hrefEs = rutaEs ?? '/?lang=es';
  const hrefEn = rutaEn ?? '/?lang=en';

  return (
    <div
      className="flex items-center gap-0.5 text-xs font-medium text-muted-foreground"
      aria-label="Idioma / Language"
    >
      <Link
        href={hrefEs}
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
        href={hrefEn}
        hrefLang="en"
        aria-current={actual === 'en' ? 'true' : undefined}
        className={`${base} ${actual === 'en' ? 'text-foreground font-semibold' : ''}`}
      >
        EN
      </Link>
    </div>
  );
}
