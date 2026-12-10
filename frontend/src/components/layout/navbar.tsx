'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { FiUser } from 'react-icons/fi';

/**
 * Navbar superior.
 *
 * Escritorio (>= md): enlaces en línea, como siempre.
 * Móvil (< md): este navbar solo muestra marca + tema + cuenta. La navegación
 * real vive en la barra inferior fija (`MobileTabBar`, montada en `layout.tsx`),
 * así que aquí ya NO hay menú hamburguesa ni desplegable.
 */
export default function Navbar() {
  return (
    <nav className="bg-background/95 backdrop-blur-sm border-b border-border shadow-sm sticky top-0 z-50 dark:border-gray-700">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        {/* Logo/Marca */}
        <Link href="/" className="text-2xl font-semibold text-primary hover:text-primary/80 transition-colors">
          Iván In Tech
        </Link>

        {/* Navegación Principal (Desktop) */}
        <div className="hidden md:flex space-x-6 items-center">
          <NavLink href="/">Inicio</NavLink>
          <NavLink href="/sobre-mi">Sobre mí</NavLink>
          <NavLink href="/portfolio">Portfolio</NavLink>
          <NavLink href="/blog">Blog</NavLink>
          <NavLink href="/noticias">Noticias IA</NavLink>
          <NavLink href="/recursos">Recursos</NavLink>
          <NavLink href="/contacto">Contacto</NavLink>
          <ThemeSwitcher />
          <Link href="/login" className="text-foreground/80 hover:text-primary transition-colors" title="Login/Register">
            <FiUser size={22} />
          </Link>
        </div>

        {/* Móvil: solo tema y cuenta. Los enlaces los lleva la barra inferior. */}
        <div className="md:hidden flex items-center gap-1">
          <ThemeSwitcher />
          <Link
            href="/login"
            className="text-foreground/80 hover:text-primary transition-colors p-2 -mr-2"
            title="Login/Register"
            aria-label="Mi cuenta"
          >
            <FiUser size={22} />
          </Link>
        </div>
      </div>
    </nav>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  // Igual que en la barra móvil: una subruta mantiene marcada su sección.
  const isActive = href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      className={`transition-colors font-medium ${isActive ? 'text-primary' : 'text-foreground/80 hover:text-primary'}`}
    >
      {children}
    </Link>
  );
}
