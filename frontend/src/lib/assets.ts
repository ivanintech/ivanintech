// Los proyectos vienen de la API con URLs que apuntan a raw.githubusercontent.com.
// GitHub sirve esos ficheros como text/plain + X-Content-Type-Options: nosniff, así que
// Chrome los bloquea al pintarlos como imagen o vídeo (ERR_BLOCKED_BY_ORB) y deja un hueco
// roto e intermitente en la tarjeta. Los mismos ficheros viven en /public/img, que sí se
// sirve con el content-type correcto y desde nuestro propio dominio.
//
// El GIF original (9 MB, 800x450, 5 fps, 60 s) se convirtió a WebM VP9 (~440 KB) para no
// mandar 9 MB por tarjeta: el componente ya pinta <video> cuando la URL no acaba en .gif.

const HOTLINK_BASE = "https://raw.githubusercontent.com/ivanintech/ivanintech/";

export function localizeAsset(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (!url.startsWith(HOTLINK_BASE)) return url;

  const file = url.split("/").pop();
  if (!file) return url;

  // Los .gif del repo se sirven como .webm desde /img (mismo contenido, 20x menos peso).
  const localFile = file.replace(/\.gif$/i, ".webm");
  return `/img/${localFile}`;
}
