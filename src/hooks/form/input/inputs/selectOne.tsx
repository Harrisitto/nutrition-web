import InputComponent from "@src/components/input";
import type { FormInputProps } from "../props";

type SelectOneProps = {
  label?: string;
  options?: { value: string; label: string }[];
};

export const SelectOneInput = ({ value, inputProps, aria, onChange }: FormInputProps<string, SelectOneProps>) => (
  <InputComponent.Select.One
    label={inputProps.label ?? ""}
    {...aria}
    value={value}
    options={inputProps.options ?? []}
    onChange={(option) => onChange(option.value)}
  />
);
