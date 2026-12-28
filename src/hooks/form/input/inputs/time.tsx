import InputComponent from "@src/components/input";
import type { FormInputProps } from "../props";

// value: "HH:MM"
export const TimeInput = ({ value, inputProps, aria, onChange }: FormInputProps<string, { label?: string }>) => (
  <InputComponent.Date.SingleTime label={inputProps.label ?? ""} {...aria} value={value} onChange={onChange} />
);
