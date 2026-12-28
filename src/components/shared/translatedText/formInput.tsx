import type { FormInputProps } from "@src/hooks/form/input/props";
import type { ContentLanguage, PartialTranslatedText } from "@src/helpers/translatedText";
import { fieldStyle } from "@src/components/styles";

type TranslatedInputProps = {
  label?: string; // ya traducido
  /** Idioma que se edita. Por defecto, español */
  lng?: ContentLanguage;
  /** Filas del textarea; sin ellas es un input de una línea */
  rows?: number;
  /** El label va como placeholder, no encima */
  compact?: boolean;
};

/** Texto en los cinco idiomas como campo de useForm: edita solo el de `lng` */
export const TranslatedInput = ({
  value,
  inputProps: { label, lng = "es", rows, compact = false },
  aria,
  onChange,
}: FormInputProps<PartialTranslatedText, TranslatedInputProps>) => {
  const props = {
    ...aria,
    lang: lng,
    value: value[lng] ?? "",
    onChange: (event: { target: { value: string } }) => onChange({ ...value, [lng]: event.target.value }),
    className: `${fieldStyle} w-full`,
    ...(compact && { placeholder: label, "aria-label": label }),
  };
  const input = rows ? <textarea rows={rows} {...props} /> : <input type="text" {...props} />;

  if (compact) return input;
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-text-title">{label}</span>
      {input}
    </label>
  );
};
