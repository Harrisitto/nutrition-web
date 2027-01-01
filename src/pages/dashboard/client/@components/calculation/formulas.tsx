import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import InputComponent from "@src/components/input";
import { ALGORITHMS } from "@src/helpers/energy";
import type { EnergyAlgorithm } from "@src/services/tanstack/data/energyAlgorithms";
import { hintStyle, sectionStyle, sectionTitleStyle, tagStyle } from "../../styles";
import { useFormat } from "../format";
import { useBasal, type CalculationData, type CalculationState } from "./hook";
import { NumberField } from "../numberField";

const Option = ({
  name,
  description,
  isRecommended = false,
  isSelected,
  onSelect,
  children,
}: {
  name: string;
  description: string;
  isRecommended?: boolean;
  isSelected: boolean;
  onSelect: () => void;
  children: ReactNode;
}) => {
  const { t } = useTranslation();
  return (
    <div
      className={`flex items-center gap-3 rounded-xl border pr-4 transition-colors focus-within:ring-2 focus-within:ring-nutrition-green/40 ${
        isSelected
          ? "border-nutrition-green bg-white-green/70"
          : "border-fade-green bg-white hover:border-nutrition-green/50"
      }`}
    >
      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3 pl-4">
        <input
          type="radio"
          name="energy-formula"
          checked={isSelected}
          onChange={onSelect}
          className="accent-nutrition-green"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex flex-wrap items-center gap-2 font-semibold text-text-title">
            {name}
            {isRecommended && (
              <span className={tagStyle}>{t("data:clientPage.formula.recommended")}</span>
            )}
          </span>
          <span className={hintStyle}>{description}</span>
        </span>
      </label>
      <span className="shrink-0 text-right">{children}</span>
    </div>
  );
};

/** El basal con una fórmula, o los datos que le faltan */
const Basal = ({ algorithm, data }: { algorithm: EnergyAlgorithm; data: CalculationData }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const { missing, kcal } = useBasal(algorithm, data);

  if (missing.length > 0)
    return (
      <span className="text-xs text-amber-800">
        {t("data:clientPage.formula.missing", {
          data: missing.map((key) => t(`data:clientPage.formula.dataNames.${key}`)).join(", "),
        })}
      </span>
    );
  return (
    <span className="font-semibold tabular-nums text-text-title">
      {kcal === null ? "–" : `${format.number(kcal)} kcal`}
    </span>
  );
};

/** Las fórmulas con su resultado, para elegir viendo cuánto cambia cada una, y el gasto escrito a mano */
export const Formulas = ({
  calculation,
  data,
}: {
  calculation: CalculationState;
  data: CalculationData;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const { state, isFixed, plan, recommended, inForce, update, selectAlgorithm } = calculation;

  // El gasto fijo no sigue al peso: se enseña desde cuándo está, para ver si se ha quedado antiguo
  const fixedHint = () => {
    if (!isFixed) return t("data:clientPage.formula.fixed.empty");
    if (inForce?.algorithm !== ALGORITHMS.fixed || inForce.fixedKcal !== state.fixedKcal)
      return t("data:clientPage.formula.fixed.selected");
    return t("data:clientPage.formula.fixed.since", { date: format.date(inForce.from) });
  };

  return (
    <section className={sectionStyle} aria-labelledby="calculation-formula">
      <div>
        <h2 id="calculation-formula" className={sectionTitleStyle}>
          {t("data:clientPage.formula.title")}
        </h2>
        <p className={hintStyle}>{t("data:clientPage.formula.hint")}</p>
      </div>

      <label className="flex cursor-pointer flex-wrap items-center gap-2 text-sm text-text-body">
        <InputComponent.Toggle
          checked={state.isAthlete}
          onChange={(isAthlete) => update({ isAthlete })}
        />
        {t("data:clientPage.formula.isAthlete")}
        <span className={hintStyle}>{t("data:clientPage.formula.isAthleteHint")}</span>
      </label>

      <div role="radiogroup" aria-labelledby="calculation-formula" className="flex flex-col gap-2">
        {data.algorithms
          .filter(({ key }) => key !== ALGORITHMS.fixed)
          .map((algorithm) => (
            <Option
              key={algorithm.key}
              name={algorithm.name}
              description={algorithm.description}
              isRecommended={recommended === algorithm.key}
              isSelected={plan.algorithm === algorithm.key}
              onSelect={() => selectAlgorithm(algorithm.key)}
            >
              <Basal algorithm={algorithm} data={data} />
            </Option>
          ))}
        {/* No es otro basal: es el gasto entero, ya con el factor */}
        <p className={`${hintStyle} mt-2 border-t border-nutrition-green/30 pt-3`}>
          {t("data:clientPage.formula.fixed.title")}
        </p>
        <Option
          name={t("data:clientPage.formula.fixed.name")}
          description={fixedHint()}
          isSelected={isFixed}
          onSelect={() => selectAlgorithm(ALGORITHMS.fixed)}
        >
          <NumberField
            label={t("data:clientPage.formula.fixed.name")}
            unit="kcal"
            value={state.fixedKcal}
            // Escribirlo ya es elegirlo
            onChange={(kcal) =>
              update({
                algorithm: ALGORITHMS.fixed,
                fixedKcal: kcal === null ? null : Math.round(kcal),
              })
            }
          />
        </Option>
      </div>
    </section>
  );
};
