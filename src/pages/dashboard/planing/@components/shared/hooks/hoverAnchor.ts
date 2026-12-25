import { useCallback, useEffect, useRef, useState } from "react";

// Espera antes de mostrar la ficha: pasar el ratón por la tabla no las va abriendo
const HOVER_DELAY_MS = 300;

/** Posición del elemento mientras el ratón está encima, para poner una ficha al lado (MealHoverCard) */
export const useHoverAnchor = () => {
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback((element: HTMLElement) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => setAnchor(element.getBoundingClientRect()),
      HOVER_DELAY_MS,
    );
  }, []);
  const hide = useCallback(() => {
    window.clearTimeout(timer.current);
    setAnchor(null);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Al desplazar la página el elemento se mueve y la ficha se quedaría suelta
  useEffect(() => {
    if (!anchor) return;
    window.addEventListener("scroll", hide, { capture: true, passive: true });
    return () => window.removeEventListener("scroll", hide, { capture: true });
  }, [anchor, hide]);

  return { anchor, show, hide };
};
