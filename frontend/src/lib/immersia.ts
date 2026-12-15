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
    url: `${BASE}/sidenor`,
  },
  {
    nombre: 'ACCIONA · Realidad Aumentada',
    sector: 'Industria',
    aportacion: 'Edificio en realidad aumentada sobre la obra real, alineado con el BIM a 2 cm.',
    url: `${BASE}/acciona-ar`,
    solitario: true,
  },
  {
    nombre: 'ACCIONA · Realidad Virtual',
    sector: 'Industria',
    aportacion: 'Gemelo digital y visita en realidad virtual de la planta de reciclaje.',
    url: `${BASE}/acciona-vr`,
    solitario: true,
  },
  {
    nombre: 'Touchless Truck & wheel',
    sector: 'Industria',
    aportacion: 'Gemelo de llantas y ruedas para BMW, revisado sin contacto físico.',
    url: `${BASE}/truck-and-wheel`,
    solitario: true,
  },
  {
    nombre: 'Vicinay Marine',
    sector: 'Industria',
    aportacion: 'Cadenas de fondeo para eólica marina, en uso diario en planta.',
    url: `${BASE}/vicinay-marine`,
  },
  {
    nombre: 'Cascajares',
    sector: 'Industria',
    aportacion: 'Visualización de datos de producción en alimentación.',
    url: `${BASE}/cascajares`,
  },
  {
    nombre: 'Comdiflex',
    sector: 'Industria',
    aportacion:
      'Fábrica de juntas metálicas y compensadores: el operario ve el equipo y su estado sin tener que acceder a él.',
    url: `${BASE}/comdiflex`,
  },
  {
    nombre: 'FULCRUM',
    sector: 'AECO',
    aportacion:
      'La presa de Triano en 3D y en realidad aumentada, para planificar el mantenimiento sin ir a campo.',
    url: `${BASE}/fulcrum`,
  },
  {
    nombre: 'Dimeco',
    sector: 'Industria',
    aportacion:
      'El HMI de sus líneas de piezas metálicas, con el tamaño del bucle y la velocidad de producción.',
    url: `${BASE}/dimeco`,
    matiz: 'Parte del proyecto, no el despliegue completo.',
  },
  {
    nombre: 'Teicon',
    sector: 'Industria',
    aportacion:
      'Supervisión en tiempo real de la planta, con los datos de drones integrados en el gemelo.',
    url: `${BASE}/teicon`,
    matiz: 'Proyecto propio.',
  },
  {
    nombre: 'Uni Eibar-Ermua',
    sector: 'Educación',
    aportacion: 'Gemelo del campus con sensores de calidad del aire.',
    url: `${BASE}/uni-eibar-ermua`,
  },
  {
    nombre: 'Tolosaldea LHII',
    sector: 'Educación',
    aportacion: 'Exámenes y predicciones sobre los datos del centro.',
    url: `${BASE}/tolosaldea`,
  },
  {
    nombre: 'Centro Tecnológico Portugal HST',
    sector: 'I+D',
    aportacion: 'Entorno de I+D con los datos del centro tecnológico.',
    url: `${BASE}/centro-tecnologico-portugal`,
  },
  {
    nombre: 'RTVE',
    sector: 'Media',
    aportacion: 'Diseñé funcionalidades del producto.',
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
  rol: 'AI Engineer & Technical Lead',
  enSolitario: PROYECTOS_IMMERSIA.filter((p) => p.solitario).length,
  total: PROYECTOS_IMMERSIA.length,
};
