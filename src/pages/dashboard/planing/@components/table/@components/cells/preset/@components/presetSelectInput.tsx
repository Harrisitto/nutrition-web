import { useTranslation } from "react-i18next";
import { useState } from "react";
import SelectEditor from "../../../inputs/default/selectInput";
import ClearDayConfirm from "./clearDayConfirm";
import { isDialogSaving } from "@src/services/tanstack/queryClient";
import { useFetchPresets } from "@src/services/tanstack/user/preset";
import { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";
import { hasPlanningContent, useFetchPlanning } from "@src/services/tanstack/user/planing";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";
import type { PlannedDay } from "@src/pages/dashboard/preset/components/form/hook";
import { cancelButtonStyle } from "@src/pages/dashboard/planing/@components/shared/styles";
import { useTableActions } from "../../../../context/actions";
import type { CellEditorProps } from "../../@shared/data";
import type { PresetCell } from "../data";

type PresetOption = NonNullable<ReturnType<typeof useFetchPresets>["data"]>[number];

/**
 * Pone un preajuste en el día, y se cierra cuando la tabla ya lo tiene, o, si el día tiene comidas, lo lleva al
 * formulario de preajustes para guardarlo como uno nuevo.
 * «Limpiar», solo si el día tiene algo, lo vacía después de preguntar
 */
const PresetPicker = ({ cell, onClose }: Pick<CellEditorProps<PresetCell>, "cell" | "onClose">) => {
  const { t } = useTranslation();
  const actions = useTableActions();
  const { navigateTo } = useAppNavigation();
  const { data: presets = [], isLoading, isError } = useFetchPresets();
  const { data: weekMeals } = useFetchPlaningMealsForDate({ date: cell.day });
  const { data: weekDays } = useFetchPlanning({ forDate: cell.day });
  const [isClearing, setIsClearing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  const emptyText = isError ? "system:messages.error" : "data:dashboardTable.presetDay.empty";
  const meals = weekMeals?.filter((meal) => meal.date === cell.date) ?? [];
  const planned = weekDays?.find((el) => el.date === cell.date);
  const hasContent = meals.length > 0 || (!!planned && hasPlanningContent(planned));

  const handleSave = async (preset: PresetOption) => {
    if (isApplying) return;
    setIsApplying(true);
    const isApplied = await cell.apply(preset, actions);
    setIsApplying(false);
    // Si falla, la ventana sigue abierta para reintentar
    if (isApplied) onClose();
  };

  // Mientras se pone no se cierra: una hora de entreno cambiada antes de releer el día se guardaría con las de antes
  const handleClose = () => {
    if (!isDialogSaving()) onClose();
  };

  const saveAsPreset = () => {
    const plannedDay: PlannedDay = {
      date: cell.date,
      comment: planned?.comment ?? null,
      training_hc: planned?.training_hc ?? null,
      meals,
    };
    navigateTo(APP_ROUTES.FORM_PRESET, { state: { plannedDay } });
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
      closeOnSave={false}
      onClose={handleClose}
      onClear={hasContent && !isApplying ? () => setIsClearing(true) : undefined}
      // Un preajuste sustituye las comidas del día: hay que elegirlo, un Enter al abrir no pone el primero
      focusFirst={false}
      showActions={false}
      emptyText={t(isLoading ? "system:messages.loading" : emptyText)}
      searchable
      listFooter={
        isApplying ? (
          <p role="status" className="text-right text-xs text-text-body">
            {t("data:dashboardTable.presetDay.applying")}
          </p>
        ) : (
          // Con las dos queries, para no guardar un día a medias
          !!weekDays && meals.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={saveAsPreset}
                // Enter y Espacio pulsan el botón: que no lleguen a la lista, que los usa para elegir
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") e.stopPropagation();
                }}
                className={cancelButtonStyle}
              >
                {t("data:dashboardTable.presetDay.saveAsPreset")}
              </button>
            </div>
          )
        )
      }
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
