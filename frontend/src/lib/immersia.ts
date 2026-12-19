// Proyectos que Ivan llevo en IMMERSIA (nov-2021 a may-2026) como AI Engineer
// & Technical Lead. Fuente: nota del vault "Experiencia_IMMERSIA", confirmada
// por el propio Ivan, cruzada con immersia.eu/proyectos.
//
// El criterio de inclusion es estricto a proposito, porque esto es lo que se
// juega en una entrevista:
//   - Primetals NO aparece: Ivan no lo toco.
//   - Ayuntamiento de Logrono NO aparece: sin confirmar.
//   - Tak-On NO aparece: no tiene caso publicado y no se pudo verificar.
//   - RTVE aparece pero marcado: diseno funcionalidades, no ejecuto el proyecto.
//
// El orden es narrativo, no alfabetico: primero el origen del producto, luego
// los tres que llevo en solitario (lo mas diferencial) y despues el resto.

export type SectorImmersia = 'Industria' | 'AECO' | 'Educación' | 'I+D' | 'Media';

export interface ProyectoImmersia {
  /** Nombre que usa la empresa en su web. */
  nombre: string;
  sector: SectorImmersia;
  /** Que hizo Ivan, en una linea. Sin relleno: dato o nada. */
  aportacion: string;
  /** Version inglesa de la ficha, para /en/portfolio. */
  en?: { aportacion: string; matiz?: string };
  /** Caso de exito en immersia.eu. */
  url: string;
  /** Lo llevo el solo, de principio a fin. */
  solitario?: boolean;
  /** Matiz honesto cuando la participacion no fue completa. */
  matiz?: string;
}

const BASE = 'https://www.immersia.eu/proyectos';

export const PROYECTOS_IMMERSIA: ProyectoImmersia[] = [
  {
    nombre: 'Sidenor',
    sector: 'Industria',
    aportacion: 'Primer cliente y origen de TOKII: el gemelo digital del producto.',
    en: { aportacion: "First client and where TOKII began: the product's digital twin." },
    url: `${BASE}/sidenor`,
  },
  {
    nombre: 'ACCIONA · Realidad Aumentada',
    sector: 'Industria',
    aportacion: 'Edificio en realidad aumentada sobre la obra real, alineado con el BIM a 2 cm.',
    en: {
      aportacion:
        'A building in augmented reality over the real site, aligned with the BIM model to within 2 cm.',
    },
    url: `${BASE}/acciona-ar`,
    solitario: true,
  },
  {
    nombre: 'ACCIONA · Realidad Virtual',
    sector: 'Industria',
    aportacion: 'Gemelo digital y visita en realidad virtual de la planta de reciclaje.',
    en: {
      aportacion: 'Digital twin and a virtual reality walkthrough of the recycling plant.',
    },
    url: `${BASE}/acciona-vr`,
    solitario: true,
  },
  {
    nombre: 'Touchless Truck & wheel',
    sector: 'Industria',
    aportacion: 'Gemelo de llantas y ruedas para BMW, revisado sin contacto físico.',
    en: { aportacion: 'Twin of rims and wheels for BMW, inspected with no physical contact.' },
    url: `${BASE}/truck-and-wheel`,
    solitario: true,
  },
  {
    nombre: 'Vicinay Marine',
    sector: 'Industria',
    aportacion: 'Cadenas de fondeo para eólica marina, en uso diario en planta.',
    en: { aportacion: 'Mooring chains for offshore wind, in daily use on the shop floor.' },
    url: `${BASE}/vicinay-marine`,
  },
  {
    nombre: 'Cascajares',
    sector: 'Industria',
    aportacion: 'Visualización de datos de producción en alimentación.',
    en: { aportacion: 'Production data visualisation for a food company.' },
    url: `${BASE}/cascajares`,
  },
  {
    nombre: 'Comdiflex',
    sector: 'Industria',
    aportacion:
      'Fábrica de juntas metálicas y compensadores: el operario ve el equipo y su estado sin tener que acceder a él.',
    en: {
      aportacion:
        'Metal joint and expansion joint plant: operators see the equipment and its status without having to reach it.',
    },
    url: `${BASE}/comdiflex`,
  },
  {
    nombre: 'FULCRUM',
    sector: 'AECO',
    aportacion:
      'La presa de Triano en 3D y en realidad aumentada, para planificar el mantenimiento sin ir a campo.',
    en: {
      aportacion:
        'The Triano dam in 3D and augmented reality, to plan maintenance without going on site.',
    },
    url: `${BASE}/fulcrum`,
  },
  {
    nombre: 'Dimeco',
    sector: 'Industria',
    aportacion:
      'El HMI de sus líneas de piezas metálicas, con el tamaño del bucle y la velocidad de producción.',
    en: {
      aportacion:
        'The HMI for its metal parts lines, showing loop size and production speed.',
      matiz: 'Part of the project, not the full rollout.',
    },
    url: `${BASE}/dimeco`,
    matiz: 'Parte del proyecto, no el despliegue completo.',
  },
  {
    nombre: 'Teicon',
    sector: 'Industria',
    aportacion:
      'Supervisión en tiempo real de la planta, con los datos de drones integrados en el gemelo.',
    en: {
      aportacion: 'Real-time plant monitoring, with drone data fed into the twin.',
      matiz: 'Ran it as my own project.',
    },
    url: `${BASE}/teicon`,
    matiz: 'Proyecto propio.',
  },
  {
    nombre: 'Uni Eibar-Ermua',
    sector: 'Educación',
    aportacion: 'Gemelo del campus con sensores de calidad del aire.',
    en: { aportacion: 'Campus twin with air quality sensors.' },
    url: `${BASE}/uni-eibar-ermua`,
  },
  {
    nombre: 'Tolosaldea LHII',
    sector: 'Educación',
    aportacion: 'Exámenes y predicciones sobre los datos del centro.',
    en: { aportacion: 'Exams and predictions built on the school’s own data.' },
    url: `${BASE}/tolosaldea`,
  },
  {
    nombre: 'Centro Tecnológico Portugal HST',
    sector: 'I+D',
    aportacion: 'Entorno de I+D con los datos del centro tecnológico.',
    en: { aportacion: 'R&D environment built on the technology centre’s data.' },
    url: `${BASE}/centro-tecnologico-portugal`,
  },
  {
    nombre: 'RTVE',
    sector: 'Media',
    aportacion: 'Diseñé funcionalidades del producto.',
    en: {
      aportacion: 'I designed product features.',
      matiz: 'Design, not delivery of the rollout.',
    },
    url: `${BASE}/rtve`,
    matiz: 'Diseño, no ejecución de la implantación.',
  },
];

/**
 * Resumen de la etapa. Sin cifras de crecimiento ni adjetivos: el periodo y el
 * rol ya dicen lo que hay que decir. Ivan pidio expresamente no repetir el
 * numero de años por toda la web.
 */
export const RESUMEN_IMMERSIA = {
  periodo: 'nov 2021 – may 2026',
  periodoEn: 'Nov 2021 – May 2026',
  rol: 'AI Engineer & Technical Lead',
  enSolitario: PROYECTOS_IMMERSIA.filter((p) => p.solitario).length,
  total: PROYECTOS_IMMERSIA.length,
};
