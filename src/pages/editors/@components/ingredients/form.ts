import { trimText, type PartialTranslatedText } from "@src/helpers/translatedText";
import type {
  EditorIngredient,
  EditorIngredientDetail,
  EditorIngredientNutrients,
} from "@src/services/tanstack/data/editorIngredients";
import { parseNumber } from "@src/services/tanstack/data/editorRecipes";

export const NUTRIENT_FIELDS = [
  "kcal",
  "protein",
  "carbs",
  "sugars",
  "fat",
  "fat_saturated",
  "fiber",
  "salt",
] as const;
export type NutrientField = (typeof NUTRIENT_FIELDS)[number];
const REQUIRED_FIELDS: readonly NutrientField[] = ["kcal", "protein", "carbs", "fat"];

export const isRequiredNutrient = (field: NutrientField) => REQUIRED_FIELDS.includes(field);

export const MAX_UNITS = 20;
const MAX_KCAL = 900;
const MAX_GRAMS = 100;
// Proteína, hidratos y grasa en 100 g, con margen para los redondeos de la etiqueta
const MAX_MACRO_SUM = 105;

/** Fila de unidad: gramos de 1 unidad y cantidad mínima que se puede planificar, como texto */
export type UnitRow = { unitId: number; grams: string; minScale: string };

/** Fila nueva: los gramos de «g» son siempre 1; los de las demás, por rellenar */
export const newUnitRow = (unitId: number, gramUnitId: number | undefined): UnitRow => ({
  unitId,
  grams: unitId === gramUnitId ? "1" : "",
  minScale: "1",
});

export type FormState = {
  name: PartialTranslatedText;
  // Nutrientes por 100 g, tal cual se escriben
  nutrients: Record<NutrientField, string>;
  weighingStateId: number | null;
  sourceId: number | null;
  units: UnitRow[];
  tagIds: number[];
};

const text = (value: number | null) => (value === null ? "" : String(value));

/** gramUnitId: la unidad «g», cuyos gramos son siempre 1 */
export const toForm = (
  ingredient: EditorIngredient | null,
  detail: EditorIngredientDetail | null,
  gramUnitId: number | undefined,
): FormState => ({
  name: ingredient?.name ?? {},
  nutrients: Object.fromEntries(
    NUTRIENT_FIELDS.map((field) => [field, ingredient ? text(ingredient[field]) : ""]),
  ) as FormState["nutrients"],
  weighingStateId: ingredient?.weighingStateId ?? null,
  sourceId: ingredient?.sourceId ?? null,
  units: detail
    ? detail.units.map((unit) => ({
        unitId: unit.unitId,
        grams: unit.unitId === gramUnitId ? "1" : text(unit.grams),
        minScale: String(unit.minScale),
      }))
    : gramUnitId === undefined
      ? []
      : [newUnitRow(gramUnitId, gramUnitId)],
  tagIds: detail?.tagIds ?? [],
});

// "1,5", "1.5" y "1.50" son lo mismo
const normalized = (value: string) => parseNumber(value) ?? value.trim();

export const nutrientsKey = (form: FormState) => JSON.stringify(NUTRIENT_FIELDS.map((f) => normalized(form.nutrients[f])));

export const unitsKey = (form: FormState) =>
  JSON.stringify(
    [...form.units]
      .sort((a, b) => a.unitId - b.unitId)
      .map((unit) => [unit.unitId, normalized(unit.grams), normalized(unit.minScale)]),
  );

/** Para comparar formularios sin que importen espacios, comas decimales ni el orden de las listas */
export const formKey = (form: FormState) =>
  JSON.stringify([
    trimText(form.name),
    nutrientsKey(form),
    form.weighingStateId,
    form.sourceId,
    unitsKey(form),
    [...form.tagIds].sort((a, b) => a - b),
  ]);

/** Número >= 0 con coma o punto y como mucho 2 decimales; null si no lo es */
const parseNutrient = (value: string) => (/^(\d+([.,]\d{0,2})?|[.,]\d{1,2})$/.test(value.trim()) ? parseNumber(value) : null);

/**
 * Valores escritos (null: vacío o mal escrito) y lo que está mal. `saved` son los textos cargados: un valor antiguo
 * con más de 2 decimales que no se ha tocado sigue valiendo
 */
export const checkNutrients = (values: FormState["nutrients"], saved: FormState["nutrients"]) => {
  const parsed = Object.fromEntries(
    NUTRIENT_FIELDS.map((field) => [
      field,
      values[field] === saved[field] ? parseNumber(values[field]) : parseNutrient(values[field]),
    ]),
  ) as Record<NutrientField, number | null>;
  const { kcal, protein, carbs, sugars, fat, fat_saturated } = parsed;
  const errors = {
    format: NUTRIENT_FIELDS.some((f) => values[f].trim() !== "" && (parsed[f] === null || parsed[f]! < 0)),
    required: REQUIRED_FIELDS.some((f) => values[f].trim() === ""),
    kcalMax: kcal !== null && kcal > MAX_KCAL,
    gramsMax: NUTRIENT_FIELDS.some((f) => f !== "kcal" && (parsed[f] ?? 0) > MAX_GRAMS),
    // El redondeo quita el ruido de coma flotante
    sum: Math.round(((protein ?? 0) + (carbs ?? 0) + (fat ?? 0)) * 100) / 100 > MAX_MACRO_SUM,
    sugars: sugars !== null && carbs !== null && sugars > carbs,
    saturated: fat_saturated !== null && fat !== null && fat_saturated > fat,
  };
  const valid = !Object.values(errors).some(Boolean);
  return { parsed, errors, nutrients: valid ? (parsed as EditorIngredientNutrients) : null };
};

/** Unidades para la base; null si no hay ninguna o si algún número no es mayor que 0 */
export const toRpcUnits = (units: UnitRow[]) => {
  const result = units.map((unit) => ({
    unit_id: unit.unitId,
    grams: parseNumber(unit.grams) ?? 0,
    min_scale: parseNumber(unit.minScale) ?? 0,
  }));
  return result.length && result.length <= MAX_UNITS && result.every((u) => u.grams > 0 && u.min_scale > 0) ? result : null;
};
