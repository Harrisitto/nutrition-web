import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@src/services/supabase/client";
import { queryKeys } from "../keys";

/*
 * Ids del catálogo con un significado fijo. Los dice la base de datos, para no escribirlos a mano. No cambian:
 * se piden una vez. En una queryFn, `queryClient.ensureQueryData(options)`
 */

/**
 * El tipo «Receta propia»: un tipo con las macros a cero. La comida lleva las macros de su receta y la receta se
 * copia con sus cantidades de partida (no se escala). La base de datos acepta en él las recetas propias (privadas)
 * del cliente o del nutricionista; el selector las pide con `typeId` null
 */
export const customRecipeTypeIdOptions = queryOptions({
  queryKey: queryKeys().data.customRecipeTypeId,
  queryFn: async () => {
    const { data, error } = await supabase.rpc("custom_recipe_type_id");
    if (error) throw error;
    return data;
  },
  staleTime: Infinity,
  gcTime: Infinity,
});

/** undefined mientras llega */
export const useCustomRecipeTypeId = () => useQuery(customRecipeTypeIdOptions).data;

/** Las medidas que la web usa por lo que significan: las del cálculo de energía y el cumplimiento que apunta el cliente */
export const measureIdsOptions = queryOptions({
  queryKey: queryKeys().data.measureIds,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("catalog_measurement_ids")
      .select("weight, height, bodyFat:body_fat, activityFactor:activity_factor, compliance")
      .single();
    if (error) throw error;
    return data;
  },
  staleTime: Infinity,
  gcTime: Infinity,
});

export const useMeasureIds = () => useQuery(measureIdsOptions);

export type MeasureIds = NonNullable<ReturnType<typeof useMeasureIds>["data"]>;
