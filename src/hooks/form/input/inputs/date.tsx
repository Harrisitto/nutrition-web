import InputComponent from "@src/components/input";
import type { FormInputProps } from "../props";

// value: fecha ISO ("2024-01-31")
export const DateInput = ({ value, inputProps, aria, onChange }: FormInputProps<string, { label?: string }>) => (
  <InputComponent.Date.SingleDate label={inputProps.label ?? ""} {...aria} value={value} onChange={onChange} />
);
