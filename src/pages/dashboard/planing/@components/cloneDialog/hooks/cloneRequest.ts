import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type FromDate from "@src/helpers/dates";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { planingMealsOptions, type KeptMeal } from "@src/services/tanstack/user/meals";
import { useNotification } from "@src/store/slices/notification/hook";
import { useAppSelector } from "@src/store/store";

type CloneRequest = { from: FromDate; to: FromDate[] };

/**
 * Al soltar (o pegar) una semana o un día: si el origen tiene alguna receta, `request` la deja pendiente de
 * confirmar en CloneDialog; si no tiene ninguna, no hay nada que preguntar y se clona. Va en el evento y no en un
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
  const [request, setRequest] = useState<CloneRequest | null>(null);
  const isReading = useRef(false);

  const requestClone = useCallback(
    async ({ from, to }: CloneRequest) => {
      if (isReading.current) return;
      isReading.current = true;
      let hasRecipes: boolean;
      try {
        const meals = await queryClient.fetchQuery({
          ...planingMealsOptions({
            userId,
            language,
            start: from.thisMonday().save(),
            end: from.thisSunday().save(),
          }),
          // Lo que hay ahora, no lo guardado en caché: decide si se pregunta
          staleTime: 0,
        });
        hasRecipes = meals.some((meal) => meal.recipe && (isWeek || meal.date === from.save()));
      } catch (error) {
        console.error("Error reading the meals to clone:", error);
        addMutationError(error);
        return;
      } finally {
        isReading.current = false;
      }
      if (hasRecipes) setRequest({ from, to });
      else await onClone({ from, to, keep: null });
    },
    [queryClient, userId, language, isWeek, onClone, addMutationError],
  );

  const closeRequest = useCallback(() => setRequest(null), []);

  return { request, requestClone, closeRequest };
};
