import { memo, type ComponentType } from "react";
import type { Form } from "../class";
import type { InputState, KeyofInputTypes, ValueOfInputTypes } from "../types";
import type { FieldAriaProps, FormInputProps } from "./props";
import { inputs } from "./registry";

const SwitchField = ({
  field,
  form,
  aria,
}: {
  field: InputState<KeyofInputTypes>;
  form: Form;
  aria?: FieldAriaProps;
}) => {
  // El registro garantiza que el valor de un campo es el de su input, pero TS no relaciona las dos uniones
  const Input = inputs[field.type] as ComponentType<FormInputProps<ValueOfInputTypes, unknown>>;
  return (
    <Input
      value={field.currentValue}
      inputProps={field.inputProps}
      aria={aria}
      onChange={(value) => form.requestUpdate(field.id, value)}
    />
  );
};

export default memo(SwitchField);
