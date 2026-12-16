import { useId, type ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import type { TrainingKcalRowInfo } from "../../types";
import { cellTooltipStyle } from "../../styles";
import CellNumeric from "./numericCell";

type CellTrainingKcalProps = ComponentProps<typeof CellNumeric> & {
  rowInfo: TrainingKcalRowInfo;
};

/**
 * Kcal de entrenamiento planificadas (editables) y, debajo, las calculadas desde Strava. Al pasar el ratón o con
 * el foco del teclado en la celda salen los dispositivos que grabaron las actividades del día
 */
const CellTrainingKcal = (props: CellTrainingKcalProps) => {
  const { t } = useTranslation();
  const tooltipId = useId();
  const calculated = props.rowInfo.getCalculated(props.date.save());
  const devices = calculated?.devices ?? [];
  const describedBy = devices.length ? tooltipId : undefined;

  return (
    <div className="group/kcal relative">
      <CellNumeric {...props} />

      {props.rowInfo.hasCalculatedKcal() && (
        <div className="mt-0.5 h-4 text-center text-[10px] leading-4 text-text-muted">
          {calculated && calculated.kcal !== null && (
            <span
              tabIndex={describedBy ? 0 : undefined}
              aria-describedby={describedBy}
              className="whitespace-nowrap rounded px-1"
            >
              {t("data:dashboardTable.calculatedKcal", { kcal: calculated.kcal })}
              {calculated.fromGarmin && " · Garmin"}
            </span>
          )}
        </div>
      )}

      {devices.length > 0 && (
        <div id={tooltipId} role="tooltip" className={cellTooltipStyle}>
          <p className="font-semibold">{t("data:dashboardTable.recordingDevices")}</p>
          <ul>
            {devices.map((device) => (
              <li key={device}>{device}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default CellTrainingKcal;
