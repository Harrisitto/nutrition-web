import type { EnergyCoefficients, EnergyParams } from "@src/services/supabase/database";
import { KCAL_PER_GRAM } from "./macros";

/**
 * Gasto sin entreno y objetivo de kcal de un cliente. Funciones puras: las usa la pantalla «Deportista»
 * (pages/dashboard/client). Las fórmulas del basal están en la base de datos
 * (services/tanstack/data/energyAlgorithms.ts). Todas las kcal son por día y sin contar el entrenamiento, que se suma
 * aparte.
 */

/** Las fórmulas que la web usa por lo que significan, por su `key` en la base de datos */
export const ALGORITHMS = {
  /** La que usa la base mientras no hay pauta */
  default: "mifflin",
  athlete: "ten_haaf",
  bodyFat: "cunningham",
  /** El gasto sin entreno escrito a mano: no lleva factor de actividad ni corrección, y no cambia con el peso */
  fixed: "fixed",
} as const;

export const ENERGY_GOALS = ["lose", "maintain", "gain"] as const;
export type EnergyGoal = (typeof ENERGY_GOALS)[number];

/** Ajuste que se propone para cada objetivo (kcal/día). El nutricionista lo puede cambiar */
export const SUGGESTED_ADJUSTMENT: Record<EnergyGoal, number> = {
  lose: -300,
  maintain: 0,
  gain: 300,
};

/** El objetivo no se guarda: lo dice el signo del ajuste */
export const goalOf = (adjustment: number): EnergyGoal => {
  if (adjustment === 0) return "maintain";
  return adjustment < 0 ? "lose" : "gain";
};

export type Gender = "male" | "female";

/** Factores que se explican en pantalla, sin contar el entreno. El último vale para 2 o más */
export const ACTIVITY_LEVELS = [
  { id: "resting", factor: 1.2 },
  { id: "seated", factor: 1.4 },
  { id: "walksOneHour", factor: 1.5 },
  { id: "walksTwoHours", factor: 1.6 },
  { id: "standing", factor: 1.8 },
  { id: "physical", factor: 2 },
] as const;

/** null = dato sin registrar. No se sustituye por ninguno por defecto: la fórmula queda sin calcular */
export type BodyData = {
  weightKg: number | null;
  heightCm: number | null;
  ageYears: number | null;
  gender: Gender | null;
  bodyFatPct: number | null;
};

export type BodyDataKey = keyof BodyData;

const DATA_OF: Record<keyof EnergyCoefficients, BodyDataKey[]> = {
  weight: ["weightKg"],
  height: ["heightCm"],
  age: ["ageYears"],
  lean_mass: ["weightKg", "bodyFatPct"],
  constant: [],
};

/** Lo que pide una fórmula y no está registrado. El sexo, solo si cambia sus coeficientes */
export const missingData = ({ male = {}, female = {} }: EnergyParams, body: BodyData): BodyDataKey[] => {
  const coefficients = Object.keys({ ...male, ...female }) as (keyof EnergyCoefficients)[];
  const required = new Set(coefficients.flatMap((coefficient) => DATA_OF[coefficient]));
  if (coefficients.some((coefficient) => male[coefficient] !== female[coefficient])) required.add("gender");
  return [...required].filter((key) => body[key] === null);
};

/** Masa libre de grasa (kg) a partir del peso y el % de grasa. No es la medida «masa muscular» */
export const fatFreeMass = ({ weightKg, bodyFatPct }: BodyData): number | null =>
  weightKg === null || bodyFatPct === null ? null : weightKg * (1 - bodyFatPct / 100);

/** Con % de grasa, Cunningham; si no, Ten Haaf para deportistas entrenados y Mifflin para el resto */
export const recommendedAlgorithm = (body: BodyData, isAthlete: boolean): string => {
  if (body.bodyFatPct !== null) return ALGORITHMS.bodyFat;
  return isAthlete ? ALGORITHMS.athlete : ALGORITHMS.default;
};

/** Objetivo en g/kg. El máximo es opcional: sin él, el objetivo es un solo número */
export type PerKgRange = { min: number | null; max: number | null };

