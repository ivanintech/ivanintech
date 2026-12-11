'use client';

import React from 'react';
import {
  GraduationCap, Wrench, Github, BookOpen, Video, Youtube,
  FileText, Globe, LayoutGrid, FileCode2, Hammer,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TipoRecurso {
  label: string;
  count: number;
}

/** Icono por tipo. Lo que no esté mapeado cae en FileText. */
const ICONOS: Record<string, React.ElementType> = {
  Cursos: GraduationCap,
  Herramientas: Wrench,
  GitHub: Github,
  Libros: BookOpen,
  'Vídeos': Video,
  Canales: Youtube,
  Papers: FileCode2,
  'Artículos': FileText,
  Web: Globe,
  Documentación: BookOpen,
  'Mundo real': Hammer,
};

/** Orden de la barra: de lo que más se busca a lo más residual. */
const ORDEN = [
  'Cursos', 'Herramientas', 'Mundo real', 'GitHub', 'Libros', 'Vídeos',
  'Canales', 'Papers', 'Artículos', 'Documentación', 'Web',
];

/**
 * Normaliza el tipo que llega del backend.
 *
 * En la BD conviven 'Channel' y 'Canal', 'Video' y 'Vídeo', y filas sin tipo.
 * Sin normalizar, la barra de filtros saldría con "Channel" y "General", que
 * no le dicen nada a nadie. 'General' se elimina: los recursos sin tipo son
 * artículos.
 */
export const normalizaTipo = (tipo?: string | null): string => {
  const k = (tipo || '').trim().toLowerCase();
  const mapa: Record<string, string> = {
    curso: 'Cursos', cursos: 'Cursos',
    herramienta: 'Herramientas', herramientas: 'Herramientas',
    github: 'GitHub', repo: 'GitHub',
    libro: 'Libros', libros: 'Libros',
    video: 'Vídeos', 'vídeo': 'Vídeos', videos: 'Vídeos',
    channel: 'Canales', canal: 'Canales', canales: 'Canales',
    paper: 'Papers', papers: 'Papers',
    articulo: 'Artículos', 'artículo': 'Artículos', article: 'Artículos',
    documentacion: 'Documentación', 'documentación': 'Documentación',
    web: 'Web',
  };
  if (mapa[k]) return mapa[k];
  if (!k) return 'Artículos';
  return tipo!.trim().charAt(0).toUpperCase() + tipo!.trim().slice(1).toLowerCase();
};

export const ordenaTipos = (tipos: TipoRecurso[]): TipoRecurso[] =>
  [...tipos].sort((a, b) => {
    const ia = ORDEN.indexOf(a.label);
    const ib = ORDEN.indexOf(b.label);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return b.count - a.count;
  });

const pill =
  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-all duration-200 ' +
  'border-gray-300 text-gray-700 hover:border-pink-400 hover:text-pink-600 ' +
  'dark:border-gray-600 dark:text-gray-300 dark:hover:border-pink-400 dark:hover:text-pink-300';

const pillActiva =
  'border-pink-500 text-gray-900 bg-gradient-to-r from-pink-200 via-white to-pink-300 ' +
  'dark:from-pink-500/25 dark:via-transparent dark:to-pink-500/25 dark:text-white shadow-sm';

const badge =
  'ml-0.5 px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-gray-200 text-gray-700 ' +
  'dark:bg-gray-700 dark:text-gray-200';

interface ResourceTypeNavProps {
  tipos: TipoRecurso[];
  total: number;
  activo: string | null;
  onChange: (tipo: string | null) => void;
}

const ResourceTypeNav: React.FC<ResourceTypeNavProps> = ({ tipos, total, activo, onChange }) => {
  if (tipos.length === 0) return null;

  return (
    <nav
      aria-label="Filtrar recursos por tipo"
      className="-mx-4 px-4 py-3 mb-8 bg-white/85 dark:bg-gray-900/85 backdrop-blur-md border-b border-gray-200 dark:border-gray-700"
    >
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-pressed={activo === null}
          className={cn(pill, activo === null && pillActiva)}
        >
          <LayoutGrid className="w-4 h-4" />
          Todos
          <span className={badge}>{total}</span>
        </button>

        {tipos.map(({ label, count }) => {
          const Icono = ICONOS[label] ?? FileText;
          return (
            <button
              key={label}
              type="button"
              onClick={() => onChange(activo === label ? null : label)}
              aria-pressed={activo === label}
              className={cn(pill, activo === label && pillActiva)}
            >
              <Icono className="w-4 h-4" />
              {label}
              <span className={badge}>{count}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default ResourceTypeNav;
