import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { supabase } from "@src/services/supabase/client";
import type { LocalizedText } from "@src/services/supabase/database";
import { queryKeys } from "../keys";

/*
 * Productos concretos de Open Food Facts (catalog_food_products), por código de barras o por texto (nombre y marca).
 * Se ponen en una fila de una comida planificada para que cuente sus macros por 100 g en vez de los del alimento
 * genérico.
 */

// prot/hc con los nombres de Macros
export const selectFoodProduct = "barcode, name, language, brand, kcal, prot: protein, hc: carbs, fat, image: image_front_url" as const;

export type FoodProduct = {
  barcode: string;
  /** Marca y nombre */
  label: string;
  /** Macros por 100 g */
  kcal: number;
  prot: number;
  hc: number;
  fat: number;
  /** Foto del envase en images.openfoodfacts.org (permitido en la CSP de index.html) */
  image: string | null;
};

type FoodProductRow = Omit<FoodProduct, "label"> & {
  name: LocalizedText;
  /** Idioma en el que está escrito el producto */
  language: string | null;
  brand: string | null;
};

/** El nombre en el idioma actual; si no lo tiene, en el del producto, y si no, en el que haya */
export const toFoodProduct = (
  { barcode, name, language: ownLanguage, brand, kcal, prot, hc, fat, image }: FoodProductRow,
  language: string,
): FoodProduct => {
  const names: Partial<Record<string, string>> = name;
  const shown = names[language] || names[ownLanguage ?? ""] || Object.values(names).find(Boolean) || barcode;
  return { barcode, label: [brand, shown].filter(Boolean).join(" · "), kcal, prot, hc, fat, image };
};

/** El mismo formato que exige la base de datos */
const isBarcode = (text: string) => /^\d{8,14}$/.test(text);

/** Con menos de 3 letras o cifras la base de datos no devuelve nada: ni se pide */
export const isProductSearch = (text: string) => (text.match(/[\p{L}\p{N}]/gu)?.length ?? 0) >= 3;

/**
 * Con un código de barras, ese producto; con otro texto, los que tienen en el nombre o la marca todas las palabras
 * (por prefijo, sin acentos), los más populares primero
 */
export const useSearchFoodProducts = (search: string) => {
  const language = useLanguageCode();

  return useQuery({
    queryKey: queryKeys({ language }).data.foodProducts(search),
    queryFn: async () => {
      // Un código pegado o escaneado puede traer espacios
      const barcode = search.replace(/\s/g, "");
      // Open Food Facts guarda los UPC-A (12 cifras) como 13, con un 0 delante
      const codes = barcode.length === 12 ? [barcode, `0${barcode}`] : [barcode];
      const { data, error } = isBarcode(barcode)
        ? await supabase.from("catalog_food_products").select(selectFoodProduct).in("barcode", codes).limit(1)
        : await supabase
            .rpc("scored_search_food_products", { p_search: search, p_limit: 30 })
            .select(selectFoodProduct);

      if (error) {
        throw error;
      }
      return data.map((row) => toFoodProduct(row, language));
    },
    enabled: isProductSearch(search),
    // Mientras se escribe siguen los resultados anteriores
    placeholderData: keepPreviousData,
    staleTime: 30 * 60 * 1000,
  });
};
