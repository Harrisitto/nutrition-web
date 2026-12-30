import { useState } from "react";
import { useTranslation } from "react-i18next";
import { recipeMacros } from "@src/helpers/food";
import type { Macros } from "@src/helpers/macros";
import NameScopeEditor from "../../../inputs/default/nameScopeInput";
import { useTableActions } from "../../../../context/actions";
import type { MealRecipeProgress } from "../@hooks/mealRecipe";
import type { MealCell } from "../data";

const macrosText = ({ hc, prot, fat }: Macros) => `H${Math.round(hc)} P${Math.round(prot)} G${Math.round(fat)}`;

/** Guarda la comida, con sus adicionales, como receta del cliente o del nutricionista */
const SaveRecipeEditor = ({ cell, onClose }: { cell: MealCell; onClose: () => void }) => {
  const { t } = useTranslation();
  const actions = useTableActions();
  const [progress, setProgress] = useState<MealRecipeProgress | null>(null);
  // Los de al abrir: al guardar, la comida cambia debajo
  const [{ hasRecipe, name, before, after, hasProducts }] = useState(() => {
    const { meal } = cell;
    const extras = (meal?.extras ?? []).flatMap((extra) => extra.ingredient?.name ?? []).join(", ");
    return {
      hasRecipe: cell.hasRecipe,
      name: cell.hasRecipe ? `${meal?.recipeName} + ${extras.toLocaleLowerCase()}` : extras,
      before: meal?.prescribed ? macrosText(meal.prescribed) : null,
      // Los productos no cuentan en la pauta, como en la base de datos
      after: macrosText(recipeMacros((meal?.ingredients ?? []).map((row) => ({ ...row, product: null })))),
      hasProducts: meal?.ingredients?.some((row) => row.product),
    };
  });

  return (
    <NameScopeEditor
      title={t("data:dashboardTable.mealRecipe.title")}
      initialName={name}
      labels={{
        scope: t("data:dashboardTable.mealRecipe.owner"),
        client: t("data:dashboardTable.mealRecipe.client"),
        all: t("data:dashboardTable.mealRecipe.nutri"),
      }}
      help={(isForAll) => (
        <>
          <p className="font-semibold text-dark-green">
            {t(`data:dashboardTable.mealRecipe.${isForAll ? "nutriHelp" : "clientHelp"}`)}
          </p>
          <p>{t("data:dashboardTable.mealRecipe.help")}</p>
          {before !== after && (
            <p>{t(`data:dashboardTable.mealRecipe.${before ? "prescription" : "newPrescription"}`, { before, after })}</p>
          )}
          {hasRecipe && <p>{t("data:dashboardTable.mealRecipe.lost")}</p>}
          {hasProducts && <p>{t("data:dashboardTable.mealRecipe.lostProducts")}</p>}
        </>
      )}
      isLocked={progress !== null}
      onSave={async (value) => {
        const failed = await cell.saveAsRecipe({ ...value, progress }, actions);
        if (failed) setProgress(failed.pending);
        return !failed;
      }}
      onClose={onClose}
    />
  );
};

export default SaveRecipeEditor;
