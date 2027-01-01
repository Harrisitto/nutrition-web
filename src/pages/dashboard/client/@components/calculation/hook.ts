import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ALGORITHMS,
  calculateEnergy,
  macroTargets,
  missingData,
  recommendedAlgorithm,
  type BodyData,
  type EnergyPlanInput,
} from "@src/helpers/energy";
import {
  basalOptions,
  useEnergyAlgorithms,
  type EnergyAlgorithm,
} from "@src/services/tanstack/data/energyAlgorithms";
import { useMeasureIds, type MeasureIds } from "@src/services/tanstack/data/catalogIds";
import {
  hasStarted,
  planInForce,
  sortPlans,
  useFetchEnergyPlans,
  type EnergyPlan,
} from "@src/services/tanstack/user/energyPlans";
import { useFetchBodyData, type BodyRow } from "@src/services/tanstack/user/info";
import { useFetchLatestMeasures } from "@src/services/tanstack/user/measures";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";

// Valores de partida (g/kg) mientras no hay pauta. El máximo se deja vacío
const DEFAULT_PROTEIN = { min: 1.5, max: null };
const DEFAULT_FAT = { min: 0.8, max: null };

export type LatestMeasures = NonNullable<ReturnType<typeof useFetchLatestMeasures>["data"]>;

/** Medidas de las que parte el cálculo, en el orden en que se enseñan */
export const BODY_MEASURES = [
  { key: "weight", bodyKey: "weightKg", unit: "kg" },
  { key: "height", bodyKey: "heightCm", unit: "cm" },
  { key: "bodyFat", bodyKey: "bodyFatPct", unit: "%" },
] as const;

/** Las de «Editar datos»: también el factor, que no es un dato del cuerpo y en Cálculo tiene su propia línea */
export const EDITABLE_MEASURES = [
  ...BODY_MEASURES,
  { key: "activityFactor", unit: undefined },
] as const;

export type ClientBasics = { birth_date: string | null; gender: string };

/**
 * Los datos de esta semana según la base, los mismos que usa la planificación, quitando los que ella pone por defecto: sin
 * registrar se quedan en null
 */
const toBodyData = (
  row: BodyRow,
  client: ClientBasics,
  measures: LatestMeasures,
  measureIds: MeasureIds,
): BodyData => ({
  weightKg: measures[measureIds.weight] ? row.weight : null,
  heightCm: measures[measureIds.height] ? row.height : null,
  bodyFatPct: measures[measureIds.bodyFat] ? row.body_fat : null,
  ageYears: client.birth_date ? row.age : null,
  gender: client.gender === "male" || client.gender === "female" ? client.gender : null,
});

/** Todo lo que necesita el cálculo. `data` no está hasta que ha llegado entero */
export const useFetchCalculationData = () => {
  const client = useFetchSingleUser();
  const measureIds = useMeasureIds();
  const measures = useFetchLatestMeasures();
  const plans = useFetchEnergyPlans();
  const algorithms = useEnergyAlgorithms();
  const bodyRow = useFetchBodyData();

  const isError = [client, measureIds, measures, plans, algorithms, bodyRow].some((query) => query.isError);
  if (
    !client.data ||
    !measureIds.data ||
    !measures.data ||
    !plans.data ||
    !algorithms.data ||
    !bodyRow.data
  )
    return { isError, data: undefined };
  return {
    isError,
    data: {
      client: client.data,
      measureIds: measureIds.data,
      measures: measures.data,
      plans: plans.data,
      algorithms: algorithms.data,
      bodyRow: bodyRow.data,
      body: toBodyData(bodyRow.data, client.data, measures.data, measureIds.data),
    },
  };
};

export type CalculationData = NonNullable<ReturnType<typeof useFetchCalculationData>["data"]>;

/** El basal con una fórmula o, si le falta algún dato, cuáles. null también mientras llega */
export const useBasal = (algorithm: EnergyAlgorithm, { body, bodyRow }: Pick<CalculationData, "body" | "bodyRow">) => {
  const missing = missingData(algorithm.params, body);
  const { data } = useQuery({ ...basalOptions(algorithm, bodyRow), enabled: missing.length === 0 });
  return { missing, kcal: missing.length === 0 ? (data ?? null) : null };
};

