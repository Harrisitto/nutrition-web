import { useTranslation } from "react-i18next";
import { MACRO_KEYS, Macros } from "@src/helpers/macros";
import MealMacrosLine from "@src/pages/dashboard/planing/@components/shared/macrosLine";
import { useFetchAllMealTypes, useFetchMeals } from "@src/services/tanstack/data/meals";
import { type PlannedDay, usePresetDraft } from "./hook";

const isSameMacros = (a: Macros, b: Macros) => MACRO_KEYS.every((key) => Math.round(a[key]) === Math.round(b[key]));

// Comidas del día que no se guardan tal cual: su tipo es el más parecido a lo pautado, o no hay ninguno
const useChangedMeals = (meals: PlannedDay["meals"]) => {
  const mealsQuery = useFetchMeals({ onlyVisible: false });
  const typesQuery = useFetchAllMealTypes();

  return (mealsQuery.data ?? []).flatMap(({ id, name }) => {
    const meal = meals.find((el) => el.meal_id === id);
    if (!meal) return [];
    const planned = Macros.prescribed(meal);
    const type = typesQuery.data?.find((el) => el.id === meal.type?.id);
    const saved = type && Macros.ofType(type);
    if (meal.type && (!planned || !saved || isSameMacros(planned, saved))) return [];
    return [{ id, name, planned, typeName: meal.type?.name ?? null }];
  });
};

const Notice = ({ day }: { day: PlannedDay }) => {
  const { t } = useTranslation();
  const changed = useChangedMeals(day.meals);

  return (
    <div className="mb-4 space-y-2 text-sm">
      <p className="text-text-muted">{t("forms:preset.day.saved")}</p>
      {changed.length > 0 && (
        <ul className="space-y-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-800">
          {changed.map(({ id, name, planned, typeName }) => (
            <li key={id} className="space-y-1">
              <p>
                <b>{name}</b>:{" "}
                {typeName ? t("forms:preset.day.closestType", { type: typeName }) : t("forms:preset.day.noType")}
              </p>
              {planned && <MealMacrosLine macros={planned} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/** Al crear un preset con un día de la planificación: qué se guarda de él y qué comidas cambian */
export const DayNotice = () => {
  const { draft } = usePresetDraft();
  return draft?.mode === "day" ? <Notice day={draft.day} /> : null;
};
