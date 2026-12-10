// Politica editorial e idioma, en el lado del sitio.
//
// Es el mismo criterio que backend/app/services/content_policy.py, portado para
// poder decidir en el render de servidor: /noticias se queda con lo escrito en
// espanol y /en/noticias con lo escrito en ingles, en vez de mandar 215 fichas
// en ingles a un sitio que se declara es-ES.

/** Temas que el proyecto no cubre. Patrones estrechos a proposito: bloquear
 *  una noticia legitima de IA cuesta mas que dejar pasar una dudosa. */
const TEMAS_VETADOS: Record<string, RegExp> = {
  criptomonedas:
    /\b(bitcoin|ethereum|xrp|solana|dogecoin|binance|coinbase|blockchain|nft|defi|stablecoin|altcoin|mining blitz|token sale|airdrop|criptomoneda|criptomonedas)\b/i,
  videojuegos:
    /\b(nintendo|playstation|xbox|steam deck|game pass|fortnite|esports|e-sports|speedrun|consola|videojuego|videojuegos)\b/i,
  deporte:
    /\b(nfl|nba|mlb|nhl|laliga|champions league|premier league|touchdown|quarterback|futbolista|baloncesto|olimpiadas)\b/i,
  politica_partidista:
    /\b(trump|biden|harris|desantis|congress|senate|congreso de los diputados|elecciones generales|trade truce|tariff|arancel|g7|g20|israel-iran)\b/i,
  publirreportaje:
    /\b(sponsored post|sponsored content|press release|comunicado de prensa|publirreportaje|paid post|advertorial)\b/i,
};

/** Devuelve el tema vetado detectado, o null si el texto pasa el filtro. */
export function temaVetado(...textos: (string | null | undefined)[]): string | null {
  const blob = textos.filter(Boolean).join(' ');
  if (!blob.trim()) return null;
  for (const [tema, patron] of Object.entries(TEMAS_VETADOS)) {
    if (patron.test(blob)) return tema;
  }
  return null;
}

// Palabras funcionales. Son las que mas se repiten en una frase de cada idioma
// y las que un titular casi nunca omite, a diferencia de los sustantivos.
const ES = new Set([
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'de', 'del', 'al',
  'que', 'y', 'o', 'en', 'por', 'para', 'con', 'sin', 'sobre', 'entre', 'hasta',
  'desde', 'como', 'mas', 'más', 'pero', 'sus', 'su', 'se', 'es', 'son', 'sera',
  'será', 'ha', 'han', 'fue', 'este', 'esta', 'estos', 'estas', 'ese', 'esa',
  'no', 'ya', 'tras', 'según', 'segun', 'cuando', 'donde', 'muy', 'todo', 'toda',
  'nuevo', 'nueva', 'primer', 'primera', 'puede', 'pueden', 'tiene', 'tienen',
  // Verbos y sustantivos que dominan los titulares de tecnologia. Sin esto, un
  // titular como "Google bloquea sistemas alternativos" no tiene ni una sola
  // palabra de la lista basica y caeria del lado equivocado.
  'lanza', 'lanzan', 'anuncia', 'anuncian', 'revela', 'revelan', 'advierte',
  'sube', 'suben', 'añade', 'anade', 'añaden', 'consigue', 'construye', 'trae',
  'recorta', 'cae', 'caen', 'alcanza', 'lidera', 'ficha', 'firma', 'compra',
  'vende', 'usa', 'usan', 'muestra', 'muestran', 'encuentra', 'afirma', 'planea',
  'quiere', 'necesita', 'toma', 'une', 'enfrenta', 'gana', 'busca', 'acuerda',
  'bloquea', 'transforma', 'avanza', 'requiere', 'sistemas', 'operativos',
  'alternativos', 'herramienta', 'herramientas', 'empresa', 'empresas',
  'mercado', 'usuarios', 'datos', 'modelo', 'modelos', 'nuevos', 'nuevas',
  'tecnología', 'tecnologia', 'inteligencia', 'artificial', 'seguridad',
  'investigación', 'investigacion', 'proyecto', 'proyectos', 'equipo',
]);

