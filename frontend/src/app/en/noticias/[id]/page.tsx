// Ficha individual en ingles: /en/noticias/<id>
//
// El cuerpo de la noticia ya esta escrito en ingles, asi que aqui no se traduce
// nada: solo cambian los textos de alrededor, la fecha y el idioma declarado en
// los datos estructurados.
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { API_V1_URL } from '@/lib/api-client';
import type { NewsItem } from '@/types';
import { NoticiaFicha } from '@/components/content/noticia-ficha';

const BASE_URL = 'https://ivanintech.com';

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
    return undefined;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const item = await getNews(id);
  if (!item) return { title: 'Story not found' };

  const descripcion =
    item.description?.slice(0, 300) ||
    `Story about ${(item.sectors ?? []).join(', ') || 'technology'} published by ${item.sourceName}.`;

  return {
    title: `${item.title} | Iván In Tech`,
    description: descripcion,
    alternates: {
      canonical: `${BASE_URL}/en/noticias/${item.id}`,
      types: { 'application/rss+xml': `${BASE_URL}/feed.xml` },
    },
    openGraph: {
      title: item.title,
      description: descripcion,
      type: 'article',
      url: `${BASE_URL}/en/noticias/${item.id}`,
      publishedTime: item.publishedAt,
      siteName: 'Iván In Tech',
      locale: 'en_GB',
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

export default async function NoticiaEnPage({ params }: PageProps) {
  const { id } = await params;
  const item = await getNews(id);
  if (!item) notFound();

  return <NoticiaFicha item={item} idioma="en" />;
}
