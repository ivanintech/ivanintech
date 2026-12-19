// Projects en ingles: /en/portfolio
//
// Espejo de /portfolio. Misma logica y mismos componentes (PortfolioClient,
// ProjectCard, SeccionImmersia): aqui solo cambian el texto de la cabecera y
// los metadatos. El espanol sigue siendo la version canonica.
import type { Metadata } from 'next';
import { getProjectsApi } from '@/lib/projects';
import { PortfolioClient } from '@/app/portfolio/PortfolioClient';
import { LanguageSwitch } from '@/components/layout/language-switch';
import type { Project } from '@/types';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Projects',
  description:
    'Digital twins I shipped in industry and applied AI I have built on my own. For each one I explain what I actually did.',
  alternates: {
    canonical: 'https://ivanintech.com/en/portfolio',
    languages: {
      es: 'https://ivanintech.com/portfolio',
      en: 'https://ivanintech.com/en/portfolio',
      'x-default': 'https://ivanintech.com/portfolio',
    },
  },
  openGraph: {
    title: 'Projects | Iván In Tech',
    description:
      'Digital twins shipped in industry and applied AI built on my own, project by project.',
    url: 'https://ivanintech.com/en/portfolio',
    siteName: 'Iván In Tech',
    type: 'website',
    locale: 'en_GB',
  },
};

export default async function PortfolioPageEn() {
  let projects: Project[] = [];
  try {
    projects = await getProjectsApi();
  } catch (error) {
    // Igual que en espanol: si el backend no responde, la pagina se sirve y el
    // cliente reintenta. Mejor recuperable que un 500.
    console.error('[en/portfolio] backend unavailable:', error);
  }

  return (
    <div className="container mx-auto px-4 py-16">
      {/* Mantiene el atributo lang coherente con el contenido, igual que /en. */}
      <script
        dangerouslySetInnerHTML={{ __html: "document.documentElement.lang='en'" }}
      />
      <header className="mb-10 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Projects
          </h1>
          <p className="mt-2 max-w-2xl text-base text-muted-foreground">
            Digital twins I shipped at work and applied AI I have built on my own. For each
            one, what I actually did.
          </p>
        </div>
        <LanguageSwitch actual="en" rutaEs="/portfolio" rutaEn="/en/portfolio" />
      </header>
      <PortfolioClient initialProjects={projects} idioma="en" />
    </div>
  );
}