export const isPerKgRangeValid = ({ min, max }: PerKgRange) =>
  min !== null && (max === null || max >= min);

/** Lo que decide el nutricionista. Lo demás se calcula a partir de esto y de los datos del cliente */
export type EnergyPlanInput = {
  /** `key` de la fórmula del basal */
  algorithm: string;
  /** Gasto sin entreno escrito a mano. Solo cuenta con ALGORITHMS.fixed */
  fixedKcal: number | null;
  /** Lo que gasta de más o de menos frente a basal × factor. Se suma al gasto, no al basal */
  correctionKcal: number;
  /** Lo que se quiere por encima o por debajo del gasto */
  adjustment: number;
  protein: PerKgRange;
  fat: PerKgRange;
};

export type EnergyResult = {
  /** null también con el gasto fijo, que no parte de él */
  basalKcal: number | null;
  /** Gasto sin entreno: basal × factor de actividad + corrección, o el fijo */
  expenditureKcal: number | null;
  /** Kcal del día antes de sumar el entrenamiento */
  baseKcal: number | null;
};

/** Del basal a la base del día. Se redondea una vez, al final, como hace la base de datos */
export const calculateEnergy = (
  plan: Pick<EnergyPlanInput, "algorithm" | "fixedKcal" | "correctionKcal" | "adjustment">,
  basalKcal: number | null,
  activityFactor: number,
): EnergyResult => {
  const calculated =
    basalKcal === null ? null : Math.round(basalKcal * activityFactor + plan.correctionKcal);
  const isFixed = plan.algorithm === ALGORITHMS.fixed;
  const expenditureKcal = isFixed ? plan.fixedKcal : calculated;

  return {
    basalKcal: isFixed ? null : basalKcal,
    expenditureKcal,
    baseKcal: expenditureKcal === null ? null : expenditureKcal + plan.adjustment,
  };
};

export type MacroTarget = { grams: number; perKg: number; pct: number };
/** Sin máximo, los dos extremos son iguales */
export type MacroRange = { low: MacroTarget; high: MacroTarget };

/**
 * Proteína y grasa objetivo, y los hidratos que quedan hasta la base: el mínimo de hidratos sale con el máximo de
 * proteína y grasa, y al revés. Son un resultado, no un objetivo, y pueden salir negativos si las otras dos pasan de
 * la base
 */
export const macroTargets = (
  { protein, fat }: Pick<EnergyPlanInput, "protein" | "fat">,
  baseKcal: number | null,
  weightKg: number | null,
): { protein: MacroRange | null; fat: MacroRange | null; carbs: MacroRange | null } => {
  if (baseKcal === null || baseKcal <= 0 || weightKg === null)
    return { protein: null, fat: null, carbs: null };

  const target = (grams: number, kcalPerGram: number): MacroTarget => ({
    grams,
    perKg: grams / weightKg,
    pct: ((grams * kcalPerGram) / baseKcal) * 100,
  });
  const range = (perKg: PerKgRange, kcalPerGram: number): MacroRange | null =>
    perKg.min === null
      ? null
      : {
          low: target(perKg.min * weightKg, kcalPerGram),
          high: target((perKg.max ?? perKg.min) * weightKg, kcalPerGram),
        };

  const proteinRange = range(protein, KCAL_PER_GRAM.prot);
  const fatRange = range(fat, KCAL_PER_GRAM.fat);
  if (!proteinRange || !fatRange) return { protein: proteinRange, fat: fatRange, carbs: null };

  const carbsWith = (prot: MacroTarget, fatTarget: MacroTarget) =>
    target(
      (baseKcal - prot.grams * KCAL_PER_GRAM.prot - fatTarget.grams * KCAL_PER_GRAM.fat) /
        KCAL_PER_GRAM.hc,
      KCAL_PER_GRAM.hc,
    );

  return {
    protein: proteinRange,
    fat: fatRange,
    carbs: {
      low: carbsWith(proteinRange.high, fatRange.high),
      high: carbsWith(proteinRange.low, fatRange.low),
    },
  };
};
