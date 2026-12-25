import { useTranslation } from "react-i18next";
import InputComponent from "@src/components/input";
import { basalKcal, FORMULA_IDS, missingData } from "@src/helpers/energy";
import { hintStyle, sectionStyle, sectionTitleStyle, tagStyle } from "../../styles";
import { useFormat } from "../format";
import type { CalculationState } from "./hook";

/** Las cuatro fórmulas con su resultado: se elige viendo cuánto cambia cada una */
export const Formulas = ({ calculation }: { calculation: CalculationState }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const { body, input, recommended, update, selectFormula } = calculation;

  return (
    <section className={sectionStyle} aria-labelledby="calculation-formula">
      <div>
        <h2 id="calculation-formula" className={sectionTitleStyle}>
          {t("data:clientPage.formula.title")}
        </h2>
        <p className={hintStyle}>{t("data:clientPage.formula.hint")}</p>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-text-body">
        <InputComponent.Toggle
          checked={input.isAthlete}
          onChange={(isAthlete) => update({ isAthlete })}
        />
        {t("data:clientPage.formula.isAthlete")}
      </label>

      <div role="radiogroup" aria-labelledby="calculation-formula" className="flex flex-col gap-2">
        {FORMULA_IDS.map((id) => {
          const kcal = basalKcal(id, body);
          const missing = missingData(id, body);
          const isSelected = input.formula === id;
          return (
            <label
              key={id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors focus-within:ring-2 focus-within:ring-nutrition-green/40 ${
                isSelected
                  ? "border-nutrition-green bg-white-green/70"
                  : "border-fade-green bg-white hover:border-nutrition-green/50"
              }`}
            >
              <input
                type="radio"
                name="energy-formula"
                checked={isSelected}
                onChange={() => selectFormula(id)}
                className="accent-nutrition-green"
              />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex flex-wrap items-center gap-2 font-semibold text-text-title">
                  {t(`data:clientPage.formula.names.${id}`)}
                  {recommended === id && (
                    <span className={tagStyle}>{t("data:clientPage.formula.recommended")}</span>
                  )}
                </span>
                <span className={hintStyle}>{t(`data:clientPage.formula.descriptions.${id}`)}</span>
              </span>
              <span className="shrink-0 text-right">
                {kcal === null ? (
                  <span className="text-xs text-amber-800">
                    {t("data:clientPage.formula.missing", {
                      data: missing.map((key) => t(`data:clientPage.formula.dataNames.${key}`)).join(", "),
                    })}
                  </span>
                ) : (
                  <span className="font-semibold tabular-nums text-text-title">
                    {format.number(kcal)} kcal
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
};
