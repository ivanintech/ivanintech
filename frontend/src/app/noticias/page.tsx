// /noticias — capa de servidor.
//
// Aqui se piden las noticias y se pasan ya resueltas al componente cliente.
// El render inicial de un componente 'use client' SI ocurre en el servidor: lo
// que dejaba el HTML vacio era pedir los datos dentro de un useEffect, que solo
// corre en el navegador. Ahora el HTML del servidor lleva las tarjetas dentro y
// los buscadores ven contenido real.
import type { Metadata } from 'next';
import { API_V1_URL } from '@/lib/api-client';
import { filtraNoticias } from '@/lib/idioma';
import type { NewsItem } from '@/types';
import NoticiasClient from './NoticiasClient';

// 10 minutos: suficiente para que las noticias recien publicadas aparezcan sin
// castigar la API en cada visita.
export const revalidate = 600;

export const metadata: Metadata = {
  title: 'Actualidad en IA & Tech | Iván In Tech',
  description:
    'Noticias de inteligencia artificial y tecnología seleccionadas y analizadas: modelos, investigación, hardware y empresa, con enlace a la fuente original.',
  alternates: {
    canonical: 'https://ivanintech.com/noticias',
    languages: {
      es: 'https://ivanintech.com/noticias',
      en: 'https://ivanintech.com/en/noticias',
      'x-default': 'https://ivanintech.com/noticias',
    },
    types: { 'application/rss+xml': 'https://ivanintech.com/feed.xml' },
  },
  openGraph: {
    title: 'Actualidad en IA & Tech | Iván In Tech',
    description:
      'Noticias de IA y tecnología seleccionadas y analizadas con enlace a la fuente original.',
    url: 'https://ivanintech.com/noticias',
    siteName: 'Iván In Tech',
    type: 'website',
  },
};

async function getNews(): Promise<NewsItem[]> {
  try {
    const res = await fetch(`${API_V1_URL}/news?limit=100`, {
      next: { revalidate: 600 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    // /news devuelve un array plano; /blog en cambio envuelve en { items }
    return Array.isArray(data) ? data : (data.items ?? []);
  } catch {
    // Si la API no responde, la pagina sigue existiendo y el cliente reintenta
    return [];
  }
}

export default async function NoticiasPage() {
  const todas = await getNews();
  // Solo las escritas en espanol y fuera de los temas vetados: las inglesas
  // viven en /en/noticias y no deben aparecer en un sitio que se declara es-ES.
  const news = filtraNoticias(todas, 'es');
  return <NoticiasClient initialNews={news} />;
}
