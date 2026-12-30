import { useTranslation } from "react-i18next";
import { useState } from "react";
import SelectEditor from "../../../inputs/default/selectInput";
import ClearDayConfirm from "./clearDayConfirm";
import { useFetchPresets } from "@src/services/tanstack/user/preset";
import { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";
import { hasPlanningContent, useFetchPlanning } from "@src/services/tanstack/user/planing";
import { useTableActions } from "../../../../context/actions";
import type { CellEditorProps } from "../../@shared/data";
import type { PresetCell } from "../data";

type PresetOption = NonNullable<ReturnType<typeof useFetchPresets>["data"]>[number];

/** Pone un preajuste en el día. «Limpiar», solo si el día tiene algo, lo vacía después de preguntar */
const PresetPicker = ({ cell, onClose }: Pick<CellEditorProps<PresetCell>, "cell" | "onClose">) => {
  const { t } = useTranslation();
  const actions = useTableActions();
  const { data: presets = [], isLoading, isError } = useFetchPresets();
  const { data: weekMeals } = useFetchPlaningMealsForDate({ date: cell.day });
  const { data: weekDays } = useFetchPlanning({ forDate: cell.day });
  const [isClearing, setIsClearing] = useState(false);

  const emptyText = isError ? "system:messages.error" : "data:dashboardTable.presetDay.empty";
  const hasContent =
    !!weekMeals?.some((meal) => meal.date === cell.date) ||
    !!weekDays?.some((el) => el.date === cell.date && hasPlanningContent(el));

  const handleSave = (preset: PresetOption) => {
    cell.apply(preset, actions).then(onClose);
  };

  if (isClearing) {
    return <ClearDayConfirm cell={cell} onCancel={() => setIsClearing(false)} onDone={onClose} />;
  }

  return (
    <SelectEditor<PresetOption>
      title={t("data:dashboardTable.navigation.presets")}
      options={presets}
      getOptionId={(opt) => opt.id}
      getOptionLabel={(opt) => opt.name}
      onSave={handleSave}
      onClose={onClose}
      onClear={hasContent ? () => setIsClearing(true) : undefined}
      // Un preajuste sustituye las comidas del día: hay que elegirlo, un Enter al abrir no pone el primero
      focusFirst={false}
      showActions={false}
      emptyText={t(isLoading ? "system:messages.loading" : emptyText)}
      searchable
      renderOption={(opt) => (
        <div className="flex flex-col items-center justify-between w-full">
          <p className="text-sm font-semibold text-dark-green w-full align-left">
            {opt.name}
          </p>
          {!!opt.comment && (
            <p className="text-sm text-dark-green">{opt.comment}</p>
          )}
        </div>
      )}
    />
  );
};

export default PresetPicker;
