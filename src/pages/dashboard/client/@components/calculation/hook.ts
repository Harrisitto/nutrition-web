import { useMemo, useState } from "react";
import FromDate from "@src/helpers/dates";
import {
  ageAt,
  calculateEnergy,
  macroTargets,
  recommendedFormula,
  SUGGESTED_ADJUSTMENT,
  type BasalSource,
  type BodyData,
  type EnergyPlanInput,
} from "@src/helpers/energy";
import {
  hasStarted,
  planInForce,
  sortPlans,
  type EnergyPlan,
} from "@src/services/tanstack/user/energyPlans";
import type { MeasureIds } from "@src/services/tanstack/data/catalogIds";
import type { useFetchLatestMeasures } from "@src/services/tanstack/user/measures";

// Valores de partida (g/kg) mientras no hay pauta. El máximo se deja vacío
const DEFAULT_PROTEIN = { min: 1.5, max: null };
const DEFAULT_FAT = { min: 0.8, max: null };

export type LatestMeasures = NonNullable<ReturnType<typeof useFetchLatestMeasures>["data"]>;

/** Medidas de las que parte el cálculo, en el orden en que se enseñan */
export const BODY_MEASURES = [
  { key: "weight", unit: "kg" },
  { key: "height", unit: "cm" },
  { key: "bodyFat", unit: "%" },
] as const;

export type ClientBasics = { birth_date: string | null; gender: string };

/**
 * `weekWeightKg` es el peso de esta semana según la base, el mismo que usa la planificación. Sin ningún registro la base
 * da 70 kg: aquí se queda sin dato
 */
export const toBodyData = (
  client: ClientBasics,
  measures: LatestMeasures,
  measureIds: MeasureIds,
  weekWeightKg: number,
): BodyData => ({
  weightKg: measures[measureIds.weight] ? weekWeightKg : null,
  heightCm: measures[measureIds.height]?.value ?? null,
  bodyFatPct: measures[measureIds.bodyFat]?.value ?? null,
  ageYears: client.birth_date ? ageAt(new FromDate(client.birth_date), new Date()) : null,
  gender: client.gender === "male" || client.gender === "female" ? client.gender : null,
});

/** `formula` null = la recomendada, que puede cambiar al añadir datos */
type FormState = Omit<EnergyPlanInput, "formula"> & {
  formula: BasalSource | null;
  isAthlete: boolean;
  reason: string;
};

const initialState = (plan: EnergyPlan | undefined, factor: number): FormState =>
  plan
    ? {
        formula: plan.formula,
        manualBasalKcal: plan.manualBasalKcal,
        activityFactor: plan.activityFactor,
        correctionKcal: plan.correctionKcal,
        goal: plan.goal,
        adjustment: plan.adjustment,
        protein: plan.protein,
        fat: plan.fat,
        isAthlete: plan.isAthlete,
        // Una que aún no ha empezado se sigue editando; con una vigente se prepara otra
        reason: hasStarted(plan) ? "" : plan.reason,
      }
    : {
        formula: null,
        manualBasalKcal: null,
        activityFactor: factor,
        correctionKcal: 0,
        goal: "maintain",
        adjustment: null,
        protein: DEFAULT_PROTEIN,
        fat: DEFAULT_FAT,
        // Lo normal es que entrene: en EZFood se planifican entrenos y carreras
        isAthlete: true,
        reason: "",
      };

/** Lo que se guarda en la pauta: la fórmula recomendada y el ajuste sugerido, ya resueltos */
const toPlan = (state: FormState, recommended: BasalSource) => {
  const formula = state.formula ?? recommended;
  return {
    ...state,
    formula,
    manualBasalKcal: formula === "manual" ? state.manualBasalKcal : null,
    adjustment: state.adjustment ?? SUGGESTED_ADJUSTMENT[state.goal],
    reason: state.reason.trim(),
  };
};

/** Estado del cálculo: parte de la última pauta guardada, aunque no haya empezado, y recalcula con cada cambio */
export const useCalculation = ({
  body,
  factor,
  plans,
}: {
  body: BodyData;
  /** El de partida, si no hay pauta: el registrado o el que pone la base por defecto */
  factor: number;
  plans: EnergyPlan[];
}) => {
  const [state, setState] = useState(() => initialState(sortPlans(plans)[0], factor));
  // Lo último que se guardó o, si no, con lo que se abrió
  const [saved, setSaved] = useState(state);
  const recommended = recommendedFormula(body, state.isAthlete);
  const inForce = planInForce(plans);
  const plan = toPlan(state, recommended);

  const input: EnergyPlanInput & { isAthlete: boolean; reason: string } = useMemo(
    () => ({ ...state, formula: state.formula ?? recommended }),
    [state, recommended],
  );
  const result = calculateEnergy(input, body);
  const macros = macroTargets(input, result.baseKcal, body.weightKg);
  // La corrección se saca de las semanas de la pauta vigente, que ya llevaban la suya: la nueva se le suma
  const previousCorrection = inForce?.correctionKcal ?? 0;

  const update = (changes: Partial<FormState>) =>
    setState((current) => ({ ...current, ...changes }));

  return {
    body,
    input,
    result,
    macros,
    plan,
    /** Lo escrito daría una pauta distinta */
    isDirty: JSON.stringify(plan) !== JSON.stringify(toPlan(saved, recommended)),
    // Lo que se escriba mientras se guarda sigue contando como cambio
    markSaved: () => setSaved(state),
    recommended,
    inForce,
    correction: { previous: previousCorrection, added: input.correctionKcal - previousCorrection },
    update,
    selectFormula: (formula: BasalSource) =>
      update({
        formula,
        // Al pasar a manual se parte del valor que había, para corregirlo sin teclearlo entero
        ...(formula === "manual" && {
          manualBasalKcal: state.manualBasalKcal ?? result.basalKcal,
        }),
      }),
    addCorrection: (kcal: number, reason: string) =>
      update({ correctionKcal: previousCorrection + kcal, reason }),
    // Escribir la base es otra forma de escribir el ajuste: solo se guarda el ajuste
    setBase: (kcal: number | null) =>
      update({
        adjustment:
          kcal === null || result.expenditureKcal === null
            ? null
            : Math.round(kcal) - result.expenditureKcal,
      }),
  };
};

export type CalculationState = ReturnType<typeof useCalculation>;
