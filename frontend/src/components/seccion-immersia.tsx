// Seccion del portfolio con los proyectos de IMMERSIA.
//
// Las miniaturas son las imagenes oficiales de cada caso de exito: capturas de
// los gemelos digitales, justo lo que mira un reclutador. Servidas en local
// (public/img/immersia) para no depender de su CDN. Su web no tiene video en
// ninguna pagina de proyecto, solo imagenes.
//
// Por que tarjeta horizontal y dos columnas: con 14 proyectos, una reticula de
// tres columnas dejaba la ultima fila a medias y la seccion ocupaba tres
// pantallas, empujando los proyectos propios fuera de la vista. En dos columnas
// salen siete filas exactas, sin huecos, y ocupa la mitad.
//
// Semantica segun la guia de card de Modern Web Guidance: <article> como raiz,
// regiones como hijos directos y un unico enlace con nombre corto (el titulo),
// estirando su area clicable con ::after en vez de anidar todo el texto dentro
// del enlace.
//
// Idioma: el componente es el mismo para /portfolio y /en/portfolio. El texto
// propio (cabecera y etiquetas) sale de TEXTOS y las fichas de cada proyecto de
// lib/immersia (campo `en`). Por defecto, espanol: asi /portfolio no cambia.
import { PROYECTOS_IMMERSIA, RESUMEN_IMMERSIA, type SectorImmersia } from '@/lib/immersia';
import { ArrowUpRight, User } from 'lucide-react';

type Idioma = 'es' | 'en';

const TEXTOS = {
  es: {
    eyebrow: 'En empresa',
    titulo: 'Gemelos digitales en IMMERSIA',
    resumen: (rol: string, periodo: string, solo: number, total: number) =>
      `Más de cuatro años como ${rol} (${periodo}). Primer ingeniero técnico del producto; ${solo} de estos ${total} los llevé yo solo.`,
    solitario: 'En solitario',
  },
  en: {
    eyebrow: 'In industry',
    titulo: 'Digital twins at IMMERSIA',
    resumen: (rol: string, periodo: string, solo: number, total: number) =>
      `Over four years as ${rol} (${periodo}). First technical engineer on the product; I took ${solo} of these ${total} on my own.`,
    solitario: 'Solo',
  },
} as const;

const SECTOR_EN: Record<SectorImmersia, string> = {
  Industria: 'Industry',
  AECO: 'AECO',
  Educación: 'Education',
  'I+D': 'R&D',
  Media: 'Media',
};

/** El caso de exito se llama igual que el fichero de imagen. */
function imagenDe(url: string): string {
  const slug = url.split('/').pop() ?? '';
  return `/img/immersia/${slug}.jpg`;
}

function TarjetaImmersia({
  p,
  idioma,
}: {
  p: (typeof PROYECTOS_IMMERSIA)[number];
  idioma: Idioma;
}) {
  const t = TEXTOS[idioma];
  const aportacion = idioma === 'en' ? (p.en?.aportacion ?? p.aportacion) : p.aportacion;
  const matiz = idioma === 'en' ? (p.en?.matiz ?? p.matiz) : p.matiz;

  return (
    <article className="group relative flex gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:border-primary/50">
      <img
        src={imagenDe(p.url)}
        alt=""
        loading="lazy"
        decoding="async"
        width={112}
        height={84}
        className="h-[84px] w-[112px] shrink-0 rounded-md object-cover"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h4 className="text-sm font-semibold leading-snug text-foreground">
            <a
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="after:absolute after:inset-0 after:content-[''] hover:text-primary"
            >
              {p.nombre}
            </a>
          </h4>
          <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
        </div>

        <p className="mt-1 text-[13px] leading-snug text-muted-foreground">{aportacion}</p>

        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
          <span className="rounded border border-border px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
            {idioma === 'en' ? SECTOR_EN[p.sector] : p.sector}
          </span>
          {p.solitario && (
            <span className="inline-flex items-center gap-1 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-primary">
              <User className="h-2.5 w-2.5" />
              {t.solitario}
            </span>
          )}
          {matiz && (
            <span className="text-[10px] italic text-muted-foreground/80">{matiz}</span>
          )}
        </div>
      </div>
    </article>
  );
}

export function SeccionImmersia({ idioma = 'es' }: { idioma?: Idioma }) {
  const t = TEXTOS[idioma];
  const periodo =
    idioma === 'en' ? RESUMEN_IMMERSIA.periodoEn : RESUMEN_IMMERSIA.periodo;

  return (
    <section className="rounded-xl border border-border bg-muted/30 p-5 md:p-6">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          {t.eyebrow}
        </p>
        <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-foreground md:text-2xl">
          {t.titulo}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {t.resumen(
            RESUMEN_IMMERSIA.rol,
            periodo,
            RESUMEN_IMMERSIA.enSolitario,
            RESUMEN_IMMERSIA.total,
          )}
        </p>
      </header>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {PROYECTOS_IMMERSIA.map((p) => (
          <TarjetaImmersia key={p.nombre} p={p} idioma={idioma} />
        ))}
      </div>
    </section>
  );
}
