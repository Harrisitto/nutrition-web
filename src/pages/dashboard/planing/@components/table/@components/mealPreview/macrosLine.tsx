import { useTranslation } from "react-i18next";
import { macroChipStyles } from "../../styles";

export interface MealMacrosLineProps {
  macros: { kcal: number; hc: number; prot: number; fat: number };
  /** Kcal arriba y los tres macros debajo, centrados: para una ficha estrecha */
  stacked?: boolean;
  /** Macros con un decimal: para un alimento suelto, donde 0,4 g no es 0 */
  precise?: boolean;
}

/** Kcal y macros de la comida (receta y adicionales) */
const MealMacrosLine = ({ macros, stacked = false, precise = false }: MealMacrosLineProps) => {
  const { t, i18n } = useTranslation();
  const grams = (value: number) =>
    precise
      ? value.toLocaleString(i18n.language, { maximumFractionDigits: 1 })
      : Math.round(value);
  const chip = macroChipStyles.base;
  return (
    <div
      className={`flex flex-wrap items-center ${stacked ? "justify-center gap-1" : "gap-1.5"}`}
    >
      <span className={stacked ? "flex basis-full justify-center" : "contents"}>
        <span className={`${chip} ${macroChipStyles.kcal}`}>
          {Math.round(macros.kcal)} {t("data:macronutrients.kcal")}
        </span>
      </span>
      <span className={`${chip} ${macroChipStyles.hc}`}>
        <span className="uppercase">{t("data:macronutrients.shortCarbs")}</span>:{" "}
        <strong>{grams(macros.hc)}g</strong>
      </span>
      <span className={`${chip} ${macroChipStyles.prot}`}>
        <span className="uppercase">{t("data:macronutrients.shortProtein")}</span>:{" "}
        <strong>{grams(macros.prot)}g</strong>
      </span>
      <span className={`${chip} ${macroChipStyles.fat}`}>
        <span className="uppercase">{t("data:macronutrients.shortFats")}</span>:{" "}
        <strong>{grams(macros.fat)}g</strong>
      </span>
    </div>
  );
};

export default MealMacrosLine;
