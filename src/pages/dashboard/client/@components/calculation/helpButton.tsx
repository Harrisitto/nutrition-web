import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { linkButtonStyle } from "../../styles";

/** Abre y cierra una explicación larga, que sale debajo de su fila. Lo imprescindible para rellenar va siempre a la vista */
export const HelpButton = ({
  isOpen,
  onToggle,
  children,
}: {
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}) => (
  <button type="button" aria-expanded={isOpen} onClick={onToggle} className={linkButtonStyle}>
    {children}
    <ChevronDown className={`h-3 w-3 transition-transform ${isOpen ? "rotate-180" : ""}`} />
  </button>
);
