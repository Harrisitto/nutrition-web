import { useTranslation } from "react-i18next";
import InputComponent from "@src/components/input";
import useField from "@src/hooks/form/useField";
import type { Form } from "@src/hooks/form/class";
import type { NoteFields } from "@src/services/tanstack/data/notes";
import type { NoteConfig } from "./form";
import { PriorityInput } from "./priorityInput";

// Una tarea se puede marcar como completada; una nota no
const availableStates: { value: NoteFields["status"]; label: string }[] = [
  { value: "note", label: "data:notes.typeNote" },
  { value: "task", label: "data:notes.typeTask" },
];

// Texto, prioridad, fecha programada y tipo de una nota: lo comparten el alta y la edicion
export const NoteFieldsInputs = ({
  form,
  label,
  autoFocus,
}: {
  form: Form<NoteConfig>;
  label?: string;
  autoFocus?: boolean;
}) => {
  const { t } = useTranslation();
  const note = useField(form, "note");
  const priority = useField(form, "priority");
  const scheduledDate = useField(form, "scheduled_date");
  const status = useField(form, "status");

  return (
    <div className="flex flex-col gap-3">
      <InputComponent.Text.MultiLine
        label={label}
        placeholder={t("data:notes.placeholder")}
        rows={4}
        autoFocus={autoFocus}
        value={note.value}
        onChange={(e) => note.onChange(e.target.value)}
      />
      <div className="flex flex-wrap items-end gap-3">
        <PriorityInput value={Number(priority.value)} onChange={priority.onChange} />
        <InputComponent.Date.SingleDate
          label={t("data:notes.scheduledDate")}
          value={scheduledDate.value}
          onChange={scheduledDate.onChange}
        />
        <InputComponent.Select.One
          label={t("data:notes.type")}
          options={availableStates.map((state) => ({ value: state.value, label: t(state.label) }))}
          value={status.value}
          onChange={(option) => status.onChange(option.value)}
        />
      </div>
    </div>
  );
};
