import { NextResponse, type NextRequest } from "next/server";

// Deteccion de idioma en la portada.
//
// El sitio nacio en espanol y su SEO esta construido en espanol (408 URLs,
// sitemap, fichas). Por eso el espanol sigue siendo la version canonica y este
// middleware NO redirige el resto del sitio: solo la portada, y solo la primera
// visita. Asi el visitante de EE.UU. o Reino Unido no aterriza en un muro de
// texto en espanol, pero nada de lo ya indexado cambia de URL.

/** Paises hispanohablantes: no se les redirige nunca. */
const PAISES_ES = new Set([
  "ES", "MX", "AR", "CO", "CL", "PE", "VE", "UY", "EC", "BO",
  "PY", "CR", "PA", "DO", "GT", "HN", "SV", "NI", "CU", "PR",
]);

/** Accept-Language empieza por espanol (o una lengua cooficial de Espana). */
const IDIOMA_ES = /^(es|gl|ca|eu)(-|,|;|$)/i;

/**
 * Bots fuera: redirigir por idioma a Googlebot es una via directa a que el
 * buscador indexe la version equivocada. Los rastreadores ven siempre el
 * espanol, que es la version canonica.
 */
const ES_BOT = /bot|crawler|spider|googlebot|bingbot|yandex|duckduckbot|baiduspider|applebot|gptbot|claudebot|perplexity|slurp/i;

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // Solo la portada. El resto de rutas no se toca.
  if (pathname !== "/") return NextResponse.next();

  const respuesta = (destino: "/" | "/en") =>
    destino === "/" ? NextResponse.next() : NextResponse.redirect(new URL("/en", request.url));

  const ua = request.headers.get("user-agent") ?? "";
  if (ES_BOT.test(ua)) return respuesta("/");

  // 1. Eleccion manual explicita: manda sobre todo lo demas.
  const lang = searchParams.get("lang");
  if (lang === "es" || lang === "en") {
    const r = respuesta(lang === "es" ? "/" : "/en");
    r.cookies.set("locale", lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return r;
  }

  // 2. Cookie de una visita anterior.
  const cookie = request.cookies.get("locale")?.value;
  if (cookie === "es") return respuesta("/");
  if (cookie === "en") return respuesta("/en");

  // 3. Pais, si el CDN lo aporta (Cloudflare o Vercel).
  const pais = (
    request.headers.get("cf-ipcountry") ??
    request.headers.get("x-vercel-ip-country") ??
    ""
  ).toUpperCase();
  if (pais && PAISES_ES.has(pais)) return respuesta("/");

  // 4. Cabecera del navegador.
  const accept = request.headers.get("accept-language") ?? "";
  if (!accept.trim()) return respuesta("/"); // sin dato, espanol
  if (IDIOMA_ES.test(accept.trim())) return respuesta("/");

  // 5. Cualquier otro idioma: version en ingles.
  return respuesta("/en");
}

export const config = {
  // Solo la raiz: no gastamos middleware en cada peticion de assets o rutas.
  matcher: ["/"],
};
