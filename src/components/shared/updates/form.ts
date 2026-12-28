import { useMemo } from "react";
import useForm from "@src/hooks/form";
import { ValidateMaxLength } from "@src/hooks/form/service/validate";
import { defineField } from "@src/hooks/form/types";

export const fieldIds = {
  comment: "comment",
} as const;

export const MAX_COMMENT_LENGTH = 1000;

// initialComment solo cuenta al montar: el formulario se crea una vez (reinicialo con `key`)
export const useFeedbackForm = (initialComment: string) => {
  const config = useMemo(
    () => [
      defineField({
        id: fieldIds.comment,
        type: "textarea",
        currentValue: initialComment,
        validation: [
          (value) => ValidateMaxLength(value, MAX_COMMENT_LENGTH),
        ],
        inputProps: {
          label: "data:updates.feedback.comment",
          placeholder: "...",
          rows: 4,
        },
      }),
    ],
    [],
  );

  return useForm({ config });
};
