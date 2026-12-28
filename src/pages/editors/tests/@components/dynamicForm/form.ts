import useForm from "@src/hooks/form";
import { ValidateStringRequired } from "@src/hooks/form/service/validate";
import { defineField } from "@src/hooks/form/types";

export const fieldIds = {
  name: "name",
  showNote: "show-note",
  note: "note",
  amount: {
    generateId: (index: number) => `amount-${index}` as const,
    isId: (id: string) => id.startsWith("amount-"),
  },
} as const;

export const createAmountField = (index: number) =>
  defineField({
    id: fieldIds.amount.generateId(index),
    type: "numeric",
    currentValue: "",
    inputProps: { label: `Cantidad ${index}` },
    validation: [(value) => (typeof value === "number" ? "" : "system:form.required")],
  });

// Config estática: useForm recrea el Form cuando cambia
const config = [
  defineField({
    id: fieldIds.name,
    type: "text",
    currentValue: "Inicial",
    inputProps: { label: "Nombre (obligatorio)" },
    validation: [(value) => ValidateStringRequired(value)],
  }),
  defineField({
    id: fieldIds.showNote,
    type: "selectOne",
    currentValue: "no",
    inputProps: {
      label: "Mostrar nota",
      options: [
        { value: "no", label: "No" },
        { value: "yes", label: "Sí" },
      ],
    },
    controllers: [
      {
        subscribedIds: [fieldIds.showNote, fieldIds.note],
        update: (showNote, note) => [{ ...note, isHidden: showNote.currentValue !== "yes" }],
      },
    ],
  }),
  defineField({
    id: fieldIds.note,
    type: "textarea",
    currentValue: "",
    inputProps: { label: "Nota" },
    isHidden: true,
  }),
  createAmountField(1),
];

const calculateDerivedState = (values: Record<string, unknown>) => ({
  values,
  total: Object.entries(values).reduce(
    (sum, [id, value]) => (fieldIds.amount.isId(id) && typeof value === "number" ? sum + value : sum),
    0,
  ),
});

export const useDynamicForm = () => useForm({ config, calculateDerivedState });
