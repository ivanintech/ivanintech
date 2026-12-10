// Fondo del hero: red de nodos en SVG, sin una sola línea de JavaScript.
//
// POR QUE EXISTE
// El hero solo tenia la escena WebGL. Cuando el navegador no da WebGL (GPU en
// lista negra, aceleracion desactivada, modo ahorro, equipos viejos) la escena
// sale en silencio y el hero queda en un degradado liso: la portada se ve vacia.
// Esto se pinta siempre y el canvas 3D queda por encima como capa extra.
//
// Es un componente de servidor: el SVG viaja en el HTML, asi que tambien se ve
// sin JS. La posicion de los nodos se genera con un PRNG de semilla fija, no con
// Math.random, para que servidor y cliente produzcan exactamente lo mismo y no
// haya desajuste de hidratacion.

const ANCHO = 1000;
const ALTO = 700;
const NUM_NODOS = 54;
const DISTANCIA_MAX = 165;

// Congruencial lineal: determinista y suficiente para repartir puntos.
function generador(semilla: number) {
  let estado = semilla;
  return () => {
    estado = (estado * 1664525 + 1013904223) % 4294967296;
    return estado / 4294967296;
  };
}

const azar = generador(20261210);

const nodos = Array.from({ length: NUM_NODOS }, () => ({
  x: azar() * ANCHO,
  y: azar() * ALTO,
  r: 1.1 + azar() * 2.3,
  // Retardo del pulso, para que no parpadeen todos a la vez.
  retardo: azar() * 7,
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
        grosor: 1 - distancia / DISTANCIA_MAX,
      });
    }
  }
}

export default function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <style>{`
        @keyframes hb-pulso {
          0%, 100% { opacity: 0.18; }
          50%      { opacity: 0.75; }
        }
        @keyframes hb-deriva {
          from { transform: rotate(0deg) scale(1); }
          50%  { transform: rotate(3deg) scale(1.03); }
          to   { transform: rotate(0deg) scale(1); }
        }
        .hb-lienzo {
          transform-origin: 50% 50%;
          animation: hb-deriva 42s ease-in-out infinite;
        }
        .hb-nodo {
          animation: hb-pulso 6s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center;
        }
        @media (prefers-reduced-motion: reduce) {
          .hb-lienzo, .hb-nodo { animation: none !important; }
          .hb-nodo { opacity: 0.4; }
        }
      `}</style>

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

        <g className="hb-lienzo">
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
            <circle
              key={`n${i}`}
              className="hb-nodo"
              cx={n.x}
              cy={n.y}
              r={n.r}
              fill="currentColor"
              style={{ animationDelay: `${n.retardo}s` }}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
