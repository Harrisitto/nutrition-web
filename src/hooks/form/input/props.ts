/** Atributos ARIA que Field pasa al control de cada campo (error asociado) */
export type FieldAriaProps = Pick<
  React.AriaAttributes,
  "aria-invalid" | "aria-describedby" | "aria-required"
>;

/** Props de todo input del registro (registry.ts): de ellas salen el valor y los inputProps de su tipo de campo */
export interface FormInputProps<Value, Props> {
  value: Value;
  inputProps: Props;
  aria?: FieldAriaProps;
  onChange: (value: Value) => void;
}
