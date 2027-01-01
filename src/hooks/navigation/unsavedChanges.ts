import { useEffect } from "react";

// Lo pone la página abierta mientras tiene algo sin guardar
let askToLeave: (() => boolean) | null = null;

/**
 * Antes de cambiar de página o de cliente con un clic: true si no hay nada sin guardar o si se acepta perderlo. Las
 * redirecciones automáticas, como al cerrar la sesión, no preguntan
 */
export const canLeavePage = () => askToLeave?.() ?? true;

/**
 * Pregunta antes de salir de la página con cambios sin guardar, también al recargarla o cerrarla. Con el botón Atrás
 * del navegador no: HashRouter no deja parar esa navegación (useBlocker pide otro tipo de router)
 */
export const useUnsavedChanges = (isDirty: boolean, message: string) => {
  useEffect(() => {
    if (!isDirty) return;
    const ask = () => window.confirm(message);
    // Aquí el navegador pone su propio texto
    const askOnUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    askToLeave = ask;
    window.addEventListener("beforeunload", askOnUnload);
    return () => {
      if (askToLeave === ask) askToLeave = null;
      window.removeEventListener("beforeunload", askOnUnload);
    };
  }, [isDirty, message]);
};
