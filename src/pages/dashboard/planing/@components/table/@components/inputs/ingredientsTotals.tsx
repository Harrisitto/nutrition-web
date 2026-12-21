import { useTranslation } from "react-i18next";
import { MACRO_KEYS, Macros, type MacroKey } from "@src/helpers/macros";
import { macroChipStyles } from "../../styles";

const LABELS: Record<MacroKey, string> = {
  hc: "data:macronutrients.shortCarbs",
  prot: "data:macronutrients.shortProtein",
  fat: "data:macronutrients.shortFats",
};

// Signo menos tipográfico, como en el resto de cifras con signo
const signed = (value: number) => {
  const rounded = Math.round(value);
  if (rounded === 0) return "0";
  return rounded > 0 ? `+${rounded}` : `−${Math.abs(rounded)}`;
};

interface IngredientsTotalsProps {
  /** Lo que suma la comida con el borrador */
  total: Macros;
  /** Objetivo del tipo de la comida. Sin macros (p. ej. «Receta propia») no se compara */
  target?: Macros;
  typeName?: string | null;
}

/**
 * Total de la comida en chips y, debajo, el objetivo de su tipo y la diferencia. Un macro sale en verde si está
 * dentro del margen con el que una receta encaja en el tipo (Macros.tolerance, la misma regla que la base de datos)
 */
const IngredientsTotals = ({ total, target, typeName }: IngredientsTotalsProps) => {
  const { t } = useTranslation();
  const hasTarget = !!target && target.prot + target.fat + target.hc > 0;
  const chip = macroChipStyles.base;
  const kcal = t("data:macronutrients.kcal");

  return (
    <div className="grid grid-cols-[auto_repeat(4,minmax(0,1fr))] items-center gap-x-2 gap-y-1.5 rounded-lg border border-nutrition-green/20 bg-white-green/60 p-3 text-[11px]">
      <span className="font-semibold uppercase tracking-wide text-text-muted">
        {t("data:dashboardTable.ingredients.mealTotal")}
      </span>
      <span className={`${chip} ${macroChipStyles.kcal} justify-self-start`}>
        {Math.round(total.kcal)} {kcal}
      </span>
      {MACRO_KEYS.map((key) => (
        <span key={key} className={`${chip} ${macroChipStyles[key]} justify-self-start`}>
          <span className="uppercase">{t(LABELS[key])}</span>: <strong>{Math.round(total[key])}g</strong>
        </span>
      ))}

      {hasTarget && (
        <>
          <span className="truncate text-text-muted">
            {t("data:dashboardTable.ingredients.typeTarget", { name: typeName ?? "" })}
          </span>
          <span className="pl-1.5 text-text-body">
            {Math.round(target.kcal)} {kcal}
          </span>
          {MACRO_KEYS.map((key) => (
            <span key={key} className="pl-1.5 text-text-body">
              {Math.round(target[key])} g
            </span>
          ))}

          <span
            className="cursor-help text-text-muted underline decoration-dotted underline-offset-2"
            title={t("data:dashboardTable.ingredients.differenceHint")}
          >
            {t("data:dashboardTable.ingredients.difference")}
          </span>
          <span className="pl-1.5 font-semibold text-text-body">
            {signed(total.kcal - target.kcal)} {kcal}
          </span>
          {MACRO_KEYS.map((key) => {
            const fits = Math.abs(total[key] - target[key]) <= Macros.tolerance(target[key]);
            return (
              <span
                key={key}
                className={`${chip} justify-self-start font-semibold ${
                  fits ? "bg-nutrition-green/15 text-nutrition-green" : "bg-amber-500/15 text-amber-700"
                }`}
              >
                {signed(total[key] - target[key])} g
              </span>
            );
          })}
        </>
      )}
    </div>
  );
};

export default IngredientsTotals;
