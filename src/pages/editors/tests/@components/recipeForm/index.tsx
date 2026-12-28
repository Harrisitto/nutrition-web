import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { cardStyle, primaryButtonStyle } from "@src/components/styles";
import { RecipeTypeInput } from "@src/components/shared/recipeTypes/formInput";
import { RecipeTypeFitChart } from "@src/components/shared/recipes/@components/typeFitChart";
import { fitAmountsToMacros } from "@src/components/shared/recipes/fitAmounts";
import { parseAmount } from "@src/helpers/food";
import { Macros } from "@src/helpers/macros";
import useField from "@src/hooks/form/useField";
import { useFetchCustomIngredients } from "@src/services/tanstack/data/ingredients";
import { useFetchRecipeType } from "@src/services/tanstack/data/recipeTypes";
import type { CustomRecipe } from "@src/services/tanstack/user/customRecipes";
import { useRecipeForm } from "./form";
import { Ingredients } from "./ingredients";

/**
 * Copia de components/shared/recipes con todo dentro de useForm: los alimentos son un grupo, y el tipo un campo
 * con useField. No guarda: al enviar enseña lo que recibiría upsert_custom_recipe.
 */
export const RecipeForm = ({ recipe }: { recipe?: CustomRecipe | null }) => {
  const { t } = useTranslation();
  const catalog = useFetchCustomIngredients();
  const catalogById = useMemo(() => new Map((catalog.data ?? []).map((el) => [el.id, el])), [catalog.data]);
  const { form, derivedState, Fields, formErrors } = useRecipeForm(recipe, catalogById);
  const type = useField(form, "typeId");
  const { data: selectedType } = useFetchRecipeType(type.value);
  // Valores tras el último ajuste que no encajó: cualquier cambio quita el aviso
  const [failedState, setFailedState] = useState<object | null>(null);
  const [payload, setPayload] = useState<object | null>(null);

  if (!derivedState) return null;
  const { draft, hasInvalidAmount, totals } = derivedState;
  const target = type.value !== null && selectedType ? Macros.from(selectedType) : null;

  /** Ajusta las cantidades para que la receta encaje en el tipo elegido */
  const autoAdjust = () => {
    if (!target) return;
    const rows = form.group("ingredients").getRows().flatMap(({ key, form: row }) => {
      const ingredient = catalogById.get(key);
      const { amount, unitId } = row.getState();
      return ingredient ? [{ row, ingredient, amount: parseAmount(amount), unitId: Number(unitId) }] : [];
    });
    const result = fitAmountsToMacros(rows, target);
    rows.forEach(({ row }, i) => row.requestUpdate("amount", String(result.amounts[i])));
    setFailedState(result.fits ? null : form.getState());
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.validateForm()) return;
    const { name, description } = form.getState();
    setPayload({
      id: recipe?.id,
      name,
      description: description || null,
      ingredients: draft.map(({ ingredientId, amount, unitId }) => ({
        ingredient_id: ingredientId,
        amount: parseAmount(amount),
        unit_id: unitId,
      })),
    });
    form.reset();
  };

  return (
    <form onSubmit={handleSubmit} noValidate className={`${cardStyle} space-y-4 p-4`}>
      <h2 className="text-lg font-semibold text-text-title">Receta con grupos, useField y customValidation</h2>

      <RecipeTypeInput
        value={type.value}
        inputProps={{ label: t("data:customRecipes.form.type.label") }}
        onChange={type.onChange}
      />
      {target && draft.length > 0 && (
        <RecipeTypeFitChart
          recipe={totals}
          target={target}
          typeName={selectedType?.name ?? null}
          onAutoAdjust={catalog.data && !hasInvalidAmount ? autoAdjust : undefined}
          adjustFailed={failedState === form.getState()}
        />
      )}

      <Ingredients form={form} catalogById={catalogById} totals={totals} />
      {formErrors.map((error) => (
        <p key={error} role="alert" className="text-sm font-medium text-red-700">
          {t(error)}
        </p>
      ))}

      <div>{Fields}</div>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => form.reset()} className={primaryButtonStyle}>
          Reset
        </button>
        <button type="submit" className={primaryButtonStyle}>
          Enviar (no guarda)
        </button>
      </div>
      {payload && (
        <pre className="overflow-x-auto rounded-lg bg-white-green/60 p-3 text-xs">
          {JSON.stringify(payload, null, 2)}
        </pre>
      )}
    </form>
  );
};
