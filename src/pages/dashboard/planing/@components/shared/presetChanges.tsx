import { useTranslation } from "react-i18next";
import { MACRO_KEYS, Macros } from "@src/helpers/macros";
import { useFetchMeals } from "@src/services/tanstack/data/meals";
import type { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";
import MealMacrosLine from "./macrosLine";

type DayMeals = NonNullable<ReturnType<typeof useFetchPlaningMealsForDate>["data"]>;

const isSameMacros = (a: Macros, b: Macros) => MACRO_KEYS.every((key) => Math.round(a[key]) === Math.round(b[key]));

/**
 * Al guardar un día como preajuste, las comidas que no se guardan tal cual: su tipo es el más parecido a lo pautado, o
 * no hay ninguno. Nada si todas llevan los macros de su tipo
 */
const PresetChanges = ({ meals, noTypeText }: { meals: DayMeals; /** Qué pasa con las que no tienen tipo */ noTypeText: string }) => {
  const { t } = useTranslation();
  // También las ocultas en la configuración: un preajuste guarda todas las comidas del día
  const { data: slots = [] } = useFetchMeals({ onlyVisible: false });

  const changed = slots.flatMap(({ id, name }) => {
    const meal = meals.find((el) => el.meal_id === id);
    if (!meal) return [];
    const planned = Macros.prescribed(meal);
    const saved = meal.type && Macros.ofType(meal.type);
    if (meal.type && (!planned || !saved || isSameMacros(planned, saved))) return [];
    return [{ id, name, planned, typeName: meal.type?.name ?? null }];
  });
  if (changed.length === 0) return null;

  return (
    <ul className="space-y-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-800">
      {changed.map(({ id, name, planned, typeName }) => (
        <li key={id} className="space-y-1">
          <p>
            <b>{name}</b>: {typeName ? t("forms:preset.day.closestType", { type: typeName }) : noTypeText}
          </p>
          {planned && <MealMacrosLine macros={planned} />}
        </li>
      ))}
    </ul>
  );
};

export default PresetChanges;
