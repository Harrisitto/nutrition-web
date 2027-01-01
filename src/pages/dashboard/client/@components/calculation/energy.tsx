import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, RotateCcw } from "lucide-react";
import { ACTIVITY_LEVELS, ENERGY_GOALS, goalOf, SUGGESTED_ADJUSTMENT } from "@src/helpers/energy";
import { KCAL_PER_KG } from "@src/helpers/weightTracking";
import { hintStyle, linkButtonStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import { useFormat } from "../format";
import { useWeightTracking } from "../weightTracking";
import { CompareWeights } from "./compareWeights";
import type { CalculationData, CalculationState } from "./hook";
import { NumberField } from "../numberField";

/** Una línea de la cuenta: el nombre, con lo que lo explica debajo, y el valor */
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

/** Qué preguntar para elegir el factor y lo que significa cada uno, con el del cliente marcado si es uno de ellos */
const ActivityLevels = ({ factor }: { factor: number }) => {
  const { t } = useTranslation();
  const format = useFormat();
  return (
    <div className="mb-2 rounded-lg border border-nutrition-green/20 bg-white p-1">
      <p className={`${hintStyle} px-3 py-1.5`}>{t("data:clientPage.energy.levelsAsk")}</p>
      <ul className="flex flex-col gap-0.5">
        {ACTIVITY_LEVELS.map(({ id, factor: value }, index) => (
          <li
            key={id}
            className={`flex items-baseline gap-3 rounded-md px-3 py-1.5 text-sm text-text-body ${
              factor === value ? "bg-white-green" : ""
            }`}
          >
            <span className="w-20 shrink-0 font-semibold tabular-nums text-text-title">
              {index === ACTIVITY_LEVELS.length - 1
                ? t("data:clientPage.energy.orMore", { factor: format.number(value, 1) })
                : format.number(value, 1)}
            </span>
            {t(`data:clientPage.energy.levels.${id}`)}
          </li>
        ))}
      </ul>
    </div>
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
const Correction = ({
  calculation,
  algorithms,
}: {
  calculation: CalculationState;
  algorithms: CalculationData["algorithms"];
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const tracking = useWeightTracking();
  const [isComparing, setIsComparing] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const { state, algorithm, inForce, correction, update, addCorrection } = calculation;
  const { previous, added } = correction;

  // Mientras se está corrigiendo ya no hace falta avisar
  const alertKg = added === 0 ? (tracking?.alertKg ?? null) : null;
  // Lo corregido es el gasto de la pauta vigente: con otra fórmula, la misma corrección da otro gasto
  const otherAlgorithm =
    state.correctionKcal !== 0 && inForce && inForce.algorithm !== algorithm.key
      ? algorithms.find(({ key }) => key === inForce.algorithm)
      : undefined;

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
            {otherAlgorithm && (
              <span className="text-xs text-amber-800">
                {t("data:clientPage.energy.correctionBasis", { formula: otherAlgorithm.name })}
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
          value={state.correctionKcal}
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

/** El objetivo y su ajuste. Son el mismo dato: el objetivo es el signo del ajuste */
const Goal = ({ calculation: { state, update } }: { calculation: CalculationState }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const current = goalOf(state.adjustment);
  const suggested = SUGGESTED_ADJUSTMENT[current];

  return (
    <>
      <fieldset className="py-2">
        <legend className="pb-1.5 text-sm text-text-body">{t("data:clientPage.energy.goal")}</legend>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-white-green p-1">
          {ENERGY_GOALS.map((goal) => (
            <label
              key={goal}
              className={`relative cursor-pointer rounded-md px-2 py-1.5 text-center text-sm transition-colors focus-within:ring-2 focus-within:ring-nutrition-green/50 ${
                current === goal
                  ? "bg-nutrition-green font-semibold text-white"
                  : "text-text-title hover:bg-white/70"
              }`}
            >
              <input
                type="radio"
                name="energy-goal"
                className="sr-only"
                checked={current === goal}
                onChange={() => update({ adjustment: SUGGESTED_ADJUSTMENT[goal] })}
              />
              {t(`data:clientPage.energy.goals.${goal}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <Row
        label={t("data:clientPage.energy.adjustment")}
        note={
          state.adjustment === suggested ? (
            <span className={hintStyle}>{t("data:clientPage.energy.suggested")}</span>
          ) : (
            <ResetButton onClick={() => update({ adjustment: suggested })}>
              {t("data:clientPage.energy.useSuggested", { kcal: format.signed(suggested) })}
            </ResetButton>
          )
        }
      >
        <NumberField
          label={t("data:clientPage.energy.adjustment")}
          unit="kcal"
          value={state.adjustment}
          // Al vaciar la casilla para escribir otro, se queda el que había
          onChange={(adjustment) => {
            if (adjustment !== null) update({ adjustment: Math.round(adjustment) });
          }}
          signed
        />
      </Row>
    </>
  );
};

/** Del basal a la base del día, paso a paso */
export const Energy = ({
  calculation,
  data: { bodyRow, algorithms },
}: {
  calculation: CalculationState;
  data: CalculationData;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const [areLevelsOpen, setAreLevelsOpen] = useState(false);
  const { algorithm, isFixed, result, setBase } = calculation;
  const factor = format.number(bodyRow.activity_factor, 2);

  return (
    <section className={sectionStyle} aria-labelledby="calculation-energy">
      <div>
        <h2 id="calculation-energy" className={sectionTitleStyle}>
          {t("data:clientPage.energy.title")}
        </h2>
        <p className={hintStyle}>{t("data:clientPage.energy.hint")}</p>
      </div>

      <div>
        {!isFixed && (
          <>
            <Row
              label={t("data:clientPage.energy.basal")}
              note={<span className={hintStyle}>{algorithm.name}</span>}
            >
              <Kcal value={result.basalKcal} />
            </Row>
            <Row
              label={t("data:clientPage.energy.factor")}
              note={
                <>
                  <span className={hintStyle}>
                    {bodyRow.is_default_factor
                      ? t("data:clientPage.energy.factorDefault", { factor })
                      : t("data:clientPage.energy.factorHint")}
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
              <span className="font-semibold tabular-nums text-text-title">× {factor}</span>
            </Row>
            {areLevelsOpen && <ActivityLevels factor={bodyRow.activity_factor} />}
            <Correction calculation={calculation} algorithms={algorithms} />
          </>
        )}
        <Row
          label={t("data:clientPage.energy.expenditure")}
          note={
            isFixed && <span className={hintStyle}>{t("data:clientPage.formula.fixed.selected")}</span>
          }
          isTotal={!isFixed}
        >
          <Kcal value={result.expenditureKcal} />
        </Row>

        <Goal calculation={calculation} />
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
