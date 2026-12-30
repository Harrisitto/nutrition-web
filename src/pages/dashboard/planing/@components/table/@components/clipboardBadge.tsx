import { useLayoutEffect, useRef, useState } from "react";
import { ClipboardCopy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAppSelector } from "@src/store/store";
import { useDaysOfWeek } from "@src/hooks/helpers/language";
import { legendStyle } from "@src/pages/dashboard/planing/@components/shared/styles";
import { useShiftHeld } from "@src/pages/dashboard/planing/@components/shared/hooks/shiftHeld";
import type { Cell } from "./cells/@shared/data";
import { MealCell } from "./cells/meal/data";
import MealPasteKeys from "./cells/meal/@components/mealPasteKeys";
import CellLegend, { type CellLegendProps } from "./cellLegend";
import { KeyList, MoreInfoHint } from "./keyList";

interface ClipboardBadgeProps {
  /** Celda copiada o arrastrada; null: no se muestra */
  from: Cell | null;
  /** Celda en la que se pegaría o se soltaría; null: no se muestra */
  to: Cell | null;
  /** La celda en la que actúan las teclas y lo que enseña su leyenda; null: ninguna o se está arrastrando */
  legend: CellLegendProps | null;
  /** Se está arrastrando: se suelta en vez de pegar */
  isDragging: boolean;
  /** Con un editor abierto no se muestra */
  hidden: boolean;
}

/** `isBelow`: debajo de la celda, porque encima no cabe */
type Position = { left: number; top: number; isBelow: boolean };

/** Hueco mínimo hasta el borde de la ventana */
const MARGIN = 8;

/** Si la leyenda de la celda tiene algo que enseñar */
const hasLegend = ({ cell, isSelected, pasteFrom }: CellLegendProps) =>
  isSelected || cell.canCopy || !!pasteFrom || cell.options.length > 0;

/**
 * La etiqueta de una celda. Sin nada copiado, que con Mayús hay más información; aguantando Mayús, su leyenda (CellLegend).
 * El aviso se puede quitar en la configuración (`showShiftHint`); la leyenda sale siempre.
 * Lo copiado con la tecla `copyCell` (ver hooks/events/clipboard.ts), hasta que se pega, o la comida que se arrastra. En la
 * propia celda copiada dice "Copiado"; en otra donde se puede pegar, qué se copia al pegar o soltar si es una comida
 * (MealPasteKeys) o, si no, el día, la fila y el valor copiados (`Cell.text`). Va encima de la esquina
 * superior izquierda de la celda (debajo, si encima no cabe en la ventana) y no recibe el ratón (`pointer-events-none`) para no tapar clicks. La tecla de salir
 * lo vacía
 */
const ClipboardBadge = ({ from, to, legend, isDragging, hidden }: ClipboardBadgeProps) => {
  const { t } = useTranslation();
  const daysOfWeek = useDaysOfWeek();
  const badgeRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const meal = from instanceof MealCell ? from.meal : undefined;
  // De lo que se arrastra solo se avisa en las comidas: es donde Mayús cambia lo que pasa al soltar
  const isCopyShown = !!from && !!to && (!isDragging || !!meal);
  const isHintShown = useAppSelector((state) => state.config.defaults.showShiftHint);
  const isLegendShown = !!legend && hasLegend(legend);
  const isLegendOpen = useShiftHeld() && isLegendShown && !hidden;
  // Sigue montada y colocada en su celda: al pulsar Mayús, la leyenda no llega desde otro sitio
  const isEmpty = !isCopyShown && !isLegendOpen && !isHintShown;
  const cell = isCopyShown ? to : isLegendShown ? legend.cell : null;
  const rowKey = cell?.row.key ?? null;
  const dayIndex = cell?.day.weekdayIndex ?? 0;

  // Sin dependencias a propósito: la celda puede moverse con cualquier render (filas que aparecen o cambian de
  // alto al revalidar). Solo se actualiza el estado si la posición cambia, así que no hay bucle
  useLayoutEffect(() => {
    const update = () => {
      const badge = badgeRef.current;
      const parent = badge?.offsetParent;
      const element = rowKey
        ? document.querySelector<HTMLElement>(
            // +2: nth-child empieza en 1 y la primera columna es la etiqueta de la fila
            `tr[data-row-key="${rowKey}"] > td:nth-child(${dayIndex + 2})`,
          )
        : null;
      if (!parent || !element) {
        setPosition((prev) => (prev === null ? prev : null));
        return;
      }
      const cellRect = (element.querySelector("[data-cell-box]") ?? element).getBoundingClientRect();
      const parentRect = parent.getBoundingClientRect();
      const spaceAbove = cellRect.top - MARGIN;
      const spaceBelow = window.innerHeight - cellRect.bottom - MARGIN;
      const isBelow = badge.offsetHeight > spaceAbove && spaceBelow > spaceAbove;
      const next = {
        // En las últimas columnas, hacia la izquierda lo que haga falta para no salirse de la tabla
        left: Math.min(cellRect.left - parentRect.left, parentRect.width - badge.offsetWidth),
        top: (isBelow ? cellRect.bottom : cellRect.top) - parentRect.top,
        isBelow,
      };
      setPosition((prev) =>
        prev && prev.left === next.left && prev.top === next.top && prev.isBelow === next.isBelow ? prev : next,
      );
    };
    update();
    // En captura, también el de la página: al bajar puede dejar de caber encima
    window.addEventListener("scroll", update, { capture: true, passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, { capture: true });
      window.removeEventListener("resize", update);
    };
  });

  if (!cell) return null;

  const isSource = !!from && cell.id === from.id;
  const copied = () => {
    if (!isCopyShown) return null;
    if (meal && !isSource) {
      return (
        <KeyList>
          <MealPasteKeys meal={meal} isDrop={isDragging} />
        </KeyList>
      );
    }
    const text = [`${daysOfWeek[from.day.weekdayIndex]} ${from.day.getDate()}`, from.text]
      .filter(Boolean)
      .join(" · ");
    return (
      <>
        <ClipboardCopy className="size-2.5 shrink-0" aria-hidden />
        <span className={isSource ? undefined : "sr-only"}>{t("data:dashboardTable.actions.clipboard")}</span>
        {!isSource && <span className="truncate">{text}</span>}
      </>
    );
  };

  return (
    <div
      ref={badgeRef}
      aria-live="polite"
      // -translate-y-full: queda justo encima de la celda, sobre el hueco con la fila anterior
      className={`${isEmpty ? "invisible " : ""}pointer-events-none absolute z-30 flex w-max items-center gap-1 ${legendStyle} transition-[left,top,opacity] duration-150 ${
        position?.isBelow ? "" : "-translate-y-full"} ${isLegendOpen ? "max-w-[260px]" : "max-w-[220px]"} ${
        hidden || !position ? "opacity-0" : isCopyShown || isLegendOpen ? "opacity-90" : "opacity-70"}`}
      style={{ left: position?.left ?? 0, top: position?.top ?? 0 }}
    >
      {isLegendOpen ? (
        <CellLegend {...legend} />
      ) : (
        <>
          {copied()}
          {isLegendShown && <MoreInfoHint showText={!isCopyShown} />}
        </>
      )}
    </div>
  );
};

export default ClipboardBadge;
