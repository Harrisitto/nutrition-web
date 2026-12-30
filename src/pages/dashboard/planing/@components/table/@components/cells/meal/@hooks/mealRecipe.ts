import { useCallback, useRef } from "react";
import { useSaveMealAsRecipe } from "@src/services/tanstack/user/customRecipes";
import { useNotification } from "@src/store/slices/notification/hook";
import { useAppSelector } from "@src/store/store";
import type { MealCell } from "../data";

/** Guardar una comida con adicionales como receta propia */
export const useMealRecipe = () => {
  const { mutateAsync: saveAsRecipe } = useSaveMealAsRecipe();
  const { add: addNotification } = useNotification();
  const dietKey = useAppSelector((state) => state.config.keyboardCommands.tableNavigation.addToDiet);
  // Cerrar la ventana mientras guarda y volver a guardar crearía otra receta
  const isBusyRef = useRef(false);

  /**
   * Crea la receta con los alimentos de la comida (un adicional que ya está en la receta suma a su línea) y la pone en
   * ella, sin adicionales: las cantidades no cambian y la pauta pasa a ser lo que suman. false si no se ha guardado
   */
  const saveMealAsRecipe = useCallback(
    async ({
      cell,
      name,
      isForAll,
    }: {
      cell: MealCell;
      name: string;
      /** Del nutricionista: la ven todos sus clientes. Si no, del cliente */
      isForAll: boolean;
    }) => {
      if (!cell.meal || isBusyRef.current) return false;
      isBusyRef.current = true;
      try {
        await saveAsRecipe({ date: cell.day, mealId: cell.mealId, name, isForAll });
        addNotification({
          type: "success",
          message: "data:dashboardTable.mealRecipe.saved",
          params: { recipe: name, key: dietKey.toUpperCase() },
        });
        return true;
      } catch {
        // El aviso ya lo da la mutación
        return false;
      } finally {
        isBusyRef.current = false;
      }
    },
    [saveAsRecipe, addNotification, dietKey],
  );

  return { saveMealAsRecipe };
};
