// Los proyectos vienen de la API con URLs que apuntan a raw.githubusercontent.com.
// GitHub sirve esos ficheros como text/plain + X-Content-Type-Options: nosniff, así que
// Chrome los bloquea al pintarlos como imagen o vídeo (ERR_BLOCKED_BY_ORB) y deja un hueco
// roto e intermitente en la tarjeta del proyecto.
//
// Los mismos ficheros viven en /public/img, servidos desde nuestro dominio con el
// content-type correcto y con soporte de Range (necesario para <video>).
//
// Los GIF originales pesaban 8,6 MB y 13,7 MB; convertidos a MP4 H.264 quedan en 512 KB y
// 887 KB (-94%) y se reproducen en cualquier navegador, incluido Safari, donde VP9/WebM
// no es fiable. El componente pinta <video> cuando la URL no acaba en .gif.

const LOCAL_ASSETS: Record<string, string> = {
  "ivan-in-tech-gif.gif": "/img/ivan-in-tech-gif.mp4",
  "gifrecommenderbooks.gif": "/img/gifrecommenderbooks.mp4",
};

export function localizeAsset(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (!url.includes("raw.githubusercontent.com/ivanintech/")) return url;

  const file = url.split("/").pop() ?? "";
  return LOCAL_ASSETS[file] ?? url;
}

// Primer frame como póster: si el autoplay está bloqueado (móvil en ahorro de energía),
// la tarjeta enseña una imagen en vez de un hueco negro.
export function posterFor(videoSrc?: string): string | undefined {
  return videoSrc?.endsWith(".mp4") ? videoSrc.replace(/\.mp4$/, ".jpg") : undefined;
}
