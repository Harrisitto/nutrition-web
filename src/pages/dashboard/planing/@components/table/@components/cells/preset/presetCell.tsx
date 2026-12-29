import { memo } from "react";
import { useTranslation } from "react-i18next";
import { useDaysOfWeek } from "@src/hooks/helpers/language";
import PresetDayEditor from "./@components/presetSelectInput";
import { highlightRingOnDarkStyle, sectionHeaderBoxStyle } from "../../../styles";
import { useTableActions } from "../../../context/actions";
import DraggableCell from "../draggableCell";
import type { CellProps } from "../@shared/data";
import type { PresetCell } from "./data";

const CellPresetDay = ({ cell, isEditing, isHighlighted }: CellProps<PresetCell>) => {
  const { t, i18n } = useTranslation();
  const { open, close } = useTableActions();
  const date = cell.day;
  const dayName = useDaysOfWeek()[date.weekdayIndex];
  // La fecha bajo el nombre: la semana se lee sin subir al calendario, también cuando cambia de mes
  const dayDate = date.toLocaleDateString(i18n.language, { day: "numeric", month: "short" });
  const isToday = date.isToday();

  return (
    <>
      {/* Arrastrar el día sobre otro clona sus comidas allí (ver requestDayClone en index.tsx) */}
      <DraggableCell data={{ kind: "day", date: cell.date }}>
        {() => (
          <button
            type="button"
            onClick={() => open(cell)}
            className={`${sectionHeaderBoxStyle} w-full cursor-pointer capitalize transition-colors hover:bg-dark-green ${
              isHighlighted ? highlightRingOnDarkStyle : ""
            }`}
          >
            <span>{dayName}</span>
            <span
              title={isToday ? t("data:calendar.today") : undefined}
              className={`mt-0.5 rounded px-1.5 text-[11px] font-medium normal-case tracking-normal ${
                isToday ? "bg-white-green font-bold text-nutrition-green" : "text-white-green/75"
              }`}
            >
              {dayDate}
            </span>
          </button>
        )}
      </DraggableCell>

      {isEditing && <PresetDayEditor onClose={close} date={date} />}
    </>
  );
};

export default memo(CellPresetDay);
