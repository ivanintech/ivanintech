// /feed.xml — RSS 2.0 de las ultimas noticias.
//
// Con esto el sitio deja de depender solo de Google y de LinkedIn para que
// alguien vuelva: un lector RSS, un agregador o un bot pueden suscribirse sin
// cuenta ni API. Ademas da a los asistentes de IA una fuente estructurada y
// actualizada de lo que se publica.
import { API_V1_URL } from '@/lib/api-client';

export const revalidate = 900;

const BASE = 'https://ivanintech.com';

/** Escapa lo minimo imprescindible para XML 1.0. */
function esc(texto: string | null | undefined): string {
  if (!texto) return '';
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

interface Noticia {
  id: string;
  title: string;
  description?: string | null;
  publishedAt: string;
  sourceName?: string | null;
  url: string;
}

export async function GET() {
  let noticias: Noticia[] = [];
  try {
    const res = await fetch(`${API_V1_URL}/news?limit=40`, { next: { revalidate: 900 } });
    if (res.ok) {
      const data = await res.json();
      noticias = Array.isArray(data) ? data : (data.items ?? []);
    }
  } catch {
    // Sin API, el feed sale vacio pero con estructura valida: no rompemos
    // lectores que lo consulten en ese momento.
  }

  const items = noticias
    .map((n) => {
      const url = `${BASE}/noticias/${n.id}`;
      const fecha = new Date(n.publishedAt);
      return `    <item>
      <title>${esc(n.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${isNaN(fecha.getTime()) ? '' : fecha.toUTCString()}</pubDate>
      <description>${esc(n.description)}</description>
      ${n.sourceName ? `<source url="${esc(n.url)}">${esc(n.sourceName)}</source>` : ''}
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Iván In Tech — Noticias de IA y tecnología</title>
    <link>${BASE}/noticias</link>
    <atom:link href="${BASE}/feed.xml" rel="self" type="application/rss+xml" />
    <description>Selección diaria de inteligencia artificial y tecnología, en español, con enlace a la fuente original.</description>
    <language>es-ES</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600',
    },
  });
}
