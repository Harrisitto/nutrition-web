import { useRef, useState } from "react";

/**
 * Cerrar con aviso: con cambios sin guardar, Esc, el botón «Esc» de la cabecera y el clic fuera no cierran, sino que
 * piden confirmación (`isAsking`). Sin cambios cierran como siempre. «Cancelar» y «Volver» cierran sin preguntar: ya
 * dicen que se descarta. Si se deshacen los cambios, el aviso se va solo
 */
export const useLeaveGuard = (isDirty: boolean, onClose: () => void) => {
  const [isAsking, setIsAsking] = useState(false);
  // El aviso se lleva el foco; al quitarlo vuelve donde estaba. Si se quedara fuera de la ventana, las teclas (Esc,
  // Enter, escribir) dejarían de llegarle
  const returnFocus = useRef<HTMLElement | null>(null);
  return {
    isAsking: isAsking && isDirty,
    requestClose: () => {
      if (!isDirty) {
        onClose();
        return;
      }
      if (!isAsking) {
        const active = document.activeElement;
        returnFocus.current = active instanceof HTMLElement ? active : null;
      }
      setIsAsking(true);
    },
    stay: () => {
      setIsAsking(false);
      const el = returnFocus.current;
      requestAnimationFrame(() => {
        if (el?.isConnected) el.focus();
      });
    },
  };
};
