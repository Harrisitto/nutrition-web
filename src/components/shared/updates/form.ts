import { useMemo } from "react";
import useForm from "@src/hooks/form";
import { ValidateMaxLength } from "@src/hooks/form/service/validate";
import type { InputState } from "@src/hooks/form/types";

export const fieldIds = {
  comment: "comment",
};

export const MAX_COMMENT_LENGTH = 1000;

// initialComment solo cuenta al montar: el formulario se crea una vez (reinicialo con `key`)
export const useFeedbackForm = (initialComment: string) => {
  const config = useMemo(
    () => [
      {
        id: fieldIds.comment,
        type: "textarea",
        currentValue: initialComment,
        validation: [
          (value) => ValidateMaxLength(value as string, MAX_COMMENT_LENGTH),
        ],
        inputProps: {
          label: "data:updates.feedback.comment",
          placeholder: "...",
          rows: 4,
        },
      } as InputState<"textarea">,
    ],
    [],
  );

  return useForm({ config });
};
