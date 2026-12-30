import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { primaryButtonStyle } from "@src/components/styles";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import { useMutateNutritionistNote } from "@src/services/tanstack/data/notes";
import { useAppSelector } from "@src/store/store";
import { noteConfig, toNoteFields } from "./form";
import { NoteFieldsInputs } from "./noteFields";

type AddNoteFormProps = {
  // null: nota del cliente sin consulta (desde el dashboard)
  appointmentId: number | null;
  /** El foco empieza en el texto: en una ventana */
  autoFocus?: boolean;
};

const config = noteConfig({ note: "", priority: 0, scheduled_date: null, status: "note" });

const NoteForm = ({ appointmentId, autoFocus }: AddNoteFormProps) => {
  const { t } = useTranslation();
  const { form } = useForm({ config });
  const note = useField(form, "note");
  const saveNote = useMutateNutritionistNote();
  const canAdd = note.value.trim() !== "" && !saveNote.isPending;

  const onAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAdd) return;
    saveNote.mutate(
      { ...toNoteFields(form.getState()), id: null, appointment_id: appointmentId },
      { onSuccess: () => form.reset() },
    );
  };

  return (
    <form onSubmit={onAdd} className="flex flex-col gap-3">
      <NoteFieldsInputs label={t("data:notes.new")} form={form} autoFocus={autoFocus} />
      {saveNote.isError && (
        <p className="text-sm text-red-700" role="alert">
          {t("data:notes.error")}
        </p>
      )}
      <button type="submit" disabled={!canAdd} className={`${primaryButtonStyle} self-end`}>
        <Plus size={16} />
        {t("data:notes.add")}
      </button>
    </form>
  );
};

// Nota del nutricionista sobre el cliente seleccionado, ligada o no a una consulta. Al cambiar de
// cliente se vacía: lo escrito para uno no se puede guardar en otro
export const AddNoteForm = (props: AddNoteFormProps) => {
  const clientId = useAppSelector((state) => state.config.selectedUserId);
  return <NoteForm key={clientId ?? ""} {...props} />;
};
