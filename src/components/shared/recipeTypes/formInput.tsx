import type { FormInputProps } from "@src/hooks/form/input/props";
import InputSelectRecipeType from "./input";

type RecipeTypeProps = {
  label?: string;
  /** Ordena por los usos en esta comida (catalog_meals.id) */
  mealId?: number;
  /** Ordena por la planificación del cliente seleccionado (state.config.selectedUserId) */
  scoreByClient?: boolean;
};

/** Selector de recipe_type como campo de useForm */
export const RecipeTypeInput = ({ value, inputProps, onChange }: FormInputProps<number | null, RecipeTypeProps>) => (
  <InputSelectRecipeType {...inputProps} recipeTypeId={value} onChange={onChange} />
);
