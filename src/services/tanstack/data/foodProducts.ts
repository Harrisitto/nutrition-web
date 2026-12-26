import { useQuery } from "@tanstack/react-query";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { supabase } from "@src/services/supabase/client";
import type { LocalizedText } from "@src/services/supabase/database";
import { queryKeys } from "../keys";

/*
 * Productos concretos de Open Food Facts (catalog_food_products), por código de barras. Se ponen en una fila de una
 * comida planificada para que cuente sus macros por 100 g en vez de los del alimento genérico.
 */

// prot/hc con los nombres de Macros
export const selectFoodProduct = "barcode, name, language, brand, kcal, prot: protein, hc: carbs, fat" as const;

export type FoodProduct = {
  barcode: string;
  /** Marca y nombre */
  label: string;
  /** Macros por 100 g */
  kcal: number;
  prot: number;
  hc: number;
  fat: number;
};

type FoodProductRow = Omit<FoodProduct, "label"> & {
  name: LocalizedText;
  /** Idioma en el que está escrito el producto */
  language: string | null;
  brand: string | null;
};

/** El nombre en el idioma actual; si no lo tiene, en el del producto, y si no, en el que haya */
export const toFoodProduct = (
  { barcode, name, language: ownLanguage, brand, kcal, prot, hc, fat }: FoodProductRow,
  language: string,
): FoodProduct => {
  const names: Partial<Record<string, string>> = name;
  const shown = names[language] || names[ownLanguage ?? ""] || Object.values(names).find(Boolean) || barcode;
  return { barcode, label: [brand, shown].filter(Boolean).join(" · "), kcal, prot, hc, fat };
};

/** El mismo formato que exige la base de datos */
export const isBarcode = (text: string) => /^\d{8,14}$/.test(text);

/** Producto con ese código de barras; null si no está en la tabla */
export const useFetchFoodProduct = (barcode: string) => {
  const language = useLanguageCode();

  return useQuery({
    queryKey: queryKeys({ language }).data.foodProduct(barcode),
    queryFn: async () => {
      // Open Food Facts guarda los UPC-A (12 cifras) como 13, con un 0 delante
      const codes = barcode.length === 12 ? [barcode, `0${barcode}`] : [barcode];
      const { data, error } = await supabase
        .from("catalog_food_products")
        .select(selectFoodProduct)
        .in("barcode", codes)
        .limit(1)
        .maybeSingle();

      if (error) {
        throw error;
      }
      return data ? toFoodProduct(data, language) : null;
    },
    enabled: isBarcode(barcode),
    staleTime: 30 * 60 * 1000,
  });
};
