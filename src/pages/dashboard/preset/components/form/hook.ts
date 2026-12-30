import useForm from "@src/hooks/form";
import createFormContext from "@src/hooks/form/createFormContext";
import { defineField, type InputState } from "@src/hooks/form/types";
import { Macros } from "@src/helpers/macros";
import { hcToKcal } from "@src/helpers/nutrition";
import { ValidateStringRequired } from "@src/hooks/form/service/validate";
import {
  useFetchAllMealTypes,
  useFetchMeals,
} from "@src/services/tanstack/data/meals";
import type { useFetchPlaningMealsForDate } from "@src/services/tanstack/user/meals";
import type { Preset } from "@src/services/tanstack/user/preset";
import { createContext, useCallback, useContext, useMemo } from "react";

type Meal = NonNullable<ReturnType<typeof useFetchMeals>["data"]>[number];
type MealType = NonNullable<
  ReturnType<typeof useFetchAllMealTypes>["data"]
>[number];

/** Lo que un preset guarda de un día de la planificación. Llega en el `state` de la navegación: solo datos */
export type PlannedDay = {
  /** "YYYY-MM-DD" */
  date: string;
  comment: string | null;
  training_hc: number[] | null;
  meals: NonNullable<ReturnType<typeof useFetchPlaningMealsForDate>["data"]>;
};

/**
 * Con qué se abre el formulario: un preset, para cambiarlo (edit) o para crear otro a partir de él (copy), o un día
 * de la planificación, para crear uno con lo que lleva (day)
 */
export type PresetDraft =
  | { mode: "edit" | "copy"; preset: Preset; name: string }
  | { mode: "day"; day: PlannedDay };

/** Valores con los que empieza el formulario. Una comida del día sin tipo cercano (type null) empieza vacía */
const initialValues = (draft: PresetDraft | null) => {
  if (!draft) return { name: "", comment: "", trainingHc: [], types: new Map<number, number | null>() };
  if (draft.mode === "day") {
    const { comment, training_hc, meals } = draft.day;
    return {
      name: "",
      comment: comment ?? "",
      trainingHc: training_hc ?? [],
      types: new Map(meals.map(({ meal_id, type }) => [meal_id, type?.id ?? null])),
    };
  }
  const { comment, training_hc, meals } = draft.preset;
  return {
    name: draft.name,
    comment: comment ?? "",
    trainingHc: training_hc,
    types: new Map<number, number | null>(meals.map(({ meal, type }) => [meal.id, type.id])),
  };
};

const HC_HOURS = 24;
const VISIBLE_HC_HOURS = 5;

export const fieldIds = {
  name: "name",
  comment: "comment",
  forAllClients: "forAllClients",
  meal: {
    generateId: (mealId: number) => `meal-${mealId}`,
    isId: (fieldId: string) => fieldId.startsWith("meal-"),
    parseId: (fieldId: string) => {
      const prefix = "meal-";
      if (!fieldId.startsWith(prefix)) return null;
      const idPart = fieldId.slice(prefix.length);
      const id = parseInt(idPart, 10);
      return isNaN(id) ? null : id;
    },
  },
  trainingHc: {
    generateId: (index: number) => `training-hc-${index}`,
    isId: (fieldId: string) => fieldId.startsWith("training-hc-"),
    parseId: (fieldId: string) => {
      const prefix = "training-hc-";
      if (!fieldId.startsWith(prefix)) return null;
      const indexPart = fieldId.slice(prefix.length);
      const index = parseInt(indexPart, 10);
      return isNaN(index) ? null : index;
    },
  },
} as const;

const createNameField = (name: string) =>
  defineField({
    id: fieldIds.name,
    type: "text",
    currentValue: name,
    inputProps: {
      label: "forms:preset.fields.name",
    },
    validation: [ValidateStringRequired],
  });

const createCommentField = (comment: string) =>
  defineField({
    id: fieldIds.comment,
    type: "textarea",
    currentValue: comment,
    inputProps: {
      label: "forms:preset.fields.comment",
    },
  });

// Desde un cliente, un preset nuevo es suyo salvo que se marque: entonces es global
const forAllClientsField = defineField({
  id: fieldIds.forAllClients,
  type: "checkbox",
  currentValue: false,
  inputProps: {
    label: "forms:preset.fields.forAllClients",
  },
});

// El selector carga sus propias opciones (búsqueda paginada), el config no depende de ellas. Ordena por los
// usos en esa comida; en un preset del cliente, por su planificación (en uno global no hay cliente)
const createFieldForMeal = (meal: Meal, global: boolean, typeId: number | null) => {
  return defineField({
    id: fieldIds.meal.generateId(meal.id),
    type: "recipeType",
    currentValue: typeId,
    inputProps: {
      label: meal.name,
      mealId: meal.id,
      scoreByClient: !global,
    },
  });
};

