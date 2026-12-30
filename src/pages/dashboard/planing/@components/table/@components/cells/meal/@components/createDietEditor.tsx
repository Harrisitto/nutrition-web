import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFetchClientCustomRecipes } from "@src/services/tanstack/user/customRecipes";
import NameScopeEditor from "../../../inputs/default/nameScopeInput";
import { useTableActions } from "../../../../context/actions";
import type { DietProgress } from "../@hooks/mealDiet";
import type { MealCell } from "../data";

/** Crea la dieta del cliente con la receta de la comida */
const CreateDietEditor = ({ cell, onClose }: { cell: MealCell; onClose: () => void }) => {
  const { t } = useTranslation();
  const actions = useTableActions();
  const [progress, setProgress] = useState<DietProgress>({});
  const { meal } = cell;
  // Los demás clientes no ven una receta de este: no puede ir en la plantilla
  const { data: clientRecipes, isFetching, isError } = useFetchClientCustomRecipes();
  const isClientRecipe = !!clientRecipes?.some((recipe) => recipe.id === meal?.recipeId);
  // La lista en caché puede no tener aún la receta recién creada con «Guardar como receta»: hasta refrescarla no se sabe
  const isOwnerKnown = !!clientRecipes && !isFetching && !isError;

  return (
    <NameScopeEditor
      title={t("data:dashboardTable.mealDiet.createTitle")}
      help={
        <>
          <p>{t("data:dashboardTable.mealDiet.createHelp", { recipe: meal?.recipeName ?? "" })}</p>
          {isClientRecipe && <p>{t("data:dashboardTable.mealDiet.clientRecipeHelp")}</p>}
        </>
      }
      // Tampoco mientras no se sabe de quién es
      isAllDisabled={isClientRecipe || !isOwnerKnown}
      isLocked={progress.dietId !== undefined}
      onSave={async (value) => {
        const pending = await cell.createDiet({ ...value, progress }, actions);
        if (pending) setProgress(pending);
        return !pending;
      }}
      onClose={onClose}
    />
  );
};

export default CreateDietEditor;
