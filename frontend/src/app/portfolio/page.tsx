import type { Metadata } from 'next';
import { getProjectsApi } from '@/lib/projects';
import { PortfolioClient } from './PortfolioClient';
import { LanguageSwitch } from '@/components/layout/language-switch';
import type { Project } from '@/types';

// El servidor pinta las tarjetas y las cachea una hora. El fetch de dentro lleva
// su propio revalidate: los dos tienen que cuadrar (ver skill).
export const revalidate = 3600;

// Espanol canonico; /en/portfolio es su espejo. El hreflang le dice a Google que
// son la misma pagina en dos idiomas, no contenido duplicado.
export const metadata: Metadata = {
  alternates: {
    canonical: 'https://ivanintech.com/portfolio',
    languages: {
      es: 'https://ivanintech.com/portfolio',
      en: 'https://ivanintech.com/en/portfolio',
      'x-default': 'https://ivanintech.com/portfolio',
    },
  },
};

/**
 * Portfolio en servidor: las tarjetas llegan ya pintadas en el HTML.
 *
 * Antes la pagina entera era cliente y pedia los proyectos en un useEffect. El
 * HTML salia con 26 KB y la pagina vacia; el contenido aparecia un momento
 * despues. Eso se nota como un salto, y un salto se percibe peor que tardar:
 * el visitante ve el esqueleto y luego todo cambia de sitio.
 */
export default async function PortfolioPage() {
  let proyectos: Project[] = [];
  try {
    proyectos = await getProjectsApi();
  } catch (error) {
    // Si el backend no responde se sirve la pagina igual y el cliente reintenta
    // desde el navegador: mejor recuperable que un 500.
    console.error('[portfolio] sin datos del backend:', error);
  }

  return (
    <div className="container mx-auto px-4 py-16">
      <header className="mb-10 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Proyectos
          </h1>
          <p className="mt-2 max-w-2xl text-base text-muted-foreground">
            Gemelos digitales que desplegué en empresa e IA aplicada que he construido por mi
            cuenta. De cada uno cuento lo que hice.
          </p>
        </div>
        <LanguageSwitch actual="es" rutaEs="/portfolio" rutaEn="/en/portfolio" />
      </header>
      <PortfolioClient initialProjects={proyectos} />
    </div>
  );
}
