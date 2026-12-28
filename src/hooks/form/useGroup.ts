import { useSyncExternalStore } from "react";
import type { Form } from "./class";
import type { FormConfig, FormGroups } from "./types";

/**
 * Rows of a group of the form. Each row is a form: use its fields with useField(row.form, id).
 */
export default function useGroup<C extends FormConfig, G extends FormGroups, Name extends keyof G & string>(
  form: Form<C, G>,
  name: Name,
) {
  const group = form.group(name);
  const rows = useSyncExternalStore(form.subscribe, group.getRows);
  return { rows, addRow: group.addRow, removeRow: group.removeRow };
}
