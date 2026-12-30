import { useState, type ComponentProps } from "react";
import { parseAmount } from "@src/helpers/food";
import { inputStyle } from "../../styles";
import { useFormat } from "../format";

/** Lo escrito: null si está vacío y undefined si no vale. Solo con `signed` admite el 0 y el signo ("-300") */
const parse = (text: string, signed: boolean): number | null | undefined => {
  const clean = text.trim();
  if (clean === "") return null;
  const amount = parseAmount(signed ? clean.replace(/^[+−-]/, "") : clean, signed);
  if (amount === null) return undefined;
  return signed && /^[−-]/.test(clean) ? -amount : amount;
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
  min = -Infinity,
  max = Infinity,
  maxDecimals = 0,
  className = "w-24",
  ...inputProps
}: Pick<ComponentProps<"input">, "autoFocus" | "disabled" | "placeholder" | "required"> & {
  value: number | null;
  onChange: (value: number | null) => void;
  label: string;
  unit?: string;
  /** Admite cero y negativos, y enseña el signo */
  signed?: boolean;
  /** Fuera de min y max se queda escrito, en rojo: así no se guarda otro valor sin que se note */
  min?: number;
  max?: number;
  maxDecimals?: number;
  className?: string;
}) => {
  const format = useFormat();
  const [draft, setDraft] = useState<string | null>(null);

  const text = value === null ? "" : String(Number(value.toFixed(maxDecimals)));
  const shown =
    draft ??
    `${signed && value !== null && value > 0 ? "+" : ""}${text.replace(".", format.decimalSeparator)}`;

  const typed = draft === null ? value : parse(draft, signed);
  const isInvalid = typed === undefined || (typed !== null && (typed < min || typed > max));

  return (
    <span className="inline-flex items-center gap-1.5">
      <input
        {...inputProps}
        type="text"
        inputMode={signed ? "text" : "decimal"}
        aria-label={label}
        aria-invalid={isInvalid}
        value={shown}
        onChange={(event) => {
          setDraft(event.target.value);
          const parsed = parse(event.target.value, signed);
          if (parsed !== undefined) onChange(parsed);
        }}
        // Lo escrito sustituye al valor en vez de añadirse detrás
        onFocus={(event) => event.target.select()}
        onBlur={() => setDraft(null)}
        className={`${inputStyle} ${className} text-right font-semibold tabular-nums`}
      />
      {unit && <span className="min-w-7 text-sm text-text-muted">{unit}</span>}
    </span>
  );
};