type FormState = Omit<EnergyPlanInput, "algorithm"> & {
  /** null = la recomendada, que puede cambiar al añadir datos */
  algorithm: string | null;
  /** Solo para recomendar fórmula: no se guarda */
  isAthlete: boolean;
  reason: string;
};

const initialState = (plan: EnergyPlan | undefined): FormState => ({
  algorithm: plan?.algorithm ?? null,
  fixedKcal: plan?.fixedKcal ?? null,
  correctionKcal: plan?.correctionKcal ?? 0,
  adjustment: plan?.adjustment ?? 0,
  protein: plan?.protein ?? DEFAULT_PROTEIN,
  fat: plan?.fat ?? DEFAULT_FAT,
  // Lo normal es que entrene: en EZFood se planifican entrenos y carreras
  isAthlete: true,
  // Una que aún no ha empezado se sigue editando; con una vigente se prepara otra
  reason: plan && !hasStarted(plan) ? plan.reason : "",
});

/** Lo que se guarda: con la fórmula recomendada ya resuelta y sin lo que no cuenta con la elegida */
const toPlan = (
  { algorithm: selected, fixedKcal, correctionKcal, adjustment, protein, fat, reason }: FormState,
  recommended: string,
): Omit<EnergyPlan, "from"> => {
  const algorithm = selected ?? recommended;
  const isFixed = algorithm === ALGORITHMS.fixed;
  return {
    algorithm,
    fixedKcal: isFixed ? fixedKcal : null,
    correctionKcal: isFixed ? 0 : correctionKcal,
    adjustment,
    protein,
    fat,
    reason: reason.trim(),
  };
};

/**
 * Estado del cálculo: parte de la última pauta guardada, aunque no haya empezado, y recalcula con cada cambio
 */
export const useCalculation = (data: CalculationData) => {
  const { body, bodyRow, plans, algorithms } = data;
  const [state, setState] = useState(() => initialState(sortPlans(plans)[0]));
  // Lo último que se guardó o, si no, con lo que se abrió
  const [saved, setSaved] = useState(state);
  const recommended = recommendedAlgorithm(body, state.isAthlete);
  const inForce = planInForce(plans);
  const plan = toPlan(state, recommended);
  const algorithm = algorithms.find(({ key }) => key === plan.algorithm) ?? algorithms[0];

  const basal = useBasal(algorithm, data);
  const result = calculateEnergy(plan, basal.kcal, bodyRow.activity_factor);
  const macros = macroTargets(plan, result.baseKcal, body.weightKg);
  // La corrección se saca de las semanas de la pauta vigente, que ya llevaban la suya: la nueva se le suma
  const previousCorrection = inForce?.correctionKcal ?? 0;

  const update = (changes: Partial<FormState>) =>
    setState((current) => ({ ...current, ...changes }));

  return {
    state,
    algorithm,
    isFixed: algorithm.key === ALGORITHMS.fixed,
    /** Lo que le falta a la fórmula elegida */
    missing: basal.missing,
    result,
    macros,
    plan,
    /** Lo escrito daría una pauta distinta */
    isDirty: JSON.stringify(plan) !== JSON.stringify(toPlan(saved, recommended)),
    // Lo que se escriba mientras se guarda sigue contando como cambio
    markSaved: () => setSaved(state),
    recommended,
    inForce,
    correction: { previous: previousCorrection, added: state.correctionKcal - previousCorrection },
    update,
    selectAlgorithm: (key: string) =>
      update({
        algorithm: key,
        // Al pasar al gasto fijo se parte del que había, para corregirlo sin teclearlo entero
        ...(key === ALGORITHMS.fixed && { fixedKcal: state.fixedKcal ?? result.expenditureKcal }),
      }),
    addCorrection: (kcal: number, reason: string) =>
      update({ correctionKcal: previousCorrection + kcal, reason }),
    // Escribir la base es otra forma de escribir el ajuste: solo se guarda el ajuste
    setBase: (kcal: number | null) => {
      if (kcal !== null && result.expenditureKcal !== null)
        update({ adjustment: Math.round(kcal) - result.expenditureKcal });
    },
  };
};

export type CalculationState = ReturnType<typeof useCalculation>;
