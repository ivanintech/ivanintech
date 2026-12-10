'use client';

// Parte interactiva de /noticias: filtros por sector, modal de admin y
// recarga. Los datos llegan ya resueltos desde el servidor (initialNews), de
// modo que el HTML que recibe un buscador trae las tarjetas dentro. Antes se
// pedian en un useEffect y el HTML salia vacio: 100 noticias invisibles.
//
// Sirve a las dos versiones del sitio. /noticias le pasa idioma 'es' y
// /en/noticias 'en'; los textos de interfaz y el filtro de noticias cambian con
// esa prop, para no duplicar 250 lineas de componente.
import { useState, useMemo } from 'react';
import type { NewsItem, NewsItemCreate } from '@/types';
import { API_V1_URL } from '@/lib/api-client';
import { filtraNoticias } from '@/lib/idioma';
import { NewsCard } from '@/components/content/NewsCard';
import { Button } from "@/components/ui/button";
import { useAuth } from '@/context/AuthContext';
import { PlusCircle } from 'lucide-react';
import { AddNewsModal } from '@/components/admin/AddNewsModal';
import { toast } from 'sonner';

/** Textos de interfaz en los dos idiomas del sitio. */
const TEXTOS = {
  es: {
    error: 'No se pudieron cargar las noticias.',
    titulo: 'Actualidad en IA & Tech',
    subtitulo:
      'Un feed de noticias seleccionadas y analizadas con IA para mantenerte al día con los avances más importantes del sector.',
    anadir: 'Añadir Noticia',
    todas: 'Todas',
    ultimas: 'Últimas Noticias',
    semana: 'Esta Semana',
    mes: 'Este Mes',
    cargando: 'Cargando noticias',
    vacioSector: (s: string | null) =>
      s ? `No hay noticias disponibles para el sector "${s}".` : 'No hay noticias disponibles.',
    noAuth: 'No estás autenticado.',
    creada: '¡Noticia creada con éxito!',
    errorCrear: (d: string) => `Error al crear noticia: ${d}`,
    agregar: 'Añadir Noticia',
  },
  en: {
    error: 'Could not load the news.',
    titulo: 'AI & Tech News',
    subtitulo:
      'A feed of news selected and analysed with AI to keep you up to date with the most important advances in the field.',
    anadir: 'Add news',
    todas: 'All',
    ultimas: 'Latest',
    semana: 'This week',
    mes: 'This month',
    cargando: 'Loading news',
    vacioSector: (s: string | null) =>
      s ? `No news available for the sector "${s}".` : 'No news available.',
    noAuth: 'You are not signed in.',
    creada: 'News item created.',
    errorCrear: (d: string) => `Could not create the news item: ${d}`,
    agregar: 'Add news',
  },
} as const;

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
  idioma?: 'es' | 'en';
  /**
   * 'reciente' agrupa por ultimas / semana / mes, que es lo correcto para un
   * feed vivo. 'archivo' lista todo por fecha, sin ventana temporal: las
   * noticias en ingles son legado de meses atras y con la agrupacion normal
   * no aparecia ninguna.
   */
  agrupacion?: 'reciente' | 'archivo';
}

export default function NoticiasClient({ initialNews, idioma = 'es', agrupacion = 'reciente' }: Props) {
  const t = TEXTOS[idioma];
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
      // Mismo filtro que el servidor: idioma y temas vetados.
      const listas = filtraNoticias(data, idioma);
      setAllNewsData(listas);
      setTopSectors(getTopSectorsFromNews(listas));
    } catch (err) {
      console.error("[NoticiasClient] Error fetching news:", err);
      setError(t.error);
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

    // Modo archivo: todo por fecha, sin descartar por antiguedad, con un tope
    // para no servir cientos de tarjetas en un solo HTML.
    if (agrupacion === 'archivo') {
      return {
        ultimasNoticias: sortedNewsWithDates.slice(0, 60),
        noticiasSemana: [],
        masNoticias: [],
      };
    }

    sortedNewsWithDates.forEach(item => {
      if (!item.publishedDateObject) return;
      const diffDays = Math.floor((now.getTime() - item.publishedDateObject.getTime()) / MS_PER_DAY);
      if (diffDays <= 2) ultimas.push(item);
      else if (diffDays <= 6) semana.push(item);
      else if (diffDays <= 29) mes.push(item);
    });

    return { ultimasNoticias: ultimas, noticiasSemana: semana, masNoticias: mes };
  }, [sortedNewsWithDates, agrupacion]);

  const renderNewsSection = (title: string, news: (NewsItem & { publishedDateObject: Date | null })[]) => {
    if (news.length === 0) return null;
    return (
      <section key={title} className="mb-12">
        <h2 className="text-3xl font-bold mb-6 text-foreground">{title}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-auto">
          {news.map((item) => (
            <NewsCard key={item.id} item={item} className="h-full" basePath={idioma === 'en' ? '/en/noticias' : '/noticias'} />
          ))}
        </div>
      </section>
    );
  };

  const handleOpenAddNewsModal = () => setShowAddNewsModal(true);
  const handleCloseAddNewsModal = () => setShowAddNewsModal(false);

  const handleConfirmAddNews = async (newsData: NewsItemCreate) => {
    if (!token) {
      toast.error(t.noAuth);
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
        toast.error(t.errorCrear(errorData.detail || 'desconocido'));
        return;
      }

      toast.success(t.creada);
      loadNews();
      handleCloseAddNewsModal();
    } catch (err) {
      console.error("Error al crear la noticia (catch):", err);
      toast.error(t.errorCrear(err instanceof Error ? err.message : 'red'));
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
            {t.titulo}
          </h1>
          <p className="text-lg md:text-xl mt-4 mb-8 text-muted-foreground max-w-3xl mx-auto">
            {t.subtitulo}
          </p>
          {user?.is_superuser && (
            <Button onClick={handleOpenAddNewsModal} size="lg">
              <PlusCircle className="mr-2 h-5 w-5" />
              {t.anadir}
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
            {t.todas}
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true" aria-label={t.cargando}>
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
            {renderNewsSection(t.ultimas, groupedNews.ultimasNoticias)}
            {renderNewsSection(t.semana, groupedNews.noticiasSemana)}
            {renderNewsSection(t.mes, groupedNews.masNoticias)}

            {!hasNewsToDisplay && (
              <p className="text-center text-muted-foreground mt-12 text-lg">
                {t.vacioSector(selectedSector)}
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}
