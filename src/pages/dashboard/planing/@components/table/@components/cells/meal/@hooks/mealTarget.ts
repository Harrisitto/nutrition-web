import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type PlannedMeal from "@src/helpers/plannedMeal";

/** Objetivo de una comida en corto: su tipo o, si no se parece a ninguno, sus macros pautadas. Vacío sin pauta */
export const useMealTarget = () => {
  const { t } = useTranslation();

  return useCallback(
    ({ typeName, prescribed }: PlannedMeal) => {
      if (typeName || !prescribed) return typeName;
      return t("data:dashboardTable.mealMacros", {
        hc: Math.round(prescribed.hc),
        prot: Math.round(prescribed.prot),
        fat: Math.round(prescribed.fat),
      });
    },
    [t],
  );
};
