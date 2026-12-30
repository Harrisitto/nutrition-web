import type { PostgrestError } from "@supabase/supabase-js";

// PostgREST devuelve como mucho 1000 filas por petición
const PAGE_SIZE = 1000;

/** Todas las filas de una consulta, página a página. La consulta tiene que ir ordenada, y sin empates */
export const fetchAllPages = async <Row>(
  getPage: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: PostgrestError | null }>,
) => {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await getPage(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    const page = data ?? [];
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
};
