import { useTranslation } from "react-i18next";
import { MACRO_KEYS, Macros } from "@src/helpers/macros";
import MacroChip from "@src/pages/dashboard/planing/@components/shared/macroChip";

// Signo menos tipográfico, como en el resto de cifras con signo
const signed = (value: number) => {
  const rounded = Math.round(value);
  if (rounded === 0) return "0";
  return rounded > 0 ? `+${rounded}` : `−${Math.abs(rounded)}`;
};

interface MealTotalsProps {
  /** Lo que suma la comida, con los cambios sin guardar */
  total: Macros;
  /** Objetivo del tipo de la comida. Sin macros (p. ej. «Receta propia») no hay diferencia */
  target?: Macros;
  /** Con recuadro, para ir suelto al pie de una lista */
  framed?: boolean;
  /** La diferencia solo dice algo si la comida no es la receta tal cual (gramos cambiados o alimentos añadidos) */
  showDifference?: boolean;
}

/**
 * Total de la comida en chips y, debajo, la diferencia con el objetivo de su tipo. Un macro sale en verde si está
 * dentro del margen con el que una receta encaja en el tipo (Macros.tolerance, la misma regla que la base de datos)
 */
const MealTotals = ({ total, target, framed = false, showDifference = true }: MealTotalsProps) => {
  const { t } = useTranslation();
  const hasTarget = !!target && !target.isEmpty;
  const kcal = t("data:macronutrients.kcal");
  const label = "text-[11px] text-text-muted";
  // Diferencia en texto pequeño, sin chip, alineada con el texto de los chips de encima
  const diff = "whitespace-nowrap px-1.5 text-[10px] font-semibold";

  return (
    <div
      className={`grid grid-cols-[auto_repeat(4,max-content)] items-center justify-start gap-x-1.5 gap-y-1 ${
        framed ? "rounded-lg border border-nutrition-green/20 bg-white-green/60 p-3" : ""
      }`}
    >
      <span className={`${label} pr-1 font-semibold uppercase tracking-wide`}>
        {t("data:dashboardTable.ingredients.mealTotal")}
      </span>
      <MacroChip macro="kcal" value={Math.round(total.kcal)} />
      {MACRO_KEYS.map((key) => (
        <MacroChip key={key} macro={key} value={Math.round(total[key])} />
      ))}

      {hasTarget && showDifference && (
        <>
          <span
            className="cursor-help pr-1 text-[10px] text-text-muted underline decoration-dotted underline-offset-2"
            title={t("data:dashboardTable.ingredients.differenceHint")}
          >
            {t("data:dashboardTable.ingredients.difference")}
          </span>
          <span className={`${diff} text-text-body`}>
            {signed(total.kcal - target.kcal)} {kcal}
          </span>
          {MACRO_KEYS.map((key) => (
            <span
              key={key}
              className={`${diff} ${total.fitsKey(key, target) ? "text-nutrition-green" : "text-amber-700"}`}
            >
              {signed(total[key] - target[key])} g
            </span>
          ))}
        </>
      )}
    </div>
  );
};

export default MealTotals;
