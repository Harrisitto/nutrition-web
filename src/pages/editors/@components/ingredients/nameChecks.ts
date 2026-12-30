import { normalizeSearch } from "@src/components/shared/recipes/helpers";
import type { EditorIngredient } from "@src/services/tanstack/data/editorIngredients";

// Avisos a partir del nombre en español. Ninguno bloquea

const MAX_SIMILAR = 5;
const MIN_LETTERS = 3;

// No dicen de qué alimento se trata
const FILLERS = new Set(["a", "al", "con", "de", "del", "el", "en", "la", "las", "los", "o", "para", "por", "sin", "y"]);

// Sin la «s» final, para que «Tomates fritos» encuentre «Tomate frito»
const wordsOf = (name: string | undefined) =>
  normalizeSearch(name ?? "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word && !FILLERS.has(word))
    .map((word) => word.replace(/s$/, ""));

/**
 * Ingredientes sin retirar que pueden ser el mismo que `name`: comparten dos palabras («Yogur griego Danone» y «Yogur
 * griego natural») o todas las de uno están en el otro («Tomate frito Orlando» y «Tomate»). La última palabra escrita
 * puede estar a medias. Primero los que más comparten y, a igualdad, los de nombre más corto
 */
export const findSimilarIngredients = (ingredients: EditorIngredient[], id: number | null, name: string | undefined) => {
  // La última palabra no cuenta hasta tener unas letras: con menos saldría medio catálogo
  const typed = wordsOf(name).filter((word, i, all) => i < all.length - 1 || word.length >= MIN_LETTERS);
  const last = typed.length - 1;

  return ingredients
    .filter((ingredient) => ingredient.id !== id && ingredient.status !== "retired")
    .map((ingredient) => {
      const words = wordsOf(ingredient.name.es);
      const shared = typed.filter((word, i) =>
        words.some((other) => other === word || (i === last && other.startsWith(word))),
      ).length;
      return { ingredient, shared, length: words.length };
    })
    .filter(({ shared, length }) => shared > 0 && (shared >= 2 || shared >= Math.min(typed.length, length)))
    .sort((a, b) => b.shared - a.shared || a.length - b.length || a.ingredient.id - b.ingredient.id)
    .slice(0, MAX_SIMILAR)
    .map(({ ingredient }) => ingredient);
};

// Palabras del nombre que no cuadran con un estado de pesaje (nombre en español). Un alimento crudo listo para
// consumir, como la almendra cruda, está bien
const STATE_MISMATCHES = [
  { name: /\b(cocid|vapor|lata|conserva|asad|frit)/, states: ["crudo"] },
  { name: /\bcrud/, states: ["cocido", "escurrido"] },
];

/** El nombre dice un estado («Arroz cocido») y se ha elegido otro (Crudo) */
export const weighingStateMismatch = (name: string | undefined, state: string | undefined) => {
  const search = normalizeSearch(name ?? "");
  const normalizedState = normalizeSearch(state?.trim() ?? "");
  return STATE_MISMATCHES.some((rule) => rule.states.includes(normalizedState) && rule.name.test(search));
};

/** USDA cuenta la fibra dentro de los hidratos; aquí, como en las etiquetas europeas, van sin ella */
export const sourceIncludesFiber = (source: string | undefined) => /\busda\b/i.test(source ?? "");
