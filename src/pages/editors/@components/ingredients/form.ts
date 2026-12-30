import type { Form } from "@src/hooks/form/class";
import { defineField, defineGroup, type FormValues } from "@src/hooks/form/types";
import { Macros } from "@src/helpers/macros";
import { KCAL_PER_FIBER_GRAM } from "@src/helpers/nutrition";
import { trimText, type PartialTranslatedText } from "@src/helpers/translatedText";
import type {
  EditorIngredient,
  EditorIngredientDetail,
  EditorIngredientNutrients,
  UnitDefaults,
} from "@src/services/tanstack/data/editorIngredients";
import { parseNumber } from "@src/services/tanstack/data/editorRecipes";

// En el orden de la tabla nutricional de un envase
export const NUTRIENT_FIELDS = [
  "kcal",
  "fat",
  "fat_saturated",
  "carbs",
  "sugars",
  "fiber",
  "protein",
  "salt",
] as const;
export type NutrientField = (typeof NUTRIENT_FIELDS)[number];
const REQUIRED_FIELDS: readonly NutrientField[] = ["kcal", "protein", "carbs", "fat"];

export const isRequiredNutrient = (field: NutrientField) => REQUIRED_FIELDS.includes(field);

export const MAX_UNITS = 20;
const MAX_KCAL = 900;
const MAX_GRAMS = 100;
// Proteína, hidratos, grasa y fibra en 100 g, con margen para los redondeos de la etiqueta
const MAX_MACRO_SUM = 105;
// Las kcal no cuadran con las calculadas si se separan más que las dos cosas
const KCAL_MARGIN = 15;
const KCAL_MARGIN_RATIO = 0.1;

/**
 * Fila de unidad, como texto: gramos de 1 unidad y cantidad mínima que se puede planificar, que es también el salto con
 * el que se ajusta
 */
export type UnitRow = { unitId: number; grams: string; minScale: string };

// Los gramos pesan 1 g y se ajustan de 1 en 1
const GRAMS = { grams: "1", minScale: "1" };

/**
 * Fila nueva, con el ajuste habitual de esa unidad en el catálogo. El peso queda por rellenar, menos en los ml: salen como
 * 1 g, que vale para casi todas las bebidas, y se corrige en aceites o salsas
 */
export const newUnitRow = (unitId: number, { gramUnitId, mlUnitId, minScales }: UnitDefaults): UnitRow => ({
  unitId,
  ...(unitId === gramUnitId
    ? GRAMS
    : { grams: unitId === mlUnitId ? "1" : "", minScale: String(minScales[unitId]?.value ?? 1) }),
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

export const toForm = (
  ingredient: EditorIngredient | null,
  detail: EditorIngredientDetail | null,
  { gramUnitId }: UnitDefaults,
): FormState => ({
  name: ingredient?.name ?? {},
  nutrients: Object.fromEntries(
    NUTRIENT_FIELDS.map((field) => [field, ingredient ? text(ingredient[field]) : ""]),
  ) as FormState["nutrients"],
  weighingStateId: ingredient?.weighingStateId ?? null,
  sourceId: ingredient?.sourceId ?? null,
  units: detail
    ? detail.units.map(({ unitId, grams, minScale }) => ({
        unitId,
        ...(unitId === gramUnitId ? GRAMS : { grams: text(grams), minScale: text(minScale) }),
      }))
    : gramUnitId === undefined
      ? []
      : [{ unitId: gramUnitId, ...GRAMS }],
  tagIds: detail?.tagIds ?? [],
});

// La unidad de una fila puede cambiar, así que no sirve de clave
let unitRowKeys = 0;
const createUnitRow = ({ unitId, grams, minScale }: UnitRow) => ({
  key: ++unitRowKeys,
  config: [
    defineField({ id: "unitId", type: "numeric", currentValue: unitId, inputProps: {} }),
    defineField({ id: "grams", type: "text", currentValue: grams, inputProps: {} }),
    defineField({ id: "minScale", type: "text", currentValue: minScale, inputProps: {} }),
  ],
});

/** Campos y filas de useForm */
export const toDefinition = (initial: FormState) => ({
  config: [
    defineField({ id: "name", type: "translatedText", currentValue: initial.name, inputProps: {} }),
    ...NUTRIENT_FIELDS.map((id) => defineField({ id, type: "text", currentValue: initial.nutrients[id], inputProps: {} })),
    // "": sin elegir
    defineField({ id: "weighingStateId", type: "numeric", currentValue: initial.weighingStateId ?? "", inputProps: {} }),
    defineField({ id: "sourceId", type: "numeric", currentValue: initial.sourceId ?? "", inputProps: {} }),
    defineField({ id: "tagIds", type: "chips", currentValue: initial.tagIds, inputProps: {} }),
  ],
  groups: { units: defineGroup({ createRow: createUnitRow, initialRows: initial.units }) },
});

type Definition = ReturnType<typeof toDefinition>;

export type IngredientForm = Form<Definition["config"], Definition["groups"]>;

export type UnitForm = Form<ReturnType<typeof createUnitRow>["config"]>;

export const toFormState = ({
  name,
  weighingStateId,
  sourceId,
  tagIds,
  units,
  ...nutrients
}: FormValues<Definition["config"], Definition["groups"]>): FormState => ({
  name,
  nutrients,
  weighingStateId: weighingStateId === "" ? null : weighingStateId,
  sourceId: sourceId === "" ? null : sourceId,
  units: units.map(({ values }) => ({ ...values, unitId: Number(values.unitId) })),
  tagIds,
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
  const { kcal, protein, carbs, sugars, fat, fat_saturated, fiber } = parsed;
  const errors = {
    format: NUTRIENT_FIELDS.some((f) => values[f].trim() !== "" && (parsed[f] === null || parsed[f]! < 0)),
    required: REQUIRED_FIELDS.some((f) => values[f].trim() === ""),
    kcalMax: kcal !== null && kcal > MAX_KCAL,
    gramsMax: NUTRIENT_FIELDS.some((f) => f !== "kcal" && (parsed[f] ?? 0) > MAX_GRAMS),
    // El redondeo quita el ruido de coma flotante
    sum: Math.round(((protein ?? 0) + (carbs ?? 0) + (fat ?? 0) + (fiber ?? 0)) * 100) / 100 > MAX_MACRO_SUM,
    sugars: sugars !== null && carbs !== null && sugars > carbs,
    saturated: fat_saturated !== null && fat !== null && fat_saturated > fat,
  };
  const valid = !Object.values(errors).some(Boolean);
  return { parsed, errors, nutrients: valid ? (parsed as EditorIngredientNutrients) : null };
};

/** Kcal según las macros y la fibra, y si las escritas no cuadran con ellas. Null si falta alguna macro */
export const checkKcal = ({ kcal, protein, carbs, fat, fiber }: Record<NutrientField, number | null>) => {
  if (protein === null || carbs === null || fat === null) return null;
  const calculated = new Macros(protein, fat, carbs).kcal + KCAL_PER_FIBER_GRAM * (fiber ?? 0);
  const difference = kcal === null ? 0 : Math.abs(kcal - calculated);
  return {
    calculated: Math.round(calculated),
    differs: difference > KCAL_MARGIN && difference > KCAL_MARGIN_RATIO * (kcal ?? 0),
  };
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
