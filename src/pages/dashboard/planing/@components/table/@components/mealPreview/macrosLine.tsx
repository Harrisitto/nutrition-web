import { useTranslation } from "react-i18next";

export interface MealMacrosLineProps {
  macros: { kcal: number; hc: number; prot: number; fat: number };
}

/** Kcal y macros de la comida (receta y adicionales) en una línea */
const MealMacrosLine = ({ macros }: MealMacrosLineProps) => {
  const { t } = useTranslation();
  const chip = "rounded px-1.5 py-0.5 text-[11px] font-medium";
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={`${chip} bg-dark-green/10 font-bold text-dark-green`}>
        {Math.round(macros.kcal)} {t("data:macronutrients.kcal")}
      </span>
      <span className={`${chip} bg-amber-500/10 text-amber-700`}>
        <span className="uppercase">{t("data:macronutrients.shortCarbs")}</span>:{" "}
        <strong>{Math.round(macros.hc)}g</strong>
      </span>
      <span className={`${chip} bg-rose-500/10 text-rose-700`}>
        <span className="uppercase">{t("data:macronutrients.shortProtein")}</span>:{" "}
        <strong>{Math.round(macros.prot)}g</strong>
      </span>
      <span className={`${chip} bg-yellow-500/10 text-yellow-800`}>
        <span className="uppercase">{t("data:macronutrients.shortFats")}</span>:{" "}
        <strong>{Math.round(macros.fat)}g</strong>
      </span>
    </div>
  );
};

export default MealMacrosLine;
