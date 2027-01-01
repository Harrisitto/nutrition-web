import type { PlannedWeek } from "@src/services/tanstack/user/plannedWeeks";

/** Los tres macros del historial, con su texto en `clientPage.macros` */
export const MACROS = [
  { key: "hc", label: "carbs" },
  { key: "prot", label: "protein" },
  { key: "fat", label: "fat" },
] as const;

export type MacroKey = (typeof MACROS)[number]["key"];

/** Con los decimales que se leen: dos días con el mismo número se pintan igual */
export const rounded = (perKg: number) => Number(perKg.toFixed(1));

/** El día más bajo y el más alto de esas semanas. Tiene que haber alguno planificado */
export const macroRange = (weeks: PlannedWeek[], macro: MacroKey) => {
  const values = weeks.flatMap(({ days }) =>
    days.flatMap(({ perKg }) => (perKg ? [rounded(perKg[macro])] : [])),
  );
  return { low: Math.min(...values), high: Math.max(...values) };
};
