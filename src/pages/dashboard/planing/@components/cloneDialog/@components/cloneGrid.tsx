import { Check, Lock, LockOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { useDaysOfWeek } from "@src/hooks/helpers/language";
import type { KeptMeal } from "@src/services/tanstack/user/meals";
import MealHoverCard from "../../table/@components/mealPreview/hoverCard";
import { useHoverAnchor } from "../../table/hooks/hoverAnchor";
import { mealCellId, useCloneSelection, type CloneCell } from "../hooks/cloneSelection";
import {
  cloneCellStyle,
  emptyCellStyle,
  groupButtonStyle,
  primaryButtonStyle,
  secondaryButtonStyle,
} from "../styles";

const GridCell = ({
  cell,
  isKept,
  isFixed,
  onToggle,
  onToggleFixed,
}: {
  cell: CloneCell;
  isKept: boolean;
  isFixed: boolean;
  onToggle: () => void;
  onToggleFixed: () => void;
}) => {
  const { t } = useTranslation();
  const { anchor, show, hide } = useHoverAnchor();
  const LockIcon = isFixed ? Lock : LockOpen;
  const lockLabel = t(`data:dashboardTable.cloneDialog.${isFixed ? "unlock" : "lock"}`);

  return (
    <div
      className={cloneCellStyle(isKept)}
      onMouseEnter={(e) => show(e.currentTarget)}
      onMouseLeave={hide}
    >
      <button
        type="button"
        aria-pressed={isKept}
        onClick={onToggle}
        className="min-w-0 flex-1 self-stretch p-1.5 text-left"
      >
        <span className="flex items-center gap-1 text-[11px] font-semibold text-dark-green">
          {isKept && <Check className="size-3 shrink-0 text-nutrition-blue" aria-hidden />}
          <span className="truncate">{cell.typeName}</span>
        </span>
        <span
          className={`line-clamp-2 text-[11px] leading-tight ${isKept ? "text-text-body" : "text-text-muted"}`}
        >
          {cell.recipeName}
        </span>
      </button>
      {isKept && (
        <button
          type="button"
          aria-pressed={isFixed}
          aria-label={lockLabel}
          title={lockLabel}
          onClick={onToggleFixed}
          className={`m-0.5 shrink-0 rounded-md p-1 transition-colors hover:bg-white-green ${
            isFixed ? "text-dark-green" : "text-text-muted opacity-60"
          }`}
        >
          <LockIcon className="size-3.5" aria-hidden />
        </button>
      )}
      {anchor && (
        <MealHoverCard
          date={new FromDate(cell.date)}
          mealId={cell.mealId}
          title={cell.recipeName}
          anchor={anchor}
        />
      )}
    </div>
  );
};

interface CloneGridProps {
  /** Días del origen: los siete de la semana, o uno */
  days: FromDate[];
  /** Todas las comidas, en el orden de la tabla */
  mealSlots: { id: number; name: string | null }[];
  /** Comidas con receta */
  cells: CloneCell[];
  /** Comidas sin receta: su id ("fecha-comida") y el nombre de su tipo */
  freeMeals: ReadonlyMap<string, string>;
  isSaving: boolean;
  onConfirm: (keep: KeptMeal[]) => void;
  onClose: () => void;
}

/**
 * Segundo paso: días en columnas y comidas en filas. Pulsar una celda mantiene o suelta su receta; pulsar una
 * comida, un día o «Todas», las de su grupo. Las libres o vacías salen apagadas y las filas sin ninguna receta no
 * salen
 */
const CloneGrid = ({
  days,
  mealSlots,
  cells,
  freeMeals,
  isSaving,
  onConfirm,
  onClose,
}: CloneGridProps) => {
  const { t } = useTranslation();
  const daysOfWeek = useDaysOfWeek();
  const selection = useCloneSelection(cells);

  const rows = mealSlots.filter((slot) => cells.some((cell) => cell.mealId === slot.id));

  /**
   * Cabecera de una comida, un día o «Todas»: pulsarla mantiene o suelta sus recetas. Con alguna mantenida, al lado
   * sale su candado, que se pone o se quita a todas las mantenidas del grupo. Sin ninguna, su hueco queda reservado,
   * para que el texto no se mueva
   */
  const renderGroup = (label: string, group: CloneCell[], align = "text-center") => {
    const ids = group.map((cell) => cell.id);
    const keptIds = ids.filter(selection.isKept);
    const isGroupFixed = keptIds.length > 0 && keptIds.every(selection.isFixed);
    const LockIcon = isGroupFixed ? Lock : LockOpen;
    const lockLabel = t(
      `data:dashboardTable.cloneDialog.${isGroupFixed ? "unlockGroup" : "lockGroup"}`,
      { name: label },
    );
    return (
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          disabled={!ids.length}
          aria-pressed={
            keptIds.length === 0 ? false : keptIds.length === ids.length ? true : "mixed"
          }
          onClick={() => selection.toggleGroup(ids)}
          className={`${groupButtonStyle} min-w-0 flex-1 ${align} disabled:opacity-50 disabled:hover:bg-transparent`}
        >
          {label}
        </button>
        {keptIds.length > 0 ? (
          <button
            type="button"
            aria-pressed={isGroupFixed}
            aria-label={lockLabel}
            title={lockLabel}
            onClick={() => selection.toggleGroupFixed(ids)}
            className={`shrink-0 rounded-md p-1 transition-colors hover:bg-nutrition-green/10 ${
              isGroupFixed ? "text-dark-green" : "text-text-muted opacity-60"
            }`}
          >
            <LockIcon className="size-3.5" aria-hidden />
          </button>
        ) : (
          <span className="size-[22px] shrink-0" aria-hidden />
        )}
      </div>
    );
  };

  return (
    <>
      <p className="text-xs text-text-muted">{t("data:dashboardTable.cloneDialog.gridHint")}</p>
      <div className="max-h-[60vh] overflow-auto [scrollbar-width:thin]">
        {/* h-px: las celdas ocupan toda la altura de su fila (h-full) */}
        <table className="h-px w-full table-fixed border-separate border-spacing-1">
          <thead>
            <tr>
              {/* Ancho para el nombre de la comida y su candado */}
              <th className="w-28">
                {renderGroup(t("data:dashboardTable.cloneDialog.all"), cells, "text-left")}
              </th>
              {days.map((day) => {
                const date = day.save();
                return (
                  <th key={date}>
                    {renderGroup(
                      daysOfWeek[(day.getDay() + 6) % 7],
                      cells.filter((cell) => cell.date === date),
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((slot) => (
              <tr key={slot.id}>
                <th scope="row" className="align-middle">
                  {renderGroup(
                    slot.name ?? "",
                    cells.filter((cell) => cell.mealId === slot.id),
                    "text-left",
                  )}
                </th>
                {days.map((day) => {
                  const date = day.save();
                  const cell = cells.find((el) => el.date === date && el.mealId === slot.id);
                  return (
                    <td key={date} className="h-full p-0">
                      {cell ? (
                        <GridCell
                          cell={cell}
                          isKept={selection.isKept(cell.id)}
                          isFixed={selection.isFixed(cell.id)}
                          onToggle={() => selection.toggleCell(cell.id)}
                          onToggleFixed={() => selection.toggleFixed(cell.id)}
                        />
                      ) : (
                        <div className={emptyCellStyle}>
                          {freeMeals.get(mealCellId(date, slot.id)) ?? "-"}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <p aria-live="polite" className="mr-auto text-xs text-text-muted">
          {t("data:dashboardTable.cloneDialog.summary", {
            kept: selection.kept.length,
            total: cells.length,
            fixed: selection.kept.filter((meal) => meal.is_fixed).length,
          })}
        </p>
        <button type="button" onClick={onClose} disabled={isSaving} className={secondaryButtonStyle}>
          {t("system:messages.cancel")}
        </button>
        <button
          type="button"
          onClick={() => onConfirm(selection.kept)}
          disabled={isSaving}
          className={primaryButtonStyle}
        >
          {t("data:dashboardTable.cloneDialog.confirm")}
        </button>
      </div>
    </>
  );
};

export default CloneGrid;
