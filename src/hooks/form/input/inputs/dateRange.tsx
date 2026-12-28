import InputComponent from "@src/components/input";
import type { FormInputProps } from "../props";

// Fechas ISO
type DateRange = { startDate: string; endDate: string };

export const DateRangeInput = ({
  value,
  inputProps,
  aria,
  onChange,
}: FormInputProps<DateRange, { label?: string }>) => (
  <InputComponent.Date.RangeDate
    label={inputProps.label ?? ""}
    {...aria}
    value={value}
    onChange={(startDate, endDate) => onChange({ startDate, endDate })}
  />
);
