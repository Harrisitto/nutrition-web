import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import ModalShell from "@src/pages/dashboard/planing/@components/shared/portal";
import type FromDate from "@src/helpers/dates";
import { useFetchMeals } from "@src/services/tanstack/data/meals";
import { useFetchPlanning } from "@src/services/tanstack/user/planing";
import { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";
import { useFetchMealMacrosForDateRange } from "@src/services/tanstack/user/macros";
import { parseGenerateError, useGeneratePlaningDay } from "@src/services/tanstack/user/generate";
import { cancelButtonStyle, confirmButtonStyle } from "@src/pages/dashboard/planing/@components/shared/styles";

interface AutoGenerateEditorProps {
  date: FromDate;
  onClose: () => void;
}

const AutoGenerateEditor = ({ date, onClose }: AutoGenerateEditorProps) => {
  const { t } = useTranslation();
  const mealsQuery = useFetchMeals();
  const planingQuery = useFetchPlanning();
  const userMeals = useFetchPlaningMealsForDate();
  // Misma semana que userMeals y que la tabla: comparten caché
  const mealMacros = useFetchMealMacrosForDateRange();
  const generate = useGeneratePlaningDay();
  const [message, setMessage] = useState<string | null>(null);
  // `null` hasta que el usuario toque algo: por defecto todas las comidas
  // visibles, sin tener que sincronizar el estado cuando carga la query.
  const [selected, setSelected] = useState<Set<number> | null>(null);

  const meals = useMemo(() => mealsQuery.data ?? [], [mealsQuery.data]);
  const selectedIds = useMemo(
    () => selected ?? new Set(meals.map((meal) => meal.id)),
    [selected, meals],
  );

  const day = useMemo(
    () => planingQuery.data?.find((el) => el.date === date.save()),
    [planingQuery.data, date],
  );

  const dayMeals = useMemo(
    () => (userMeals.data ?? []).filter((meal) => meal.date === date.save()),
    [userMeals.data, date],
  );

  // Kcal de la base de datos (receta y adicionales), como la celda y el total del día
  const currentKcal = (mealMacros.data ?? [])
    .filter((meal) => meal.date === date.save())
    .reduce((acc, meal) => acc + Number(meal.kcal ?? 0), 0);


  const isReady = !!mealsQuery.data;

  const toggleMeal = (mealId: number) => {
    const next = new Set(selectedIds);
    if (next.has(mealId)) next.delete(mealId);
    else next.add(mealId);
    setSelected(next);
  };

  const handleGenerate = async () => {
    if (selectedIds.size === 0) return;
    setMessage(null);

    // Macros pautadas antes de generar, para saber si la RPC llegó a cambiar algo.
    const macrosKey = (meal: { carbs: number | null; protein: number | null; fat: number | null }) =>
      `${meal.carbs}/${meal.protein}/${meal.fat}`;
    const previousMacros = new Map(
      dayMeals.map((meal) => [meal.meal_id, macrosKey(meal)]),
    );

    try {
      const result = await generate.mutateAsync({
        date,
        mealIds: Array.from(selectedIds),
        trainingKcal: day?.training_kcal ?? 0,
      });

      // Una comida seleccionada que sigue sin fila no tenía historial o el objetivo no la necesitaba.
      const resultIds = new Set(result.map((meal) => meal.meal_id));
      const missing = meals
        .filter((meal) => selectedIds.has(meal.id) && !resultIds.has(meal.id))
        .map((meal) => String(meal.name));
      if (missing.length) {
        setMessage(
          t("data:dashboardTable.autoGenerate.noHistory", {
            meals: missing.join(", "),
          }),
        );
        return;
      }

      const hasChanges = result.some(
        (meal) => previousMacros.get(meal.meal_id) !== macrosKey(meal),
      );
      if (!hasChanges) {
        setMessage(t("data:dashboardTable.autoGenerate.noChanges"));
        return;
      }
      onClose();
    } catch (error) {
      // Sin historial o sin combinacion: ya lo avisa la notificacion del hook
      if (parseGenerateError(error)) return;
      console.error("Error generating day:", error);
      setMessage(t("data:dashboardTable.autoGenerate.error"));
    }
  };

  return (
    <ModalShell
      title={`${t("data:dashboardTable.autoGenerate.title")} (${date.save()})`}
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
                {Math.round(currentKcal)} kcal
              </span>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-dark-green">
                {t("data:dashboardTable.autoGenerate.selectMeals")}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(new Set(meals.map((m) => m.id)))}
                  className="rounded-md px-2 py-1 text-xs font-semibold text-dark-green hover:bg-nutrition-green/20"
                >
                  {t("data:dashboardTable.autoGenerate.selectAll")}
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(new Set())}
                  className="rounded-md px-2 py-1 text-xs font-semibold text-dark-green hover:bg-nutrition-green/20"
                >
                  {t("data:dashboardTable.autoGenerate.selectNone")}
                </button>
              </div>
            </div>

            <ul className="max-h-72 space-y-1 overflow-y-auto">
              {meals.map((meal) => {
                const current = dayMeals.find((m) => m.meal_id === meal.id);
                return (
                  <li key={meal.id}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-fade-green/10">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(meal.id)}
                        onChange={() => toggleMeal(meal.id)}
                        className="accent-dark-green"
                      />
                      <span className="flex-1 text-sm font-semibold text-dark-green">
                        {String(meal.name)}
                      </span>
                      <span className="text-xs text-text-body">
                        {current
                          ? [current.type?.name, `${Math.round(Number(current.kcal ?? 0))} kcal`]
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
            disabled={!isReady || selectedIds.size === 0 || generate.isPending}
            onClick={handleGenerate}
            className={confirmButtonStyle}
          >
            {generate.isPending
              ? t("data:dashboardTable.autoGenerate.generating")
              : t("data:dashboardTable.autoGenerate.confirm")}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

export default AutoGenerateEditor;
