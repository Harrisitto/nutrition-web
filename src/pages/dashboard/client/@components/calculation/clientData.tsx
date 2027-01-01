import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pencil } from "lucide-react";
import { cardStyle } from "@src/components/styles";
import type { BodyData } from "@src/helpers/energy";
import type { MeasureIds } from "@src/services/tanstack/data/catalogIds";
import { hintStyle, secondaryButtonStyle } from "../../styles";
import { useFormat } from "../format";
import { EditClientData } from "./editClientData";
import { BODY_MEASURES, type ClientBasics, type LatestMeasures } from "./hook";

/**
 * Datos de los que parte el cálculo, en una franja de solo lectura. Son los del perfil y los de Medidas: aquí no se
 * guarda ninguna copia. El peso es el de esta semana, como en la planificación. La fecha de cada uno sale al pasar el
 * ratón y en la ventana de editar
 */
export const ClientData = ({
  client,
  measureIds,
  measures,
  body,
}: {
  client: ClientBasics;
  measureIds: MeasureIds;
  measures: LatestMeasures;
  body: BodyData;
}) => {
  const { t } = useTranslation();
  const format = useFormat();
  const [isEditing, setIsEditing] = useState(false);

  const items: { key: string; value: string | null; title?: string; note?: string }[] = [
    { key: "gender", value: body.gender && t(`data:clientPage.data.genders.${body.gender}`) },
    {
      key: "age",
      value:
        body.ageYears === null ? null : t("data:clientPage.data.years", { years: body.ageYears }),
      title: client.birth_date
        ? t("data:clientPage.data.bornOn", { date: format.date(client.birth_date) })
        : undefined,
    },
    ...BODY_MEASURES.map(({ key, unit }) => {
      const measure = measures[measureIds[key]];
      if (!measure) return { key, value: null };
      const isWeight = key === "weight";
      const latest = format.number(measure.value, 1);
      const value = isWeight ? format.number(body.weightKg ?? measure.value, 1) : latest;
      const date = format.date(measure.date);
      return {
        key,
        value: `${value} ${unit}`,
        // Si no coincide con el último pesaje, se dice por qué sin tener que pasar el ratón
        note: value === latest ? undefined : t("data:clientPage.data.weekMean"),
        title: isWeight
          ? t("data:clientPage.data.hintWeek", { kg: latest, date })
          : t("data:clientPage.data.measuredOn", { date }),
      };
    }),
  ];

  return (
    <section
      className={`${cardStyle} flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-2.5`}
      aria-label={t("data:clientPage.data.title")}
    >
      <dl className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        {items.map(({ key, value, title, note }) => (
          <div key={key} title={title} className="flex items-baseline gap-2">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
              {t(`data:clientPage.data.${key}`)}
            </dt>
            <dd
              className={
                value === null ? "text-sm text-amber-800" : "text-sm font-semibold text-text-title"
              }
            >
              {value ?? t("data:clientPage.data.missing")}
              {note && <span className={`${hintStyle} font-normal`}> · {note}</span>}
            </dd>
          </div>
        ))}
      </dl>
      <button type="button" onClick={() => setIsEditing(true)} className={secondaryButtonStyle}>
        <Pencil className="h-4 w-4" />
        {t("data:clientPage.data.edit")}
      </button>
      {isEditing && (
        <EditClientData
          client={client}
          measureIds={measureIds}
          measures={measures}
          body={body}
          onClose={() => setIsEditing(false)}
        />
      )}
    </section>
  );
};
