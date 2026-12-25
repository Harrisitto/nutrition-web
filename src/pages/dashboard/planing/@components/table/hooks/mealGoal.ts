import { useMemo } from "react";
import { Macros } from "@src/helpers/macros";
import { useFetchRecipeType } from "@src/services/tanstack/data/recipeTypes";

/**
 * Objetivo de una comida: las macros pautadas (`macros`) o, sin ellas, las del tipo que se planifica.
 *
 * `rpcTypeId`: las RPC de previsualizar la receta y de sus líneas solo reciben un tipo y escalan a las macros de ESE
 * tipo, así que solo valen sin nada pautado o si el tipo tiene justo las macros pautadas; si no, null. Sobra cuando
 * esas RPC acepten macros
 */
export const useMealGoal = ({ typeId, macros }: { typeId: number | null; macros: Macros | null }) => {
  const { data: type } = useFetchRecipeType(typeId);

  const target = useMemo<Macros | undefined>(() => {
    if (macros) return macros;
    return type
      ? Macros.from({ prot: type.prot ?? 0, fat: type.fat ?? 0, hc: type.hc ?? 0, kcal: type.kcal })
      : undefined;
  }, [type, macros]);

  const matchesType =
    !!macros &&
    !!type &&
    macros.isSame(Macros.from({ prot: type.prot ?? 0, fat: type.fat ?? 0, hc: type.hc ?? 0 }));
  const rpcTypeId = !macros || matchesType ? typeId : null;

  return { type, target, rpcTypeId };
};
