import { createContext, useContext } from "react";
import type { CloneRequest } from "@src/services/tanstack/user/clone";

export const CloneContext = createContext<{
  /** Clona, preguntando antes si hace falta (CloneProvider) */
  requestClone: (request: CloneRequest) => void;
  /** La ventana de clonar está abierta */
  isOpen: boolean;
} | null>(null);

export const useClone = () => {
  const context = useContext(CloneContext);
  if (!context) throw new Error("useClone needs CloneProvider");
  return context;
};
