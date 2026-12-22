import type { SelectHTMLAttributes } from "react";
import { useTranslation } from "react-i18next";

interface Option {
  label: string;
  value: string;
}

export interface SelectOneInputProps {
  label: string;
  options: Option[];
  value?: string;
  onChange?: (selectedOption: Option) => void;
  maxWidth?: string | number;
}

export const One = ({
  label,
  value,
  onChange,
  options,
  ...rest
}: SelectOneInputProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "value" | "onChange">) => {
  const { t } = useTranslation();
  return (
    <label className="flex flex-col gap-2 w-48">
      <span className="text-sm text-gray-blue-600">{label}</span>
      <select
        aria-label={label ? undefined : t("system:a11y.selectOption")}
        value={value ?? ""}
        className="w-full px-3 py-2 rounded-md bg-gray-blue-50 border border-gray-blue-500 text-gray-blue-700 focus:outline-none focus:ring-2 focus:ring-nutrition-green focus:border-gray-blue-500"
        onChange={(event) => {
          const selectedOption = options.find(
            (option) => option.value === event.target.value,
          );
          if (!selectedOption) return;
          onChange?.(selectedOption);
        }}
        {...rest}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
};
