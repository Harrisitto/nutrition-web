import { useLayoutEffect, useRef } from "react";
import type { Form } from "./class";
import useFormInputHandler from "./input/fieldHook";
import type { FieldId, FieldOf, FormConfig, FormGroups } from "./types";

/**
 * Connects an input of the page to a field of the form, wherever it is rendered.
 * From its first render the field is no longer in Fields. If the input is not always mounted (tabs, steps),
 * the field is in Fields until it is mounted for the first time.
 * If the field is removed from the form, it keeps its last state with isHidden true. If it is not there yet (a config
 * that depends on a query), isHidden is true and value and inputProps are undefined.
 */
export default function useField<C extends FormConfig, G extends FormGroups, Id extends FieldId<C>>(
  form: Form<C, G>,
  id: Id,
) {
  const { field, errorMsg } = useFormInputHandler(form as unknown as Form, id);

  // Before the paint: the field is never seen twice
  useLayoutEffect(() => form.markAsCustom(id), [form, id]);

  // removeField, reset or a new config can take the field out while its input is still mounted
  const lastField = useRef(field);
  useLayoutEffect(() => {
    if (field) lastField.current = field;
  }, [field]);

  const { currentValue, inputProps, isLocked = false, isHidden = false } = (field ??
    lastField.current ??
    {}) as FieldOf<C, Id>;
  return {
    value: currentValue as FieldOf<C, Id>["currentValue"],
    inputProps: inputProps as FieldOf<C, Id>["inputProps"],
    errorMsg,
    isLocked,
    isHidden: isHidden || !field,
    onChange: (value: FieldOf<C, Id>["currentValue"]) => form.requestUpdate(id, value),
  };
}
