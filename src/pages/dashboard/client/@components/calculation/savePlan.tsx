import { useState } from "react";
import { useTranslation } from "react-i18next";
import { primaryButtonStyle } from "@src/components/styles";
import FromDate from "@src/helpers/dates";
import { isActivityFactorValid } from "@src/helpers/energy";
import { useInsertEnergyPlan } from "@src/services/tanstack/user/energyPlans";
import { useNotification } from "@src/store/slices/notification/hook";
import { hintStyle, inputStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import type { CalculationState } from "./hook";

/** Guarda el cálculo como pauta nueva: las anteriores se quedan en el historial con sus fechas */
export const SavePlan = ({ calculation }: { calculation: CalculationState }) => {
  const { t } = useTranslation();
  const insertPlan = useInsertEnergyPlan();
  const { addFormSubmitSucess, addMutationError } = useNotification();
  const today = new FromDate().save();
  const [from, setFrom] = useState(today);
  const [reason, setReason] = useState("");

  const { input, result, body } = calculation;
  const { formulaKcal, baseKcal } = result;
  const canSave =
    formulaKcal !== null &&
    baseKcal !== null &&
    baseKcal > 0 &&
    isActivityFactorValid(input.activityFactor) &&
    from >= today;

  const save = () => {
    if (!canSave) return;
    insertPlan.mutate(
      {
        ...input,
        // El ajuste se guarda con su número: si algún día cambia el sugerido, esta pauta no se mueve
        adjustment: result.adjustmentKcal,
        from,
        reason: reason.trim(),
        snapshot: { weightKg: body.weightKg, formulaKcal, baseKcal },
      },
      {
        onSuccess: () => {
          addFormSubmitSucess();
          setReason("");
        },
        onError: addMutationError,
      },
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
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t("data:clientPage.plan.reasonPlaceholder")}
            className={inputStyle}
          />
        </label>
        <button type="submit" disabled={!canSave || insertPlan.isPending} className={primaryButtonStyle}>
          {t("data:clientPage.plan.save")}
        </button>
      </form>
    </section>
  );
};
