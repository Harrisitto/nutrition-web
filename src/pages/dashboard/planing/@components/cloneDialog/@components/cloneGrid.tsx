import { Check, Lock, LockOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import PlannedMeal from "@src/helpers/plannedMeal";
import { useDaysOfWeek } from "@src/hooks/helpers/language";
import MealHoverCard from "../../shared/hoverCard";
import { useHoverAnchor } from "../../shared/hooks/hoverAnchor";
import { useCloneSelection } from "../context/cloneSelection";
import { primaryButtonStyle, secondaryButtonStyle } from "../../shared/styles";
import { cloneCellStyle, emptyCellStyle, groupButtonStyle } from "../styles";

const GridCell = ({ cell }: { cell: PlannedMeal }) => {
  const { t } = useTranslation();
  const { anchor, show, hide } = useHoverAnchor();
  const selection = useCloneSelection();
  const isKept = selection.isKept(cell.key);
  const isFixed = selection.isFixed(cell.key);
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
        onClick={() => selection.toggleCell(cell.key)}
        className="min-w-0 flex-1 self-stretch p-1.5 text-left"
      >
        <span className="flex items-center gap-1 text-[11px] font-semibold text-dark-green">
          {isKept && <Check className="size-3 shrink-0 text-nutrition-blue" aria-hidden />}
          <span className="truncate">{cell.typeName}</span>
          {/* Como en la tabla: avisa de que sus añadidos irán también al destino, encima de la receta que quede */}
          {cell.extras.length > 0 && (
            <span
              aria-label={t("data:dashboardTable.ingredients.cellBadge", { count: cell.extras.length })}
              className="shrink-0 rounded-full bg-white-green/80 px-1 text-[10px] font-bold text-dark-green"
            >
              +{cell.extras.length}
            </span>
          )}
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
          onClick={() => selection.toggleFixed(cell.key)}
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

/**
 * Cabecera de una comida, un día o «Todas»: un solo botón, con el candado delante del nombre. Pulsarlo mantiene
 * todas sus recetas con candado (cerrado); otra vez, las suelta (abierto)
 */
const GroupButton = ({
  label,
  group,
  align = "justify-center",
}: {
  label: string;
  group: PlannedMeal[];
  align?: string;
}) => {
  const { t } = useTranslation();
  const { isFixed, toggleGroupLocked } = useCloneSelection();
  const ids = group.map((cell) => cell.key);
  const lockedCount = ids.filter(isFixed).length;
  const isLocked = ids.length > 0 && lockedCount === ids.length;
  const LockIcon = isLocked ? Lock : LockOpen;

  return (
    <button
      type="button"
      disabled={!ids.length}
      aria-pressed={lockedCount === 0 ? false : isLocked ? true : "mixed"}
      title={t(`data:dashboardTable.cloneDialog.${isLocked ? "unlockGroup" : "lockGroup"}`, {
        name: label,
      })}
      onClick={() => toggleGroupLocked(ids)}
      className={`${groupButtonStyle(isLocked)} ${align} disabled:opacity-50 disabled:hover:bg-transparent`}
    >
      <LockIcon
        className={`size-3.5 shrink-0 ${isLocked ? "text-nutrition-blue" : "text-text-muted opacity-60"}`}
        aria-hidden
      />
      <span className="min-w-0">{label}</span>
    </button>
  );
};

interface CloneGridProps {
  /** Días del origen: los siete de la semana, o uno */
  days: FromDate[];
  /** Todas las comidas, en el orden de la tabla */
  mealSlots: { id: number; name: string | null }[];
  /** Comidas sin receta: su clave (PlannedMeal.key) y el nombre de su tipo */
  freeMeals: ReadonlyMap<string, string>;
}

/**
 * Segundo paso: días en columnas y comidas en filas. Pulsar una celda mantiene o suelta su receta; pulsar una
 * comida, un día o «Todas», las de su grupo. Las libres o vacías salen apagadas y las filas sin ninguna receta no
 * salen
 */
const CloneGrid = ({ days, mealSlots, freeMeals }: CloneGridProps) => {
  const { t } = useTranslation();
  const daysOfWeek = useDaysOfWeek();
  const { cells, kept, isSaving, confirm, close } = useCloneSelection();

  const rows = mealSlots.filter((slot) => cells.some((cell) => cell.mealId === slot.id));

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
                <GroupButton
                  label={t("data:dashboardTable.cloneDialog.all")}
                  group={cells}
                  align="justify-start"
                />
              </th>
              {days.map((day) => {
                const date = day.save();
                return (
                  <th key={date}>
                    <GroupButton
                      label={daysOfWeek[day.weekdayIndex]}
                      group={cells.filter((cell) => cell.date === date)}
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((slot) => (
              <tr key={slot.id}>
                <th scope="row" className="align-middle">
                  <GroupButton
                    label={slot.name ?? ""}
                    group={cells.filter((cell) => cell.mealId === slot.id)}
                    align="justify-start"
                  />
                </th>
                {days.map((day) => {
                  const date = day.save();
                  const cell = cells.find((el) => el.date === date && el.mealId === slot.id);
                  return (
                    <td key={date} className="h-full p-0">
                      {cell ? (
                        <GridCell cell={cell} />
                      ) : (
                        <div className={emptyCellStyle}>
                          {freeMeals.get(PlannedMeal.key(date, slot.id)) ?? "-"}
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
            kept: kept.length,
            total: cells.length,
            fixed: kept.filter((meal) => meal.is_fixed).length,
          })}
        </p>
        <button type="button" onClick={close} disabled={isSaving} className={secondaryButtonStyle}>
          {t("system:messages.cancel")}
        </button>
        <button
          type="button"
          onClick={confirm}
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
