import { useEffect, useLayoutEffect, useState } from "react";
import MealTypeEditor from "./inputs/mealSelectInput";
import MealAmountsCard from "./amountsCard";
import CreateDietEditor from "./createDietEditor";
import SaveRecipeEditor from "./saveRecipeEditor";
import type { CellEditorProps } from "../../@shared/data";
import { MEAL_VIEWS, type MealCell } from "../data";

/** La ficha de cantidades, junto a la celda */
const MealAmounts = ({ cell, cellRef, onClose }: CellEditorProps<MealCell>) => {
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  // En layout effect y no en el render: si la celda se monta a la vez, el ref aún no está.
  // Se mide el <td>: el chip desplegado llega hasta sus bordes
  useLayoutEffect(() => {
    const element = cellRef.current;
    setAnchor((element?.closest("td") ?? element)?.getBoundingClientRect() ?? null);
  }, [cellRef]);
  // Sin las filas de la comida la ficha no se pinta: abierta sin verse, dejaría la tabla sin teclado
  const canShowAmounts = !!cell.meal?.ingredients;
  useEffect(() => {
    if (!canShowAmounts) onClose();
  }, [canShowAmounts, onClose]);

  return anchor && <MealAmountsCard cell={cell} anchor={anchor} onClose={onClose} />;
};

/** El editor de una comida: la ficha de cantidades, crear la dieta, guardar la receta o el de tipos y recetas, según `view` */
const MealEditor = (props: CellEditorProps<MealCell>) => {
  const { cell, view, onClose } = props;
  if (view === MEAL_VIEWS.amounts) return <MealAmounts {...props} />;
  if (view === MEAL_VIEWS.diet) return <CreateDietEditor cell={cell} onClose={onClose} />;
  if (view === MEAL_VIEWS.saveRecipe) return <SaveRecipeEditor cell={cell} onClose={onClose} />;
  return (
    <MealTypeEditor
      cell={cell}
      startInTypes={view === MEAL_VIEWS.types}
      startInRecipes={view === MEAL_VIEWS.recipes}
      onClose={onClose}
    />
  );
};

export default MealEditor;
