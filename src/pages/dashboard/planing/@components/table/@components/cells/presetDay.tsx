import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import PresetDayEditor from "../inputs/presetSelectInput";
import { highlightRingOnDarkStyle, sectionHeaderBoxStyle } from "../../styles";
import DraggableCell from "./draggableCell";

interface CellPresetDayProps {
  dayName: string;
  date: FromDate;
  isEditing: boolean;
  isHighlighted: boolean;
  openEditor: () => void;
  closeEditor: () => void;
}

const CellPresetDay = ({
  date,
  dayName,
  isEditing,
  isHighlighted,
  openEditor,
  closeEditor,
}: CellPresetDayProps) => {
  const { t, i18n } = useTranslation();
  // La fecha bajo el nombre: la semana se lee sin subir al calendario, también cuando cambia de mes
  const dayDate = date.toLocaleDateString(i18n.language, { day: "numeric", month: "short" });
  const isToday = date.save() === new FromDate().save();

  return (
    <>
      {/* Arrastrar el día sobre otro clona sus comidas allí (ver hooks/copyMeal.ts) */}
      <DraggableCell data={{ kind: "day", date: date.save() }}>
        {() => (
          <button
            type="button"
            onClick={openEditor}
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

      {isEditing && <PresetDayEditor onClose={closeEditor} date={date} />}
    </>
  );
};

export default CellPresetDay;
