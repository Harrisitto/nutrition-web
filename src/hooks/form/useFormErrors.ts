import { useMemo, useSyncExternalStore } from "react";
import type { Form } from "./class";
import type { FormConfig, FormGroups } from "./types";

/**
 * Errors of customValidation without a field (T function keys): the page renders them.
 * useForm already returns the ones of its form; call it for the rows of a group.
 */
export default function useFormErrors<C extends FormConfig, G extends FormGroups>(form: Form<C, G>) {
  const customErrors = useSyncExternalStore(form.subscribe, form.getCustomErrors);
  return useMemo(
    () => customErrors.filter(({ id }) => id === undefined).map(({ errorMsg }) => errorMsg),
    [customErrors],
  );
}
