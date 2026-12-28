import { useSyncExternalStore } from "react";
import type { Form } from "../class";

/**
 * Live state of a field and the error to show (its own or the one from customValidation).
 */
export default function useFormInputHandler(form: Form, id: string) {
  const field = useSyncExternalStore(form.subscribe, () => form.getField(id));
  const errorMsg = useSyncExternalStore(form.subscribe, () => form.getFieldError(id));

  return { field, errorMsg };
}
