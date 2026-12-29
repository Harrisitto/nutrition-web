import { memo } from "react";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import { useDaysOfWeek } from "@src/hooks/helpers/language";
import {
  cellChipStyle,
  expandedRevealStyle,
  highlightRingStyle,
  overflowRevealStyle,
} from "../../../styles";
import { useTableActions } from "../../../context/actions";
import ExpandableCell from "../expandableCell";
import type { CellProps } from "../@shared/data";
import type { RaceCell } from "./data";

const CellRace = ({ cell, isHighlighted }: CellProps<RaceCell>) => {
  const { t } = useTranslation();
  // La fila tiene acción: abrir la celda navega a la página races
  const { open } = useTableActions();
  const dayName = useDaysOfWeek()[cell.day.weekdayIndex];
  const { kcal } = cell;
  const hasRace = kcal !== undefined;

  return (
    <ExpandableCell isExpanded={isHighlighted}>
      <button
        type="button"
        onClick={() => open(cell)}
        aria-label={
          hasRace
            ? t("data:dashboardTable.racesCell", {
                day: dayName,
                kcal,
              })
            : t("data:dashboardTable.racesCellEmpty", { day: dayName })
        }
        className={`group ${cellChipStyle} flex min-h-7 items-center justify-center gap-1 text-dark-green hover:bg-fade-green/25 ${
          isHighlighted ? highlightRingStyle : ""
        }`}
      >
        {hasRace && (
          <>
            <Check size={14} className="shrink-0 text-nutrition-green" />
            <span
              className={`min-w-0 ${overflowRevealStyle} group-hover:whitespace-normal group-hover:[overflow-wrap:anywhere] ${
                isHighlighted ? expandedRevealStyle : ""
              }`}
            >
              {kcal} {t("data:dashboardTable.Kcal")}
            </span>
          </>
        )}
      </button>
    </ExpandableCell>
  );
};

export default memo(CellRace);
