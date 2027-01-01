import { useState } from "react";
import { useTranslation } from "react-i18next";
import { primaryButtonStyle } from "@src/components/styles";
import FromDate from "@src/helpers/dates";
import { isPerKgRangeValid } from "@src/helpers/energy";
import {
  nextPlan,
  useSaveEnergyPlan,
  type EnergyPlan,
} from "@src/services/tanstack/user/energyPlans";
import { useCountPlannedDays } from "@src/services/tanstack/user/plannedWeeks";
import { useNotification } from "@src/store/slices/notification/hook";
import { hintStyle, inputStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import type { CalculationState } from "./hook";

/** Lo que pasa con los días que ya están planificados. Sin ninguno, nada */
const PlannedDaysNotice = ({ from }: { from: string }) => {
  const { t } = useTranslation();
  const count = useCountPlannedDays(from).data ?? 0;
  if (count === 0) return null;
  return (
    <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      {t("data:clientPage.plan.plannedDays", { count })}
    </p>
  );
};

/** Guarda el cálculo como pauta: las anteriores se quedan en el historial con sus fechas */
export const SavePlan = ({
  calculation,
  plans,
}: {
  calculation: CalculationState;
  plans: EnergyPlan[];
}) => {
  const { t } = useTranslation();
  const savePlan = useSaveEnergyPlan();
  const { addFormSubmitSucess, addMutationError } = useNotification();
  const today = new FromDate().save();
  // El lunes siguiente, porque el peso se compara por semanas; si ya hay una guardada para más adelante, la suya
  const [from, setFrom] = useState(
    () => nextPlan(plans)?.from ?? new FromDate().thisMonday().incrementDay(7).save(),
  );

  const { state, plan, isFixed, missing, result, update, markSaved } = calculation;
  const { expenditureKcal, baseKcal } = result;
  const isReplacing = plans.some((saved) => saved.from === from);
  // Un gasto fijo que no es positivo no vale: la base usaría su fórmula por defecto
  const problem = () => {
    if (missing.length > 0)
      return t("data:clientPage.plan.missing", {
        data: missing.map((key) => t(`data:clientPage.formula.dataNames.${key}`)).join(", "),
      });
    if (isFixed && (expenditureKcal === null || expenditureKcal <= 0))
      return t("data:clientPage.plan.noFixed");
    if (baseKcal !== null && baseKcal <= 0) return t("data:clientPage.plan.noBase");
    if (!isPerKgRangeValid(plan.protein) || !isPerKgRangeValid(plan.fat))
      return t("data:clientPage.plan.noMacros");
    return null;
  };
  const problemText = problem();
  // Sin base y sin nada que corregir, el basal está llegando
  const canSave = problemText === null && baseKcal !== null && !savePlan.isPending;

  const save = () => {
    if (!canSave || from < today) return;
    savePlan.mutate(
      { ...plan, from },
      {
        onSuccess: () => {
          markSaved();
          addFormSubmitSucess();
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
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <div className="flex flex-wrap items-start gap-4">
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
              value={state.reason}
              onChange={(event) => update({ reason: event.target.value })}
              placeholder={t("data:clientPage.plan.reasonPlaceholder")}
              className={inputStyle}
            />
            <span className={hintStyle}>{t("data:clientPage.plan.reasonHint")}</span>
          </label>
        </div>
        {from >= today && <PlannedDaysNotice from={from} />}
        {problemText ? (
          <p className="text-xs text-amber-800">{problemText}</p>
        ) : (
          isReplacing && <p className={hintStyle}>{t("data:clientPage.plan.replaces")}</p>
        )}
        <button type="submit" disabled={!canSave} className={`${primaryButtonStyle} self-end`}>
          {t("data:clientPage.plan.save")}
        </button>
      </form>
    </section>
  );
};
