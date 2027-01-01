import { useTranslation } from "react-i18next";
import { ACTIVITY_LEVELS } from "@src/helpers/energy";
import { hintStyle } from "../../styles";
import { useFormat } from "../format";

/** Qué preguntar para elegir el factor y lo que significa cada uno, con el del cliente marcado si es uno de ellos */
export const ActivityLevels = ({ factor }: { factor: number | null }) => {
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
