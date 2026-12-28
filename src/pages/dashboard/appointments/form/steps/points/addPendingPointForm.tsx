import { useTranslation } from "react-i18next";
import { ArrowDownToLine } from "lucide-react";
import { primaryButtonStyle } from "@src/components/styles";
import { SelectField } from "../../../../races/components/selectField";
import { emptyTextStyle } from "../../../../races/components/formStyles";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import { defineField } from "@src/hooks/form/types";
import type { Points } from "../../configPoints";

const config = [
  // "<kind>-<id>": los ids de las dos tablas pueden coincidir
  defineField({ id: "pendingPoint", type: "selectOne", currentValue: "", inputProps: {} }),
];

// Trae a esta consulta un punto pendiente (de la consulta sin fecha o un tema del cliente sin
// consulta). Se mueve: deja de estar pendiente
export const AddPendingPointForm = ({
  pendingPoints,
  bringPendingPoint,
  isAdding,
}: Pick<Points, "pendingPoints" | "bringPendingPoint" | "isAdding">) => {
  const { t } = useTranslation();
  const { form } = useForm({ config });
  const selected = useField(form, "pendingPoint");

  if (!pendingPoints.length) {
    return <p className={emptyTextStyle}>{t("data:appointments.form.points.noPending")}</p>;
  }

  const keyOf = (point: { kind: string; id: number }) => `${point.kind}-${point.id}`;
  const pendingPoint = pendingPoints.find((point) => keyOf(point) === selected.value);
  const canAdd = !!pendingPoint && !isAdding;

  const onAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingPoint) return;
    bringPendingPoint(pendingPoint, () => form.reset());
  };

  return (
    <form onSubmit={onAdd} className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto]">
      <SelectField
        label={t("data:appointments.form.points.pending")}
        placeholder={t("data:appointments.form.points.selectPending")}
        value={selected.value}
        options={pendingPoints.map((point) => {
          const tag =
            point.kind === "client"
              ? t("data:appointments.pending.clientPoint")
              : point.themeName;
          return { value: keyOf(point), label: tag ? `${point.point} · ${tag}` : point.point };
        })}
        onChange={selected.onChange}
      />
      <button type="submit" disabled={!canAdd} className={primaryButtonStyle}>
        <ArrowDownToLine size={16} />
        {t("data:appointments.form.points.bringPending")}
      </button>
    </form>
  );
};
