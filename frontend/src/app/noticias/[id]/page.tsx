// Ficha individual de una noticia: /noticias/<id>
//
// POR QUE EXISTE ESTA PAGINA
// Hasta ahora cada noticia solo vivia como tarjeta dentro de /noticias, que es
// un componente de cliente: el HTML que recibe Google estaba vacio y las ~330
// noticias no tenian URL propia. Esta ruta las convierte en paginas reales,
// indexables y compartibles, con metadatos y datos estructurados.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { API_V1_URL } from '@/lib/api-client';
import type { NewsItem } from '@/types';

const BASE_URL = 'https://ivanintech.com';

// Las noticias no cambian una vez publicadas; una hora de caché evita pedir
// la misma ficha en cada visita.
export const revalidate = 3600;

interface PageProps {
  params: Promise<{ id: string }>;
}

async function getNews(id: string): Promise<NewsItem | undefined> {
  try {
    const res = await fetch(`${API_V1_URL}/news/${id}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return undefined;
    return (await res.json()) as NewsItem;
  } catch {
    // API caida o id invalido: la pagina simplemente no existe, no reventamos
    return undefined;
  }
}

function fechaLarga(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const item = await getNews(id);
  if (!item) return { title: 'Noticia no encontrada' };

  const descripcion =
    item.description?.slice(0, 300) ||
    `Noticia sobre ${(item.sectors ?? []).join(', ') || 'tecnología'} publicada en ${item.sourceName}.`;

  return {
    title: `${item.title} | Iván In Tech`,
    description: descripcion,
    alternates: { canonical: `${BASE_URL}/noticias/${item.id}` },
    openGraph: {
      title: item.title,
      description: descripcion,
      type: 'article',
      url: `${BASE_URL}/noticias/${item.id}`,
      publishedTime: item.publishedAt,
      siteName: 'Iván In Tech',
      images: item.imageUrl ? [{ url: item.imageUrl }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: item.title,
      description: descripcion,
      images: item.imageUrl ? [item.imageUrl] : undefined,
    },
  };
}

export default async function NoticiaPage({ params }: PageProps) {
  const { id } = await params;
  const item = await getNews(id);
  if (!item) notFound();

  const fecha = fechaLarga(item.publishedAt);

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
    inLanguage: 'es-ES',
    url: `${BASE_URL}/noticias/${item.id}`,
    mainEntityOfPage: `${BASE_URL}/noticias/${item.id}`,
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
        href="/noticias"
        className="text-sm text-muted-foreground hover:text-primary transition-colors"
      >
        ← Volver a noticias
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
            alt={`Imagen de la noticia: ${item.title}`}
            className="h-auto w-full object-cover"
            loading="eager"
          />
        </div>
      )}

      <div className="prose prose-neutral dark:prose-invert mt-8 max-w-none">
        {item.description ? (
          <p className="text-lg leading-relaxed text-foreground/90">{item.description}</p>
        ) : (
          <p className="text-muted-foreground">
            Esta noticia no trae resumen; puedes leerla completa en la fuente original.
          </p>
        )}
      </div>

      {item.audience_quotes && item.audience_quotes.length > 0 && (
        <section className="mt-8 rounded-lg border border-border/60 bg-muted/40 p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
            La audiencia dice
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
          Leer la noticia completa en {item.sourceName || 'la fuente'} ↗
        </a>
        <p className="mt-3 text-xs text-muted-foreground">
          Ficha curada por Iván In Tech. El texto completo es del medio original.
        </p>
      </div>
    </article>
  );
}
