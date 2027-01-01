import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { isPerKgRangeValid, type MacroRange, type PerKgRange } from "@src/helpers/energy";
import { hintStyle, linkButtonStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import { useFormat } from "../format";
import type { CalculationState } from "./hook";
import { NumberField } from "../numberField";

const cellStyle = "py-2 text-right tabular-nums";

const Row = ({
  label,
  action,
  perKg,
  range,
}: {
  label: string;
  action?: ReactNode;
  perKg: ReactNode;
  range: MacroRange | null;
}) => {
  const format = useFormat();
  return (
    <tr className="border-t border-nutrition-green/15">
      <th scope="row" className="py-2 text-left text-sm font-normal text-text-body">
        <span className="block">{label}</span>
        {action}
      </th>
      <td className={cellStyle}>{perKg}</td>
      <td className={`${cellStyle} font-semibold text-text-title`}>
        {range ? format.range(range.low.grams, range.high.grams) : "–"}
      </td>
      <td className={cellStyle}>{range ? format.range(range.low.pct, range.high.pct) : "–"}</td>
    </tr>
  );
};

/** Un solo valor en g/kg. El máximo, para quien quiera un rango, se añade aparte */
const TargetRow = ({
  macro,
  value,
  range,
  onChange,
}: {
  macro: string;
  value: PerKgRange;
  range: MacroRange | null;
  onChange: (value: PerKgRange) => void;
}) => {
  const { t } = useTranslation();
  // Se recuerda aparte del valor para que la casilla no desaparezca al vaciarla y escribir otro
  const [isMaxOpen, setIsMaxOpen] = useState(value.max !== null);
  const hasMax = isMaxOpen || value.max !== null;
  const actionText = t(`data:clientPage.macros.${hasMax ? "removeMax" : "addMax"}`);

  return (
    <Row
      label={macro}
      range={range}
      action={
        <button
          type="button"
          aria-label={`${actionText}: ${macro}`}
          onClick={() => {
            setIsMaxOpen(!hasMax);
            if (hasMax) onChange({ ...value, max: null });
          }}
          className={`${linkButtonStyle} text-left`}
        >
          {actionText}
        </button>
      }
      perKg={
        <span className="inline-flex items-center gap-1.5">
          <NumberField
            label={t(`data:clientPage.macros.${hasMax ? "min" : "target"}`, { macro })}
            value={value.min}
            onChange={(min) => onChange({ ...value, min })}
            maxDecimals={1}
            required
            className="w-16"
          />
          {hasMax && (
            <>
              <span className="text-text-muted">{t("data:clientPage.macros.to")}</span>
              <NumberField
                label={t("data:clientPage.macros.max", { macro })}
                value={value.max}
                onChange={(max) => onChange({ ...value, max })}
                min={value.min ?? undefined}
                maxDecimals={1}
                placeholder={t("data:clientPage.macros.maxPlaceholder")}
                autoFocus={value.max === null}
                className="w-16"
              />
            </>
          )}
        </span>
      }
    />
  );
};

/** Proteína y grasa objetivo, y los hidratos que quedan hasta la base */
export const Macros = ({ calculation }: { calculation: CalculationState }) => {
  const { t } = useTranslation();
  const format = useFormat();
  const { state, macros, update } = calculation;

  const hasInvalidRange = [state.protein, state.fat].some(
    (range) => range.min !== null && !isPerKgRangeValid(range),
  );

  return (
    <section className={sectionStyle} aria-labelledby="calculation-macros">
      <div>
        <h2 id="calculation-macros" className={sectionTitleStyle}>
          {t("data:clientPage.macros.title")}
        </h2>
        <p className={hintStyle}>{t("data:clientPage.macros.hint")}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-right text-xs text-text-muted">
              <td />
              <th scope="col" className="font-medium">g/kg</th>
              <th scope="col" className="min-w-24 pl-3 font-medium">g</th>
              <th scope="col" className="min-w-20 pl-3 font-medium">% kcal</th>
            </tr>
          </thead>
          <tbody>
            <TargetRow
              macro={t("data:clientPage.macros.protein")}
              value={state.protein}
              range={macros.protein}
              onChange={(protein) => update({ protein })}
            />
            <TargetRow
              macro={t("data:clientPage.macros.fat")}
              value={state.fat}
              range={macros.fat}
              onChange={(fat) => update({ fat })}
            />
            <Row
              label={t("data:clientPage.macros.carbs")}
              range={macros.carbs}
              perKg={
                macros.carbs
                  ? format.range(macros.carbs.low.perKg, macros.carbs.high.perKg, 1)
                  : "–"
              }
            />
          </tbody>
        </table>
      </div>
      {hasInvalidRange && (
        <p className="text-sm text-red-700" role="alert">
          {t("data:clientPage.macros.invalidRange")}
        </p>
      )}
      {!hasInvalidRange && macros.carbs && macros.carbs.low.grams < 0 && (
        <p className="text-sm text-red-700" role="alert">
          {t("data:clientPage.macros.overBase")}
        </p>
      )}
    </section>
  );
};
