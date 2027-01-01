import { useTranslation } from "react-i18next";
import { Pencil } from "lucide-react";
import { iconButtonStyle } from "@src/components/styles";
import { hintStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import { useFormat } from "../format";
import type { MeasuresById } from "@src/services/tanstack/user/measures";
import type { Measure } from "./catalog";

/** Lo registrado cada día, del más reciente al más antiguo. Al editar un día se abre la ventana con sus medidas */
export const Records = ({
  catalog,
  records,
  onEdit,
}: {
  catalog: Measure[];
  records: MeasuresById;
  onEdit: (date: string) => void;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const allDates = Object.values(records).flatMap((points = []) => points.map(({ date }) => date));
  const dates = [...new Set(allDates)].sort().reverse();

  return (
    <section className={sectionStyle} aria-labelledby="measures-records">
      <div>
        <h2 id="measures-records" className={sectionTitleStyle}>
          {t("data:clientPage.measures.records.title")}
        </h2>
        <p className={hintStyle}>{t("data:clientPage.measures.records.hint")}</p>
      </div>
      {dates.length === 0 ? (
        <p className="text-sm text-text-muted">{t("data:clientPage.measures.records.empty")}</p>
      ) : (
        <ul className="max-h-96 overflow-y-auto text-sm">
          {dates.map((date) => (
            <li
              key={date}
              className="flex items-start gap-4 border-t border-nutrition-green/15 py-2 first:border-t-0"
            >
              <span className="w-24 shrink-0 py-1 text-text-muted">{format.date(date)}</span>
              <span className="flex min-w-0 flex-1 flex-wrap gap-x-5 gap-y-1 py-1 text-text-body">
                {catalog.flatMap(({ id, name, units }) => {
                  const record = records[id]?.find((point) => point.date === date);
                  if (!record) return [];
                  return (
                    <span key={id}>
                      {name}{" "}
                      <span className="font-semibold text-text-title">
                        {format.number(record.value, 2)} {units}
                      </span>
                    </span>
                  );
                })}
              </span>
              <button
                type="button"
                onClick={() => onEdit(date)}
                aria-label={t("data:clientPage.measures.records.edit", { date: format.date(date) })}
                title={t("data:clientPage.measures.records.edit", { date: format.date(date) })}
                className={iconButtonStyle}
              >
                <Pencil className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
