import useForm from "@src/hooks/form";
import { ValidateMaxLength, ValidateStringRequired } from "@src/hooks/form/service/validate";
import { defineField } from "@src/hooks/form/types";

export const fieldIds = {
  name: "name",
} as const;

// Static config: useForm recreates the Form instance whenever config changes
const config = [
  defineField({
    id: fieldIds.name,
    type: "text",
    currentValue: "",
    validation: [
      (value) => ValidateStringRequired(value),
      (value) => ValidateMaxLength(value, 80),
    ],
    inputProps: {
      label: "forms:appointmentThemes.fields.name", // text inputs translate their label
      placeholder: "...",
    },
  }),
];

export const useNewAppointmentForm = () => {
  return useForm({ config });
};
