'use client';

/**
 * MobileTabBar — barra de navegación inferior fija para móvil (< md).
 *
 * Patrón: *bottom tab bar* tipo app nativa + hoja "Más" deslizante.
 *   - 4 destinos principales siempre a un toque: Inicio, Noticias IA, Recursos, Blog.
 *   - "Más" abre un BottomSheet (ver `mobile-sheet.tsx`) con el resto: Sobre mí,
 *     Portfolio, Contacto, tema, cuenta y aviso legal.
 *
 * Por qué así y no un hamburguesa:
 *   - Con 7 secciones un hamburguesa esconde todo y obliga a dos toques por visita.
 *     La barra inferior deja lo que se usa el 90% del tiempo a un solo toque.
 *   - Es el patrón que el usuario móvil ya conoce (iOS/Android): sin curva de
 *     aprendizaje y con el pulgar al alcance.
 *
 * Accesibilidad y ergonomía:
 *   - Cada tab mide 56px de alto × el ancho de su columna → >44×44px.
 *   - `padding-bottom: env(safe-area-inset-bottom)` para el indicador de gestos del iPhone.
 *   - `role`/`aria-current="page"` en el destino activo; el sheet es un Dialog
 *     Radix (focus trap, Esc, scroll bloqueado).
 *
 * OJO: se renderiza siempre pero es `md:hidden`. Su altura se compensa con un
 * espaciador en `layout.tsx` para que no tape el footer.
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  FiHome,
  FiZap,
  FiFolder,
  FiBookOpen,
  FiMoreHorizontal,
  FiUser,
  FiPackage,
  FiMail,
  FiMoon,
  FiSun,
  FiLogIn,
  FiChevronRight,
  FiShield,
} from 'react-icons/fi';
import { useTheme } from 'next-themes';
import BottomSheet from './mobile-sheet';
import { cn } from '@/lib/utils';

/** Destinos fijos de la barra inferior (4: dejan sitio a "Más"). */
const PRIMARY_TABS = [
  { href: '/', label: 'Inicio', Icon: FiHome },
  { href: '/noticias', label: 'Noticias', Icon: FiZap },
  { href: '/recursos', label: 'Recursos', Icon: FiFolder },
  { href: '/blog', label: 'Blog', Icon: FiBookOpen },
] as const;

/** Destinos secundarios, agrupados dentro del sheet "Más". */
const SECONDARY_LINKS = [
  { href: '/sobre-mi', label: 'Sobre mí', hint: 'Quién hay detrás', Icon: FiUser },
  { href: '/portfolio', label: 'Portfolio', hint: 'Proyectos y trabajos', Icon: FiPackage },
  { href: '/contacto', label: 'Contacto', hint: 'Hablemos', Icon: FiMail },
] as const;

/**
 * `true` si `pathname` pertenece a la sección `href`.
 * Inicio ("/") solo coincide exacto; el resto también con subrutas
 * (`/blog/mi-post` marca "Blog" activo).
 */
function isSectionActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function MobileTabBar() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const isDark = resolvedTheme === 'dark';

  // Si la ruta cambia (p. ej. navegación programática o botón atrás), el sheet
  // no debe quedar abierto encima de la página nueva.
  useEffect(() => {
    setIsMoreOpen(false);
  }, [pathname]);

  return (
    <>
      <nav
        dir="ltr"
        aria-label="Navegación principal móvil"
        className={cn(
          'md:hidden fixed bottom-0 inset-x-0 z-50',
          // Misma textura que el navbar superior: translúcido + blur.
          'border-t border-border bg-background/90 backdrop-blur-md',
          'shadow-[0_-4px_20px_-8px_rgba(0,0,0,0.25)]',
        )}
        style={{
          // Hueco para el indicador de gestos del iPhone.
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          paddingLeft: 'env(safe-area-inset-left, 0px)',
          paddingRight: 'env(safe-area-inset-right, 0px)',
        }}
      >
        <ul className="grid grid-cols-5 h-14">
          {PRIMARY_TABS.map(({ href, label, Icon }) => {
            const active = isSectionActive(pathname, href);
            return (
              <li key={href} className="min-w-0">
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex flex-col items-center justify-center gap-0.5 h-full min-h-[44px] w-full',
                    // Feedback táctil: se hunde al pulsar.
                    'transition-transform duration-150 ease-out active:scale-90',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
                    active ? 'text-primary' : 'text-foreground/60 hover:text-foreground',
                  )}
                >
                  {/* Píldora activa detrás del icono: estado claro sin gritar. */}
                  <span
                    className={cn(
                      'flex items-center justify-center w-12 h-6 rounded-full transition-colors duration-200',
                      active ? 'bg-primary/10' : 'bg-transparent',
                    )}
                  >
                    <Icon size={19} strokeWidth={active ? 2.4 : 1.9} />
                  </span>
                  <span
                    className={cn(
                      'text-[10px] leading-none tracking-tight transition-colors',
                      active ? 'font-semibold' : 'font-medium',
                    )}
                  >
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}

          {/* Tab "Más": no navega, abre el sheet. */}
          <li className="min-w-0">
            <button
              type="button"
              onClick={() => setIsMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={isMoreOpen}
              aria-label="Abrir menú Más"
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 h-full min-h-[44px] w-full',
                'transition-transform duration-150 ease-out active:scale-90',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
                isMoreOpen ? 'text-primary' : 'text-foreground/60 hover:text-foreground',
              )}
            >
              <span className="flex items-center justify-center w-12 h-6 rounded-full">
                <FiMoreHorizontal size={20} strokeWidth={2.2} />
              </span>
              <span className="text-[10px] font-medium leading-none tracking-tight">Más</span>
            </button>
          </li>
        </ul>
      </nav>

      <BottomSheet
        open={isMoreOpen}
        onClose={() => setIsMoreOpen(false)}
        title="Más secciones"
      >
        {/* Enlaces secundarios con icono, subtítulo y chevron */}
        <ul className="flex flex-col gap-1">
          {SECONDARY_LINKS.map(({ href, label, hint, Icon }) => {
            const active = isSectionActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setIsMoreOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group flex items-center gap-3 rounded-xl px-3 py-3 min-h-[52px]',
                    'transition-all duration-150 active:scale-[0.98]',
                    active ? 'bg-primary/10 text-primary' : 'hover:bg-muted active:bg-muted',
                  )}
                >
                  <span
                    className={cn(
                      'flex items-center justify-center w-10 h-10 rounded-lg shrink-0 transition-colors',
                      active ? 'bg-primary/15' : 'bg-muted text-foreground/70 group-hover:text-foreground',
                    )}
                  >
                    <Icon size={18} />
                  </span>
                  <span className="flex flex-col min-w-0">
                    <span className="font-medium leading-tight truncate">{label}</span>
                    <span className="text-xs text-muted-foreground leading-tight truncate">{hint}</span>
                  </span>
                  <FiChevronRight size={18} className="ml-auto shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Utilidades: tema, cuenta y legal */}
        <div className="mt-3 border-t border-border pt-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className="flex items-center gap-2 rounded-xl border border-border px-3 min-h-[48px] text-sm transition-transform active:scale-[0.98] hover:bg-muted"
            >
              {isDark ? <FiSun size={18} /> : <FiMoon size={18} />}
              <span>{isDark ? 'Modo claro' : 'Modo oscuro'}</span>
            </button>
            <Link
              href="/login"
              onClick={() => setIsMoreOpen(false)}
              className="flex items-center gap-2 rounded-xl border border-border px-3 min-h-[48px] text-sm transition-transform active:scale-[0.98] hover:bg-muted"
            >
              <FiLogIn size={18} />
              <span>Mi cuenta</span>
            </Link>
          </div>

          <Link
            href="/politica-privacidad"
            onClick={() => setIsMoreOpen(false)}
            className="mt-2 flex items-center gap-2 rounded-xl px-3 min-h-[48px] text-xs text-muted-foreground transition-transform active:scale-[0.98] hover:bg-muted"
          >
            <FiShield size={15} />
            <span>Política de privacidad</span>
          </Link>
        </div>
      </BottomSheet>
    </>
  );
}
