import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import ModalShell from "@src/components/global/ModalShell";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import type { Form } from "@src/hooks/form/class";
import { defineField, type FormValues } from "@src/hooks/form/types";
import { getMealNames, useFetchMeals } from "@src/services/tanstack/data/meals";
import { useFetchUsualMeals } from "@src/services/tanstack/user/meals";
import { cancelButtonStyle, confirmButtonStyle } from "@src/pages/dashboard/planing/@components/shared/styles";
import { useTableActions } from "../../../../context/actions";
import type { CellEditorProps } from "../../@shared/data";
import type { AutoGenerateCell } from "../data";

// Un campo por comida, con su id
const mealField = (id: number, isSelected: boolean) =>
  defineField({ id: `${id}` as const, type: "checkbox", currentValue: isSelected, inputProps: {} });

type MealsConfig = ReturnType<typeof mealField>[];

const getSelectedIds = (values: FormValues<MealsConfig>) =>
  new Set(Object.entries(values).flatMap(([id, isSelected]) => (isSelected ? [Number(id)] : [])));

const MealCheckbox = ({ form, mealId }: { form: Form<MealsConfig>; mealId: number }) => {
  const { value, onChange } = useField(form, `${mealId}`);
  return (
    <input
      type="checkbox"
      checked={value}
      onChange={(event) => onChange(event.target.checked)}
      className="accent-dark-green"
    />
  );
};

const AutoGenerateEditor = ({ cell, onClose }: CellEditorProps<AutoGenerateCell>) => {
  const { t } = useTranslation();
  const mealsQuery = useFetchMeals({ onlyVisible: false });
  const { data: marked } = useFetchMeals();
  const habitualQuery = useFetchUsualMeals({ date: cell.day.save(), onlyHabitual: true });
  const actions = useTableActions();
  const [isPending, setIsPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const meals = useMemo(() => mealsQuery.data ?? [], [mealsQuery.data]);
  // Al abrir, marcadas las habituales del cliente; sin ninguna (o si no se pueden leer), las marcadas en «Filas visibles»
  // Se fija una vez, con los datos ya refrescados: un refetch posterior no pisa lo que se haya marcado a mano
  const [initialIds, setInitialIds] = useState<string | null>(null);
  const preselected = habitualQuery.data?.length ? habitualQuery.data : (marked ?? []).map(({ id }) => id);
  // Depende de los ids y no de `meals`: un refetch que solo cambie nombres u orden no borra lo marcado
  const mealIds = meals.map(({ id }) => id).sort((a, b) => a - b).join(",");
  if (initialIds === null && marked && !habitualQuery.isFetching) {
    setInitialIds([...preselected].sort((a, b) => a - b).join(","));
  }
  const isReady = !!mealsQuery.data && initialIds !== null;
  const config = useMemo(() => {
    if (initialIds === null || !mealIds) return [];
    const selected = new Set(initialIds.split(",").map(Number));
    return mealIds.split(",").map(Number).map((id) => mealField(id, selected.has(id)));
  }, [mealIds, initialIds]);
  const { form, derivedState: selectedIds } = useForm({ config, calculateDerivedState: getSelectedIds });

  const setAll = (isSelected: boolean) => meals.forEach(({ id }) => form.requestUpdate(`${id}`, isSelected));

  const handleGenerate = async () => {
    if (selectedIds.size === 0) return;
    setMessage(null);

    setIsPending(true);
    try {
      const result = await cell.generate(Array.from(selectedIds), actions);

      const warnings = [
        result.missingIds.length &&
          t("data:dashboardTable.autoGenerate.noHistory", { meals: getMealNames(meals, result.missingIds) }),
        result.noRecipeIds.length &&
          t("data:dashboardTable.autoGenerate.noRecipe", { meals: getMealNames(meals, result.noRecipeIds) }),
        !result.hasChanges && t("data:dashboardTable.autoGenerate.noChanges"),
      ].filter(Boolean);
      if (warnings.length) {
        setMessage(warnings.join(" "));
        return;
      }

      onClose();
    } catch {
      // El aviso ya lo da useGeneratePlaningDay; la ventana sigue abierta para reintentar
    } finally {
      setIsPending(false);
    }
  };

  return (
    <ModalShell
      title={`${t("data:dashboardTable.autoGenerate.title")} (${cell.date})`}
      onClose={onClose}
    >
      <div className="space-y-3">
        <p className="text-sm text-text-body">
          {t("data:dashboardTable.autoGenerate.description")}
        </p>

        {!isReady ? (
          <p className="text-xs text-text-body">
            {t("data:dashboardTable.autoGenerate.loading")}
          </p>
        ) : (
          <>
            <div className="rounded-lg bg-fade-green/10 px-3 py-2 text-xs font-semibold text-dark-green">
              <span>
                {t("data:dashboardTable.autoGenerate.current")}:{" "}
                {Math.round(cell.kcal)} kcal
              </span>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-dark-green">
                {t("data:dashboardTable.autoGenerate.selectMeals")}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAll(true)}
                  className="rounded-md px-2 py-1 text-xs font-semibold text-dark-green hover:bg-nutrition-green/20"
                >
                  {t("data:dashboardTable.autoGenerate.selectAll")}
                </button>
                <button
                  type="button"
                  onClick={() => setAll(false)}
                  className="rounded-md px-2 py-1 text-xs font-semibold text-dark-green hover:bg-nutrition-green/20"
                >
                  {t("data:dashboardTable.autoGenerate.selectNone")}
                </button>
              </div>
            </div>

            <ul className="max-h-72 space-y-1 overflow-y-auto">
              {meals.map((meal) => {
                const current = cell.meals.find((m) => m.meal_id === meal.id);
                return (
                  <li key={meal.id}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-fade-green/10">
                      <MealCheckbox form={form} mealId={meal.id} />
                      <span className="flex-1 text-sm font-semibold text-dark-green">
                        {String(meal.name)}
                      </span>
                      <span className="text-xs text-text-body">
                        {current
                          ? [current.type?.name, `${Math.round(cell.mealKcal.get(meal.id) ?? 0)} kcal`]
                              .filter(Boolean)
                              .join(" · ")
                          : "-"}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {!!message && (
          <p className="text-xs font-semibold text-dark-green">{message}</p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={cancelButtonStyle}
          >
            {t("data:dashboardTable.autoGenerate.cancel")}
          </button>
          <button
            type="button"
            autoFocus
            disabled={!isReady || selectedIds.size === 0 || isPending}
            onClick={handleGenerate}
            className={confirmButtonStyle}
          >
            {isPending
              ? t("data:dashboardTable.autoGenerate.generating")
              : t("data:dashboardTable.autoGenerate.confirm")}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

export default AutoGenerateEditor;
