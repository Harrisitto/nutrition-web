import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { ACTIVITY_FACTOR_RANGE, ENERGY_GOALS, SUGGESTED_ADJUSTMENT } from "@src/helpers/energy";
import { hintStyle, linkButtonStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import { useFormat } from "../format";
import type { CalculationState } from "./hook";
import { NumberField } from "./numberField";

const Row = ({
  label,
  note,
  isTotal,
  children,
}: {
  label: ReactNode;
  note?: ReactNode;
  isTotal?: boolean;
  children: ReactNode;
}) => (
  <div
    className={`flex items-center justify-between gap-4 py-2 ${
      isTotal ? "border-t border-nutrition-green/30" : ""
    }`}
  >
    <div className="flex min-w-0 flex-col items-start gap-0.5">
      <span className={isTotal ? "font-semibold text-text-title" : "text-sm text-text-body"}>
        {label}
      </span>
      {note}
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);

const Kcal = ({ value }: { value: number | null }) => {
  const format = useFormat();
  return (
    <span className="font-semibold tabular-nums text-text-title">
      {value === null ? "–" : `${format.number(value)} kcal`}
    </span>
  );
};

const ResetButton = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} className={linkButtonStyle}>
    <RotateCcw className="h-3 w-3" />
    {children}
  </button>
);

/** De la fórmula a la base del día, paso a paso. El valor de la fórmula siempre queda a la vista */
export const Energy = ({
  calculation,
  defaultFactor,
}: {
  calculation: CalculationState;
  /** El que pone la base si el cliente no tiene ninguno registrado; null si lo tiene */
  defaultFactor: number | null;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const { input, result, update, setBasal, setBase } = calculation;
  const suggested = SUGGESTED_ADJUSTMENT[input.goal];
  const canCalculate = result.formulaKcal !== null;

  return (
    <section className={sectionStyle} aria-labelledby="calculation-energy">
      <div>
        <h2 id="calculation-energy" className={sectionTitleStyle}>
          {t("data:clientPage.energy.title")}
        </h2>
        <p className={hintStyle}>{t("data:clientPage.energy.hint")}</p>
      </div>

      <div>
        <Row
          label={t("data:clientPage.energy.formula", {
            name: t(`data:clientPage.formula.names.${input.formula}`),
          })}
        >
          <Kcal value={result.formulaKcal} />
        </Row>
        <Row
          label={t("data:clientPage.energy.basal")}
          note={
            input.basalOffset !== 0 && canCalculate ? (
              <span className="flex flex-wrap items-center gap-x-2">
                <span className={hintStyle}>
                  {t("data:clientPage.energy.overFormula", {
                    kcal: format.signed(input.basalOffset),
                  })}
                </span>
                <ResetButton onClick={() => setBasal(null)}>
                  {t("data:clientPage.energy.backToFormula")}
                </ResetButton>
              </span>
            ) : (
              <span className={hintStyle}>{t("data:clientPage.energy.basalHint")}</span>
            )
          }
        >
          <NumberField
            label={t("data:clientPage.energy.basal")}
            unit="kcal"
            value={result.basalKcal}
            onChange={setBasal}
            disabled={!canCalculate}
          />
        </Row>
        <Row
          label={t("data:clientPage.energy.factor")}
          note={
            <span className={hintStyle}>
              {t("data:clientPage.energy.factorRange", {
                min: format.number(ACTIVITY_FACTOR_RANGE.min, 1),
                max: format.number(ACTIVITY_FACTOR_RANGE.max, 1),
              })}
              {defaultFactor !== null &&
                ` · ${t("data:clientPage.energy.factorDefault", {
                  factor: format.number(defaultFactor, 2),
                })}`}
            </span>
          }
        >
          <NumberField
            label={t("data:clientPage.energy.factor")}
            unit="×"
            value={input.activityFactor}
            onChange={(activityFactor) => update({ activityFactor })}
            {...ACTIVITY_FACTOR_RANGE}
            maxDecimals={2}
          />
        </Row>
        <Row label={t("data:clientPage.energy.expenditure")} isTotal>
          <Kcal value={result.expenditureKcal} />
        </Row>

        <fieldset className="py-2">
          <legend className="pb-1.5 text-sm text-text-body">
            {t("data:clientPage.energy.goal")}
          </legend>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-white-green p-1">
            {ENERGY_GOALS.map((goal) => (
              <label
                key={goal}
                className={`relative cursor-pointer rounded-md px-2 py-1.5 text-center text-sm transition-colors focus-within:ring-2 focus-within:ring-nutrition-green/50 ${
                  input.goal === goal
                    ? "bg-nutrition-green font-semibold text-white"
                    : "text-text-title hover:bg-white/70"
                }`}
              >
                <input
                  type="radio"
                  name="energy-goal"
                  className="sr-only"
                  checked={input.goal === goal}
                  // Elegir objetivo trae su ajuste sugerido, aunque hubiera otro a mano
                  onChange={() => update({ goal, adjustment: null })}
                />
                {t(`data:clientPage.energy.goals.${goal}`)}
              </label>
            ))}
          </div>
        </fieldset>

        <Row
          label={t("data:clientPage.energy.adjustment")}
          note={
            result.adjustmentKcal === suggested ? (
              <span className={hintStyle}>{t("data:clientPage.energy.suggested")}</span>
            ) : (
              <ResetButton onClick={() => update({ adjustment: null })}>
                {t("data:clientPage.energy.useSuggested", { kcal: format.signed(suggested) })}
              </ResetButton>
            )
          }
        >
          <NumberField
            label={t("data:clientPage.energy.adjustment")}
            unit="kcal"
            value={result.adjustmentKcal}
            onChange={(adjustment) =>
              update({ adjustment: adjustment === null ? null : Math.round(adjustment) })
            }
            signed
          />
        </Row>
        <Row
          label={t("data:clientPage.energy.base")}
          note={<span className={hintStyle}>{t("data:clientPage.energy.baseHint")}</span>}
          isTotal
        >
          <NumberField
            label={t("data:clientPage.energy.base")}
            unit="kcal"
            value={result.baseKcal}
            onChange={setBase}
            disabled={result.expenditureKcal === null}
            className="w-24 text-lg"
          />
        </Row>
      </div>
    </section>
  );
};
