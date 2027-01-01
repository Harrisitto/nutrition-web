import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import InputComponent from "@src/components/input";
import { basalKcal, FORMULA_IDS, missingData } from "@src/helpers/energy";
import { hintStyle, sectionStyle, sectionTitleStyle, tagStyle } from "../../styles";
import { useFormat } from "../format";
import type { CalculationState } from "./hook";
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

/** Las cuatro fórmulas con su resultado, para elegir viendo cuánto cambia cada una, y el basal escrito a mano */
export const Formulas = ({ calculation }: { calculation: CalculationState }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const { body, input, recommended, inForce, update, selectFormula } = calculation;

  // El basal escrito no sigue al peso: se enseña desde cuándo está y con qué peso, para ver si se ha quedado antiguo
  const manualHint = () => {
    if (input.formula !== "manual") return t("data:clientPage.formula.manual.empty");
    const isTheOneInForce =
      inForce?.formula === "manual" && inForce.manualBasalKcal === input.manualBasalKcal;
    if (!isTheOneInForce || inForce.weightKg === null)
      return t("data:clientPage.formula.manual.selected");
    return t("data:clientPage.formula.manual.since", {
      date: format.date(inForce.from),
      kg: format.number(inForce.weightKg, 1),
    });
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
          checked={input.isAthlete}
          onChange={(isAthlete) => update({ isAthlete })}
        />
        {t("data:clientPage.formula.isAthlete")}
        <span className={hintStyle}>{t("data:clientPage.formula.isAthleteHint")}</span>
      </label>

      <div role="radiogroup" aria-labelledby="calculation-formula" className="flex flex-col gap-2">
        {FORMULA_IDS.map((id) => {
          const kcal = basalKcal(id, body);
          return (
            <Option
              key={id}
              name={t(`data:clientPage.formula.names.${id}`)}
              description={t(`data:clientPage.formula.descriptions.${id}`)}
              isRecommended={recommended === id}
              isSelected={input.formula === id}
              onSelect={() => selectFormula(id)}
            >
              {kcal === null ? (
                <span className="text-xs text-amber-800">
                  {t("data:clientPage.formula.missing", {
                    data: missingData(id, body)
                      .map((key) => t(`data:clientPage.formula.dataNames.${key}`))
                      .join(", "),
                  })}
                </span>
              ) : (
                <span className="font-semibold tabular-nums text-text-title">
                  {format.number(kcal)} kcal
                </span>
              )}
            </Option>
          );
        })}
        <Option
          name={t("data:clientPage.formula.names.manual")}
          description={manualHint()}
          isSelected={input.formula === "manual"}
          onSelect={() => selectFormula("manual")}
        >
          <NumberField
            label={t("data:clientPage.formula.names.manual")}
            unit="kcal"
            value={input.manualBasalKcal}
            // Escribirlo ya es elegirlo
            onChange={(kcal) =>
              update({
                formula: "manual",
                manualBasalKcal: kcal === null ? null : Math.round(kcal),
              })
            }
          />
        </Option>
      </div>
    </section>
  );
};
