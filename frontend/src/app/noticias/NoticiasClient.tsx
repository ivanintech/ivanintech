'use client';

// Parte interactiva de /noticias: filtros por sector, modal de admin y
// recarga. Los datos llegan ya resueltos desde el servidor (initialNews), de
// modo que el HTML que recibe un buscador trae las tarjetas dentro. Antes se
// pedian en un useEffect y el HTML salia vacio: 100 noticias invisibles.
import { useState, useMemo } from 'react';
import type { NewsItem, NewsItemCreate } from '@/types';
import { API_V1_URL } from '@/lib/api-client';
import { NewsCard } from '@/components/content/NewsCard';
import { Button } from "@/components/ui/button";
import { useAuth } from '@/context/AuthContext';
import { PlusCircle } from 'lucide-react';
import { AddNewsModal } from '@/components/admin/AddNewsModal';
import { toast } from 'sonner';

// Deriva los sectores mas frecuentes para los botones de filtro.
const getTopSectorsFromNews = (news: NewsItem[], limit: number = 10): string[] => {
  if (!news || news.length === 0) return [];
  const sectorCounts = new Map<string, number>();
  news.forEach(item => {
    if (item.sectors && Array.isArray(item.sectors)) {
      item.sectors.forEach(sector => {
        sectorCounts.set(sector, (sectorCounts.get(sector) || 0) + 1);
      });
    }
  });
  return Array.from(sectorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(entry => entry[0]);
};

interface Props {
  initialNews: NewsItem[];
}

export default function NoticiasClient({ initialNews }: Props) {
  const { user, token } = useAuth();
  const [allNewsData, setAllNewsData] = useState<NewsItem[]>(initialNews);
  const [topSectors, setTopSectors] = useState<string[]>(() => getTopSectorsFromNews(initialNews));
  // Sin datos del servidor no hay nada que pintar: mostramos el aviso de carga.
  const [isLoading, setIsLoading] = useState(initialNews.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [selectedSector, setSelectedSector] = useState<string | null>(null);
  const [showAddNewsModal, setShowAddNewsModal] = useState(false);

  const loadNews = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_V1_URL}/news?limit=100`);
      if (!response.ok) throw new Error(`API Error ${response.status}`);
      const data: NewsItem[] = await response.json();
      setAllNewsData(data);
      setTopSectors(getTopSectorsFromNews(data));
    } catch (err) {
      console.error("[NoticiasClient] Error fetching news:", err);
      setError("No se pudieron cargar las noticias.");
      setAllNewsData([]);
      setTopSectors([]);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredBySectorNews = useMemo(() => {
    if (!selectedSector) return allNewsData;
    return allNewsData.filter(item =>
      item.sectors && Array.isArray(item.sectors) && item.sectors.includes(selectedSector)
    );
  }, [allNewsData, selectedSector]);

  const sortedNewsWithDates = useMemo(() => {
    return filteredBySectorNews.map(item => {
      let dateObject: Date | null = null;
      try {
        dateObject = new Date(item.publishedAt);
      } catch (e) {
        console.error('[NoticiasClient] Error convirtiendo fecha:', item.id, e);
      }
      return {
        ...item,
        publishedDateObject: dateObject instanceof Date && !isNaN(dateObject.getTime()) ? dateObject : null,
      };
    })
    .filter(item => item.publishedDateObject !== null)
    .sort((a, b) => {
      const dateDiff = (b.publishedDateObject as Date).getTime() - (a.publishedDateObject as Date).getTime();
      if (dateDiff !== 0) return dateDiff;
      return (b.relevance_rating ?? 0) - (a.relevance_rating ?? 0);
    });
  }, [filteredBySectorNews]);

  const groupedNews = useMemo(() => {
    const now = new Date();
    const MS_PER_DAY = 24 * 60 * 60 * 1000;
    const ultimas: typeof sortedNewsWithDates = [];
    const semana: typeof sortedNewsWithDates = [];
    const mes: typeof sortedNewsWithDates = [];

    sortedNewsWithDates.forEach(item => {
      if (!item.publishedDateObject) return;
      const diffDays = Math.floor((now.getTime() - item.publishedDateObject.getTime()) / MS_PER_DAY);
      if (diffDays <= 2) ultimas.push(item);
      else if (diffDays <= 6) semana.push(item);
      else if (diffDays <= 29) mes.push(item);
    });

    return { ultimasNoticias: ultimas, noticiasSemana: semana, masNoticias: mes };
  }, [sortedNewsWithDates]);

  const renderNewsSection = (title: string, news: (NewsItem & { publishedDateObject: Date | null })[]) => {
    if (news.length === 0) return null;
    return (
      <section key={title} className="mb-12">
        <h2 className="text-3xl font-bold mb-6 text-foreground">{title}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-auto">
          {news.map((item) => (
            <NewsCard key={item.id} item={item} className="h-full" />
          ))}
        </div>
      </section>
    );
  };

  const handleOpenAddNewsModal = () => setShowAddNewsModal(true);
  const handleCloseAddNewsModal = () => setShowAddNewsModal(false);

  const handleConfirmAddNews = async (newsData: NewsItemCreate) => {
    if (!token) {
      toast.error("No estás autenticado.");
      return;
    }
    try {
      const response = await fetch(`${API_V1_URL}/news/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(newsData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("Error al crear la noticia (respuesta no ok):", errorData);
        toast.error(`Error al crear noticia: ${errorData.detail || 'Error desconocido'}`);
        return;
      }

      toast.success("¡Noticia creada con éxito!");
      loadNews();
      handleCloseAddNewsModal();
    } catch (err) {
      console.error("Error al crear la noticia (catch):", err);
      toast.error(`Error al crear noticia: ${err instanceof Error ? err.message : 'Error de red o desconocido'}`);
    }
  };

  const hasNewsToDisplay =
    groupedNews.ultimasNoticias.length > 0 ||
    groupedNews.noticiasSemana.length > 0 ||
    groupedNews.masNoticias.length > 0;

  return (
    <>
      <section className="bg-muted dark:bg-card border-b border-border py-20 md:py-28">
        <div className="container mx-auto text-center">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-primary mb-4">
            Actualidad en IA &amp; Tech
          </h1>
          <p className="text-lg md:text-xl mt-4 mb-8 text-muted-foreground max-w-3xl mx-auto">
            Un feed de noticias seleccionadas y analizadas con IA para mantenerte al día con los avances más importantes del sector.
          </p>
          {user?.is_superuser && (
            <Button onClick={handleOpenAddNewsModal} size="lg">
              <PlusCircle className="mr-2 h-5 w-5" />
              Añadir Noticia
            </Button>
          )}
        </div>
      </section>

      <div className="container mx-auto px-4 py-12">
        {user?.is_superuser && (
          <AddNewsModal
            isOpen={showAddNewsModal}
            onClose={handleCloseAddNewsModal}
            onAddNews={handleConfirmAddNews}
            defaultSectors={topSectors}
          />
        )}

        <div className="mb-12 flex flex-wrap items-center justify-center gap-2">
          <Button
            variant={selectedSector === null ? "default" : "outline"}
            onClick={() => setSelectedSector(null)}
            className="rounded-full"
          >
            Todas
          </Button>
          {topSectors.map((sector) => (
            <Button
              key={sector}
              variant={selectedSector === sector ? "default" : "outline"}
              onClick={() => setSelectedSector(sector)}
              className="rounded-full"
            >
              {sector}
            </Button>
          ))}
        </div>

        {isLoading && (
          // Esqueletos en vez de un texto suelto: mantiene la retícula y evita
          // el salto de layout cuando llegan las noticias.
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true" aria-label="Cargando noticias">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card">
                <div className="aspect-video w-full animate-pulse bg-muted" />
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="h-3 w-20 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-full animate-pulse rounded bg-muted" />
                  <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
                  <div className="mt-auto h-3 w-24 animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        )}
        {error && <div className="text-center py-16 text-destructive">{error}</div>}

        {!isLoading && !error && (
          <>
            {renderNewsSection("Últimas Noticias", groupedNews.ultimasNoticias)}
            {renderNewsSection("Esta Semana", groupedNews.noticiasSemana)}
            {renderNewsSection("Este Mes", groupedNews.masNoticias)}

            {!hasNewsToDisplay && (
              <p className="text-center text-muted-foreground mt-12 text-lg">
                No hay noticias disponibles para {selectedSector ? `el sector "${selectedSector}"` : 'mostrar'}.
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}
