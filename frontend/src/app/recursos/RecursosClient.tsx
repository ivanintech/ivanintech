'use client';

// Parte interactiva de /recursos: filtros por tipo, votos, fijado y formulario
// de admin. Los recursos llegan ya resueltos desde el servidor
// (initialResources), asi que el HTML que recibe un buscador contiene la lista.
// Antes se pedian en un useEffect y la pagina servia 26 KB con el texto
// "Cargando recursos..." y cero enlaces: invisible para Google.
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { ResourceLink } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import ResourceSection from '@/components/recursos/ResourceSection';
import ResourceForm from '@/components/recursos/ResourceForm';
import ResourceTypeNav, { normalizaTipo, ordenaTipos, type TipoRecurso } from '@/components/recursos/ResourceTypeNav';
import { getResourceLinks, pinResource, unpinResource, likeResource, dislikeResource } from '@/lib/api-client';

interface Props {
  initialResources: ResourceLink[];
}

const RecursosClient: React.FC<Props> = ({ initialResources }) => {
  const [resources, setResources] = useState<ResourceLink[]>(initialResources);
  // Sin datos del servidor no hay nada que pintar y si hay que avisar.
  const [isLoading, setIsLoading] = useState(initialResources.length === 0);
  const [filtro, setFiltro] = useState<string | null>(null);
  const { user, token } = useAuth();
  const isAdmin = user?.is_superuser ?? false;
  const isLoggedIn = !!token;

  const fetchResources = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedResources = await getResourceLinks();
      // Calcular la propiedad 'is_new' en el cliente
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const processedResources = fetchedResources.map(res => ({
        ...res,
        is_new: new Date(res.created_at) > sevenDaysAgo,
      }));

      setResources(processedResources);
    } catch (error) {
      console.error('Error fetching resources:', error);
      toast.error('No se pudieron cargar los recursos.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Con datos del servidor no repetimos la peticion al montar.
    if (initialResources.length === 0) fetchResources();
  }, [fetchResources, initialResources.length]);

  const handleResourceAdded = (newResource: ResourceLink) => {
    fetchResources(); // Recargamos todo para re-ordenar
    toast.success(`Recurso "${newResource.title}" añadido con éxito.`);
  };

  const handleTogglePin = async (resourceId: string, currentPinStatus: boolean) => {
    if (!token) return;
    try {
      const action = currentPinStatus ? unpinResource : pinResource;
      await action(token, resourceId);
      // Recargamos todo para que el backend re-ordene correctamente
      fetchResources();
      toast.success(`Recurso ${currentPinStatus ? 'desfijado' : 'fijado'}.`);
    } catch (error) {
      console.error('Error pinning resource:', error);
      toast.error('Error al cambiar el estado de fijado.');
    }
  };

  const handleVote = async (resourceId: string, voteType: 'like' | 'dislike') => {
    if (!token) {
      toast.error("Debes iniciar sesión para votar.");
      return;
    }

    // Actualización optimista
    setResources(prev =>
      prev.map(r => {
        if (r.id === resourceId) {
          const newLikes = voteType === 'like' ? (r.likes || 0) + 1 : r.likes;
          const newDislikes = voteType === 'dislike' ? (r.dislikes || 0) + 1 : r.dislikes;
          return { ...r, likes: newLikes, dislikes: newDislikes };
        }
        return r;
      })
    );

    try {
      const action = voteType === 'like' ? likeResource : dislikeResource;
      const { message } = await action(token, resourceId);

      toast.info(message);
      // El backend ahora reordena y puede borrar, así que lo más seguro es recargar.
      await fetchResources();

    } catch (error) {
      const errorMessage = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Error al registrar el voto.';
      toast.error(errorMessage);
      fetchResources();
    }
  };


  const groupedResources = useMemo(() => {
    if (resources.length === 0) return {} as Record<string, ResourceLink[]>;
    return resources.reduce((acc, resource) => {
      const type = normalizaTipo(resource.resource_type);
      if (!acc[type]) {
        acc[type] = [];
      }
      acc[type].push(resource);
      return acc;
    }, {} as Record<string, ResourceLink[]>);
  }, [resources]);

  // Barra de tipos: cuántos hay de cada uno, en orden fijo. Sin esto, con 50
  // recursos repartidos en 7 secciones, no hay forma de ver qué hay dentro
  // sin bajar hasta el final de la página.
  const tipos = useMemo<TipoRecurso[]>(
    () => ordenaTipos(
      Object.entries(groupedResources).map(([label, links]) => ({ label, count: links.length }))
    ),
    [groupedResources]
  );

  const visibles = useMemo(() => {
    if (!filtro) return Object.entries(groupedResources);
    return Object.entries(groupedResources).filter(([label]) => label === filtro);
  }, [groupedResources, filtro]);

  return (
    <div className="container mx-auto px-4 py-8">
      <header className="text-center mb-12">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl md:text-6xl">
          Centro de Recursos
        </h1>
        <p className="mt-3 max-w-2xl mx-auto text-lg text-gray-500 dark:text-gray-400 sm:mt-4">
          Una colección de herramientas, artículos y vídeos curada por la comunidad.
        </p>
      </header>

      {isLoggedIn && (
        <div className="mb-12">
          <ResourceForm onResourceAdded={handleResourceAdded} />
        </div>
      )}

      <main>
        {isLoading ? (
          <div className="text-center">
            <p className="text-lg text-gray-500 dark:text-gray-400">Cargando recursos...</p>
          </div>
        ) : (
          Object.keys(groupedResources).length > 0 ? (
            <>
              <ResourceTypeNav
                tipos={tipos}
                total={resources.length}
                activo={filtro}
                onChange={(t) => {
                  setFiltro(t);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
              {visibles.map(([type, links]) => (
                <ResourceSection
                    key={type}
                    title={type}
                    resources={links}
                    initialCount={filtro ? links.length : 8}
                    isAdmin={isAdmin}
                    isLoggedIn={isLoggedIn}
                    onTogglePin={handleTogglePin}
                    onVote={handleVote}
                />
              ))}
            </>
          ) : (
            <div className="text-center py-16">
                 <p className="text-xl text-gray-600 dark:text-gray-400">No hay recursos disponibles en este momento.</p>
                 <p className="text-md text-gray-500 dark:text-gray-500 mt-2">¡Sé el primero en añadir uno!</p>
            </div>
          )
        )}
      </main>
    </div>
  );
};

export default RecursosClient;
