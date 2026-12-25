import { MACRO_KEYS } from "@src/helpers/macros";
import MacroChip from "./macroChip";

interface MealMacrosLineProps {
  macros: { kcal: number; hc: number; prot: number; fat: number };
  /** Kcal arriba y los tres macros debajo, centrados: para una ficha estrecha */
  stacked?: boolean;
}

/** Kcal y macros de la comida (receta y adicionales) */
const MealMacrosLine = ({ macros, stacked = false }: MealMacrosLineProps) => (
  <div className={`flex flex-wrap items-center ${stacked ? "justify-center gap-1" : "gap-1.5"}`}>
    <span className={stacked ? "flex basis-full justify-center" : "contents"}>
      <MacroChip macro="kcal" value={Math.round(macros.kcal)} />
    </span>
    {MACRO_KEYS.map((key) => (
      <MacroChip key={key} macro={key} value={Math.round(macros[key])} />
    ))}
  </div>
);

export default MealMacrosLine;