const EN = new Set([
  'the', 'a', 'an', 'of', 'and', 'or', 'to', 'in', 'on', 'at', 'for', 'with',
  'from', 'by', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'has', 'have',
  'had', 'will', 'would', 'can', 'could', 'should', 'this', 'that', 'these',
  'those', 'it', 'its', 'not', 'no', 'after', 'before', 'when', 'where', 'how',
  'why', 'what', 'who', 'new', 'more', 'most', 'first', 'now', 'says', 'said',
  'over', 'into', 'about', 'than', 'then', 'they', 'their', 'our', 'your',
  // Mismo motivo: verbos y sustantivos de titular frecuentes en tecnologia.
  'wins', 'win', 'launches', 'launch', 'unveils', 'announces', 'reveals',
  'warns', 'raises', 'adds', 'gets', 'makes', 'builds', 'brings', 'cuts',
  'drops', 'hits', 'tops', 'sets', 'uses', 'shows', 'finds', 'claims', 'aims',
  'plans', 'wants', 'needs', 'takes', 'joins', 'faces', 'beats', 'backs',
  'seeks', 'agrees', 'signs', 'buys', 'sells', 'taps', 'bets', 'sues', 'shuts',
  'transforms', 'advances', 'requires', 'chip', 'chips', 'stocks', 'market',
  'users', 'data', 'model', 'models', 'tool', 'tools', 'company', 'companies',
  'technology', 'intelligence', 'artificial', 'defense', 'public', 'services',
  'global', 'industry', 'report', 'study', 'research', 'project', 'team',
]);

/** Cuenta cuantas palabras de cada lista aparecen. */
function puntuacion(texto: string): { es: number; en: number } {
  const palabras = texto.toLowerCase().match(/[a-záéíóúñü]+/g) ?? [];
  let es = 0;
  let en = 0;
  for (const p of palabras) {
    if (ES.has(p)) es++;
    if (EN.has(p)) en++;
  }
  // La tilde y la n apuntan a espanol, pero no deciden solas: "Pokemon" y
  // "L'Oreal" tambien llevan tilde y su titular es ingles. Se suman como
  // indicio, no como veredicto.
  if (/[ñ¿¡]/i.test(texto)) es += 3;
  if (/[áéíóú]/i.test(texto)) es += 2;
  return { es, en };
}

/**
 * Decide si un texto esta en espanol.
 *
 * Devuelve true ante la duda: si una noticia espanola se colara en /en no pasa
 * nada grave, pero mandar una en ingles a /noticias es justo lo que queriamos
 * evitar.
 */
export function esEspanol(texto: string): boolean {
  if (!texto) return true;
  const { es, en } = puntuacion(texto);
  return en <= es;
}

/**
 * Idioma de una noticia: primero mira el titular y, solo si el titular no da
 * ninguna pista ("OpenAI wins $200 million US defense contract"), recurre a la
 * descripcion, que es una frase completa y casi siempre delata el idioma.
 */
export function idiomaDeNoticia(titulo: string, descripcion?: string | null): 'es' | 'en' {
  const p = puntuacion(titulo ?? '');
  if (p.en !== p.es) return p.en > p.es ? 'en' : 'es';

  // Titular sin senal: probamos con la descripcion.
  if (descripcion) {
    const d = puntuacion(descripcion);
    if (d.en !== d.es) return d.en > d.es ? 'en' : 'es';
  }
  return 'es';
}

/**
 * Deja solo las noticias que van a un listado concreto: descarta los temas
 * vetados y se queda con el idioma pedido. Lo usan el render de servidor y la
 * recarga del cliente, para que ambos den exactamente el mismo resultado.
 */
export function filtraNoticias<T extends { title: string; description?: string | null }>(
  news: T[],
  idioma: 'es' | 'en',
): T[] {
  return news.filter(
    (n) => !temaVetado(n.title, n.description) && idiomaDeNoticia(n.title, n.description) === idioma,
  );
}
