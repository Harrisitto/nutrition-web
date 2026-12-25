import { useEffect, useRef } from "react";
import { isShortcutEvent, matchesCommand } from "@src/helpers/keyboard";

/** Llama a `onPress` al pulsar el atajo `command` en cualquier parte de la página */
export const useShortcut = (command: string, onPress: () => void) => {
  // En un ref para no volver a registrar el listener en cada render: `onPress` suele ser una función nueva cada vez
  const onPressRef = useRef(onPress);
  useEffect(() => {
    onPressRef.current = onPress;
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isShortcutEvent(e) || !matchesCommand(e, command)) return;
      // Con un modal abierto, la página de debajo no responde al teclado
      if (document.querySelector('[aria-modal="true"]')) return;
      e.preventDefault();
      onPressRef.current();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [command]);
};
