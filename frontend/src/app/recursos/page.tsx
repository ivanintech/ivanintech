// /recursos — capa de servidor.
//
// Igual que /noticias: el render inicial de un componente 'use client' SI ocurre
// en el servidor. Lo que dejaba la pagina vacia para Google era pedir los datos
// en un useEffect. Aqui se piden antes de renderizar y se pasan ya resueltos.
import type { Metadata } from 'next';
import { API_V1_URL } from '@/lib/api-client';
import type { ResourceLink } from '@/types';
import RecursosClient from './RecursosClient';

export const revalidate = 900;

export const metadata: Metadata = {
  title: 'Recursos de IA y desarrollo | Iván In Tech',
  description:
    'Colección curada de herramientas, artículos y vídeos de inteligencia artificial, desarrollo web y datos, con enlace directo a cada recurso.',
  alternates: { canonical: 'https://ivanintech.com/recursos' },
  openGraph: {
    title: 'Recursos de IA y desarrollo | Iván In Tech',
    description: 'Herramientas, artículos y vídeos de IA y desarrollo, curados uno a uno.',
    url: 'https://ivanintech.com/recursos',
    siteName: 'Iván In Tech',
    type: 'website',
  },
};

/** Marca los recursos de los ultimos 7 dias, igual que hacia el cliente. */
function marcarNuevos(resources: ResourceLink[]): ResourceLink[] {
  const sieteDias = new Date();
  sieteDias.setDate(sieteDias.getDate() - 7);
  return resources.map((r) => ({
    ...r,
    is_new: r.created_at ? new Date(r.created_at) > sieteDias : false,
  }));
}

async function getRecursos(): Promise<ResourceLink[]> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    let res: Response;
    try {
      res = await fetch(`${API_V1_URL}/resource-links/`, {
        next: { revalidate: 900 },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }
    if (!res.ok) return [];
    const data = await res.json();
    // El endpoint puede devolver un array o { items }
    const lista: ResourceLink[] = Array.isArray(data) ? data : (data.items ?? []);
    return marcarNuevos(lista);
  } catch (error) {
    // La pagina debe seguir existiendo aunque la API no responda.
    console.error('getRecursos degradado:', (error as Error)?.message);
    return [];
  }
}

export default async function RecursosPage() {
  const recursos = await getRecursos();
  return <RecursosClient initialResources={recursos} />;
}
