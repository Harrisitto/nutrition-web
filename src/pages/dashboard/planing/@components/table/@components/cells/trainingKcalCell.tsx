import { type ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import type { TrainingKcalRowInfo } from "../../rowInfo";
import CellNumeric from "./numericCell";

type CellTrainingKcalProps = ComponentProps<typeof CellNumeric> & {
  rowInfo: TrainingKcalRowInfo;
};

/** Kcal de entrenamiento planificadas (editables) y, debajo, las calculadas desde Health o Strava */
const CellTrainingKcal = (props: CellTrainingKcalProps) => {
  const { t } = useTranslation();
  const calculated = props.rowInfo.getCalculated(props.date.save());

  return (
    <div className="relative">
      <CellNumeric {...props} />

      {props.rowInfo.hasCalculatedKcal() && (
        <div className="mt-0.5 h-4 text-center text-[10px] leading-4 text-text-muted">
          {calculated && calculated.kcal !== null && (
            <span className="whitespace-nowrap rounded px-1">
              {t("data:dashboardTable.calculatedKcal", { kcal: calculated.kcal })}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default CellTrainingKcal;
