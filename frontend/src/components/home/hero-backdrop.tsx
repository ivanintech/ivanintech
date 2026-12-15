// Fondo del hero: red de nodos en SVG, sin una sola línea de JavaScript.
//
// POR QUE EXISTE
// El hero tenia una escena WebGL encima. Se quito por dos motivos:
//   1. Bajaba 348 KB de three.js (un chunk entero) en la primera visita.
//   2. Mantenia un bucle de requestAnimationFrame a pantalla completa con
//      pixelRatio 2, es decir, cuatro veces los pixeles del viewport, sin parar.
//      Eso ponia la GPU al 100% con solo abrir la portada.
//
// Y habia un segundo coste escondido: este SVG animaba la rotacion del grupo y
// la opacidad de los 54 nodos. Un <g> de SVG animado NO se compone en GPU: el
// navegador vuelve a rasterizar las ~200 figuras en cada frame. Con el lienzo a
// media pantalla eso se nota. Ahora es estatico: se pinta una vez y no se
// vuelve a tocar.
//
// Es un componente de servidor: el SVG viaja en el HTML, asi que tambien se ve
// sin JS. La posicion de los nodos se genera con un PRNG de semilla fija, no con
// Math.random, para que servidor y cliente produzcan exactamente lo mismo y no
// haya desajuste de hidratacion.

const ANCHO = 1000;
const ALTO = 700;
// 38 nodos en vez de 54: con las distancias que salen, el dibujo se lee igual y
// hay un 30% menos de figuras. Cada figura se serializa dos veces (atributos
// SVG en el HTML + payload RSC para hidratar), asi que aqui cada nodo cuenta doble.
const NUM_NODOS = 38;
const DISTANCIA_MAX = 185;

// Congruencial lineal: determinista y suficiente para repartir puntos.
function generador(semilla: number) {
  let estado = semilla;
  return () => {
    estado = (estado * 1664525 + 1013904223) % 4294967296;
    return estado / 4294967296;
  };
}

const azar = generador(20261210);

// Coordenadas con UN decimal. Sin redondear salian 15 decimales por atributo
// ("494.38965187231586") y eso solo ya eran decenas de KB entre los dos
// payloads. A un decimal el SVG es indistinguible y el HTML baja en picado.
const redondear = (n: number) => Math.round(n * 10) / 10;

const nodos = Array.from({ length: NUM_NODOS }, () => ({
  x: redondear(azar() * ANCHO),
  y: redondear(azar() * ALTO),
  r: redondear(1.1 + azar() * 2.3),
}));

const aristas: { x1: number; y1: number; x2: number; y2: number; grosor: number }[] = [];
for (let i = 0; i < nodos.length; i++) {
  for (let j = i + 1; j < nodos.length; j++) {
    const dx = nodos[i].x - nodos[j].x;
    const dy = nodos[i].y - nodos[j].y;
    const distancia = Math.sqrt(dx * dx + dy * dy);
    if (distancia < DISTANCIA_MAX) {
      // Cuanto mas cerca, mas visible: da sensacion de red con peso.
      aristas.push({
        x1: nodos[i].x,
        y1: nodos[i].y,
        x2: nodos[j].x,
        y2: nodos[j].y,
        grosor: redondear(1 - distancia / DISTANCIA_MAX),
      });
    }
  }
}

export default function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <svg
        className="h-full w-full text-primary"
        viewBox={`0 0 ${ANCHO} ${ALTO}`}
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <radialGradient id="hb-halo" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.14" />
            <stop offset="65%" stopColor="currentColor" stopOpacity="0.04" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Halo suave: da centro de gravedad al hero sin taparlo. */}
        <rect width={ANCHO} height={ALTO} fill="url(#hb-halo)" />

        {aristas.map((a, i) => (
          <line
            key={`a${i}`}
            x1={a.x1}
            y1={a.y1}
            x2={a.x2}
            y2={a.y2}
            stroke="currentColor"
            strokeWidth={a.grosor * 1.1}
            strokeOpacity={0.1 + a.grosor * 0.16}
          />
        ))}

        {nodos.map((n, i) => (
          <circle key={`n${i}`} cx={n.x} cy={n.y} r={n.r} fill="currentColor" opacity={0.4} />
        ))}
      </svg>
    </div>
  );
}
