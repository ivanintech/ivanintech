// Transicion al cambiar de ruta.
//
// `template` (a diferencia de `layout`) se vuelve a montar en cada navegacion,
// asi que animar aqui da la sensacion de que la pagina entra en vez de
// aparecer de golpe. El navbar y la barra inferior viven en layout y NO se
// reaniman: solo cambia el contenido.
//
// Es CSS puro, sin libreria: 0 KB de JS y respeta prefers-reduced-motion en
// globals.css.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-pagina">{children}</div>;
}
