// Ficha de noticia, compartida por /noticias/<id> y /en/noticias/<id>.
//
// Se extrajo aqui en vez de duplicar el fichero entero: la unica diferencia
// entre las dos versiones son los textos de interfaz, la fecha y el idioma que
// se declara en los datos estructurados.
import Link from 'next/link';
import type { NewsItem } from '@/types';

const BASE_URL = 'https://ivanintech.com';

const TEXTOS = {
  es: {
    volver: '← Volver a noticias',
    volverHref: '/noticias',
    audiencia: 'La audiencia dice',
    sinResumen:
      'Esta noticia no trae resumen; puedes leerla completa en la fuente original.',
    leer: (fuente: string) => `Leer la noticia completa en ${fuente} ↗`,
    nota: 'Ficha curada por Iván In Tech. El texto completo es del medio original.',
    locale: 'es-ES',
    lang: 'es-ES',
    altImagen: (t: string) => `Imagen de la noticia: ${t}`,
  },
  en: {
    volver: '← Back to news',
    volverHref: '/en/noticias',
    audiencia: 'What the audience says',
    sinResumen:
      'This story has no summary; you can read it in full at the original source.',
    leer: (fuente: string) => `Read the full story at ${fuente} ↗`,
    nota: 'Curated by Iván In Tech. The full text belongs to the original outlet.',
    locale: 'en-GB',
    lang: 'en',
    altImagen: (t: string) => `News image: ${t}`,
  },
} as const;

function fechaLarga(iso: string, locale: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function NoticiaFicha({
  item,
  idioma = 'es',
}: {
  item: NewsItem;
  idioma?: 'es' | 'en';
}) {
  const t = TEXTOS[idioma];
  const fecha = fechaLarga(item.publishedAt, t.locale);
  const ruta = idioma === 'es' ? 'noticias' : 'en/noticias';

  // JSON-LD NewsArticle: ayuda a que los buscadores entiendan que es una
  // noticia con fuente, autor y fecha. Se escapa '<' para que un titulo con
  // '</script>' no pueda cerrar la etiqueta.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: item.title,
    description: item.description ?? undefined,
    image: item.imageUrl ? [item.imageUrl] : undefined,
    datePublished: item.publishedAt,
    inLanguage: t.lang,
    url: `${BASE_URL}/${ruta}/${item.id}`,
    mainEntityOfPage: `${BASE_URL}/${ruta}/${item.id}`,
    author: { '@type': 'Person', name: 'Iván In Tech', url: BASE_URL },
    publisher: { '@type': 'Person', name: 'Iván In Tech', url: BASE_URL },
    ...(item.sourceName
      ? {
          isBasedOn: item.url,
          citation: { '@type': 'CreativeWork', name: item.sourceName, url: item.url },
        }
      : {}),
  };

  return (
    <article className="container mx-auto max-w-3xl px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <Link
        href={t.volverHref}
        className="text-sm text-muted-foreground hover:text-primary transition-colors"
      >
        {t.volver}
      </Link>

      <header className="mt-6">
        {item.sectors && item.sectors.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {item.sectors.slice(0, 4).map((s) => (
              <span
                key={s}
                className="rounded-full border border-border px-2.5 py-0.5 text-[11px] uppercase tracking-wide text-muted-foreground"
              >
                {s}
              </span>
            ))}
          </div>
        )}

        <h1 className="text-3xl md:text-4xl font-bold leading-tight tracking-tight">
          {item.title}
        </h1>

        <p className="mt-3 text-sm text-muted-foreground">
          {item.sourceName && <span className="font-medium">{item.sourceName}</span>}
          {item.sourceName && fecha && ' • '}
          {fecha && <time dateTime={item.publishedAt}>{fecha}</time>}
        </p>
      </header>

      {item.imageUrl && (
        <div className="mt-6 overflow-hidden rounded-lg border border-border bg-muted">
          {/* <img> y no next/image: la portada vive en el CDN de un medio
              externo y el optimizador solo sirve dominios declarados. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.imageUrl}
            alt={t.altImagen(item.title)}
            className="h-auto w-full object-cover"
            loading="eager"
          />
        </div>
      )}

      <div className="prose prose-neutral dark:prose-invert mt-8 max-w-none">
        {item.description ? (
          <p className="text-lg leading-relaxed text-foreground/90">{item.description}</p>
        ) : (
          <p className="text-muted-foreground">{t.sinResumen}</p>
        )}
      </div>

      {item.audience_quotes && item.audience_quotes.length > 0 && (
        <section className="mt-8 rounded-lg border border-border/60 bg-muted/40 p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
            {t.audiencia}
          </h2>
          <ul className="space-y-3">
            {item.audience_quotes.slice(0, 3).map((q, i) => (
              <li key={i} className="text-sm italic leading-snug text-muted-foreground">
                &ldquo;{q.t}&rdquo;
                {q.likes > 0 && (
                  <span className="ml-1 not-italic text-xs text-muted-foreground/70">
                    · {q.likes >= 1000 ? `${(q.likes / 1000).toFixed(0)}K` : q.likes} likes
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-10 border-t border-border pt-6">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          {t.leer(item.sourceName || (idioma === 'es' ? 'la fuente' : 'the source'))}
        </a>
        <p className="mt-3 text-xs text-muted-foreground">{t.nota}</p>
      </div>
    </article>
  );
}
