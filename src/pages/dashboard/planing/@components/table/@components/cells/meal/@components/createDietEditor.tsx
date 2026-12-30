import { useState } from "react";
import { useTranslation } from "react-i18next";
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

  return (
    <NameScopeEditor
      title={t("data:dashboardTable.mealDiet.createTitle")}
      help={
        <>
          <p>{t("data:dashboardTable.mealDiet.createHelp", { recipe: meal?.recipeName ?? "" })}</p>
          {!!meal?.extras.length && <p>{t("data:dashboardTable.mealDiet.extrasHelp")}</p>}
        </>
      }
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
