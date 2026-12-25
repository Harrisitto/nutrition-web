import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { ClipboardCopy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useDaysOfWeek } from "@src/hooks/helpers/language";
import type FromDate from "@src/helpers/dates";
import type { CopiedCell } from "../hooks/clipboard";
import { MealRowInfo, type RowInfo } from "../rowInfo";
import MealPasteKeys from "./mealPasteKeys";

interface ClipboardBadgeProps {
  copied: CopiedCell | null;
  /** Fila y día de la celda en la que se pegaría; sin ellos no se muestra */
  row: RowInfo | undefined;
  date: FromDate | undefined;
  canPasteInto: (row: RowInfo | undefined) => boolean;
  /** Con un editor abierto o arrastrando no se muestra */
  hidden: boolean;
  /** Contenedor con scroll horizontal de la tabla */
  scrollRef: RefObject<HTMLDivElement | null>;
}

type Position = { left: number; top: number };

/**
 * Lo copiado con la tecla `copyCell` (ver hooks/clipboard.ts), hasta que se pega. En la propia celda copiada dice
 * "Copiado"; en otra donde se puede pegar, lo que pega cada tecla si es una comida (MealPasteKeys) o, si no, el día, la
 * fila y el valor copiados (`RowInfo.getDisplayText`). Va encima de la esquina superior izquierda de la celda y no
 * recibe el ratón (`pointer-events-none`) para no tapar clicks. La tecla de salir lo vacía
 */
const ClipboardBadge = ({ copied, row, date, canPasteInto, hidden, scrollRef }: ClipboardBadgeProps) => {
  const { t } = useTranslation();
  const daysOfWeek = useDaysOfWeek();
  const badgeRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const isShown = !!copied && !copied.isPasted && canPasteInto(row);
  const rowKey = isShown && row && date ? row.getCellId("") : null;

  // Sin dependencias a propósito: la celda puede moverse con cualquier render (filas que aparecen o cambian de
  // alto al revalidar). Solo se actualiza el estado si la posición cambia, así que no hay bucle
  useLayoutEffect(() => {
    const update = () => {
      const badge = badgeRef.current;
      const parent = badge?.offsetParent;
      const cell = rowKey
        ? document.querySelector<HTMLElement>(
            // +2: nth-child empieza en 1 y la primera columna es la etiqueta de la fila
            `tr[data-row-key="${rowKey}"] > td:nth-child(${(date?.weekdayIndex ?? 0) + 2})`,
          )
        : null;
      if (!parent || !cell) {
        setPosition((prev) => (prev === null ? prev : null));
        return;
      }
      const cellRect = (cell.querySelector("[data-cell-box]") ?? cell).getBoundingClientRect();
      const parentRect = parent.getBoundingClientRect();
      const next = {
        // En las últimas columnas, hacia la izquierda lo que haga falta para no salirse de la tabla
        left: Math.min(cellRect.left - parentRect.left, parentRect.width - badge.offsetWidth),
        top: cellRect.top - parentRect.top,
      };
      setPosition((prev) =>
        prev && prev.left === next.left && prev.top === next.top ? prev : next,
      );
    };
    update();
    const scroller = scrollRef.current;
    scroller?.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      scroller?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  });

  if (!isShown || !row || !date) return null;

  const dayName = daysOfWeek[copied.date.weekdayIndex];
  const text = [`${dayName} ${copied.date.getDate()}`, copied.row.getDisplayText(copied.date.save())]
    .filter(Boolean)
    .join(" · ");
  const isSource = row.getCellId(date.save()) === copied.row.getCellId(copied.date.save());
  const meal = copied.row instanceof MealRowInfo ? copied.row.getMeal(copied.date.save()) : undefined;

  return (
    <div
      ref={badgeRef}
      aria-live="polite"
      // -translate-y-full: queda justo encima de la celda, sobre el hueco con la fila anterior
      className={`pointer-events-none absolute z-30 flex w-max max-w-[220px] -translate-y-full items-center gap-1 rounded-md bg-dark-green px-1.5 py-0.5 text-[10px] font-medium text-white-green shadow-sm transition-[left,top,opacity] duration-150 ${
        hidden || !position ? "opacity-0" : "opacity-90"}`}
      style={{ left: position?.left ?? 0, top: position?.top ?? 0 }}
    >
      {meal && !isSource ? (
        <MealPasteKeys meal={meal} />
      ) : (
        <>
          <ClipboardCopy className="size-2.5 shrink-0" aria-hidden />
          <span className={isSource ? undefined : "sr-only"}>{t("data:dashboardTable.actions.clipboard")}</span>
          {!isSource && <span className="truncate">{text}</span>}
        </>
      )}
    </div>
  );
};

export default ClipboardBadge;
