import { memo, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Trash2 } from "lucide-react";
import { deleteButtonStyle } from "@src/components/styles";
import { UnitSelect } from "@src/components/shared/recipes/@components/ingredients";
import { normalizeSearch } from "@src/components/shared/recipes/helpers";
import { Food, parseAmount } from "@src/helpers/food";
import type { Macros } from "@src/helpers/macros";
import useField from "@src/hooks/form/useField";
import useGroup from "@src/hooks/form/useGroup";
import {
  isSelectableIngredient,
  useUnitLabel,
  type CustomIngredient,
} from "@src/services/tanstack/data/ingredients";
import type { IngredientForm, RecipeForm } from "./form";

// Sin límite la lista del catálogo renderizaría cientos de filas a cada tecla
const MAX_RESULTS = 30;

const round = (value: number) => Math.round(value * 10) / 10;

const MacrosLine = ({ macros }: { macros: Macros }) => {
  const { t } = useTranslation();
  return (
    <span className="text-[11px] text-text-muted">
      {Math.round(macros.kcal)} {t("data:macronutrients.kcal")} · {t("data:macronutrients.shortCarbs")}{" "}
      {round(macros.hc)}g · {t("data:macronutrients.shortProtein")} {round(macros.prot)}g ·{" "}
      {t("data:macronutrients.shortFats")} {round(macros.fat)}g
    </span>
  );
};

/** Fila de un alimento: al escribir solo se renderiza la suya */
const IngredientRow = memo(({
  ingredientId,
  form,
  ingredient,
  onRemove,
}: {
  ingredientId: number;
  form: IngredientForm;
  ingredient?: CustomIngredient;
  onRemove: (ingredientId: number) => void;
}) => {
  const { t } = useTranslation();
  const amount = useField(form, "amount");
  const unit = useField(form, "unitId");
  const unitId = Number(unit.value);
  const parsedAmount = parseAmount(amount.value);

  const changeUnit = (next: number) => {
    if (ingredient) amount.onChange(new Food(ingredient).convert(amount.value, unitId, next));
    unit.onChange(next);
  };

  return (
    <li className="flex items-center gap-3 rounded-lg border border-nutrition-green/20 bg-white-green/40 px-3 py-2">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold text-dark-green">{ingredient?.name ?? "-"}</span>
        {ingredient && parsedAmount !== null && (
          <MacrosLine macros={new Food(ingredient).macros(parsedAmount, unitId)} />
        )}
        {amount.errorMsg && <span className="text-xs text-red-700">{t(amount.errorMsg)}</span>}
      </div>
      <label className="flex shrink-0 items-center gap-1">
        <input
          type="number"
          min={0}
          step="any"
          value={amount.value}
          aria-label={t("data:customRecipes.form.amount")}
          aria-invalid={!!amount.errorMsg}
          onChange={(e) => amount.onChange(e.target.value)}
          className={`w-20 rounded-md border px-2 py-1 text-right text-sm text-dark-green outline-none focus:border-dark-green ${
            amount.errorMsg ? "border-nutrition-red" : "border-nutrition-green/30"
          }`}
        />
        <UnitSelect ingredient={ingredient} unitId={unitId} onChange={changeUnit} />
      </label>
      <button
        type="button"
        onClick={() => onRemove(ingredientId)}
        aria-label={t("data:customRecipes.form.removeIngredient")}
        className={deleteButtonStyle}
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </li>
  );
});

/** Alimentos de la receta (grupo `ingredients` del formulario) y buscador del catálogo */
export const Ingredients = ({
  form,
  catalogById,
  totals,
}: {
  form: RecipeForm;
  catalogById: Map<number, CustomIngredient>;
  totals: Macros;
}) => {
  const { t } = useTranslation();
  const { rows, addRow, removeRow } = useGroup(form, "ingredients");
  const [search, setSearch] = useState("");
  const unitLabel = useUnitLabel();

  const results = useMemo(() => {
    const query = normalizeSearch(search.trim());
    return [...catalogById.values()]
      .filter((el) => isSelectableIngredient(el) && normalizeSearch(el.name ?? "").includes(query))
      .slice(0, MAX_RESULTS);
  }, [catalogById, search]);

  return (
    <div className="space-y-4">
      <ul className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
        {rows.map(({ key, form: rowForm }) => (
          <IngredientRow
            key={key}
            ingredientId={key}
            form={rowForm}
            ingredient={catalogById.get(key)}
            onRemove={removeRow}
          />
        ))}
      </ul>
      {rows.length > 0 && (
        <div className="flex justify-end">
          <MacrosLine macros={totals} />
        </div>
      )}

      <input
        type="text"
        value={search}
        placeholder={t("data:customRecipes.form.search")}
        aria-label={t("data:customRecipes.form.search")}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded-lg border border-nutrition-green/30 px-3 py-2 text-sm text-dark-green outline-none focus:border-dark-green"
      />
      <ul className="max-h-52 space-y-1 overflow-y-auto pr-1">
        {results.map((ingredient) => {
          const serving = new Food(ingredient).serving;
          return (
            <li key={ingredient.id}>
              <button
                type="button"
                onClick={() =>
                  serving &&
                  addRow({ ingredientId: ingredient.id, amount: String(serving.amount), unitId: serving.unitId })
                }
                disabled={!serving || rows.some(({ key }) => key === ingredient.id)}
                className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-dark-green transition-colors hover:bg-nutrition-green/15 disabled:cursor-default disabled:opacity-50"
              >
                <span className="min-w-0 flex-1 truncate">
                  {ingredient.name}{" "}
                  {serving && (
                    <span className="text-xs text-text-muted">
                      ({serving.amount} {unitLabel(serving.unitId)})
                    </span>
                  )}
                </span>
                <Plus className="size-4 shrink-0 text-nutrition-green" aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
