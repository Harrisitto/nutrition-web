import type { MealPreviewLine } from "../../hooks/mealPreview";

/** Alimentos con su cantidad alineada a la derecha */
const MealIngredientLines = ({ lines }: { lines: MealPreviewLine[] }) => (
  <ul className="divide-y divide-nutrition-green/10 text-xs text-text-body">
    {lines.map((line) => (
      <li key={line.id} className="flex items-baseline justify-between gap-3 py-1">
        <span className="min-w-0">{line.name}</span>
        <span className="shrink-0 font-semibold tabular-nums text-dark-green">{line.amount}</span>
      </li>
    ))}
  </ul>
);

export default MealIngredientLines;
