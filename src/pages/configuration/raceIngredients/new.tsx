import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import InputComponent from "@src/components/input";
import { fileInputStyle, primaryButtonStyle } from "@src/components/styles";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import type { Form } from "@src/hooks/form/class";
import { NumericInput } from "@src/hooks/form/input/inputs/numeric";
import { defineField } from "@src/hooks/form/types";
import {
  useAddRaceIngredient,
  RaceIngredientImageError,
} from "@src/services/tanstack/data/raceIngredients";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE, amountFields } from "./constants";

const validateImage = (file: File | null) => {
  if (file && !ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "data:configuration.sections.raceIngredients.imageTypeError";
  }
  if (file && file.size > MAX_IMAGE_SIZE) return "data:configuration.sections.raceIngredients.imageSizeError";
  return "";
};

const config = [
  defineField({ id: "name", type: "text", currentValue: "", inputProps: {} }),
  ...amountFields.map(({ key }) =>
    defineField({ id: key, type: "numeric", currentValue: "", inputProps: { min: 0, step: "any" } }),
  ),
  defineField({
    id: "image",
    type: "file",
    currentValue: null,
    inputProps: {},
    validation: [validateImage],
    // Una imagen que no vale no se queda: se avisa y el ingrediente se puede añadir sin ella
    modifiers: [(file) => (validateImage(file) ? null : file)],
  }),
];

const AmountInput = ({ form, amount: { key, unit } }: { form: Form<typeof config>; amount: (typeof amountFields)[number] }) => {
  const { t } = useTranslation();
  const { value, onChange, inputProps } = useField(form, key);
  const label = `${t(`data:configuration.sections.raceIngredients.fields.${key}`)} (${unit})`;
  return <NumericInput value={value} onChange={onChange} inputProps={{ ...inputProps, label }} />;
};

export const AddIngredientForm = () => {
  const { t } = useTranslation();
  const { form } = useForm({ config });
  const name = useField(form, "name");
  const image = useField(form, "image");
  const [preview, setPreview] = useState<string | null>(null);
  // Cambiar la key remonta el input de fichero: es la única forma de vaciarlo
  const [fileInputKey, setFileInputKey] = useState(0);
  const { mutate: addIngredient, isPending, error } = useAddRaceIngredient();

  useEffect(() => {
    if (!image.value) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(image.value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image.value]);

  const onSelectImage = (file: File | null) => {
    image.onChange(file);
    if (validateImage(file)) setFileInputKey((key) => key + 1);
  };

  const reset = () => {
    form.reset();
    setFileInputKey((key) => key + 1);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { image, ...ingredient } = form.getState();
    const name = ingredient.name.trim();
    if (!name) return;
    const amount = (value: number | "") => (value === "" ? null : value);
    addIngredient(
      {
        ingredient: {
          name,
          hc_amount: amount(ingredient.hc_amount),
          sodium_amount: amount(ingredient.sodium_amount),
          caffeine_amount: amount(ingredient.caffeine_amount),
          liquid_amount: amount(ingredient.liquid_amount),
        },
        image,
      },
      {
        onSuccess: reset,
        // El ingrediente ya se ha creado (sin imagen): reintentar lo duplicaría
        onError: (error) => {
          if (error instanceof RaceIngredientImageError) reset();
        },
      }
    );
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <InputComponent.Text.SingleLine
        label={t("data:configuration.sections.raceIngredients.fields.name")}
        value={name.value}
        required
        onChange={(e) => name.onChange(e.target.value)}
      />
      {amountFields.map((amount) => (
        <AmountInput key={amount.key} form={form} amount={amount} />
      ))}
      <label className="flex flex-col gap-2">
        <span className="text-sm text-gray-blue-600">
          {t("data:configuration.sections.raceIngredients.fields.image")}
        </span>
        <div className="flex items-center gap-3">
          {preview && (
            <img
              alt=""
              src={preview}
              className="h-12 w-12 shrink-0 rounded-md object-cover"
            />
          )}
          <input
            key={fileInputKey}
            type="file"
            accept={ALLOWED_IMAGE_TYPES.join(",")}
            onChange={(e) => onSelectImage(e.target.files?.[0] ?? null)}
            className={fileInputStyle}
          />
        </div>
      </label>
      {image.errorMsg && <p className="text-sm text-red-700">{t(image.errorMsg)}</p>}
      {error && (
        <p className="text-sm text-red-700">
          {error instanceof RaceIngredientImageError
            ? t("data:configuration.sections.raceIngredients.imageUploadError")
            : t("data:configuration.sections.raceIngredients.saveError")}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending || !name.value.trim()}
        className={`${primaryButtonStyle} mt-2`}
      >
        {t("data:configuration.sections.raceIngredients.add")}
      </button>
    </form>
  );
};
