import { useState } from "react";
import { useTranslation } from "react-i18next";
import { primaryButtonStyle } from "@src/components/styles";
import FromDate from "@src/helpers/dates";
import { ACTIVITY_FACTOR_RANGE, isActivityFactorValid, isPerKgRangeValid } from "@src/helpers/energy";
import {
  nextPlan,
  useSaveEnergyPlan,
  type EnergyPlan,
} from "@src/services/tanstack/user/energyPlans";
import { useNotification } from "@src/store/slices/notification/hook";
import { hintStyle, inputStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import { useFormat } from "../format";
import type { CalculationState } from "./hook";

/** Guarda el cálculo como pauta: las anteriores se quedan en el historial con sus fechas */
export const SavePlan = ({
  calculation,
  plans,
}: {
  calculation: CalculationState;
  plans: EnergyPlan[];
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const savePlan = useSaveEnergyPlan();
  const { addFormSubmitSucess, addMutationError } = useNotification();
  const today = new FromDate().save();
  // El lunes siguiente, porque el peso se compara por semanas; si ya hay una guardada para más adelante, la suya
  const [from, setFrom] = useState(
    () => nextPlan(plans)?.from ?? new FromDate().thisMonday().incrementDay(7).save(),
  );

  const { input, result, body, update } = calculation;
  const { basalKcal, baseKcal } = result;
  const isComplete =
    basalKcal !== null &&
    baseKcal !== null &&
    baseKcal > 0 &&
    isActivityFactorValid(input.activityFactor) &&
    isPerKgRangeValid(input.protein) &&
    isPerKgRangeValid(input.fat);
  const isReplacing = plans.some((plan) => plan.from === from);

  const save = () => {
    if (!isComplete || from < today) return;
    savePlan.mutate(
      {
        ...input,
        manualBasalKcal: input.formula === "manual" ? input.manualBasalKcal : null,
        adjustment: result.adjustmentKcal,
        from,
        reason: input.reason.trim(),
        weightKg: body.weightKg,
        basalKcal,
      },
      { onSuccess: () => addFormSubmitSucess(), onError: addMutationError },
    );
  };

  return (
    <section className={sectionStyle} aria-labelledby="calculation-save">
      <div>
        <h2 id="calculation-save" className={sectionTitleStyle}>
          {t("data:clientPage.plan.saveTitle")}
        </h2>
        <p className={hintStyle}>{t("data:clientPage.plan.saveHint")}</p>
      </div>
      <form
        className="flex flex-wrap items-end gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <label className="flex flex-col gap-1 text-sm text-text-body">
          {t("data:clientPage.plan.from")}
          <input
            type="date"
            required
            min={today}
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            className={inputStyle}
          />
        </label>
        <label className="flex min-w-60 flex-1 flex-col gap-1 text-sm text-text-body">
          {t("data:clientPage.plan.reason")}
          <input
            type="text"
            value={input.reason}
            onChange={(event) => update({ reason: event.target.value })}
            placeholder={t("data:clientPage.plan.reasonPlaceholder")}
            className={inputStyle}
          />
        </label>
        <button
          type="submit"
          disabled={!isComplete || savePlan.isPending}
          className={primaryButtonStyle}
        >
          {t("data:clientPage.plan.save")}
        </button>
      </form>
      {!isComplete ? (
        <p className="text-xs text-amber-800">
          {t("data:clientPage.plan.incomplete", {
            min: format.number(ACTIVITY_FACTOR_RANGE.min, 1),
            max: format.number(ACTIVITY_FACTOR_RANGE.max, 1),
          })}
        </p>
      ) : (
        isReplacing && <p className={hintStyle}>{t("data:clientPage.plan.replaces")}</p>
      )}
    </section>
  );
};
