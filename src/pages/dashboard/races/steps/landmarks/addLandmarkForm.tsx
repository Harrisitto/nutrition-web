import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import InputComponent from "@src/components/input";
import { primaryButtonStyle } from "@src/components/styles";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import { NumericInput } from "@src/hooks/form/input/inputs/numeric";
import { defineField } from "@src/hooks/form/types";
import { usePendingForm, useRaceDraft } from "../../context/raceDraftContext";
import { SelectField } from "../../components/selectField";
import { useValidKm } from "../../hooks";

const config = [
  defineField({ id: "landmark", type: "selectOne", currentValue: "", inputProps: {} }),
  defineField({ id: "km", type: "numeric", currentValue: "", inputProps: { required: true, min: 0, step: "any" } }),
  defineField({ id: "name", type: "text", currentValue: "", inputProps: {} }),
];

export const AddLandmarkForm = ({
  options,
}: {
  options: { id: number; name: string }[];
}) => {
  const { t } = useTranslation();
  const { updateDraft } = useRaceDraft();
  const { form } = useForm({ config });
  const landmark = useField(form, "landmark");
  const kmField = useField(form, "km");
  const name = useField(form, "name");

  // El tipo se conserva tras añadir: no cuenta como dato sin añadir
  usePendingForm("landmarks", kmField.value !== "" || name.value.trim() !== "");

  const { km, maxKm } = useValidKm(kmField.value);
  const canAdd = !!landmark.value && km !== null;

  const onAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!landmark.value || km === null) return;
    updateDraft((prev) => ({
      landmarks: [
        ...prev.landmarks,
        { landmark_id: Number(landmark.value), km, name: name.value.trim() },
      ],
    }));
    kmField.onChange("");
    name.onChange("");
  };

  return (
    <form
      onSubmit={onAdd}
      className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_8rem_1fr_auto]"
    >
      <SelectField
        label={t("data:races.landmarks.type")}
        placeholder={t("data:races.landmarks.selectType")}
        value={landmark.value}
        options={options.map((option) => ({ value: option.id, label: option.name }))}
        onChange={landmark.onChange}
      />
      <NumericInput
        value={kmField.value}
        onChange={kmField.onChange}
        inputProps={{ ...kmField.inputProps, label: t("data:races.landmarks.km"), max: maxKm }}
      />
      <InputComponent.Text.SingleLine
        label={t("data:races.landmarks.name")}
        placeholder={t("data:races.landmarks.namePlaceholder")}
        value={name.value}
        onChange={(e) => name.onChange(e.target.value)}
      />
      <button type="submit" disabled={!canAdd} className={primaryButtonStyle}>
        <Plus size={16} />
        {t("data:races.landmarks.add")}
      </button>
    </form>
  );
};
