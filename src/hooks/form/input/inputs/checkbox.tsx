import { useTranslation } from "react-i18next";
import type { FormInputProps } from "../props";

type CheckboxProps = {
  label?: string; // clave de t()
  disabled?: boolean;
};

export const CheckboxInput = ({ value, inputProps, aria, onChange }: FormInputProps<boolean, CheckboxProps>) => {
  const { t } = useTranslation();
  return (
    <label className="flex items-start gap-2 text-sm text-text-title">
      <input
        type="checkbox"
        {...aria}
        checked={value}
        disabled={inputProps.disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5"
      />
      {inputProps.label && <span>{t(inputProps.label)}</span>}
    </label>
  );
};
