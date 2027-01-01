import type { MeasureIds } from "@src/services/tanstack/data/catalogIds";
import { MEASURE_RANGES, useFetchAllMeasures } from "@src/services/tanstack/user/measures";

export type Measure = NonNullable<ReturnType<typeof useFetchAllMeasures>["data"]>[number];

/** Primero las del cuerpo, que son las que llevan unidad, y después las que se puntúan. Dentro, como en el catálogo */
export const sortMeasures = (measures: Measure[]) =>
  [...measures].sort((a, b) => Number(!a.units) - Number(!b.units) || a.id - b.id);

/**
 * Las que se apuntan al medir al cliente. La altura no, que apenas cambia y está en «Editar datos»; ni las escalas del 1
 * al 10, que las puntúa él en la app
 */
export const isTakenWhenMeasuring = (
  { id, units }: Measure,
  { height, activityFactor }: MeasureIds,
) => id === activityFactor || (!!units && id !== height);

/** Límites para cazar errores de tecleo, si la medida los tiene */
export const measureRange = (id: number, measureIds: MeasureIds) => {
  const keys = Object.keys(MEASURE_RANGES) as (keyof typeof MEASURE_RANGES)[];
  const key = keys.find((candidate) => measureIds[candidate] === id);
  return key && MEASURE_RANGES[key];
};
