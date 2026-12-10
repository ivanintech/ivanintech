"use client"; // Marcar como Client Component debido al onError en Image

import Link from 'next/link';
import type { NewsItem } from '@/types'; // Usar el tipo correcto
import { cn } from '@/lib/utils'; // Para combinar clases condicionalmente
import { StarRating } from '@/components/ui/StarRating'; // Importar el nuevo componente

// Formateador de fecha (reutilizable)
const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

interface NewsCardProps {
  basePath?: string;
  item: NewsItem; // Usar el tipo correcto NewsItem
  className?: string; // Mantenemos className para flexibilidad desde el padre
}

// Función para determinar el tamaño de la tarjeta basado en la calificación
const getCardSizeClasses = (rating: number | null | undefined): string => {
  if (rating && rating > 4.5) {
    // Estilo portada: ocupa más espacio en la cuadrícula en pantallas medianas y grandes
    return 'md:col-span-2 md:row-span-2';
  }
  if (rating && rating > 4) {
    // Estilo destacado: ocupa el doble de ancho en pantallas medianas y grandes
    return 'md:col-span-2';
  }
  // Tamaño por defecto
  return 'md:col-span-1';
};

export function NewsCard({ item, className, basePath = '/noticias' }: NewsCardProps) {
  const href = `${basePath}/${item.id}`;
  // Recibimos publishedAt como string
  let publishedDateObject: Date | null = null;
  try {
    // Intentar convertir el string publishedAt
    publishedDateObject = new Date(item.publishedAt);
  } catch (e) {
    console.error("Error converting publishedAt in NewsCard:", item.id, e);
  }

  // Validar fecha antes de formatear
  const formattedDate = publishedDateObject instanceof Date && !isNaN(publishedDateObject.getTime())
                        ? dateFormatter.format(publishedDateObject)
                        : 'Fecha inválida';

  const sizeClasses = getCardSizeClasses(item.relevance_rating);
  // Unimos las clases de tamaño con cualquier otra clase que se pase
  const finalClassName = cn(
    // hover: elevacion sutil + borde que se insinua. motion-reduce anula el
    // scale para quien pide menos movimiento. El anillo de foco es para
    // navegacion por teclado: sin el, no se sabe que tarjeta esta seleccionada.
    "block border border-border rounded-lg overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 bg-card dark:bg-card group flex flex-col hover:scale-[1.02] hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:scale-100",
    sizeClasses, // Aplicamos las clases de tamaño dinámicas
    className
  );

  return (
    <Link 
      // La tarjeta lleva a la ficha propia (/noticias/<id>) y no directa al
      // medio: es lo que convierte cada noticia en una pagina indexable y
      // compartible. La fuente original queda como boton dentro de la ficha.
      href={href}
      className={finalClassName} // Usamos las clases finales
    >
      {/* Imagen o Placeholder */}
      <div className={cn(
        "relative aspect-video bg-muted flex items-center justify-center text-muted-foreground overflow-hidden",
      )}>
        {item.imageUrl ? ( // <-- CORREGIDO: usar imageUrl
          /* <img> a proposito, no next/image: las portadas vienen de decenas de
             medios distintos y el optimizador solo sirve dominios declarados en
             remotePatterns. Abrirlo a '**' convertiria el sitio en un proxy de
             imagenes gratuito para cualquiera. */
          <img
              src={item.imageUrl}
              alt={`Imagen de la noticia: ${item.title}`}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              onError={(e) => { 
                 // Ocultar la imagen si falla la carga
                 (e.target as HTMLImageElement).style.display = 'none'; 
              }}
          />
        ) : (
          // Placeholder explícito si no hay imagen
          <span className="text-xs image-placeholder">(Imagen no disponible)</span> 
        )}
         {/* Placeholder oculto para mostrar si la imagen falla (alternativa a onError directo) */} 
         {/* <span className="absolute inset-0 hidden items-center justify-center text-xs image-placeholder">(Error al cargar imagen)</span> */} 
      </div>
      
      {/* Contenido */}
      <div className={cn(
        "p-4 md:p-5 flex flex-col flex-grow", // Ajustar padding
      )}>
        <h3 className={cn(
          "font-semibold mb-1 group-hover:text-primary transition-colors text-lg",
        )}>
          {item.title}
        </h3>
        
        {/* Fuente y Fecha */}
        <p className="text-xs text-muted-foreground mb-3">
          {item.sourceName || 'Fuente desconocida'} • {formattedDate}
        </p>
        {/* Descripción (opcional) */}
        {item.description && ( 
          <p className={cn(
            "text-sm text-muted-foreground mb-4 line-clamp-3",
          )}>
            {item.description}
          </p>
        )}
        
        {/* Rating de Estrellas (con condición) */}
        {item.relevance_rating && item.relevance_rating >= 2.5 && (
          <StarRating rating={item.relevance_rating} className="mb-4" />
        )}

        {/* La audiencia dice: comentarios más votados del vídeo original.
            Aporta contexto que la fuente no da. Solo si hay datos. */}
        {item.audience_quotes && item.audience_quotes.length > 0 && (
          <div className="mb-4 rounded-md border border-border/60 bg-muted/40 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">
              La audiencia dice
            </p>
            <ul className="space-y-2">
              {item.audience_quotes.slice(0, 2).map((q, i) => (
                <li key={i} className="text-xs text-muted-foreground italic leading-snug">
                  <span className="line-clamp-2">&ldquo;{q.t}&rdquo;</span>
                  {q.likes > 0 && (
                    <span className="ml-1 not-italic text-[10px] text-muted-foreground/70">
                      · {q.likes >= 1000 ? `${(q.likes / 1000).toFixed(0)}K` : q.likes} likes
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Enlace Leer Artículo (con mt-auto para empujar al fondo) */}
        <span className="mt-auto text-sm font-medium text-primary group-hover:underline">
          Ver ficha →
        </span>
      </div>
    </Link>
  );
} 