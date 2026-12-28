import { useCallback, useMemo } from "react";
import useForm from "@src/hooks/form";
import type { Form } from "@src/hooks/form/class";
import { ValidateMaxLength, ValidateStringRequired } from "@src/hooks/form/service/validate";
import { defineField, defineGroup, type FormValues } from "@src/hooks/form/types";
import { draftMacros, type DraftRecipeIngredient } from "@src/components/shared/recipes/helpers";
import { parseAmount } from "@src/helpers/food";
import type { CustomIngredient } from "@src/services/tanstack/data/ingredients";
import type { CustomRecipe } from "@src/services/tanstack/user/customRecipes";

// Una fila por alimento: su clave es el id del alimento
const createIngredientRow = ({ ingredientId, amount, unitId }: DraftRecipeIngredient) => ({
  key: ingredientId,
  config: [
    defineField({
      id: "amount",
      type: "text", // lo escrito: "1." vale mientras se teclea
      currentValue: amount,
      inputProps: {},
      validation: [(value) => (parseAmount(value) === null ? "system:form.required" : "")],
    }),
    defineField({ id: "unitId", type: "numeric", currentValue: unitId, inputProps: {} }),
  ],
});

const buildConfig = (recipe: CustomRecipe | null | undefined) => [
  // Solo una guía para ajustar las cantidades: no se guarda
  defineField({ id: "typeId", type: "recipeType", currentValue: null, inputProps: {} }),
  defineField({
    id: "name",
    type: "text",
    currentValue: recipe?.name ?? "",
    validation: [ValidateStringRequired, (value) => ValidateMaxLength(value, 120)],
    inputProps: { label: "forms:customRecipes.fields.name" },
  }),
  defineField({
    id: "description",
    type: "textarea",
    currentValue: recipe?.description ?? "",
    validation: [(value) => ValidateMaxLength(value, 2000)],
    inputProps: { label: "forms:customRecipes.fields.description" },
  }),
];

const buildGroups = (recipe: CustomRecipe | null | undefined) => ({
  ingredients: defineGroup({
    createRow: createIngredientRow,
    initialRows: (recipe?.ingredients ?? []).flatMap(({ ingredient, amount, unit_id }) =>
      ingredient ? [{ ingredientId: ingredient.id, amount: String(amount), unitId: unit_id }] : [],
    ),
  }),
});

type RecipeValues = FormValues<ReturnType<typeof buildConfig>, ReturnType<typeof buildGroups>>;

export const useRecipeForm = (
  recipe: CustomRecipe | null | undefined,
  catalogById: Map<number, CustomIngredient>,
) => {
  // useForm recrea el Form cuando cambian: solo debe pasar al cambiar de receta
  const recipeId = recipe?.id;
  const definition = useMemo(() => ({ config: buildConfig(recipe), groups: buildGroups(recipe) }), [recipeId]);

  return useForm({
    ...definition,
    customValidation: (_fields, { ingredients }) =>
      ingredients.length === 0 ? [{ errorMsg: "data:customRecipes.form.noIngredients" }] : [],
    calculateDerivedState: useCallback(
      ({ ingredients }: RecipeValues) => {
        const draft = ingredients.map(({ key, values }) => ({
          ingredientId: key,
          amount: values.amount,
          unitId: Number(values.unitId),
        }));
        return {
          draft,
          hasInvalidAmount: draft.some(({ amount }) => parseAmount(amount) === null),
          totals: draftMacros(draft, catalogById),
        };
      },
      [catalogById],
    ),
  });
};

export type IngredientForm = Form<ReturnType<typeof createIngredientRow>["config"]>;

export type RecipeForm = ReturnType<typeof useRecipeForm>["form"];
