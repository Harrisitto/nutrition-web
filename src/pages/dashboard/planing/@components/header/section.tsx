import type { ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import { setPlaningHeaderExpanded } from "@src/store/slices/config/store";
import type { ConfigState } from "@src/store/slices/config/store";

type HeaderSectionProps = {
  sectionKey: keyof ConfigState["planingHeaderExpanded"];
  title: string;
  /** Solo se ve plegado */
  summary: ReactNode;
  /** El cuerpo sigue montado, oculto, al plegarlo */
  keepMounted?: boolean;
  children: ReactNode;
};

/** Apartado plegable de la cabecera de la planificación */
export const HeaderSection = ({ sectionKey, title, summary, keepMounted, children }: HeaderSectionProps) => {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((state) => state.config.planingHeaderExpanded[sectionKey]);
  const Chevron = isOpen ? ChevronDown : ChevronRight;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => dispatch(setPlaningHeaderExpanded({ [sectionKey]: !isOpen }))}
          className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-dark-green transition-colors hover:bg-dark-green/10"
        >
          <Chevron className="size-4" aria-hidden />
          {title}
        </button>
        {!isOpen && summary}
      </div>
      {keepMounted ? <div hidden={!isOpen}>{children}</div> : isOpen && children}
    </section>
  );
};
