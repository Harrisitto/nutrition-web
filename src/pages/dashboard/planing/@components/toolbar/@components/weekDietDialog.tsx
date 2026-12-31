import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { useFetchDiets } from "@src/services/tanstack/data/diets";
import { useFetchMealIngredientsForDate, type MealIngredient } from "@src/services/tanstack/data/ingredients";
import { useFetchMeals } from "@src/services/tanstack/data/meals";
import { dialogSaveKey } from "@src/services/tanstack/queryClient";
import { useFetchClientCustomRecipes } from "@src/services/tanstack/user/customRecipes";
import { useCreateDietFromRecipes, type DietMealRecipe } from "@src/services/tanstack/user/diet";
import { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";
import { useNotification } from "@src/store/slices/notification/hook";
import { useAppSelector } from "@src/store/store";
import NameScopeEditor from "@src/pages/dashboard/planing/@components/table/@components/inputs/default/nameScopeInput";

type WeekMeal = NonNullable<ReturnType<typeof useFetchPlaningMealsForDate>["data"]>[number];
type MealSlot = { date: string; mealId: number };

/**
 * Lo que entra en la dieta. Una dieta guarda recetas por comida, sin días ni cantidades: la misma receta en la misma
 * comida entra una vez, y los alimentos añadidos no tienen sitio
 */
const weekDiet = (meals: WeekMeal[], ingredients: MealIngredient[]) => {
  const slotKey = (date: string | null, mealId: number | null) => `${date}-${mealId}`;
  const withExtras = new Set(
    ingredients.filter((line) => line.recipe_id === null).map((line) => slotKey(line.date, line.meal_id)),
  );
  const recipes = new Map<string, DietMealRecipe>();
  const losesExtras: MealSlot[] = [];
  const leftOut: MealSlot[] = [];

  meals.forEach(({ date, meal_id, recipe }) => {
    const slot = { date: date ?? "", mealId: meal_id };
    // Sin receta, con una por defecto (id negativo, «Comida libre») o con una que el nutricionista no puede ver
    if (!recipe?.name || recipe.id <= 0) {
      leftOut.push(slot);
      return;
    }
    recipes.set(`${meal_id}-${recipe.id}`, { meal_id, recipe_id: recipe.id });
    if (withExtras.has(slotKey(date, meal_id))) losesExtras.push(slot);
  });

  return { recipes: [...recipes.values()], losesExtras, leftOut };
};

/** Comidas de la semana, una línea por día y en el orden de la tabla */
const SlotList = ({ title, slots }: { title: string; slots: MealSlot[] }) => {
  const language = useLanguageCode();
  // También las ocultas en la configuración: están planificadas igual
  const { data: meals = [] } = useFetchMeals({ onlyVisible: false });
  if (slots.length === 0) return null;

  const days = [...new Set(slots.map((slot) => slot.date))].sort();
  return (
    <div className="rounded-lg bg-amber-50 px-3 py-2 text-amber-800">
      <p>{title}</p>
      <ul>
        {days.map((day) => (
          <li key={day}>
            <b>{new FromDate(day).toLocaleDateString(language, { weekday: "short", day: "numeric" })}</b>:{" "}
            {meals
              .filter((meal) => slots.some((slot) => slot.date === day && slot.mealId === meal.id))
              .map((meal) => meal.name)
              .join(", ")}
          </li>
        ))}
      </ul>
    </div>
  );
};

/** Crea una dieta con las recetas de la semana seleccionada y, si se quiere, se la asigna al cliente */
const WeekDietDialog = ({ onClose }: { onClose: () => void }) => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  const selectedDay = useAppSelector((state) => state.config.selectedDay);
  const { data: client } = useFetchSingleUser();
  const { data: diets } = useFetchDiets();
  const mealsQuery = useFetchPlaningMealsForDate();
  const ingredientsQuery = useFetchMealIngredientsForDate();
  // Los demás clientes no ven las recetas de este: no pueden ir en la plantilla
  const clientRecipesQuery = useFetchClientCustomRecipes();
  const { mutateAsync: createDiet } = useCreateDietFromRecipes({ mutationKey: dialogSaveKey });
  const { add: addNotification } = useNotification();
  const [isAssigned, setIsAssigned] = useState(true);

  const queries = [mealsQuery, ingredientsQuery, clientRecipesQuery];
  const isError = queries.some((query) => query.isError);
  // Mientras se refrescan, lo que hay en caché puede no ser lo que se acaba de cambiar en la tabla
  const isReady = !!client && !isError && queries.every((query) => !!query.data && !query.isFetching);
  const { recipes, losesExtras, leftOut } = useMemo(
    () => weekDiet(mealsQuery.data ?? [], ingredientsQuery.data ?? []),
    [mealsQuery.data, ingredientsQuery.data],
  );
  const hasClientRecipe = !!clientRecipesQuery.data?.some((own) => recipes.some((el) => el.recipe_id === own.id));
  const currentDiet = client?.diet_id ? diets?.find((diet) => diet.id === client.diet_id) : undefined;

  const handleSave = async ({ name, isForAll }: { name: string; isForAll: boolean }) => {
    if (!client) return false;
    try {
      // Solo para este cliente, la dieta no tiene plantilla: sin asignársela no serviría de nada
      await createDiet({ clientId: client.id, name, recipes, isForAll, isAssigned: !isForAll || isAssigned });
      addNotification({
        type: "success",
        message: "data:diets.week.created",
        params: { diet: name, count: recipes.length },
      });
      return true;
    } catch {
      // El aviso ya lo da la mutación
      return false;
    }
  };

  return (
    <NameScopeEditor
      title={t("data:diets.week.title")}
      initialName={t("data:diets.week.name", {
        date: new FromDate(selectedDay)
          .thisMonday()
          .toLocaleDateString(language, { day: "numeric", month: "long" }),
      })}
      // Tampoco mientras no se sabe de quién son las recetas
      isAllDisabled={hasClientRecipe || !isReady}
      isSaveDisabled={!isReady || recipes.length === 0}
      options={(isForAll) => (
        <label className="flex items-center gap-2 text-sm text-dark-green has-[:disabled]:opacity-60">
          <input
            type="checkbox"
            checked={!isForAll || isAssigned}
            disabled={!isForAll}
            onChange={(e) => setIsAssigned(e.target.checked)}
            className="accent-dark-green"
          />
          {t("data:diets.week.assign", { name: client?.name ?? "" })}
        </label>
      )}
      help={(isForAll) =>
        !isReady ? (
          <p>{t(isError ? "system:messages.error" : "system:messages.loading")}</p>
        ) : recipes.length === 0 ? (
          <p>{t("data:diets.week.empty")}</p>
        ) : (
          <>
            <p className="font-semibold text-dark-green">{t("data:diets.week.count", { count: recipes.length })}</p>
            <p>{t(`data:diets.week.${isForAll ? "allHelp" : "clientHelp"}`)}</p>
            {hasClientRecipe && <p>{t("data:diets.week.clientRecipes")}</p>}
            {currentDiet && (!isForAll || isAssigned) && (
              <p>{t("data:diets.week.replaces", { diet: currentDiet.name || t("data:diets.list.untitled") })}</p>
            )}
            <div className="max-h-48 space-y-2 overflow-y-auto">
              <SlotList title={t("data:diets.week.losesExtras")} slots={losesExtras} />
              <SlotList title={t("data:diets.week.leftOut")} slots={leftOut} />
            </div>
          </>
        )
      }
      onSave={handleSave}
      onClose={onClose}
    />
  );
};

export default WeekDietDialog;
