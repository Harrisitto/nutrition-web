import { useTranslation } from "react-i18next";
import { Check, X } from "lucide-react";
import { cardStyle, iconButtonStyle, deleteButtonStyle } from "@src/components/styles";
import { useFetchMeals } from "@src/services/tanstack/data/meals";
import {
  isPendingRequest,
  useApproveDietRecipe,
  useDeleteDietRecipe,
  useFetchDietRecipes,
} from "@src/services/tanstack/data/diets";
import { RecipeThumb } from "./recipeThumb";
import { recipeChipStyle, sectionTitleStyle } from "./styles";

// Recetas que el cliente ha pedido desde la app (revised_at null). Aprobar = poner revised_at; rechazar = borrar
export const PendingRequests = ({ dietId, clientId }: { dietId: number; clientId: string }) => {
  const { t } = useTranslation();
  const rowsQ = useFetchDietRecipes({ dietId, clientId });
  const mealsQ = useFetchMeals({ onlyVisible: false });
  const approve = useApproveDietRecipe();
  const reject = useDeleteDietRecipe();

  const pending = rowsQ.data?.filter(isPendingRequest) ?? [];
  if (!pending.length) return null;

  const mealName = (mealId: number) => mealsQ.data?.find((meal) => meal.id === mealId)?.name ?? "";

  return (
    <section className={`${cardStyle} border-amber-300 p-3`}>
      <h2 className={`${sectionTitleStyle} mb-2`}>
        {t("data:diets.pending.title", { count: pending.length })}
      </h2>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-2">
        {pending.map((row) => {
          const key = { dietId, clientId, mealId: row.mealId, recipeId: row.recipeId };
          return (
            <li key={`${row.mealId}-${row.recipeId}`} className={recipeChipStyle}>
              <RecipeThumb url={row.imageUrl} />
              <div className="min-w-0 flex-1">
                <p className="truncate" title={row.name}>{row.name}</p>
                <p className="text-xs text-text-muted">{mealName(row.mealId)}</p>
              </div>
              <button
                type="button"
                onClick={() => approve.mutate({ ...key, revisedAt: new Date().toISOString() })}
                title={t("data:diets.pending.approve")} aria-label={t("data:diets.pending.approve")}
                className={iconButtonStyle}
              >
                <Check size={16} />
              </button>
              <button
                type="button"
                onClick={() => reject.mutate(key)}
                title={t("data:diets.pending.reject")} aria-label={t("data:diets.pending.reject")}
                className={deleteButtonStyle}
              >
                <X size={16} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
