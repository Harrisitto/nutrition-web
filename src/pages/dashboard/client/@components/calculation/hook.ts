import { useMemo, useState } from "react";
import FromDate from "@src/helpers/dates";
import {
  ageAt,
  calculateEnergy,
  macroTargets,
  recommendedFormula,
  type BodyData,
  type EnergyPlanInput,
  type FormulaId,
} from "@src/helpers/energy";
import type { EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import { MEASURE_IDS, type useFetchLatestMeasures } from "@src/services/tanstack/user/measures";

// Valores de partida mientras no hay pauta. Son opcionales: se pueden dejar vacíos
const DEFAULT_PROTEIN_PER_KG = 1.5;
const DEFAULT_FAT_PER_KG = 0.8;

export type LatestMeasures = NonNullable<ReturnType<typeof useFetchLatestMeasures>["data"]>;

/** Medidas de las que parte el cálculo, en el orden en que se enseñan */
export const BODY_MEASURES = [
  { key: "weight", unit: "kg" },
  { key: "height", unit: "cm" },
  { key: "bodyFat", unit: "%" },
] as const;

export type ClientBasics = { birth_date: string | null; gender: string };

export const toBodyData = (client: ClientBasics, measures: LatestMeasures): BodyData => ({
  weightKg: measures[MEASURE_IDS.weight]?.value ?? null,
  heightCm: measures[MEASURE_IDS.height]?.value ?? null,
  bodyFatPct: measures[MEASURE_IDS.bodyFat]?.value ?? null,
  ageYears: client.birth_date ? ageAt(new FromDate(client.birth_date), new Date()) : null,
  gender: client.gender === "male" || client.gender === "female" ? client.gender : null,
});

/** `formula` null = la recomendada, que puede cambiar al añadir datos */
type FormState = Omit<EnergyPlanInput, "formula"> & {
  formula: FormulaId | null;
  isAthlete: boolean;
};

const initialState = (plan: EnergyPlan | undefined, factor: number): FormState =>
  plan
    ? {
        formula: plan.formula,
        basalOffset: plan.basalOffset,
        activityFactor: plan.activityFactor,
        goal: plan.goal,
        adjustment: plan.adjustment,
        proteinPerKg: plan.proteinPerKg,
        fatPerKg: plan.fatPerKg,
        isAthlete: plan.isAthlete,
      }
    : {
        formula: null,
        basalOffset: 0,
        activityFactor: factor,
        goal: "maintain",
        adjustment: null,
        proteinPerKg: DEFAULT_PROTEIN_PER_KG,
        fatPerKg: DEFAULT_FAT_PER_KG,
        isAthlete: false,
      };

/** Estado del cálculo: parte de la pauta vigente, si la hay, y recalcula con cada cambio */
export const useCalculation = ({
  body,
  factor,
  plan,
}: {
  body: BodyData;
  /** El de partida, si no hay pauta: el registrado o el que pone la base por defecto */
  factor: number;
  plan: EnergyPlan | undefined;
}) => {
  const [state, setState] = useState(() => initialState(plan, factor));
  const recommended = recommendedFormula(body, state.isAthlete);

  const input: EnergyPlanInput & { isAthlete: boolean } = useMemo(
    () => ({ ...state, formula: state.formula ?? recommended }),
    [state, recommended],
  );
  const result = calculateEnergy(input, body);
  const macros = macroTargets(input, result.baseKcal, body.weightKg);

  const update = (changes: Partial<FormState>) =>
    setState((current) => ({ ...current, ...changes }));

  return {
    body,
    input,
    result,
    macros,
    recommended,
    update,
    // Otra fórmula es otro punto de partida: la corrección a mano era sobre la anterior
    selectFormula: (formula: FormulaId) => update({ formula, basalOffset: 0 }),
    // Corregir el basal fija la fórmula: si luego cambia la recomendada, la corrección no pasa a otra
    setBasal: (kcal: number | null) =>
      update({
        formula: input.formula,
        basalOffset:
          kcal === null || result.formulaKcal === null ? 0 : Math.round(kcal) - result.formulaKcal,
      }),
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
