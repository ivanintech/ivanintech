'use client';

/**
 * Carga perezosa de la escena 3D del hero.
 *
 * Se separa en un componente cliente propio porque `next/dynamic` con ssr:false
 * solo puede usarse desde el cliente. Así three.js no entra en el bundle del
 * servidor ni en el HTML inicial: se descarga cuando el hero ya se ha pintado.
 */

import dynamic from 'next/dynamic';

const Hero3D = dynamic(() => import('@/components/home/hero-3d'), {
  ssr: false,
  loading: () => null, // el degradado de fondo ya cubre el hueco
});

export default function Hero3DLoader() {
  return <Hero3D />;
}
