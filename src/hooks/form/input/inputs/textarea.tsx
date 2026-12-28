import { useTranslation } from "react-i18next";
import InputComponent, { type MultiLineTextInputProps } from "@src/components/input";
import type { FormInputProps } from "../props";

// label: clave de t()
export const TextareaInput = ({
  value,
  inputProps,
  aria,
  onChange,
}: FormInputProps<string, Partial<MultiLineTextInputProps>>) => {
  const { t } = useTranslation();
  return (
    <InputComponent.Text.MultiLine
      {...inputProps}
      label={t(inputProps.label ?? "")}
      {...aria}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
};
