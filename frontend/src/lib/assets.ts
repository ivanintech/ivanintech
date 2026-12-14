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

// Clave: URL exacta que sirve la API. Valor: asset local equivalente.
// Al ser por URL completa, añadir un proyecto nuevo con hotlink no rompe nada:
// simplemente sigue mostrando la URL original hasta que se convierta su asset.
const LOCAL_ASSETS: Record<string, string> = {
  "https://raw.githubusercontent.com/ivanintech/ivanintech/main/ivan-in-tech-gif.gif":
    "/img/ivan-in-tech-gif.mp4",
  "https://raw.githubusercontent.com/ivanintech/ivanintech/main/frontend/public/img/projects/ivan-in-tech-gif.gif":
    "/img/ivan-in-tech-gif.mp4",
  "https://raw.githubusercontent.com/ivanintech/semantic-book-recommender/main/assets/gifrecommenderbooks.gif":
    "/img/gifrecommenderbooks.mp4",
  "https://raw.githubusercontent.com/ivanintech/stroke-predictor/main/frontend/public/stroke.gif":
    "/img/stroke-demo.mp4",
  "https://raw.githubusercontent.com/ivanintech/game-covid-survival/main/Assets/Items/Videos/GIFTrailer.gif":
    "/img/covid-survival-trailer.mp4",
  "https://raw.githubusercontent.com/ivanintech/game-shooter-tanks-turn/master/Media/TrailerGIFSuicideTanks.gif":
    "/img/tanks-trailer.mp4",
  // La API devuelve esta variante /blob/ (no /raw/), que ademas responde 404
  // como fuente de media. Por eso la tarjeta de Tanks salia sin video: la URL
  // del mapa no era la que llegaba.
  "https://github.com/ivanintech/game-shooter-tanks-turn/blob/master/Media/TrailerGIFSuicideTanks.gif":
    "/img/tanks-trailer.mp4",
  "https://github.com/ivanintech/pizza-evaluator-app/raw/main/screenshots/pizzaEvaluator.gif":
    "/img/pizza-evaluator-demo.mp4",
  "https://raw.githubusercontent.com/ivancastroprojects/nocode-autoML/desarrollo/web/screenshot.png":
    "/img/nocode-automl.png",
  // Miniatura de imgix: se descarga y se sirve local (next/image necesita remotePatterns
  // declarados y además no queremos depender de un tercero).
  "https://fitchannel.imgix.net/tel.jpeg": "/img/my-kcal-app.jpg",
};

export function localizeAsset(url?: string | null): string | undefined {
  if (!url) return undefined;
  // Algunas URLs llevan query (?auto=compress...): se busca también sin ella.
  const clean = url.split("?")[0];
  return LOCAL_ASSETS[url] ?? LOCAL_ASSETS[clean] ?? url;
}

// Primer frame como póster: si el autoplay está bloqueado (móvil en ahorro de energía),
// la tarjeta enseña una imagen en vez de un hueco negro.
export function posterFor(videoSrc?: string): string | undefined {
  return videoSrc?.endsWith(".mp4") ? videoSrc.replace(/\.mp4$/, ".jpg") : undefined;
}
