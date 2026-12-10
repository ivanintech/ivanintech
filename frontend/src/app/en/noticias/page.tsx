// /en/noticias — el listado en ingles.
//
// Aqui esta la jugada del cambio: las 263 fichas escritas en ingles dejan de
// ser deuda en un sitio que se declara es-ES y pasan a ser el contenido de la
// version inglesa. No hay que traducir ninguna.
import type { Metadata } from 'next';
import { API_V1_URL } from '@/lib/api-client';
import { filtraNoticias } from '@/lib/idioma';
import type { NewsItem } from '@/types';
import NoticiasClient from '@/app/noticias/NoticiasClient';

export const revalidate = 600;

export const metadata: Metadata = {
  title: 'AI & Tech news | Iván In Tech',
  description:
    'Curated daily selection of artificial intelligence and technology news in English: models, research, hardware and business, each linking to the original source.',
  alternates: {
    canonical: 'https://ivanintech.com/en/noticias',
    languages: {
      es: 'https://ivanintech.com/noticias',
      en: 'https://ivanintech.com/en/noticias',
      'x-default': 'https://ivanintech.com/noticias',
    },
    types: { 'application/rss+xml': 'https://ivanintech.com/feed.xml' },
  },
  openGraph: {
    title: 'AI & Tech news | Iván In Tech',
    description:
      'Curated selection of AI and technology news, each linking to the original source.',
    url: 'https://ivanintech.com/en/noticias',
    siteName: 'Iván In Tech',
    type: 'website',
    locale: 'en_GB',
  },
};

async function getNews(): Promise<NewsItem[]> {
  try {
    const res = await fetch(`${API_V1_URL}/news?limit=300`, {
      next: { revalidate: 600 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    // /news devuelve un array plano; /blog en cambio envuelve en { items }.
    // Se piden 300 porque despues hay que quedarse con las inglesas.
    return Array.isArray(data) ? data : (data.items ?? []);
  } catch {
    return [];
  }
}

export default async function NoticiasEnPage() {
  const todas = await getNews();
  const enIngles = filtraNoticias(todas, 'en');
  return <NoticiasClient initialNews={enIngles} idioma="en" agrupacion="archivo" />;
}
