import { defineField, type FormValues } from "@src/hooks/form/types";
import type { NoteFields } from "@src/services/tanstack/data/notes";

// Campos de una nota, que pinta NoteFieldsInputs: los comparten el alta y la edicion
export const noteConfig = (note: NoteFields) => [
  defineField({ id: "note", type: "textarea", currentValue: note.note, inputProps: {} }),
  defineField({ id: "priority", type: "numeric", currentValue: note.priority, inputProps: {} }),
  // "" = sin programar
  defineField({ id: "scheduled_date", type: "date", currentValue: note.scheduled_date ?? "", inputProps: {} }),
  defineField({ id: "status", type: "selectOne", currentValue: note.status, inputProps: {} }),
];

export type NoteConfig = ReturnType<typeof noteConfig>;

// Lo que se guarda, a partir de lo escrito en el formulario
export const toNoteFields = (values: FormValues<NoteConfig>): NoteFields => ({
  note: values.note.trim(),
  priority: Number(values.priority),
  scheduled_date: values.scheduled_date || null,
  status: values.status as NoteFields["status"],
});
