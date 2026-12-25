import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { MacroTarget } from "@src/helpers/energy";
import { hintStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import { useFormat } from "../format";
import type { CalculationState } from "./hook";
import { NumberField } from "./numberField";

const cellStyle = "py-2 text-right tabular-nums";

/** Proteína y grasa objetivo (opcionales) y los hidratos que quedan hasta la base */
export const Macros = ({ calculation }: { calculation: CalculationState }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const { input, macros, update } = calculation;

  const row = (label: string, target: MacroTarget | null, perKg: ReactNode) => (
    <tr className="border-t border-nutrition-green/15">
      <th scope="row" className="py-2 text-left text-sm font-normal text-text-body">
        {label}
      </th>
      <td className={cellStyle}>{perKg}</td>
      <td className={`${cellStyle} font-semibold text-text-title`}>
        {target ? format.number(target.grams) : "–"}
      </td>
      <td className={cellStyle}>{target ? format.number(target.pct) : "–"}</td>
    </tr>
  );

  return (
    <section className={sectionStyle} aria-labelledby="calculation-macros">
      <div>
        <h2 id="calculation-macros" className={sectionTitleStyle}>
          {t("data:clientPage.macros.title")}
        </h2>
        <p className={hintStyle}>{t("data:clientPage.macros.hint")}</p>
      </div>
      <table className="w-full table-fixed text-sm">
        <thead>
          <tr className="text-right text-xs text-text-muted">
            <th />
            <th scope="col" className="w-24 font-medium">g/kg</th>
            <th scope="col" className="w-20 font-medium">g</th>
            <th scope="col" className="w-20 font-medium">% kcal</th>
          </tr>
        </thead>
        <tbody>
          {row(
            t("data:clientPage.macros.protein"),
            macros.protein,
            <NumberField
              label={`${t("data:clientPage.macros.protein")} (g/kg)`}
              value={input.proteinPerKg}
              onChange={(proteinPerKg) => update({ proteinPerKg })}
              maxDecimals={2}
              positive
              className="w-20"
            />,
          )}
          {row(
            t("data:clientPage.macros.fat"),
            macros.fat,
            <NumberField
              label={`${t("data:clientPage.macros.fat")} (g/kg)`}
              value={input.fatPerKg}
              onChange={(fatPerKg) => update({ fatPerKg })}
              maxDecimals={2}
              positive
              className="w-20"
            />,
          )}
          {row(
            t("data:clientPage.macros.carbs"),
            macros.carbs,
            <span className="pr-3">{macros.carbs ? format.number(macros.carbs.perKg, 1) : "–"}</span>,
          )}
        </tbody>
      </table>
      {macros.carbs && macros.carbs.grams < 0 && (
        <p className="text-sm text-red-700" role="alert">
          {t("data:clientPage.macros.overBase")}
        </p>
      )}
    </section>
  );
};
