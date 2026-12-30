import type { FormInputProps } from "@src/hooks/form/input/props";
import { Chips } from ".";

type ChipsProps = {
  options?: { id: number; name: string }[];
};

/** Opciones marcadas (sus ids) como campo de useForm */
export const ChipsInput = ({ value, inputProps, onChange }: FormInputProps<number[], ChipsProps>) => (
  <Chips options={inputProps.options ?? []} selected={value} onChange={onChange} />
);
