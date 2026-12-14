// Seccion del portfolio con los proyectos de IMMERSIA.
//
// Por que existe: los proyectos de este sitio y los repos personales son
// trabajo de casa. Lo que sostiene 5 anos de seniority real son los 15
// despliegues en empresa, y hasta ahora no aparecian en ninguna parte.
//
// Las miniaturas son las imagenes oficiales que la empresa publica en cada caso
// de exito: son capturas de los gemelos digitales, justo lo que un reclutador
// quiere ver. Se sirven en local (public/img/immersia) para no depender de su
// CDN. Su web no tiene video en ninguna pagina de proyecto, solo imagenes.
//
// El diseno toma el nombre superpuesto sobre la imagen (como ellos) y la
// reticula, los bordes y el hover de nuestras tarjetas de proyecto.
import { PROYECTOS_IMMERSIA, RESUMEN_IMMERSIA, type SectorImmersia } from '@/lib/immersia';
import { ArrowUpRight, User } from 'lucide-react';

const ORDEN_SECTORES: SectorImmersia[] = ['Industria', 'Educación', 'I+D', 'Media'];

/**
 * El caso de exito se llama igual que el fichero de imagen. Tak-On no tiene
 * pagina en la web de la empresa, asi que se queda sin miniatura y usa un
 * degradado con la inicial.
 */
function imagenDe(url: string): string | undefined {
  const slug = url.split('/').pop();
  if (!slug || slug === 'proyectos') return undefined;
  return `/img/immersia/${slug}.jpg`;
}

function TarjetaImmersia({ p }: { p: (typeof PROYECTOS_IMMERSIA)[number] }) {
  const imagen = imagenDe(p.url);

  return (
    <a
      href={p.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-primary/50"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        {imagen ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={imagen}
            alt={`${p.nombre} — ${p.aportacion}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/25 via-muted to-muted">
            <span className="text-4xl font-bold text-foreground/20">{p.nombre.charAt(0)}</span>
          </div>
        )}

        {/* Degradado para que el nombre se lea sobre cualquier imagen. */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
          <h4 className="text-sm font-semibold leading-snug text-white drop-shadow-sm">
            {p.nombre}
          </h4>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-white/80 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
        </div>

        {p.solitario && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white backdrop-blur-sm">
            <User className="h-2.5 w-2.5" />
            En solitario
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        <p className="flex-1 text-[13px] leading-relaxed text-muted-foreground">{p.aportacion}</p>

        <div className="mt-3 flex items-center gap-2">
          <span className="rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
            {p.sector}
          </span>
          {p.matiz && (
            <span className="text-[11px] italic leading-snug text-muted-foreground/80">
              {p.matiz}
            </span>
          )}
        </div>
      </div>
    </a>
  );
}

export function SeccionImmersia() {
  return (
    <section className="rounded-xl border border-border bg-muted/30 p-6 md:p-8">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Experiencia en empresa
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          Cinco años de gemelos digitales en IMMERSIA
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
          {RESUMEN_IMMERSIA.rol} · {RESUMEN_IMMERSIA.periodo}.{' '}
          {RESUMEN_IMMERSIA.foundingEngineer}. {RESUMEN_IMMERSIA.enSolitario} de estos{' '}
          {RESUMEN_IMMERSIA.total} proyectos los llevé yo solo, de principio a fin.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {RESUMEN_IMMERSIA.equipo}. Cada tarjeta enlaza al caso de éxito publicado por la
          empresa; aquí solo está lo que hice yo.
        </p>
      </header>

      <div className="mt-8 space-y-8">
        {ORDEN_SECTORES.map((sector) => {
          const delSector = PROYECTOS_IMMERSIA.filter((p) => p.sector === sector);
          if (delSector.length === 0) return null;
          return (
            <div key={sector}>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground">
                {sector}
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {delSector.map((p) => (
                  <TarjetaImmersia key={p.nombre} p={p} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
