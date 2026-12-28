import type { InputHTMLAttributes } from "react";
import InputComponent from "@src/components/input";
import type { FormInputProps } from "../props";

// label: ya traducido
type NumericProps = { label?: string } & Pick<
  InputHTMLAttributes<HTMLInputElement>,
  "min" | "max" | "step" | "placeholder" | "required"
>;

// "" = vacío
export const NumericInput = ({ value, inputProps, aria, onChange }: FormInputProps<number | "", NumericProps>) => (
  <InputComponent.Numeric
    {...inputProps}
    {...aria}
    value={value}
    onChange={(event) => {
      const parsedValue = parseFloat(event.target.value);
      onChange(isNaN(parsedValue) ? "" : parsedValue);
    }}
  />
);
