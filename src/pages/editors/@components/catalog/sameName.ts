import { normalizeSearch } from "@src/components/shared/recipes/helpers";

/** Otro elemento sin retirar que ya se llama igual, sin contar mayúsculas, acentos ni espacios sobrantes */
export const findSameName = <T extends { id: number; status: string }>(
  items: T[],
  id: number | null,
  name: string | undefined,
  nameOf: (item: T) => string | undefined,
) => {
  const normalize = (value: string | undefined) => normalizeSearch(value?.trim() ?? "");
  const search = normalize(name);
  if (!search) return undefined;
  return items.find((item) => item.id !== id && item.status !== "retired" && normalize(nameOf(item)) === search);
};
