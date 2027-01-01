import { MEASURE_IDS, MEASURE_RANGES, useFetchAllMeasures } from "@src/services/tanstack/user/measures";

export type Measure = NonNullable<ReturnType<typeof useFetchAllMeasures>["data"]>[number];

/** Primero las del cuerpo, que son las que llevan unidad, y después las que se puntúan. Dentro, como en el catálogo */
export const sortMeasures = (measures: Measure[]) =>
  [...measures].sort((a, b) => Number(!a.units) - Number(!b.units) || a.id - b.id);

const RANGES = new Map<number, { min: number; max: number }>(
  (Object.keys(MEASURE_IDS) as (keyof typeof MEASURE_IDS)[]).map((key) => [
    MEASURE_IDS[key],
    MEASURE_RANGES[key],
  ]),
);

/** Límites para cazar errores de tecleo, si la medida los tiene */
export const measureRange = (id: number) => RANGES.get(id);
