'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Project } from '@/types';
import { ProjectCard } from '@/components/project-card';
import { ProjectCardSkeleton } from '@/components/project-card-skeleton';
import { SeccionImmersia } from '@/components/seccion-immersia';
import { API_V1_URL } from '@/lib/api-client';
import { useAuth } from '@/context/AuthContext';
import { getProjectsApi, ordenarProyectos } from '@/lib/projects';

type Idioma = 'es' | 'en';

/** Copia de la parte cliente. El espanol es el valor por defecto: /portfolio no cambia. */
const TEXTOS = {
  es: {
    propios: 'Proyectos propios',
    propiosSub: 'De la idea al despliegue, fuera del trabajo.',
    otros: 'Otros proyectos',
    vacio: 'No hay proyectos disponibles en este momento.',
    errorDesconocido: 'Error desconocido al cargar los proyectos.',
    sesion: 'Acción no permitida. Debes iniciar sesión.',
    destacado: 'Error al cambiar el estado destacado',
    destacadoPrefijo: 'Error al cambiar el estado: ',
    desconocido: 'desconocido',
  },
  en: {
    propios: 'My own projects',
    propiosSub: 'From idea to deployment, outside of work.',
    otros: 'Other projects',
    vacio: 'No projects available right now.',
    errorDesconocido: 'Unknown error while loading projects.',
    sesion: 'Not allowed. You need to sign in.',
    destacado: 'Could not change the featured state',
    destacadoPrefijo: 'Could not change the featured state: ',
    desconocido: 'unknown',
  },
} as const;

interface Props {
  /** Proyectos ya renderizados por el servidor. Si llegan, no hay esqueleto. */
  initialProjects: Project[];
  /** Idioma de los textos de la interfaz. Por defecto, espanol. */
  idioma?: Idioma;
}

/**
 * Parte cliente del portfolio: solo lo que necesita sesion.
 *
 * El listado llega desde el servidor, asi que el HTML ya trae las tarjetas y no
 * aparece el esqueleto de carga al entrar. Antes esto pedia los datos en un
 * useEffect desde el navegador: el HTML pesaba 26 KB con la pagina vacia y el
 * contenido entraba con retraso, que es peor que cargar lento porque la pagina
 * "salta" delante del visitante.
 *
 * Aqui queda useAuth (para el boton de destacar) y el reintento por si el
 * servidor vino sin datos (backend caido durante el build o la revalidacion).
 *
 * Se reutiliza tal cual en /en/portfolio: `idioma` solo cambia las etiquetas,
 * no la logica ni los estilos.
 */
export function PortfolioClient({ initialProjects, idioma = 'es' }: Props) {
  const t = TEXTOS[idioma];
  const [allProjects, setAllProjects] = useState<Project[]>(initialProjects);
  const [isLoading, setIsLoading] = useState(initialProjects.length === 0);
  const [error, setError] = useState<string | null>(null);
  const { token, user } = useAuth();
  const isSuperuser = user?.is_superuser || false;

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setAllProjects(await getProjectsApi());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : TEXTOS[idioma].errorDesconocido);
    } finally {
      setIsLoading(false);
    }
  }, [idioma]);

  // Solo si el servidor no trajo nada: si trajo, no se pide otra vez.
  useEffect(() => {
    if (initialProjects.length === 0) fetchProjects();
  }, [initialProjects.length, fetchProjects]);

  const handleToggleFeatured = async (projectId: string) => {
    if (!token) {
      setError(t.sesion);
      return;
    }
    try {
      const res = await fetch(`${API_V1_URL}/projects/${projectId}/toggle-featured/`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const errorData = await res
          .json()
          .catch(() => ({ detail: t.destacado }));
        throw new Error(errorData.detail || `Error ${res.status}`);
      }
      await fetchProjects();
    } catch (err: unknown) {
      console.error('Error al alternar el estado destacado:', err);
      alert(
        `${t.destacadoPrefijo}${err instanceof Error ? err.message : t.desconocido}`,
      );
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {[...Array(6)].map((_, i) => (
          <ProjectCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error) {
    return <p className="text-center text-red-500">Error: {error}</p>;
  }

  const { total, propios, otros } = ordenarProyectos(allProjects);

  if (total === 0) {
    return <p className="text-center text-muted-foreground">{t.vacio}</p>;
  }

  return (
    <div className="space-y-12">
      {/* Los proyectos propios van primero: son lo que se puede tocar y probar.
          Antes la seccion de empresa ocupaba tres pantallas y los dejaba fuera
          de la vista. */}
      {propios.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold md:text-2xl">{t.propios}</h2>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">{t.propiosSub}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {propios.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onToggleFeatured={handleToggleFeatured}
                isSuperuser={isSuperuser}
                idioma={idioma}
              />
            ))}
          </div>
        </section>
      )}

      <SeccionImmersia idioma={idioma} />

      {otros.length > 0 && (
        <section>
          <h2 className="text-2xl font-semibold mb-6">{t.otros}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {otros.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onToggleFeatured={handleToggleFeatured}
                isSuperuser={isSuperuser}
                idioma={idioma}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}