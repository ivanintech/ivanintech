// Ficha individual de una noticia: /noticias/<id>
//
// POR QUE EXISTE ESTA PAGINA
// Hasta ahora cada noticia solo vivia como tarjeta dentro de /noticias, que es
// un componente de cliente: el HTML que recibe Google estaba vacio y las ~330
// noticias no tenian URL propia. Esta ruta las convierte en paginas reales,
// indexables y compartibles, con metadatos y datos estructurados.
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { API_V1_URL } from '@/lib/api-client';
import type { NewsItem } from '@/types';
import { NoticiaFicha } from '@/components/content/noticia-ficha';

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

  return <NoticiaFicha item={item} idioma="es" />;
}
