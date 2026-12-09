/** @type {import('next').NextConfig} */
const nextConfig = {
  // Tipos y lint SÍ validan en el build desde 2026-11-30: se arreglaron los 8
  // errores de tipos latentes y los 20 de eslint (el "7258" era el bundle de
  // .next/ linteado por error, ver eslint.config.mjs). Si el build rompe ahora,
  // es un error real, no ruido heredado.
  images: {
    // `next start` lee este bloque en RUNTIME, asi que el Dockerfile debe copiar
    // este fichero a la imagen final (si no, todo `_next/image` responde 400
    // "url parameter is not allowed").
    //
    // `hostname: '**'` NO basta en Next 15: el glob no cruza puntos de forma
    // fiable. Se declaran los dominios reales de miniaturas y se deja un
    // comodin por protocolo como red de seguridad.
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ytimg.com' },
      { protocol: 'https', hostname: 'yt3.ggpht.com' },
      { protocol: 'https', hostname: 'www.google.com' },
      { protocol: 'https', hostname: 'opengraph.githubassets.com' },
      { protocol: 'https', hostname: '**.githubusercontent.com' },
      { protocol: 'https', hostname: '**.supabase.co' },
      { protocol: 'https', hostname: 'ivanintech.com' },
      { protocol: 'https', hostname: '**.render.com' },
      // NO poner aquí `hostname: '**'`: con ese comodín cualquiera puede usar
      // ivanintech.com/_next/image?url=… para que el servidor descargue y
      // reconvierta imágenes de dominios ajenos (CPU y ancho de banda gratis).
    ],
  },
  // Cabeceras de seguridad: el sitio no tenía ninguna. Sin ellas es embebible
  // en un iframe ajeno (clickjacking) y no fuerza HTTPS desde la aplicación.
  // La CSP se deja fuera a propósito: requiere probar orígenes uno a uno.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
  // Proxy del API: sin esto, `ivanintech.com/api/v1/*` devolvía 404/308 porque
  // el frontend no tiene backend propio. Con el rewrite, el mismo origen sirve
  // la API y se evita el CORS entre dominios.
  async redirects() {
    return [
      // /proyectos es una URL huérfana (nunca existió la página, no está en el
      // menú). Redirige permanente a /portfolio para no perder visitas ni
      // dejar un 404 indexable.
      { source: '/proyectos', destination: '/portfolio', permanent: true },
    ];
  },
  async rewrites() {
    const backend = (
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      'https://ivanintech.onrender.com/api/v1'
    ).replace(/\/+$/, '');
    return [
      {
        // /api/v1/health -> <backend>/health
        source: '/api/v1/:path*',
        destination: `${backend}/:path*`,
      },
      {
        // La API expone la raíz con barra final (/api/v1/ -> .../api/v1/)
        source: '/api/v1',
        destination: `${backend}/`,
      },
    ];
  },
};

module.exports = nextConfig; 