'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Project } from '@/types';
import { ProjectCard } from '@/components/project-card';
import { ProjectCardSkeleton } from '@/components/project-card-skeleton';
import { SeccionImmersia } from '@/components/seccion-immersia';
import { API_V1_URL } from '@/lib/api-client';
import { useAuth } from '@/context/AuthContext';

// Repos de ejercicios de lenguajes (C, C++, Java, Python, Unix). No son
// proyectos: son carpetas de apuntes y no aportan nada a quien mira el
// portfolio. La lista es explicita y no por patron, para que un proyecto nuevo
// con nombre parecido no desaparezca sin querer. El borrado real en la base de
// datos queda pendiente; esto solo los saca de la vista.
const PROYECTOS_OCULTOS = new Set([
  'C_Proyects',
  'Cplusplus_Proyects',
  'Java_Proyects',
  'Python_Projects',
  'Unix_Proyects',
]);

// Orden por interes real para quien contrata, no por fecha. Primero lo que
// demuestra ingenieria (producto en produccion, plataforma AutoML, ML con
// metricas), y al final lo que esta a medias. Se define aqui porque el modelo
// todavia no tiene un campo de orden y el flag is_featured no distingue entre
// "destacado" y "destacado porque tiene video".
const PRIORIDAD: Record<string, number> = {
  ivanintech: 1,
  'nocode-automl': 2,
  'semantic-book-recommender': 3,
  'stroke-predictor': 4,
  'game-shooter-tanks-turn': 5,
  'game-covid-survival': 6,
  'pizza-evaluator-app': 7,
  'my-kcal-app': 8,
};

function prioridadProyecto(titulo: string): number {
  const clave = titulo.toLowerCase().replace(/\s*\(.*?\)\s*/g, '').replace(/\s+/g, '-').trim();
  return PRIORIDAD[clave] ?? 50;
}

async function getProjectsApi(): Promise<Project[]> {
  let res: Response | undefined;
  try {
    res = await fetch(`${API_V1_URL}/projects/`, {
      next: { revalidate: 3600 }
    });
    if (!res.ok) {
      throw new Error(`Error ${res.status}: no se pudieron obtener los proyectos (${res.statusText})`);
    }
    return await res.json();
  } catch (error: unknown) {
    console.error("Detalle del error en getProjectsApi:", error);
    if (error instanceof Error && !/fetch/i.test(error.message)) {
      throw new Error(`No se pudo cargar el portafolio: ${error.message}`);
    }
    // "Failed to fetch" es el mensaje crudo del navegador cuando falla la red
    // o el CORS: en inglés y sin decirle nada útil al visitante.
    throw new Error('No se pudo cargar el portafolio. Comprueba tu conexión e inténtalo de nuevo.');
  }
}

function PortfolioGrid({ isSuperuser }: { isSuperuser: boolean }) {
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { token } = useAuth();

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getProjectsApi();
      setAllProjects(data);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Error desconocido al cargar los proyectos.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleToggleFeatured = async (projectId: string) => {
    if (!token) {
      console.error("No hay token de autenticación para alternar el estado destacado.");
      setError("Acción no permitida. Debes iniciar sesión.");
      return;
    }
    try {
      const res = await fetch(`${API_V1_URL}/projects/${projectId}/toggle-featured/`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ detail: 'Error al cambiar el estado destacado' }));
        throw new Error(errorData.detail || `Error ${res.status}`);
      }
      await fetchProjects();
    } catch (err: unknown) {
      console.error("Error al alternar el estado destacado:", err);
      if (err instanceof Error) {
        alert(`Error al cambiar el estado: ${err.message}`);
      } else {
        alert('Error desconocido al cambiar el estado destacado.');
      }
    }
  };

  if (isLoading) {
    return <PortfolioSkeletonFallback />;
  }

  if (error) {
    return <p className="text-center text-red-500">Error: {error}</p>;
  }

  // Se quitan los repos de apuntes y se ordena por interes, no por el orden en
  // que los devuelve la API.
  const visibles = allProjects
    .filter((p) => !PROYECTOS_OCULTOS.has((p.title ?? '').trim()))
    .sort((a, b) => prioridadProyecto(a.title) - prioridadProyecto(b.title));

  const featuredProjects = visibles.filter(p => p.videoUrl || p.is_featured);
  const moreProjects = visibles.filter(p => !p.videoUrl && !p.is_featured);

  if (visibles.length === 0) {
     return <p className="text-center text-muted-foreground">No hay proyectos disponibles en este momento.</p>;
  }

  return (
    <div className="space-y-14">
      {/* Primero la experiencia en empresa: es lo que sostiene el seniority. */}
      <SeccionImmersia />

      {featuredProjects.length > 0 && (
        <section>
          <h2 className="text-2xl font-semibold mb-2">Proyectos propios</h2>
          <p className="mb-6 text-sm text-muted-foreground">
            Construidos fuera del trabajo, de la idea al despliegue.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} onToggleFeatured={handleToggleFeatured} isSuperuser={isSuperuser} />
            ))}
          </div>
        </section>
      )}

      {moreProjects.length > 0 && (
        <section>
          <h2 className="text-2xl font-semibold mb-6">Otros proyectos</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {moreProjects.map((project) => (
              <ProjectCard key={project.id} project={project} onToggleFeatured={handleToggleFeatured} isSuperuser={isSuperuser} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function PortfolioSkeletonFallback() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {[...Array(6)].map((_, index) => (
        <ProjectCardSkeleton key={index} />
      ))}
    </div>
  );
}

export default function PortfolioPage() {
  const { user, isLoading: authLoading } = useAuth();

  if (authLoading) {
    // Comprobando la sesión antes de decidir si mostrar controles de superusuario.
    return <div className="container mx-auto px-4 py-16 text-center">Comprobando sesión...</div>;
  }

  return (
    <div className="container mx-auto px-4 py-16">
      <header className="text-center mb-12">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl md:text-6xl">
          Portafolio de Proyectos
        </h1>
        <p className="mt-3 max-w-2xl mx-auto text-lg text-gray-500 dark:text-gray-400 sm:mt-4">
          Cinco años de AI/ML en IMMERSIA, del prototipo a producción, y lo que he
          construido por mi cuenta. Quince despliegues en empresa, este sitio con su
          backend propio de ~9.000 líneas y los pipelines de IA que corren por céntimos.
        </p>
      </header>
      <PortfolioGrid isSuperuser={user?.is_superuser || false} />
    </div>
  );
}
