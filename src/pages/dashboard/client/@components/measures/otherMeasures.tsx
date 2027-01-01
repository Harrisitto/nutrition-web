import { useState } from "react";
import { useTranslation } from "react-i18next";
import { hintStyle, linkButtonStyle, sectionStyle, sectionTitleStyle } from "../../styles";
import { useFormat } from "../format";
import { TimelineChart, type TimelineMarker } from "../timelineChart";
import type { Measure } from "./catalog";

/** Una gráfica por medida, cada una con su escala. De partida, las que tienen dos registros o más en esas fechas */
export const OtherMeasures = ({
  catalog,
  records,
  start,
  end,
  markers,
}: {
  catalog: Measure[];
  records: { measure_id: number; date: string; value: number }[];
  start: string;
  end: string;
  markers: TimelineMarker[];
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  // Solo las que ha marcado o quitado el nutricionista
  const [chosen, setChosen] = useState<Record<number, boolean>>({});

  const pointsOf = (id: number) =>
    records
      .filter(({ measure_id }) => measure_id === id)
      .map(({ date, value }) => ({ date, value: Number(value) }));
  const measures = catalog.map((measure) => {
    const points = pointsOf(measure.id);
    return { ...measure, points, isShown: chosen[measure.id] ?? points.length > 1 };
  });
  const shown = measures.filter(({ isShown }) => isShown);
  const chooseAll = (isShown: boolean) =>
    setChosen(Object.fromEntries(catalog.map(({ id }) => [id, isShown])));

  return (
    <section className={sectionStyle} aria-labelledby="measures-others">
      <div>
        <h2 id="measures-others" className={sectionTitleStyle}>
          {t("data:clientPage.measures.others.title")}
        </h2>
        <p className={hintStyle}>{t("data:clientPage.measures.others.hint")}</p>
      </div>
      <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-text-body">
        <legend className="sr-only">{t("data:clientPage.measures.others.choose")}</legend>
        {measures.map(({ id, name, description, isShown }) => (
          <label key={id} title={description || undefined} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isShown}
              onChange={() => setChosen((current) => ({ ...current, [id]: !isShown }))}
              className="h-4 w-4 accent-nutrition-green"
            />
            {name}
          </label>
        ))}
        <button type="button" onClick={() => chooseAll(true)} className={linkButtonStyle}>
          {t("data:clientPage.measures.others.all")}
        </button>
        <button type="button" onClick={() => chooseAll(false)} className={linkButtonStyle}>
          {t("data:clientPage.measures.others.none")}
        </button>
      </fieldset>
      {shown.length === 0 ? (
        <p className="text-sm text-text-muted">{t("data:clientPage.measures.others.empty")}</p>
      ) : (
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
          {shown.map(({ id, name, units, points }) => {
            const withUnit = (value: number) =>
              [format.number(value, 2), units].filter(Boolean).join(" ");
            return (
              <div key={id} className="min-w-0">
                <h3 className="mb-1 text-sm font-semibold text-text-title">{name}</h3>
                {points.length === 0 ? (
                  <p className="text-sm text-text-muted">
                    {t("data:clientPage.measures.others.noRecords")}
                  </p>
                ) : (
                  <TimelineChart
                    title={name}
                    start={start}
                    end={end}
                    series={[
                      {
                        key: "value",
                        label: name,
                        points,
                        endLabel: withUnit(points[points.length - 1].value),
                      },
                    ]}
                    markers={markers}
                    formatValue={withUnit}
                    formatDate={format.date}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
