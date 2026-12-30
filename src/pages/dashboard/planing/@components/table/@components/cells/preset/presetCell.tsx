import { memo } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useDaysOfWeek } from "@src/hooks/helpers/language";
import { highlightRingOnDarkStyle, sectionHeaderBoxStyle } from "../../../styles";
import { useTableActions } from "../../../context/actions";
import DraggableCell from "../draggableCell";
import type { CellProps } from "../@shared/data";
import type { PresetCell } from "./data";

const CellPresetDay = ({ cell, isHighlighted }: CellProps<PresetCell>) => {
  const { t, i18n } = useTranslation();
  const { open } = useTableActions();
  const date = cell.day;
  const dayName = useDaysOfWeek()[date.weekdayIndex];
  // La fecha bajo el nombre: la semana se lee sin subir al calendario, también cuando cambia de mes
  const dayDate = date.toLocaleDateString(i18n.language, { day: "numeric", month: "short" });
  const isToday = date.isToday();

  return (
    // Arrastrar el día sobre otro clona sus comidas allí (ver PresetCell.copyTo)
    <DraggableCell cell={cell}>
      {() => (
        <button
          type="button"
          onClick={() => open(cell)}
          aria-haspopup="dialog"
          title={t("data:dashboardTable.presetDay.hint")}
          className={`${sectionHeaderBoxStyle} group w-full cursor-pointer capitalize transition-colors ${
            isToday ? "bg-nutrition-blue hover:bg-gray-blue-700" : "bg-nutrition-green hover:bg-dark-green"
          } ${
            isHighlighted ? highlightRingOnDarkStyle : ""
          }`}
        >
          {/* La flecha dice que se abre algo; el hueco de la izquierda deja el nombre centrado */}
          <span className="flex items-center gap-0.5 pl-3.5">
            {dayName}
            <ChevronDown className="size-3 shrink-0 opacity-70 transition-opacity group-hover:opacity-100" aria-hidden />
          </span>
          <span
            title={isToday ? t("data:calendar.today") : undefined}
            className="mt-0.5 px-1.5 text-[11px] font-medium normal-case tracking-normal text-white-green/75"
          >
            {dayDate}
          </span>
        </button>
      )}
    </DraggableCell>
  );
};

export default memo(CellPresetDay);
