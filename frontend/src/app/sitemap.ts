// ivanintech/frontend/src/app/sitemap.ts
// Genera /sitemap.xml con las rutas estáticas + los 41 posts del blog.
// Next lo sirve automáticamente en https://ivanintech.com/sitemap.xml
import type { MetadataRoute } from "next";
import { API_V1_URL } from "@/lib/api-client";
import type { BlogPost, NewsItem } from "@/types";

const BASE_URL = "https://ivanintech.com";

export const revalidate = 3600;

interface BlogPostsApiResponse {
  items: BlogPost[];
}

async function getBlogPosts(): Promise<BlogPost[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 70000);
  try {
    const res = await fetch(`${API_V1_URL}/blog/?limit=200&status_filter=published`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data: BlogPostsApiResponse = await res.json();
    return data.items ?? [];
  } catch {
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
}

// Las noticias tienen ficha propia (/noticias/<id>). Sin esto el sitemap solo
// listaba 72 URLs y las ~330 noticias quedaban invisibles para los buscadores.
async function getNewsItems(): Promise<NewsItem[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 70000);
  try {
    const res = await fetch(`${API_V1_URL}/news/?limit=1000`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = await res.json();
    // /news/ devuelve un array plano, no { items }
    return Array.isArray(data) ? data : (data.items ?? []);
  } catch {
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE_URL, changeFrequency: "weekly", priority: 1 },
    {
      // Version en ingles de la portada. El hreflang de cada pagina es lo que
      // le dice a Google que ambas son la misma pagina en dos idiomas.
      url: `${BASE_URL}/en`,
      changeFrequency: "weekly",
      priority: 0.8,
      alternates: { languages: { es: BASE_URL, en: `${BASE_URL}/en` } },
    },
    {
      url: `${BASE_URL}/portfolio`,
      changeFrequency: "monthly",
      priority: 0.9,
      alternates: {
        languages: { es: `${BASE_URL}/portfolio`, en: `${BASE_URL}/en/portfolio` },
      },
    },
    {
      url: `${BASE_URL}/sobre-mi`,
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: {
        languages: { es: `${BASE_URL}/sobre-mi`, en: `${BASE_URL}/en/sobre-mi` },
      },
    },
    {
      // Espejos en ingles de portfolio y sobre-mi: mismo patron que /en.
      url: `${BASE_URL}/en/portfolio`,
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: {
        languages: { es: `${BASE_URL}/portfolio`, en: `${BASE_URL}/en/portfolio` },
      },
    },
    {
      url: `${BASE_URL}/en/sobre-mi`,
      changeFrequency: "monthly",
      priority: 0.7,
      alternates: {
        languages: { es: `${BASE_URL}/sobre-mi`, en: `${BASE_URL}/en/sobre-mi` },
      },
    },
    {
      url: `${BASE_URL}/en/noticias`,
      changeFrequency: "daily",
      priority: 0.75,
      alternates: { languages: { es: `${BASE_URL}/noticias`, en: `${BASE_URL}/en/noticias` } },
    },
    { url: `${BASE_URL}/blog`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/noticias`, changeFrequency: "daily", priority: 0.7 },
    { url: `${BASE_URL}/recursos`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE_URL}/contacto`, changeFrequency: "yearly", priority: 0.5 },
  ];

  const posts = await getBlogPosts();
  const postRoutes: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${BASE_URL}/blog/${p.slug}`,
    lastModified: p.published_date ? new Date(p.published_date) : undefined,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  const noticias = await getNewsItems();
  const newsRoutes: MetadataRoute.Sitemap = noticias.map((n) => ({
    url: `${BASE_URL}/noticias/${n.id}`,
    lastModified: n.publishedAt ? new Date(n.publishedAt) : undefined,
    // Una noticia no cambia: no merece que el buscador vuelva a por ella.
    changeFrequency: "yearly" as const,
    priority: 0.4,
  }));

  return [...staticRoutes, ...postRoutes, ...newsRoutes];
}
