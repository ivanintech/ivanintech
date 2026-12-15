// ivanintech/frontend/src/app/blog/page.tsx
// Server Component: trae los posts en el servidor para que lleguen
// renderizados al HTML (SEO + sin parpadeo). El filtrado interactivo sigue
// en BlogClient.
import type { Metadata } from "next";
import BlogClient from "./BlogClient";
import { API_V1_URL } from "@/lib/api-client";
import type { BlogPost } from "@/types";

// Se regenera cada 10 minutos en lugar de en cada petición.
//
// Antes: force-dynamic + revalidate = 0 obligaba a Next a reconstruir la página
// y volver a llamar al backend en CADA visita. Medido en producción: TTFB de
// 1,79 s en /blog frente a 0,39 s en la home, seis veces más. Era la causa
// principal de que cambiar de pestaña se sintiera lento.
//
// El motivo que justificaba force-dynamic (que el build cachease la lista vacía
// si el backend no responde durante el build) ya está cubierto: BlogClient
// reintenta la carga desde el navegador cuando recibe initialPosts vacío.
export const revalidate = 600;

export const metadata: Metadata = {
  // El layout raíz ya añade "| Iván In Tech" (title.template): aquí sólo el nombre de página.
  // En openGraph/twitter sí va el título completo, que no pasa por el template.
  title: "Blog",
  description:
    "Artículos y publicaciones de Iván Castro sobre inteligencia artificial, desarrollo web, datos y tecnología.",
  alternates: { canonical: "https://ivanintech.com/blog" },
  openGraph: {
    title: "Blog | Iván In Tech",
    description:
      "Artículos y publicaciones de Iván Castro sobre inteligencia artificial, desarrollo web, datos y tecnología.",
    url: "https://ivanintech.com/blog",
    siteName: "Iván In Tech",
    type: "website",
    locale: "es_ES",
  },
  twitter: {
    card: "summary_large_image",
    title: "Blog | Iván In Tech",
    description:
      "Artículos y publicaciones sobre inteligencia artificial, desarrollo web, datos y tecnología.",
  },
};

interface BlogPostsApiResponse {
  items: BlogPost[];
}

/**
 * Carga los posts en el servidor. Degrada a [] en vez de lanzar: un backend
 * dormido (free tier) no debe tumbar la página; BlogClient los pedirá entonces
 * desde el navegador.
 */
async function getBlogPosts(): Promise<BlogPost[]> {
  // El free tier de Render tarda ~50 s en despertar el backend. Con un timeout
  // corto el fetch aborta, la página se renderiza sin posts y el blog queda
  // vacío para los buscadores. 70 s cubre el cold start con margen.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 70000);
  try {
    const res = await fetch(`${API_V1_URL}/blog/?limit=100&status_filter=published`, {
      // El cacheo se declara EN EL FETCH, no solo en la pagina. Con
      // cache:"no-store" Next marca la ruta entera como dinamica y el
      // `export const revalidate` de arriba no sirve de nada: verificado en
      // produccion, seguia devolviendo "cache-control: private, no-cache,
      // no-store" y TTFB de 3,2 s despues de cambiar el revalidate.
      next: { revalidate: 600 },
      signal: controller.signal,
    });
    if (!res.ok) {
      console.error(`[blog] API respondió ${res.status}`);
      return [];
    }
    const data: BlogPostsApiResponse = await res.json();
    return data.items ?? [];
  } catch (error) {
    console.error("[blog] getBlogPosts degradado:", (error as Error)?.message);
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
}

export default async function BlogPage() {
  const posts = await getBlogPosts();

  // JSON-LD para que los buscadores entiendan que es un listado de artículos.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "Blog de Iván In Tech",
    url: "https://ivanintech.com/blog",
    author: {
      "@type": "Person",
      name: "Iván Castro",
      url: "https://ivanintech.com/sobre-mi",
    },
    blogPost: posts.slice(0, 20).map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      datePublished: p.published_date,
      url: `https://ivanintech.com/blog/${p.slug}`,
      ...(p.excerpt ? { description: p.excerpt } : {}),
      ...(p.image_url ? { image: p.image_url } : {}),
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BlogClient initialPosts={posts} />
    </>
  );
}
