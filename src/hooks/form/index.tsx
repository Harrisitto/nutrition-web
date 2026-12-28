import { useLayoutEffect, useMemo, useReducer, useSyncExternalStore } from "react";
import { Form } from "./class";
import Field from "./input/index";
import type { FormConfig, FormDefinition, FormGroups, FormValues, NoGroups } from "./types";
import useFormErrors from "./useFormErrors";

interface FormProps<C extends FormConfig, G extends FormGroups, DS> extends FormDefinition<C, G> {
  calculateDerivedState?: (state: FormValues<C, G>) => DS;
}

const getNoValues = () => null;

/**
 * Field is bound to the created form instance and can be used anywhere in the tree.
 */
export default function useForm<C extends FormConfig, G extends FormGroups = NoGroups, DS = undefined>({
  config, // form configuration, an array of input states, containint all necessary info
  groups, // optional rows that can be added and removed (useGroup). Like config, a new reference resets the form
  customValidation, // optional checks that depend on more than one field
  calculateDerivedState, // optional function to calculate derived state based on current form state
}: FormProps<C, G, DS>) {
  /**
   * Initialize form instance only once per hook usage,
   * Form controlls all field states and updates.
   */
  const form = useMemo(() => new Form({ config, groups }), [config, groups]);

  // Not in the Form constructor: a new function must not reset the form
  useLayoutEffect(() => {
    form.setCustomValidation(customValidation);
  }, [form, customValidation]);

  // Without derived state there is no need to render on every value change
  const values = useSyncExternalStore(
    form.subscribe,
    calculateDerivedState ? form.getState : getNoValues,
  );

  /**
   * Derived state, calculated based on form ids and their current values
   */
  const derivedState = useMemo(
    () => (values ? calculateDerivedState?.(values) : undefined),
    [values, calculateDerivedState],
  );

  // Changes when a field is added or removed (form.addField / form.removeField) or used with useField
  const fieldIds = useSyncExternalStore(form.subscribe, form.getFieldIds);

  // useSyncExternalStore subscribes after the paint, too late for the useField of the first render: their fields would
  // be seen in Fields for a moment. The ones of the children have already run here (check), the ones of this same
  // component run after this effect (subscribe)
  const [, render] = useReducer((count: number) => count + 1, 0);
  useLayoutEffect(() => {
    const check = () => {
      if (form.getFieldIds() !== fieldIds) render();
    };
    check();
    return form.subscribe(check);
  }, [form, fieldIds]);

  /**
   * Render the current form fields
   */
  const Fields = useMemo(
    () => fieldIds.map((id) => <Field key={id} form={form as unknown as Form} id={id} />),
    [fieldIds, form],
  );

  const formErrors = useFormErrors(form);

  // Return form instance, derived state, rendered fields and errors of the whole form
  // (DS is undefined only without calculateDerivedState)
  return { form, derivedState: derivedState as DS, Fields, formErrors };
}
