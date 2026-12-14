// Seccion del portfolio con los proyectos de IMMERSIA.
//
// Por que existe: los proyectos de este sitio y los repos personales son
// trabajo de casa. Lo que sostiene 5 años de seniority real son los 15
// despliegues en empresa, y hasta ahora no aparecian en ninguna parte. El
// texto de cada proyecto va aqui; el detalle comercial (capturas, alcance)
// vive en la web de la empresa y se enlaza.
import { PROYECTOS_IMMERSIA, RESUMEN_IMMERSIA, type SectorImmersia } from '@/lib/immersia';
import { ArrowUpRight, User } from 'lucide-react';

const ORDEN_SECTORES: SectorImmersia[] = ['Industria', 'Educación', 'I+D', 'Media'];

function TarjetaImmersia({ p }: { p: (typeof PROYECTOS_IMMERSIA)[number] }) {
  return (
    <a
      href={p.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex h-full flex-col rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/50"
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-sm font-semibold leading-snug text-foreground">{p.nombre}</h4>
        <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
      </div>

      <p className="mt-2 flex-1 text-[13px] leading-relaxed text-muted-foreground">
        {p.aportacion}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
          {p.sector}
        </span>
        {p.solitario && (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-primary">
            <User className="h-2.5 w-2.5" />
            En solitario
          </span>
        )}
      </div>

      {p.matiz && (
        <p className="mt-2 text-[11px] italic leading-snug text-muted-foreground/80">{p.matiz}</p>
      )}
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
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
