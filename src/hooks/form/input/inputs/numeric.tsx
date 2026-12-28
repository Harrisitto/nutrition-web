import InputComponent from "@src/components/input";
import type { FormInputProps } from "../props";

// "" = vacío
export const NumericInput = ({
  value,
  inputProps,
  aria,
  onChange,
}: FormInputProps<number | "", { label?: string }>) => (
  <InputComponent.Numeric
    label={inputProps.label ?? ""}
    {...aria}
    value={value}
    onChange={(event) => {
      const parsedValue = parseFloat(event.target.value);
      onChange(isNaN(parsedValue) ? "" : parsedValue);
    }}
  />
);
