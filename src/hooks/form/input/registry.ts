import type { ComponentProps } from "react";
import { ChipsInput } from "@src/components/shared/chips/formInput";
import { RecipeTypeInput } from "@src/components/shared/recipeTypes/formInput";
import { TranslatedInput } from "@src/components/shared/translatedText/formInput";
import { CheckboxInput } from "./inputs/checkbox";
import { DateInput } from "./inputs/date";
import { DateRangeInput } from "./inputs/dateRange";
import { FileFormInput } from "./inputs/file";
import { NumericInput } from "./inputs/numeric";
import { SelectOneInput } from "./inputs/selectOne";
import { TextInput } from "./inputs/text";
import { TextareaInput } from "./inputs/textarea";
import { TimeInput } from "./inputs/time";

/**
 * Tipos de campo. Para uno nuevo: un componente con `FormInputProps` (puede vivir junto a lo que usa) y una
 * línea aquí. El tipo de su valor y de sus inputProps se deduce del componente.
 */
export const inputs = {
  text: TextInput,
  textarea: TextareaInput,
  selectOne: SelectOneInput,
  numeric: NumericInput,
  checkbox: CheckboxInput,
  recipeType: RecipeTypeInput,
  translatedText: TranslatedInput,
  chips: ChipsInput,
  date: DateInput,
  time: TimeInput,
  dateRange: DateRangeInput,
  file: FileFormInput,
};

export type InputTypes = {
  [T in keyof typeof inputs]: {
    value: ComponentProps<(typeof inputs)[T]>["value"];
    props: ComponentProps<(typeof inputs)[T]>["inputProps"];
  };
};
