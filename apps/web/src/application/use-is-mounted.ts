import { useEffect, useRef, type RefObject } from "react";

// Lo que se ejecuta al terminar un cambio se ejecuta también si ya se salió de la página que lo pidió. Con
// esto sabe si sigue a la vista.
export function useIsMounted(): RefObject<boolean> {
  const isMounted = useRef(false);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);
  return isMounted;
}
