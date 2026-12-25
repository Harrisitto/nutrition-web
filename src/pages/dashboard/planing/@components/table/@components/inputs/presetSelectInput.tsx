import { useTranslation } from "react-i18next";
import { useState } from "react";
import SelectEditor from "./default/selectInput";
import ClearDayConfirm from "./clearDayConfirm";
import { Macros } from "@src/helpers/macros";
import { useFetchPresets } from "@src/services/tanstack/user/preset";
import { useFetchPlaningMealsForDate, useMutatePlaningMeals } from "@src/services/tanstack/user/meals";
import { hasPlanningContent, useFetchPlanning, useMutatePlaning } from "@src/services/tanstack/user/planing";
import type FromDate from "@src/helpers/dates";

type PresetOption = NonNullable<ReturnType<typeof useFetchPresets>["data"]>[number];

interface PresetDayEditorProps {
  date: FromDate;
  onClose: () => void;
}

/** Pone un preajuste en el día. «Limpiar», solo si el día tiene algo, lo vacía después de preguntar */
const PresetDayEditor = ({ onClose, date }: PresetDayEditorProps) => {
  const { t } = useTranslation();
  const { data: presets = [], isLoading, isError } = useFetchPresets();
  const { data: weekMeals } = useFetchPlaningMealsForDate({ date });
  const { data: weekDays } = useFetchPlanning({ forDate: date });
  const upsertMeals = useMutatePlaningMeals({
    forDate: date,
  });
  const upsertPlaning = useMutatePlaning();
  const [isClearing, setIsClearing] = useState(false);

  const emptyText = isError ? "system:messages.error" : "data:dashboardTable.presetDay.empty";
  const day = date.save();
  const hasContent =
    !!weekMeals?.some((meal) => meal.date === day) ||
    !!weekDays?.some((el) => el.date === day && hasPlanningContent(el));

  const handleSave = (preset: PresetOption) => {
    Promise.all([
      upsertMeals.mutateAsync(preset.meals.map((meal) => ({
        meal_id: meal.meal.id,
        target: Macros.ofType(meal.type),
      }))),
      upsertPlaning.mutateAsync({
        date,
        comment: preset.comment ?? "",
        training_hc: preset.training_hc,
      }),
    ]).finally(onClose);
  };

  if (isClearing) {
    return <ClearDayConfirm date={date} onCancel={() => setIsClearing(false)} onDone={onClose} />;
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

export default PresetDayEditor;