const createFieldForTrainingHc = (hcData: number[]) => {
  return Array.from({ length: Math.max(HC_HOURS, hcData.length) }, (_, index) =>
    defineField({
      id: fieldIds.trainingHc.generateId(index),
      type: "numeric",
      currentValue: hcData[index] || "",
      inputProps: {
        label: `${index + 1} H`,
      },
      // only show up to 5 HC fields by default, or the ones of the preset and the next one
      isHidden: index >= VISIBLE_HC_HOURS && index > hcData.length,
      controllers: [
        {
          // the last hour has no next field, so its controller never runs
          subscribedIds: [
            fieldIds.trainingHc.generateId(index),
            fieldIds.trainingHc.generateId(index + 1),
          ],
          update: (hc1, hc2) => {
            if (!hc1.currentValue) {
              return []; // if current HC is empty, do nothing
            }
            return [{ ...hc2, isHidden: false }]; // show next HC field
          },
        },
      ],
    }),
  );
};

const calculateDerivedState = (
  fields: Record<string, unknown>,
  mealsMap: Record<number, MealType>,
) => {
  const hcFields = Object.entries(fields)
    .map(([key, value]) => (fieldIds.trainingHc.isId(key) ? value : null))
    .filter(Boolean) as InputState<"numeric">["currentValue"][];
  const mealFields = Object.entries(fields)
    .map(([key, value]) => (fieldIds.meal.isId(key) ? value : null))
    .filter(Boolean) as InputState<"recipeType">["currentValue"][];

  const trainingCarbs = hcFields.reduce<number>((total, currValue) => {
    const value = typeof currValue === "number" ? currValue : 0;
    return total + value;
  }, 0);

  const trainingKcal = hcToKcal(trainingCarbs);

  // Kcal calculadas desde las macros de cada tipo (no las kcal guardadas en recipe_type)
  const mealTotals = Macros.sum(
    mealFields.flatMap((mealTypeId) => {
      const type = mealTypeId ? mealsMap[mealTypeId] : undefined;
      return type ? [new Macros(type.prot, type.fat, type.hc)] : [];
    }),
  );

  const mealKcal = mealTotals.kcal;
  const totalCarbs = mealTotals.hc + trainingCarbs;
  const totalProtein = mealTotals.prot;
  const totalFat = mealTotals.fat;

  return {
    trainingKcal,
    mealKcal,
    totalKcal: trainingKcal + mealKcal,
    totalCarbs,
    totalProtein,
    totalFat,
  };
};

const useCreateConfig = (global: boolean, draft: PresetDraft | null) => {
  // Presets store data for every meal, regardless of the table display config
  const mealsQuery = useFetchMeals({ onlyVisible: false });

  return useMemo(() => {
    const { name, comment, trainingHc, types } = initialValues(draft);
    return [
      createNameField(name),
      createCommentField(comment),
      ...(global || draft?.mode === "edit" ? [] : [forAllClientsField]),
      ...(mealsQuery.data ?? []).map((meal) => createFieldForMeal(meal, global, types.get(meal.id) ?? null)),
      ...createFieldForTrainingHc(trainingHc),
    ];
  }, [mealsQuery.data, global, draft]);
};

const useFormPreset = ({ global, draft }: { global: boolean; draft: PresetDraft | null }) => {
  const config = useCreateConfig(global, draft);

  const types = useFetchAllMealTypes();

  const typesMap = useMemo(() => {
    if (!types.data) return {};
    return types.data.reduce(
      (map, type) => {
        map[type.id] = type;
        return map;
      },
      {} as Record<number, MealType>,
    );
  }, [types.data]);

  const derivedStateUpdater = useCallback(
    (fields: Record<string, unknown>) =>
      calculateDerivedState(fields, typesMap),
    [typesMap],
  );

  const formPreset = useForm({
    config,
    calculateDerivedState: derivedStateUpdater,
  });

  // Lo escrito frente a los valores con los que se abrió
  const { form } = formPreset;
  const isDirty = useCallback(() => {
    const values = form.getState();
    return config.some(({ id, currentValue }) => values[id] !== currentValue);
  }, [form, config]);

  return { ...formPreset, isDirty };
};

export const {
  Provider: PresetFormProvider,
  useFormContext: useContextFormPreset,
} = createFormContext(useFormPreset);

// Presets globales (user_id null): se crean desde configuración y los ven todos los clientes
export const ScopeContext = createContext<{ global: boolean }>({ global: false });

export const useIsGlobalPreset = () => {
  return useContext(ScopeContext).global;
};

type DraftContextValue = {
  draft: PresetDraft | null;
  /** Abre un preset en el formulario, o lo deja en «Nuevo» con null. Pregunta si hay cambios sin guardar */
  open: (draft: PresetDraft | null) => void;
  /** Vuelve a «Nuevo» sin preguntar */
  discard: () => void;
};

// Aparte del contexto del formulario, que cambia con cada tecla: la lista de presets lo lee y no tiene que repintarse
export const DraftContext = createContext<DraftContextValue | null>(null);

export const usePresetDraft = () => {
  const value = useContext(DraftContext);
  if (!value) throw new Error("usePresetDraft must be used within the preset Provider");
  return value;
};
