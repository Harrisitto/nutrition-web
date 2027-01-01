import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { RangeDate } from "@src/components/input/date";
import Period from "@src/helpers/period";
import { chipStyle } from "../styles";
import { PRESETS, type PeriodState } from "./periodState";

/** Las fechas de todo lo que hay debajo, con el botón de la vista a la derecha si lo tiene */
export const PeriodBar = ({
  state: { input, isValid, change },
  children,
}: {
  state: PeriodState;
  children?: ReactNode;
}) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <div className="flex gap-2 pb-1">
          {PRESETS.map((months) => {
            const preset = Period.lastMonths(months).toInput();
            const isActive =
              preset.startDate === input.startDate && preset.endDate === input.endDate;
            return (
              <button
                key={months}
                type="button"
                aria-pressed={isActive}
                onClick={() => change(preset)}
                className={chipStyle(isActive)}
              >
                {t("data:clientPage.period.months", { count: months })}
              </button>
            );
          })}
        </div>
        <RangeDate value={input} onChange={(startDate, endDate) => change({ startDate, endDate })} />
        {!isValid && (
          <p role="alert" className="pb-2 text-xs text-red-700">
            {t("data:clientPage.period.invalid")}
          </p>
        )}
      </div>
      {children}
    </div>
  );
};
