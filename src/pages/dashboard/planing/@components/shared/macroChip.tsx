import { useTranslation } from "react-i18next";
import type { MacroKey } from "@src/helpers/macros";

const BASE = "whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium";

const CHIPS: Record<MacroKey, { label: string; color: string }> = {
  hc: { label: "data:macronutrients.shortCarbs", color: "bg-amber-500/10 text-amber-700" },
  prot: { label: "data:macronutrients.shortProtein", color: "bg-rose-500/10 text-rose-700" },
  fat: { label: "data:macronutrients.shortFats", color: "bg-yellow-500/10 text-yellow-800" },
};

/** Chip de las kcal o de los gramos de un macro. Pinta el valor tal cual: redondea quien lo usa */
const MacroChip = ({ macro, value }: { macro: MacroKey | "kcal"; value: number }) => {
  const { t } = useTranslation();
  if (macro === "kcal") {
    return (
      <span className={`${BASE} bg-dark-green/10 font-bold text-dark-green`}>
        {value} {t("data:macronutrients.kcal")}
      </span>
    );
  }
  const { label, color } = CHIPS[macro];
  return (
    <span className={`${BASE} ${color}`}>
      <span className="uppercase">{t(label)}</span>: <strong>{value}g</strong>
    </span>
  );
};

export default MacroChip;
