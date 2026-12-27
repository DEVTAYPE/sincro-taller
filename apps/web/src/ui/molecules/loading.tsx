import { useEffect, useState } from "react";

// Lo mismo que espera la lista para atenuarse, en styles.css.
const DELAY_MS = 200;

interface LoadingProps {
  children: string;
  // Sin espera, para una región que ya estaba en la página.
  immediate?: boolean;
}

// Sin role="status": esa región la pone quien lo usa, porque debe existir antes que su contenido
// para que el lector de pantalla anuncie el cambio.
export function Loading({ children, immediate = false }: LoadingProps) {
  const [isShown, setIsShown] = useState(immediate);

  // Al abrir una página, la región aparece junto con la carga. Si el texto entra enseguida, Chrome ve un
  // solo cambio y no lo anuncia. La espera evita además que parpadee con una respuesta rápida.
  useEffect(() => {
    const timer = setTimeout(() => setIsShown(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return <p className="loading">{isShown && children}</p>;
}
