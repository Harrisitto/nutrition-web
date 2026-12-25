import { useTranslation } from "react-i18next";
import { Unit } from "@src/helpers/food";
import { useUnitLabel } from "@src/services/tanstack/data/ingredients";

/**
 * Unidad que es una pieza del propio alimento: su nombre está en el del alimento (Kiwi, Huevo) o al revés (Pieza de
 * fruta, de Fruta fresca). Las medidas (taza, cucharada, loncha...) no lo son
 */
const isPieceOf = (unit: string, food: string) => {
  const unitName = unit.toLocaleLowerCase();
  const foodName = food.toLocaleLowerCase();
  const firstWord = foodName.split(/[\s(]/)[0];
  return !!unitName && (foodName.includes(unitName) || (firstWord.length >= 4 && unitName.includes(firstWord)));
};

/**
 * Unidad de una cantidad junto al nombre del alimento: "ud." si es una pieza del propio alimento (el nombre ya dice
 * qué es) y, si no, la de useUnitLabel. `fullName` es el nombre completo cuando se escribe "ud.", para un title
 */
export const useAmountUnit = () => {
  const { t } = useTranslation();
  const unitLabel = useUnitLabel();
  return (unitId: number | undefined, foodName: string) => {
    const unit = unitLabel(unitId);
    const isPiece = !Unit.isMeasure(unitId) && isPieceOf(unit, foodName);
    return isPiece
      ? { label: t("data:dashboardTable.amountsCard.pieceUnit"), fullName: unit }
      : { label: unit, fullName: undefined };
  };
};
