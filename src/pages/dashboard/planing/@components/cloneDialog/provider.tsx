import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type FromDate from "@src/helpers/dates";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { useClonePlanning, type CloneRequest } from "@src/services/tanstack/user/clone";
import { planingMealsOptions } from "@src/services/tanstack/user/meals";
import { fetchPlanningWeek, hasPlanningContent } from "@src/services/tanstack/user/planing";
import { useNotification } from "@src/store/slices/notification/hook";
import { useAppSelector } from "@src/store/store";
import CloneDialog from ".";
import { CloneContext } from "./context/cloneContext";

/**
 * Clonar semanas y días. `requestClone` (al soltar o pegar) abre CloneDialog si el origen tiene alguna receta (para
 * elegir cuáles se mantienen) o si no tiene ninguna y en el destino hay algo que se perdería. Sin recetas y con el
 * destino vacío no hay nada que preguntar y se clona. Va en el evento y no en un efecto, que en desarrollo se ejecuta
 * dos veces y clonaría dos veces
 */
export const CloneProvider = ({ children }: { children: ReactNode }) => {
  const userId = useAppSelector((state) => state.config.selectedUserId);
  const language = useLanguageCode();
  const queryClient = useQueryClient();
  const { addMutationError } = useNotification();
  const { mutate: clone } = useClonePlanning();
  const [pending, setPending] = useState<(CloneRequest & { hasRecipes: boolean }) | null>(null);
  const isReading = useRef(false);

  const requestClone = useCallback(
    async (request: CloneRequest) => {
      const { isWeek, from, to } = request;
      if (isReading.current) return;
      isReading.current = true;
      // Las comidas de la semana, o solo las de ese día
      const readMeals = async (date: FromDate) => {
        const meals = await queryClient.fetchQuery({
          ...planingMealsOptions({ userId, language, ...date.weekRange() }),
          // Lo que hay ahora, no lo guardado en caché: decide si se pregunta
          staleTime: 0,
        });
        return isWeek ? meals : meals.filter((meal) => meal.date === date.save());
      };
      // Al clonar un día solo se sustituyen sus comidas; al clonar una semana, también entrenos y comentarios
      const hasContent = async (date: FromDate) => {
        if ((await readMeals(date)).length) return true;
        if (!isWeek || !userId) return false;
        const days = await fetchPlanningWeek({ userId, dateRange: date.weekRange() });
        return days.some(hasPlanningContent);
      };
      try {
        const [source, destinations] = await Promise.all([readMeals(from), Promise.all(to.map(hasContent))]);
        const hasRecipes = source.some((meal) => meal.recipe);
        if (hasRecipes || destinations.some(Boolean)) {
          setPending({ ...request, hasRecipes });
        } else {
          clone({ ...request, keep: [] });
        }
      } catch (error) {
        console.error("Error reading the meals to clone:", error);
        addMutationError(error);
      } finally {
        isReading.current = false;
      }
    },
    [queryClient, userId, language, clone, addMutationError],
  );

  const isOpen = pending !== null;
  const value = useMemo(() => ({ requestClone, isOpen }), [requestClone, isOpen]);

  return (
    <CloneContext.Provider value={value}>
      {children}
      {pending && <CloneDialog {...pending} onClose={() => setPending(null)} />}
    </CloneContext.Provider>
  );
};
