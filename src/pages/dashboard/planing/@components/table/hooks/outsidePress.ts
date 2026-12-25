import { useCallback, useEffect, useRef, type PointerEvent, type RefObject } from "react";

/**
 * Avisa al pinchar fuera de las celdas de los días: en el resto de la página, en las etiquetas de fila o en las
 * cabeceras de sección. Devuelve el `onPointerDownCapture` de la tabla. Las ventanas que abren las celdas van en un
 * portal, pero sus eventos suben por React hasta la tabla: pinchar en ellas no es pinchar fuera
 */
const useOutsidePress = ({
  tableRef,
  isDisabled,
  onOutsidePress,
}: {
  tableRef: RefObject<HTMLTableElement | null>;
  isDisabled: boolean;
  onOutsidePress: () => void;
}) => {
  const isInsideRef = useRef(false);

  useEffect(() => {
    if (isDisabled) return;
    // Captura en window: antes que el de la tabla
    const reset = () => {
      isInsideRef.current = false;
    };
    const release = () => {
      if (!isInsideRef.current) onOutsidePress();
    };
    window.addEventListener("pointerdown", reset, { capture: true });
    window.addEventListener("pointerup", release, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", reset, { capture: true });
      window.removeEventListener("pointerup", release, { capture: true });
    };
  }, [isDisabled, onOutsidePress]);

  return useCallback(
    ({ target }: PointerEvent) => {
      if (!(target instanceof Element)) return;
      const isInTable = tableRef.current?.contains(target);
      // La primera columna son las etiquetas; las cabeceras de sección son una sola celda
      isInsideRef.current = !isInTable || (target.closest("td")?.cellIndex ?? 0) > 0;
    },
    [tableRef],
  );
};

export default useOutsidePress;
