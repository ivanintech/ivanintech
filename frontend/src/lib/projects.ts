import type { Project } from '@/types';
import { API_V1_URL } from '@/lib/api-client';

// Repos de ejercicios de lenguajes (C, C++, Java, Python, Unix). No son
// proyectos: son carpetas de apuntes y no aportan nada a quien mira el
// portfolio. La lista es explicita y no por patron, para que un proyecto nuevo
// con nombre parecido no desaparezca sin querer. El borrado real en la base de
// datos queda pendiente; esto solo los saca de la vista.
export const PROYECTOS_OCULTOS = new Set([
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

export function prioridadProyecto(titulo: string): number {
  const clave = titulo
    .toLowerCase()
    .replace(/\s*\(.*?\)\s*/g, '')
    .replace(/\s+/g, '-')
    .trim();
  return PRIORIDAD[clave] ?? 50;
}

/**
 * Trae los proyectos desde la API. Se cachea una hora.
 *
 * El `revalidate` va EN EL FETCH, no solo en la pagina: con `cache: 'no-store'`
 * la ruta entera se marca como dinamica y el revalidate de arriba no hace nada
 * (paso con /blog, ver la skill).
 */
export async function getProjectsApi(): Promise<Project[]> {
  let res: Response | undefined;
  try {
    res = await fetch(`${API_V1_URL}/projects/`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) {
      throw new Error(
        `Error ${res.status}: no se pudieron obtener los proyectos (${res.statusText})`,
      );
    }
    return await res.json();
  } catch (error: unknown) {
    console.error('Detalle del error en getProjectsApi:', error);
    if (error instanceof Error && !/fetch/i.test(error.message)) {
      throw new Error(`No se pudo cargar el portafolio: ${error.message}`);
    }
    // "Failed to fetch" es el mensaje crudo del navegador cuando falla la red
    // o el CORS: en ingles y sin decirle nada util al visitante.
    throw new Error(
      'No se pudo cargar el portafolio. Comprueba tu conexión e inténtalo de nuevo.',
    );
  }
}

/** Quita los repos de apuntes y reparte en propios / otros, ya ordenados. */
export function ordenarProyectos(projects: Project[]) {
  const visibles = projects
    .filter((p) => !PROYECTOS_OCULTOS.has((p.title ?? '').trim()))
    .sort((a, b) => prioridadProyecto(a.title) - prioridadProyecto(b.title));

  return {
    total: visibles.length,
    propios: visibles.filter((p) => p.videoUrl || p.is_featured),
    otros: visibles.filter((p) => !p.videoUrl && !p.is_featured),
  };
}
