import { KCAL_PER_GRAM } from "./macros";

/**
 * Gasto sin entreno y objetivo de kcal de un cliente. Funciones puras: las usa la pestaña Cálculo
 * (pages/dashboard/client). Todas las kcal son por día y sin contar el entrenamiento, que se suma aparte.
 */

export const FORMULA_IDS = ["mifflin", "harrisBenedict", "tenHaaf", "cunningham"] as const;
export type FormulaId = (typeof FORMULA_IDS)[number];

/** De dónde sale el basal. «manual» es un valor escrito, por ejemplo medido, que no cambia con el peso */
export type BasalSource = FormulaId | "manual";

export const ENERGY_GOALS = ["lose", "maintain", "gain"] as const;
export type EnergyGoal = (typeof ENERGY_GOALS)[number];

/** Ajuste que se propone para cada objetivo (kcal/día). El nutricionista lo puede cambiar */
export const SUGGESTED_ADJUSTMENT: Record<EnergyGoal, number> = {
  lose: -300,
  maintain: 0,
  gain: 300,
};

export type Gender = "male" | "female";

/** Factor de actividad que se admite, sin contar el entreno */
export const ACTIVITY_FACTOR_RANGE = { min: 1, max: 2.5 } as const;

/** Factores que se explican en pantalla, sin contar el entreno. El último vale para 2 o más */
export const ACTIVITY_LEVELS = [
  { id: "resting", factor: 1.2 },
  { id: "seated", factor: 1.4 },
  { id: "mixed", factor: 1.6 },
  { id: "standing", factor: 1.8 },
  { id: "physical", factor: 2 },
] as const;

export const isActivityFactorValid = (factor: number | null): factor is number =>
  factor !== null && factor >= ACTIVITY_FACTOR_RANGE.min && factor <= ACTIVITY_FACTOR_RANGE.max;

/** null = dato sin registrar. No se sustituye por ninguno por defecto: la fórmula queda sin calcular */
export type BodyData = {
  weightKg: number | null;
  heightCm: number | null;
  ageYears: number | null;
  gender: Gender | null;
  bodyFatPct: number | null;
};

export type BodyDataKey = keyof BodyData;

const REQUIRED_DATA: Record<FormulaId, BodyDataKey[]> = {
  mifflin: ["weightKg", "heightCm", "ageYears", "gender"],
  harrisBenedict: ["weightKg", "heightCm", "ageYears", "gender"],
  tenHaaf: ["weightKg", "heightCm", "ageYears", "gender"],
  cunningham: ["weightKg", "bodyFatPct"],
};

export const missingData = (formula: FormulaId, body: BodyData): BodyDataKey[] =>
  REQUIRED_DATA[formula].filter((key) => body[key] === null);

/** Masa libre de grasa (kg) a partir del peso y el % de grasa. No es la medida «masa muscular» */
export const fatFreeMass = ({ weightKg, bodyFatPct }: BodyData): number | null =>
  weightKg === null || bodyFatPct === null ? null : weightKg * (1 - bodyFatPct / 100);

/** Metabolismo basal (kcal/día), o null si falta algún dato de la fórmula */
export const basalKcal = (formula: FormulaId, body: BodyData): number | null => {
  if (formula === "cunningham") {
    // Cunningham 1980
    const ffm = fatFreeMass(body);
    return ffm === null ? null : 500 + 22 * ffm;
  }

  const { weightKg: w, heightCm: h, ageYears: a, gender } = body;
  if (w === null || h === null || a === null || gender === null) return null;
  const isMale = gender === "male";

  switch (formula) {
    case "mifflin":
      return 10 * w + 6.25 * h - 5 * a + (isMale ? 5 : -161);
    case "harrisBenedict":
      // Revisión de Roza y Shizgal, 1984
      return isMale
        ? 88.362 + 13.397 * w + 4.799 * h - 5.677 * a
        : 447.593 + 9.247 * w + 3.098 * h - 4.33 * a;
    case "tenHaaf":
      // Ten Haaf y Weijs 2014, ecuación con el peso. Está en kJ y con la altura en metros
      return (
        (49.94 * w + (2459.053 * h) / 100 - 34.014 * a + (isMale ? 799.257 : 0) + 122.502) / 4.184
      );
  }
};

/** Con % de grasa, Cunningham; si no, Ten Haaf para deportistas entrenados y Mifflin para el resto */
export const recommendedFormula = (body: BodyData, isAthlete: boolean): FormulaId => {
  if (body.bodyFatPct !== null) return "cunningham";
  return isAthlete ? "tenHaaf" : "mifflin";
};

/** Años cumplidos en `today` */
export const ageAt = (birth: Date, today: Date): number => {
  const hadBirthday =
    today.getMonth() > birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());
  return today.getFullYear() - birth.getFullYear() - (hadBirthday ? 0 : 1);
};

/** Objetivo en g/kg. El máximo es opcional: sin él, el objetivo es un solo número */
export type PerKgRange = { min: number | null; max: number | null };

export const isPerKgRangeValid = ({ min, max }: PerKgRange) =>
  min !== null && (max === null || max >= min);

/** Lo que decide el nutricionista. Lo demás se calcula a partir de esto y de los datos del cliente */
export type EnergyPlanInput = {
  formula: BasalSource;
  /** Solo cuenta con la fórmula «manual» */
  manualBasalKcal: number | null;
  activityFactor: number | null;
  /** Lo que gasta de más o de menos frente a basal × factor. Se suma al gasto, no al basal */
  correctionKcal: number;
  goal: EnergyGoal;
  /** null = el propuesto para el objetivo */
  adjustment: number | null;
  protein: PerKgRange;
  fat: PerKgRange;
};

export type EnergyResult = {
  basalKcal: number | null;
  /** Gasto sin entreno: basal × factor de actividad + corrección */
  expenditureKcal: number | null;
  adjustmentKcal: number;
  /** Kcal del día antes de sumar el entrenamiento */
  baseKcal: number | null;
};

/** Del basal a la base del día. Se redondea en cada paso para que las cifras que se ven cuadren entre sí */
export const energyFromBasal = (
  plan: Pick<EnergyPlanInput, "activityFactor" | "correctionKcal" | "goal" | "adjustment">,
  basal: number | null,
): EnergyResult => {
  const expenditureKcal =
    basal === null || plan.activityFactor === null
      ? null
      : Math.round(basal * plan.activityFactor) + plan.correctionKcal;
  const adjustmentKcal = plan.adjustment ?? SUGGESTED_ADJUSTMENT[plan.goal];

  return {
    basalKcal: basal,
    expenditureKcal,
    adjustmentKcal,
    baseKcal: expenditureKcal === null ? null : expenditureKcal + adjustmentKcal,
  };
};

export const calculateEnergy = (plan: EnergyPlanInput, body: BodyData): EnergyResult => {
  const basal = plan.formula === "manual" ? plan.manualBasalKcal : basalKcal(plan.formula, body);
  return energyFromBasal(plan, basal === null ? null : Math.round(basal));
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
