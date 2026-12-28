import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import InputComponent from "@src/components/input";
import { primaryButtonStyle } from "@src/components/styles";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import { defineField } from "@src/hooks/form/types";
import type { Points } from "../../configPoints";

const config = [defineField({ id: "point", type: "text", currentValue: "", inputProps: {} })];

// Punto personalizado: sin tematica (client_theme_id null)
export const AddCustomPointForm = ({
  addPoint,
  isAdding,
}: Pick<Points, "addPoint" | "isAdding">) => {
  const { t } = useTranslation();
  const { form } = useForm({ config });
  const point = useField(form, "point");
  const canAdd = point.value.trim() !== "" && !isAdding;

  const onAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAdd) return;
    addPoint({ point: point.value.trim() }, () => form.reset());
  };

  return (
    <form onSubmit={onAdd} className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto]">
      <InputComponent.Text.SingleLine
        label={t("data:appointments.form.points.customPoint")}
        placeholder={t("data:appointments.form.points.customPlaceholder")}
        maxLength={200}
        value={point.value}
        onChange={(e) => point.onChange(e.target.value)}
      />
      <button type="submit" disabled={!canAdd} className={primaryButtonStyle}>
        <Plus size={16} />
        {t("data:appointments.form.points.addCustomPoint")}
      </button>
    </form>
  );
};
