import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type FromDate from "@src/helpers/dates";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { planingMealsOptions, type KeptMeal } from "@src/services/tanstack/user/meals";
import { fetchPlanningWeek, hasPlanningContent } from "@src/services/tanstack/user/planing";
import { useNotification } from "@src/store/slices/notification/hook";
import { useAppSelector } from "@src/store/store";

type CloneRequest = { from: FromDate; to: FromDate[] };

/**
 * Al soltar (o pegar) una semana o un día, `request` deja la clonación pendiente de confirmar en CloneDialog si el
 * origen tiene alguna receta (para elegir cuáles se mantienen) o si no tiene ninguna y en el destino hay algo que se
 * perdería. Sin recetas y con el destino vacío no hay nada que preguntar y se clona. Va en el evento y no en un
 * efecto, que en desarrollo se ejecuta dos veces y clonaría dos veces
 */
export const useCloneRequest = ({
  isWeek = false,
  onClone,
}: {
  isWeek?: boolean;
  /** Clona y avisa del resultado. keep null: clonar como siempre */
  onClone: (clone: CloneRequest & { keep: KeptMeal[] | null }) => Promise<unknown>;
}) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const language = useLanguageCode();
  const queryClient = useQueryClient();
  const { addMutationError } = useNotification();
  const [request, setRequest] = useState<(CloneRequest & { hasRecipes: boolean }) | null>(null);
  const isReading = useRef(false);

  const requestClone = useCallback(
    async ({ from, to }: CloneRequest) => {
      if (isReading.current) return;
      isReading.current = true;
      // Las comidas de la semana, o solo las de ese día
      const readMeals = async (date: FromDate) => {
        const meals = await queryClient.fetchQuery({
          ...planingMealsOptions({
            userId,
            language,
            start: date.thisMonday().save(),
            end: date.thisSunday().save(),
          }),
          // Lo que hay ahora, no lo guardado en caché: decide si se pregunta
          staleTime: 0,
        });
        return isWeek ? meals : meals.filter((meal) => meal.date === date.save());
      };
      // Al clonar un día solo se sustituyen sus comidas; al clonar una semana, también entrenos y comentarios
      const hasContent = async (date: FromDate) => {
        if ((await readMeals(date)).length) return true;
        if (!isWeek || !userId) return false;
        const days = await fetchPlanningWeek({
          userId,
          dateRange: { start: date.thisMonday().save(), end: date.thisSunday().save() },
        });
        return days.some(hasPlanningContent);
      };
      let hasRecipes: boolean;
      let needsConfirm: boolean;
      try {
        hasRecipes = (await readMeals(from)).some((meal) => meal.recipe);
        needsConfirm = hasRecipes || (await Promise.all(to.map(hasContent))).some(Boolean);
      } catch (error) {
        console.error("Error reading the meals to clone:", error);
        addMutationError(error);
        return;
      } finally {
        isReading.current = false;
      }
      if (needsConfirm) setRequest({ from, to, hasRecipes });
      else await onClone({ from, to, keep: null });
    },
    [queryClient, userId, language, isWeek, onClone, addMutationError],
  );

  const closeRequest = useCallback(() => setRequest(null), []);

  return { request, requestClone, closeRequest };
};
