import { useTranslation } from "react-i18next";
import InputComponent, { type TextInputProps } from "@src/components/input";
import type { FormInputProps } from "../props";

// label: clave de t()
export const TextInput = ({ value, inputProps, aria, onChange }: FormInputProps<string, Partial<TextInputProps>>) => {
  const { t } = useTranslation();
  return (
    <InputComponent.Text.SingleLine
      {...inputProps}
      label={t(inputProps.label ?? "")}
      {...aria}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
};
