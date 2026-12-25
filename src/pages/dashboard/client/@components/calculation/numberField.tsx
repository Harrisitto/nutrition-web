import { useState } from "react";
import { inputStyle } from "../../styles";
import { useFormat } from "../format";

/** "1,4", "1.4" o "-300"; null si está vacío y undefined si aún no es un número ("-", "1,") */
const parse = (text: string): number | null | undefined => {
  const clean = text.trim().replace(",", ".").replace("−", "-");
  if (clean === "") return null;
  const value = Number(clean);
  return Number.isFinite(value) ? value : undefined;
};

/**
 * Número editable que recalcula al escribir. Mientras se escribe manda el texto tecleado; al salir, el valor
 */
export const NumberField = ({
  value,
  onChange,
  label,
  unit,
  signed = false,
  positive = false,
  maxDecimals = 0,
  disabled,
  placeholder,
  className = "w-24",
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  label: string;
  unit?: string;
  signed?: boolean;
  /** No admite cero ni negativos */
  positive?: boolean;
  maxDecimals?: number;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}) => {
  const format = useFormat();
  const [draft, setDraft] = useState<string | null>(null);

  const text = value === null ? "" : String(Number(value.toFixed(maxDecimals)));
  const shown =
    draft ??
    `${signed && value !== null && value > 0 ? "+" : ""}${text.replace(".", format.decimalSeparator)}`;

  const isValid = (parsed: number | null | undefined) =>
    parsed !== undefined && !(positive && parsed !== null && parsed <= 0);

  return (
    <span className="inline-flex items-center gap-1.5">
      <input
        type="text"
        inputMode={signed ? "text" : "decimal"}
        aria-label={label}
        aria-invalid={draft !== null && !isValid(parse(draft))}
        value={shown}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => {
          setDraft(event.target.value);
          const parsed = parse(event.target.value);
          if (parsed !== undefined && isValid(parsed)) onChange(parsed);
        }}
        onBlur={() => setDraft(null)}
        className={`${inputStyle} ${className} text-right font-semibold tabular-nums`}
      />
      {unit && <span className="min-w-7 text-sm text-text-muted">{unit}</span>}
    </span>
  );
};
