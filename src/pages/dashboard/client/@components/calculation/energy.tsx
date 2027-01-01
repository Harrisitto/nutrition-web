import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, RotateCcw } from "lucide-react";
import {
  ACTIVITY_FACTOR_RANGE,
  ACTIVITY_LEVELS,
  ENERGY_GOALS,
  SUGGESTED_ADJUSTMENT,
} from "@src/helpers/energy";
import { KCAL_PER_KG } from "@src/helpers/weightTracking";
import { hintStyle, linkButtonStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import { useFormat } from "../format";
import { useWeightTracking } from "../weightTracking";
import { CompareWeights } from "./compareWeights";
import type { CalculationState } from "./hook";
import { NumberField } from "../numberField";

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

/** Abre y cierra una explicación larga, que sale debajo de su fila. Lo imprescindible para rellenar va siempre a la vista */
const HelpButton = ({
  isOpen,
  onToggle,
  children,
}: {
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}) => (
  <button type="button" aria-expanded={isOpen} onClick={onToggle} className={linkButtonStyle}>
    {children}
    <ChevronDown className={`h-3 w-3 transition-transform ${isOpen ? "rotate-180" : ""}`} />
  </button>
);

/** Lo que significa cada factor. Al pulsar uno, se pone */
const ActivityLevels = ({
  factor,
  onSelect,
}: {
  factor: number | null;
  onSelect: (factor: number) => void;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  return (
    <ul className="mb-2 flex flex-col gap-0.5 rounded-lg border border-nutrition-green/20 bg-white p-1">
      {ACTIVITY_LEVELS.map(({ id, factor: value }, index) => (
        <li key={id}>
          <button
            type="button"
            aria-pressed={factor === value}
            onClick={() => onSelect(value)}
            className={`flex w-full items-baseline gap-3 rounded-md px-3 py-1.5 text-left text-sm text-text-body transition-colors hover:bg-white-green/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nutrition-green/50 ${
              factor === value ? "bg-white-green" : ""
            }`}
          >
            <span className="w-20 shrink-0 font-semibold tabular-nums text-text-title">
              {index === ACTIVITY_LEVELS.length - 1
                ? t("data:clientPage.energy.orMore", { factor: format.number(value, 1) })
                : format.number(value, 1)}
            </span>
            {t(`data:clientPage.energy.levels.${id}`)}
          </button>
        </li>
      ))}
    </ul>
  );
};

/** Qué es la corrección y de dónde sale */
const CorrectionHelp = ({ canCompare }: { canCompare: boolean }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const items = canCompare
    ? (["what", "adjustment", "how", "example", "before"] as const)
    : (["what", "adjustment"] as const);
  return (
    <ul className="mb-2 flex list-disc flex-col gap-1.5 rounded-lg border border-nutrition-green/20 bg-white py-3 pl-7 pr-4 text-sm text-text-body">
      {items.map((item) => (
        <li key={item}>
          {t(`data:clientPage.energy.correctionAbout.${item}`, { kcal: format.number(KCAL_PER_KG) })}
        </li>
      ))}
    </ul>
  );
};

/** Lo que gasta de más o de menos de lo calculado: a mano o comparando el peso real con el esperado */
const Correction = ({ calculation }: { calculation: CalculationState }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const tracking = useWeightTracking();
  const [isComparing, setIsComparing] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const { input, inForce, correction, update, addCorrection } = calculation;
  const { previous, added } = correction;

  // Mientras se está corrigiendo ya no hace falta avisar
  const alertKg = added === 0 ? (tracking?.alertKg ?? null) : null;
  // Lo corregido es el gasto de la pauta vigente: con otro basal u otro factor, la misma corrección da otro gasto
  const hasOtherBasis =
    input.correctionKcal !== 0 &&
    inForce !== undefined &&
    (input.formula !== inForce.formula ||
      input.activityFactor !== inForce.activityFactor ||
      (input.formula === "manual" && input.manualBasalKcal !== inForce.manualBasalKcal));

  const note = () => {
    if (previous === 0)
      return <span className={hintStyle}>{t("data:clientPage.energy.correctionHint")}</span>;
    if (added === 0)
      return <span className={hintStyle}>{t("data:clientPage.energy.correctionInForce")}</span>;
    return (
      <>
        <span className={hintStyle}>
          {t("data:clientPage.energy.correctionSum", {
            previous: format.signed(previous),
            added: format.signed(added),
          })}
        </span>
        <ResetButton onClick={() => update({ correctionKcal: previous })}>
          {t("data:clientPage.energy.correctionUndo", { kcal: format.signed(previous) })}
        </ResetButton>
      </>
    );
  };

  return (
    <div
      className={
        alertKg === null ? "" : "-mx-3 my-1 rounded-lg bg-amber-50 px-3 pt-3 ring-1 ring-amber-200"
      }
    >
      <div role="status">
        {alertKg !== null && (
          <p className="border-l-4 border-amber-600 bg-white px-3 py-2 text-sm font-semibold text-text-title">
            {t(`data:clientPage.weights.${alertKg > 0 ? "alertMore" : "alertLess"}`, {
              kg: format.number(Math.abs(alertKg), 1),
            })}
          </p>
        )}
      </div>
      <Row
        label={t("data:clientPage.energy.correction")}
        note={
          <>
            {note()}
            {hasOtherBasis && (
              <span className="text-xs text-amber-800">
                {t("data:clientPage.energy.correctionBasis", {
                  formula: t(`data:clientPage.formula.names.${inForce.formula}`),
                  factor: format.number(inForce.activityFactor ?? 0, 2),
                })}
              </span>
            )}
            {tracking &&
              (tracking.weeks.length >= 2 ? (
                <button
                  type="button"
                  onClick={() => setIsComparing(true)}
                  className={linkButtonStyle}
                >
                  {t("data:clientPage.weights.open")}
                </button>
              ) : (
                inForce && <span className={hintStyle}>{t("data:clientPage.weights.tooFew")}</span>
              ))}
            <HelpButton isOpen={isHelpOpen} onToggle={() => setIsHelpOpen((isOpen) => !isOpen)}>
              {t("data:clientPage.energy.correctionHelp")}
            </HelpButton>
          </>
        }
      >
        <NumberField
          label={t("data:clientPage.energy.correction")}
          unit="kcal"
          value={input.correctionKcal}
          onChange={(kcal) => update({ correctionKcal: Math.round(kcal ?? 0) })}
          signed
        />
      </Row>
      {isHelpOpen && <CorrectionHelp canCompare={tracking !== null} />}
      {isComparing && tracking && tracking.weeks.length >= 2 && (
        <CompareWeights
          weeks={tracking.weeks}
          previousCorrection={previous}
          onUse={(kcal, reason) => {
            addCorrection(kcal, reason);
            setIsComparing(false);
          }}
          onClose={() => setIsComparing(false)}
        />
      )}
    </div>
  );
};

/** Del basal a la base del día, paso a paso */
export const Energy = ({
  calculation,
  defaultFactor,
}: {
  calculation: CalculationState;
  /** El que pone la base si el cliente no tiene pauta ni ninguno registrado; null si lo tiene */
  defaultFactor: number | null;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const [areLevelsOpen, setAreLevelsOpen] = useState(false);
  const { input, result, update, setBase } = calculation;
  const suggested = SUGGESTED_ADJUSTMENT[input.goal];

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
          label={t("data:clientPage.energy.basal")}
          note={
            <span className={hintStyle}>
              {input.formula === "manual"
                ? t("data:clientPage.energy.basalManual")
                : t(`data:clientPage.formula.names.${input.formula}`)}
            </span>
          }
        >
          <Kcal value={result.basalKcal} />
        </Row>
        <Row
          label={t("data:clientPage.energy.factor")}
          note={
            <>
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
              <HelpButton
                isOpen={areLevelsOpen}
                onToggle={() => setAreLevelsOpen((isOpen) => !isOpen)}
              >
                {t("data:clientPage.energy.factorHelp")}
              </HelpButton>
            </>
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
        {areLevelsOpen && (
          <ActivityLevels
            factor={input.activityFactor}
            onSelect={(activityFactor) => update({ activityFactor })}
          />
        )}
        <Correction calculation={calculation} />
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
