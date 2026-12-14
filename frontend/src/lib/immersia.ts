// Proyectos que Ivan llevo en IMMERSIA (nov-2021 a may-2026) como AI Engineer
// & Technical Lead. Fuente: nota del vault "Experiencia_IMMERSIA", confirmada
// por el propio Ivan el 11-dic-2026, cruzada con immersia.eu/proyectos.
//
// El criterio de inclusion es estricto a proposito, porque esto es lo que se
// juega en una entrevista:
//   - Primetals NO aparece: Ivan no lo toco.
//   - Ayuntamiento de Logrono NO aparece: sin confirmar.
//   - RTVE aparece pero marcado: diseno funcionalidades, no ejecuto el proyecto.
//
// Cada proyecto enlaza a su caso de exito en la web de la empresa, que es donde
// estan las capturas y el detalle comercial. Aqui solo va lo que hizo el.

export type SectorImmersia = 'Industria' | 'Educación' | 'Media' | 'I+D';

export interface ProyectoImmersia {
  /** Nombre que usa la empresa en su web. */
  nombre: string;
  sector: SectorImmersia;
  /** Que hizo Ivan, en una linea. */
  aportacion: string;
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
    aportacion: 'Primer cliente y primer gemelo digital: ahí nació TOKII.',
    url: `${BASE}/sidenor`,
  },
  {
    nombre: 'Tak-On',
    sector: 'Industria',
    aportacion: 'Segundo gemelo digital industrial, sobre el producto ya en marcha.',
    url: BASE,
  },
  {
    nombre: 'ACCIONA · Realidad Aumentada',
    sector: 'Industria',
    aportacion:
      'En solitario: edificio en RA sobre la obra real, alineado con 2 cm de margen, con BIM y ARCore.',
    url: `${BASE}/acciona-ar`,
    solitario: true,
  },
  {
    nombre: 'ACCIONA · Realidad Virtual',
    sector: 'Industria',
    aportacion: 'En solitario: gemelo digital y visita en RV de la planta de reciclaje.',
    url: `${BASE}/acciona-vr`,
    solitario: true,
  },
  {
    nombre: 'Touchless Truck & wheel',
    sector: 'Industria',
    aportacion: 'En solitario: gemelo digital de llantas y ruedas para BMW.',
    url: `${BASE}/truck-and-wheel`,
    solitario: true,
  },
  {
    nombre: 'Vicinay Marine',
    sector: 'Industria',
    aportacion:
      'Cadenas de fondeo para eólica marina; unas 7 personas de planta lo usaban a diario.',
    url: `${BASE}/vicinay-marine`,
  },
  {
    nombre: 'Uni Eibar-Ermua',
    sector: 'Educación',
    aportacion: 'Gemelo digital con filtros de calidad del aire en el campus.',
    url: `${BASE}/uni-eibar-ermua`,
  },
  {
    nombre: 'Tolosaldea LHII',
    sector: 'Educación',
    aportacion: 'Centro de excelencia: exámenes y predicciones sobre datos del centro.',
    url: `${BASE}/tolosaldea`,
  },
  {
    nombre: 'Cascajares',
    sector: 'Industria',
    aportacion: 'Visualización de datos en alimentación.',
    url: `${BASE}/cascajares`,
  },
  {
    nombre: 'Comdiflex',
    sector: 'Industria',
    aportacion: 'Gemelo digital y KPIs de producción.',
    url: `${BASE}/comdiflex`,
  },
  {
    nombre: 'FULCRUM',
    sector: 'Industria',
    aportacion: 'Gemelo digital para proceso industrial.',
    url: `${BASE}/fulcrum`,
  },
  {
    nombre: 'Dimeco',
    sector: 'Industria',
    aportacion: 'Parte del equipo en el despliegue del gemelo.',
    url: `${BASE}/dimeco`,
  },
  {
    nombre: 'Teicon',
    sector: 'Industria',
    aportacion: 'Proyecto propio dentro del producto.',
    url: `${BASE}/teicon`,
  },
  {
    nombre: 'Centro Tecnológico Portugal HST',
    sector: 'I+D',
    aportacion: 'Entorno de I+D con datos del centro tecnológico.',
    url: `${BASE}/centro-tecnologico-portugal`,
  },
  {
    nombre: 'RTVE',
    sector: 'Media',
    aportacion: 'Diseñé funcionalidades de futuro para el producto.',
    url: `${BASE}/rtve`,
    matiz: 'Diseño, no ejecución de la implantación.',
  },
];

/** Cifras que resumen la etapa, verificadas en el vault. */
export const RESUMEN_IMMERSIA = {
  periodo: 'Nov 2021 – May 2026',
  anios: '4 años y 6 meses',
  rol: 'AI Engineer & Technical Lead',
  foundingEngineer: 'Primer ingeniero técnico del producto (TOKII)',
  equipo: 'De 5 personas al entrar a 14 al salir, coordinando a 5 ingenieros',
  enSolitario: PROYECTOS_IMMERSIA.filter((p) => p.solitario).length,
  total: PROYECTOS_IMMERSIA.length,
};
