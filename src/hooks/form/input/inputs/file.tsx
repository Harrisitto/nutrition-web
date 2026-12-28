import { useTranslation } from "react-i18next";
import InputComponent from "@src/components/input";
import type { FormInputProps } from "../props";

type FileProps = {
  label?: string; // clave de t()
  accept?: string; // atributo accept del <input>, p.ej. "application/pdf,image/*"
  hint?: string; // texto de ayuda bajo el input, ya traducido (suele llevar parámetros)
};

export const FileFormInput = ({ value, inputProps, aria, onChange }: FormInputProps<File | null, FileProps>) => {
  const { t } = useTranslation();
  return (
    <InputComponent.File
      label={t(inputProps.label ?? "")}
      {...aria}
      hint={inputProps.hint}
      accept={inputProps.accept}
      value={value}
      onChange={onChange}
    />
  );
};
