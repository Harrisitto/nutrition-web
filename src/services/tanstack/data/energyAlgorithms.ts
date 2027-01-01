import { queryOptions, useQuery } from "@tanstack/react-query";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { supabase } from "@src/services/supabase/client";
import type { EnergyParams } from "@src/services/supabase/database";
import { queryKeys } from "../keys";
import type { BodyRow } from "../user/info";

/** Las fórmulas del basal que puede llevar una pauta, con sus textos en todos los idiomas. No cambian: se piden una vez */
export const energyAlgorithmsOptions = queryOptions({
  queryKey: queryKeys().data.energyAlgorithms,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("catalog_energy_algorithms")
      .select("id, key, name, description, params")
      .order("id");
    if (error) throw error;
    return data;
  },
  staleTime: Infinity,
  gcTime: Infinity,
});

/** Se reconoce por su `key`: el id solo lo usa la base */
export type EnergyAlgorithm = {
  key: string;
  name: string;
  description: string;
  params: EnergyParams;
};

/** Las fórmulas en el idioma de la web */
export const useEnergyAlgorithms = () => {
  const language = useLanguageCode();
  return useQuery({
    ...energyAlgorithmsOptions,
    select: (algorithms) =>
      algorithms.map(
        ({ key, name, description, params }): EnergyAlgorithm => ({
          key,
          name: name[language] ?? key,
          description: description[language] ?? "",
          params,
        }),
      ),
  });
};

/** Metabolismo basal (kcal/día) con una fórmula, calculado en la base. null si pide el % de grasa y no lo hay */
export const basalOptions = (algorithm: EnergyAlgorithm | undefined, body: BodyRow | undefined) =>
  queryOptions({
    queryKey: queryKeys().data.basal(
      algorithm?.key,
      body && [body.weight, body.height, body.age, body.sex, body.body_fat],
    ),
    queryFn: async () => {
      if (!algorithm || !body) throw new Error("A formula and the client's data are required");
      const { data, error } = await supabase.rpc("shared_basal", {
        p_params: algorithm.params,
        p_weight: body.weight,
        p_height: body.height,
        p_age: body.age,
        p_gender: body.sex,
        p_body_fat: body.body_fat,
      });
      if (error) throw error;
      return data;
    },
    enabled: !!algorithm && !!body,
    staleTime: Infinity,
  });
