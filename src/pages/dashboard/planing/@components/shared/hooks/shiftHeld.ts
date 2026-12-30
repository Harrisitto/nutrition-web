import { useSyncExternalStore } from "react";
import { isShortcutEvent } from "@src/helpers/keyboard";

// Fuera de React: lo que se monta con Mayús ya pulsada (la ficha de otra comida) también tiene que saberlo
let isHeld = false;
const subscribers = new Set<() => void>();

const setHeld = (next: boolean) => {
  if (next === isHeld) return;
  isHeld = next;
  subscribers.forEach((notify) => notify());
};

const onKeyDown = (e: KeyboardEvent) => {
  if (e.key !== "Shift") return;
  // Escribiendo en un campo, Mayús es para las mayúsculas; en uno de cantidades (`data-shift-info`) solo van números
  const isInAmount = e.target instanceof Element && !!e.target.closest("[data-shift-info]");
  if (isShortcutEvent(e) || (isInAmount && !e.ctrlKey && !e.metaKey && !e.altKey)) setHeld(true);
};
const onKeyUp = (e: KeyboardEvent) => {
  if (e.key === "Shift") setHeld(false);
};
// Al cambiar de ventana no llega el keyup
const release = () => setHeld(false);

const subscribe = (notify: () => void) => {
  if (subscribers.size === 0) {
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", release);
  }
  subscribers.add(notify);
  return () => {
    subscribers.delete(notify);
    if (subscribers.size > 0) return;
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", release);
    isHeld = false;
  };
};

/** Si se está aguantando Mayús. Solo vuelve a renderizar a quien lo usa */
export const useShiftHeld = () => useSyncExternalStore(subscribe, () => isHeld);
