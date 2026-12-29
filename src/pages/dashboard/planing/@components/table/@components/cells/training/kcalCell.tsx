import { memo } from "react";
import { useTranslation } from "react-i18next";
import type { CellProps } from "../@shared/data";
import type { TrainingKcalCell } from "./data";
import CellNumeric from "./numericCell";

/** Kcal de entrenamiento planificadas (editables) y, debajo, las calculadas desde Health o Strava */
const CellTrainingKcal = (props: CellProps<TrainingKcalCell>) => {
  const { t } = useTranslation();
  const { row, calculated } = props.cell;

  return (
    <div className="relative">
      <CellNumeric {...props} />

      {row.hasCalculatedKcal() && (
        <div className="mt-0.5 h-4 text-center text-[10px] leading-4 text-text-muted">
          {calculated != null && (
            <span className="whitespace-nowrap rounded px-1">
              {t("data:dashboardTable.calculatedKcal", { kcal: calculated })}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default memo(CellTrainingKcal);
